/**
 * Cloudflare Pages Middleware — Proteção de acesso aos jogos e à API de saves.
 *
 * Regras:
 *  - Página inicial (/, /index.html) e /api/auth são públicas.
 *  - Qualquer pasta de jogo (/gridzero/, futuros jogos) exige sessão autenticada;
 *    quem tentar abrir direto sem login é redirecionado para /?login=1&next=...
 *  - /api/saves exige sessão autenticada (retorna 401 se não estiver logado).
 *
 * Também aceita sessão já ativa do Portal/Biblioteca (via PORTAL_ME_URL ou cookie
 * assinado compartilhado em .travessiaeducacao.com.br).
 */

const SESSION_COOKIE_NAME = 'travessia_jogos_session';

const PUBLIC_EXACT_PATHS = new Set([
  '/',
  '/index.html',
  '/api/auth',
  '/favicon.ico',
  '/robots.txt'
]);

function parseCookies(header) {
  const map = {};
  if (!header) return map;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map[key] = decodeURIComponent(val);
  }
  return map;
}

function base64UrlToUint8Array(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function verifySignedToken(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2 && parts.length !== 3) return null;

  const isJwt = parts.length === 3;
  const signingInput = isJwt ? `${parts[0]}.${parts[1]}` : parts[0];
  const payloadB64 = isJwt ? parts[1] : parts[0];
  const sigB64 = isJwt ? parts[2] : parts[1];

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      base64UrlToUint8Array(sigB64),
      enc.encode(signingInput)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const payload = JSON.parse(payloadJson);
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < nowSec) return null;

    const id = payload.sub || payload.userId || payload.id;
    if (!id) return null;

    return {
      id: String(id),
      name: String(payload.name || payload.nome || payload.email || 'Estudante'),
      email: String(payload.email || ''),
      role: String(payload.role || 'student')
    };
  } catch (err) {
    return null;
  }
}

async function resolveAuthenticatedUser(request, env) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const cookies = parseCookies(cookieHeader);

  const localSecret = (env && (env.SESSION_SECRET || env.PORTAL_JWT_SECRET)) || '';
  if (cookies[SESSION_COOKIE_NAME] && localSecret) {
    const user = await verifySignedToken(cookies[SESSION_COOKIE_NAME], localSecret);
    if (user) return user;
  }

  if (env && env.PORTAL_COOKIE_NAME && env.PORTAL_JWT_SECRET && cookies[env.PORTAL_COOKIE_NAME]) {
    const portalUser = await verifySignedToken(cookies[env.PORTAL_COOKIE_NAME], env.PORTAL_JWT_SECRET);
    if (portalUser) return portalUser;
  }

  if (env && env.PORTAL_ME_URL && cookieHeader) {
    try {
      const res = await fetch(env.PORTAL_ME_URL, {
        method: 'GET',
        headers: {
          'Cookie': cookieHeader,
          'Accept': 'application/json'
        }
      });
      if (res.ok) {
        const data = await res.json();
        const u = data.user || data;
        if (u && (u.id || u.sub || u.email)) {
          return {
            id: String(u.id || u.sub || u.email),
            name: String(u.name || u.nome || u.email || 'Estudante'),
            email: String(u.email || ''),
            role: String(u.role || 'student')
          };
        }
      }
    } catch (err) {
      // Silencioso: segue como não autenticado
    }
  }

  return null;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  const user = await resolveAuthenticatedUser(request, env);
  context.data.user = user;

  if (PUBLIC_EXACT_PATHS.has(path) || path.startsWith('/assets/')) {
    return next();
  }

  if (path.startsWith('/api/saves')) {
    if (!user) {
      return new Response(JSON.stringify({ error: 'Faça login para acessar seus saves.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
    return next();
  }

  if (!user) {
    const target = `${path}${url.search}`;
    const loginUrl = new URL(`/?login=1&next=${encodeURIComponent(target)}`, url.origin);
    return Response.redirect(loginUrl.toString(), 302);
  }

  return next();
}