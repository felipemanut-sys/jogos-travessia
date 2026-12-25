/**
 * Cloudflare Pages Function — Autenticação do Portal de Jogos Travessia.
 * Rota: /api/auth
 *
 * Métodos:
 *   GET  /api/auth  -> Retorna { authenticated, user }
 *   POST /api/auth  -> { login, password } (entrar) ou { action: 'logout' } (sair)
 */

const SESSION_COOKIE_NAME = 'travessia_jogos_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 dias

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function uint8ArrayToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signSessionToken(payloadObj, secret) {
  const enc = new TextEncoder();
  const payloadB64 = uint8ArrayToBase64Url(enc.encode(JSON.stringify(payloadObj)));
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = uint8ArrayToBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

function buildCookieHeader(value, maxAge, isSecure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyStoredPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;

  if (storedHash.startsWith('pbkdf2$')) {
    const [, iterStr, saltHex, expectedHex] = storedHash.split('$');
    const iterations = parseInt(iterStr, 10) || 100000;
    const saltBytes = new Uint8Array((saltHex.match(/.{1,2}/g) || []).map(h => parseInt(h, 16)));
    const baseKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
      baseKey,
      256
    );
    const actualHex = Array.from(new Uint8Array(derived)).map(b => b.toString(16).padStart(2, '0')).join('');
    return timingSafeEqual(actualHex, expectedHex);
  }

  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const hash = await sha256Hex(password);
    return timingSafeEqual(hash.toLowerCase(), storedHash.toLowerCase());
  }

  return false;
}

async function authenticateUser(identifier, password, env) {
  if (env && env.PORTAL_LOGIN_URL) {
    const res = await fetch(env.PORTAL_LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        email: identifier,
        login: identifier,
        username: identifier,
        password,
        senha: password
      })
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    const u = data.user || data.usuario || data;
    if (!u || !(u.id || u.sub || u.email)) return null;
    return {
      id: String(u.id || u.sub || u.email),
      name: String(u.name || u.nome || identifier),
      email: String(u.email || identifier),
      role: String(u.role || u.perfil || 'student')
    };
  }

  const db = env && (env.AUTH_DB || env.DB);
  if (!db) return null;

  const cleanId = identifier.trim().toLowerCase();
  const row = await db.prepare(
    'SELECT id, name, email, username, password_hash, role, active FROM users WHERE lower(email) = ? OR lower(username) = ? LIMIT 1'
  ).bind(cleanId, cleanId).first();

  if (!row || row.active === 0) return null;
  const valid = await verifyStoredPassword(password, row.password_hash);
  if (!valid) return null;

  return {
    id: String(row.id),
    name: String(row.name || row.username || row.email),
    email: String(row.email || ''),
    role: String(row.role || 'student')
  };
}

export async function onRequestGet(context) {
  const user = context.data && context.data.user ? context.data.user : null;
  if (!user) {
    return jsonResponse({ authenticated: false, user: null }, 200);
  }
  return jsonResponse({ authenticated: true, user }, 200);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const isSecure = new URL(request.url).protocol === 'https:';

  try {
    const body = await request.json().catch(() => ({}));

    if (body.action === 'logout') {
      return jsonResponse(
        { ok: true, authenticated: false },
        200,
        { 'Set-Cookie': buildCookieHeader('', 0, isSecure) }
      );
    }

    const secret = env && (env.SESSION_SECRET || env.PORTAL_JWT_SECRET);
    if (!secret) {
      return jsonResponse({ error: 'Variável SESSION_SECRET não configurada na Cloudflare.' }, 503);
    }

    const identifier = String(body.login || body.email || body.username || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return jsonResponse({ error: 'Informe seu usuário/e-mail e sua senha.' }, 400);
    }

    const user = await authenticateUser(identifier, password, env);
    if (!user) {
      return jsonResponse({ error: 'Usuário ou senha inválidos.' }, 401);
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const token = await signSessionToken(
      {
        sub: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        iat: nowSec,
        exp: nowSec + SESSION_MAX_AGE_SEC
      },
      secret
    );

    return jsonResponse(
      { ok: true, authenticated: true, user },
      200,
      { 'Set-Cookie': buildCookieHeader(token, SESSION_MAX_AGE_SEC, isSecure) }
    );
  } catch (err) {
    return jsonResponse({ error: 'Erro interno ao processar login.' }, 500);
  }
}