/**
 * Cloudflare Pages Middleware — Proteção de acesso aos jogos e à API de saves.
 *
 * Regras:
 *  - Página inicial (/, /index.html), /api/auth e /assets/* são públicas.
 *  - Qualquer pasta de jogo (/gridzero/, futuros jogos) exige sessão autenticada;
 *    quem tentar abrir direto sem login é redirecionado para /?login=1&next=...
 *  - /api/saves exige sessão autenticada (retorna 401 se não estiver logado).
 *
 * Ordem de resolução da sessão:
 *  1. Cookie próprio `travessia_jogos_session` (HMAC-SHA256 com SESSION_SECRET).
 *  2. Cookies de sessão do Portal (`travessia_student_session`,
 *     `travessia_family_session`, `travessia_staff_session`) validados contra
 *     `auth_sessions` no D1 compartilhado (caso o Portal passe a usar domínio
 *     `.travessiaeducacao.com.br`).
 *  3. Opcional: `PORTAL_COOKIE_NAME` + `PORTAL_JWT_SECRET` (JWT/HMAC) ou `PORTAL_ME_URL`.
 */

const SESSION_COOKIE_NAME = 'travessia_jogos_session';

const PORTAL_SESSION_COOKIES = [
  { audience: 'student', name: 'travessia_student_session', defaultRole: 'estudante' },
  { audience: 'family', name: 'travessia_family_session', defaultRole: 'familiar' },
  { audience: 'staff', name: 'travessia_staff_session', defaultRole: 'educador' }
];

const PUBLIC_EXACT_PATHS = new Set([
  '/',
  '/index.html',
  '/api/auth',
  '/favicon.ico',
  '/favicon.png',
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
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch (err) {
        map[key] = val;
      }
    }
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

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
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
      name: String(payload.name || payload.display_name || payload.nome || payload.email || 'Estudante'),
      email: String(payload.email || ''),
      role: String(payload.role || payload.perfil || 'estudante')
    };
  } catch (err) {
    return null;
  }
}

async function resolvePortalD1Session(cookies, env) {
  const db = env && (env.AUTH_DB || env.DB);
  if (!db) return null;

  // Mesma regra de biblioteca-travessia: cookies de modalidades distintas ao mesmo
  // tempo não comprovam uma identidade única.
  const present = PORTAL_SESSION_COOKIES.filter((entry) => Boolean(cookies[entry.name]));
  if (present.length !== 1) return null;

  const { audience, name, defaultRole } = present[0];
  const rawToken = cookies[name];
  if (!rawToken) return null;

  try {
    const idHash = await sha256Hex(rawToken);
    const nowIso = new Date().toISOString();
    const row = await db.prepare(`
      SELECT u.id, u.display_name, u.email, s.emission_audience
      FROM auth_sessions s
      JOIN users u ON u.id = s.user_id
      JOIN password_credentials p ON p.user_id = u.id
      WHERE s.id_hash = ?
        AND (s.emission_audience = ? OR s.emission_audience IS NULL)
        AND s.literary_state = 'active'
        AND s.revoked_at IS NULL
        AND s.expires_at > ?
        AND u.status = 'active'
        AND p.must_change_password = 0
      LIMIT 1
    `).bind(idHash, audience, nowIso).first();

    if (!row) return null;

    return {
      id: String(row.id),
      name: String(row.display_name || row.email || 'Estudante'),
      email: String(row.email || ''),
      role: defaultRole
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

  const portalD1User = await resolvePortalD1Session(cookies, env);
  if (portalD1User) return portalD1User;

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
            name: String(u.name || u.display_name || u.nome || u.email || 'Estudante'),
            email: String(u.email || ''),
            role: String(u.role || u.perfil || 'estudante')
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

  if (path.startsWith('/api/saves') || path.startsWith('/api/records') || path.startsWith('/api/games/')) {
    if (!user) {
      return new Response(JSON.stringify({ error: 'Faça login para acessar seus dados.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
    return next();
  }

  if (!user) {
    const target = `${path}${url.search}`;
    const loginUrl = new URL(`/?login=1&next=${encodeURIComponent(target)}`, url.origin);
    return new Response(null, {
      status: 302,
      headers: {
        'Location': loginUrl.toString(),
        'Cache-Control': 'no-store'
      }
    });
  }

  return next();
}