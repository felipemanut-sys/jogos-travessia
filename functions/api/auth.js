/**
 * Cloudflare Pages Function — Autenticação do Portal de Jogos Travessia.
 * Rota: /api/auth
 *
 * Compatível diretamente com o banco D1 e o algoritmo de senha do Portal Travessia
 * e da Biblioteca (`travessia-portal` / `travessia-portal-db`):
 *   - Tabelas: users, password_credentials, student_accounts, children, families,
 *     family_memberships, user_roles.
 *   - Senhas: pbkdf2-sha256-chain-v1 (etapas encadeadas de 100.000 iterações com
 *     salt + uint32BE(stage)) e legado pbkdf2-sha256 (<= 100.000, stage 0).
 *   - Bloqueio: 5 tentativas inválidas -> bloqueio de 15 minutos em locked_until.
 *   - Senha temporária: must_change_password = 1 exige troca prévia no Portal.
 *
 * Métodos:
 *   GET  /api/auth  -> Retorna { authenticated, user }
 *   POST /api/auth  -> { login, password } (entrar) ou { action: 'logout' } (sair)
 */

const SESSION_COOKIE_NAME = 'travessia_jogos_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 dias

const PASSWORD_MAX_LENGTH = 128;
const PASSWORD_ALGORITHM_CHAIN = 'pbkdf2-sha256-chain-v1';
const PASSWORD_ALGORITHM_LEGACY = 'pbkdf2-sha256';
const PBKDF2_ITERATIONS_PER_STAGE = 100_000;
const DEFAULT_PASSWORD_ITERATIONS = 600_000;
const LOCK_AFTER_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const DUMMY_SALT = 'dHJhdmVzc2lhLWF1dGgtZHVtbXk';
const DUMMY_HASH = 'J70nlyxTKy7Ffdp6xqSJzixmMnE4Cm9CLMvEUq3XpXo';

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

function fromBase64Url(value) {
  const padded = String(value || '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(String(value || '').length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

function timingSafeEqualBytes(left, right) {
  if (!(left instanceof Uint8Array) || !(right instanceof Uint8Array) || left.byteLength !== right.byteLength) {
    return false;
  }
  const subtle = crypto.subtle;
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(left, right);
  }
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function pbkdf2Stage(material, salt, iterations, stage) {
  const stageSalt = new Uint8Array(salt.byteLength + 4);
  stageSalt.set(salt);
  new DataView(stageSalt.buffer).setUint32(salt.byteLength, stage, false);
  const materialBuffer = material.buffer.slice(material.byteOffset, material.byteOffset + material.byteLength);
  const key = await crypto.subtle.importKey('raw', materialBuffer, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: stageSalt.buffer, iterations },
    key,
    256
  );
  return new Uint8Array(bits);
}

async function derivePortalPassword(password, saltBytes, iterations, algorithm) {
  if (algorithm === PASSWORD_ALGORITHM_LEGACY && iterations <= PBKDF2_ITERATIONS_PER_STAGE) {
    return pbkdf2Stage(new TextEncoder().encode(password), saltBytes, iterations, 0);
  }
  if (
    algorithm !== PASSWORD_ALGORITHM_CHAIN ||
    iterations < PBKDF2_ITERATIONS_PER_STAGE ||
    iterations % PBKDF2_ITERATIONS_PER_STAGE !== 0
  ) {
    throw new Error('Formato de senha armazenada não suportado.');
  }

  let material = new TextEncoder().encode(password);
  const stages = iterations / PBKDF2_ITERATIONS_PER_STAGE;
  for (let stage = 0; stage < stages; stage += 1) {
    material = await pbkdf2Stage(material, saltBytes, PBKDF2_ITERATIONS_PER_STAGE, stage);
  }
  return material;
}

async function verifyPortalCredential(credential, password) {
  const selected = credential || {
    algorithm: PASSWORD_ALGORITHM_CHAIN,
    salt: DUMMY_SALT,
    password_hash: DUMMY_HASH,
    iterations: DEFAULT_PASSWORD_ITERATIONS
  };
  const algorithm = selected.algorithm || PASSWORD_ALGORITHM_LEGACY;
  const iterations = Number(selected.iterations) || DEFAULT_PASSWORD_ITERATIONS;
  const derived = await derivePortalPassword(
    String(password || '').slice(0, PASSWORD_MAX_LENGTH + 1),
    fromBase64Url(selected.salt),
    iterations,
    algorithm
  );
  const expected = fromBase64Url(selected.password_hash);
  const valid = timingSafeEqualBytes(derived, expected);
  return Boolean(credential) && valid;
}

function credentialIsLocked(credential) {
  return Boolean(credential && credential.locked_until && new Date(credential.locked_until).getTime() > Date.now());
}

async function registerFailedAttempt(db, credential) {
  const attempts = (Number(credential.failed_attempts) || 0) + 1;
  const nowIso = new Date().toISOString();
  if (attempts >= LOCK_AFTER_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString();
    await db.prepare(
      'UPDATE password_credentials SET failed_attempts = 0, locked_until = ?, updated_at = ? WHERE user_id = ? AND password_hash = ?'
    ).bind(lockedUntil, nowIso, credential.user_id, credential.password_hash).run();
  } else {
    await db.prepare(
      'UPDATE password_credentials SET failed_attempts = ?, locked_until = NULL, updated_at = ? WHERE user_id = ? AND password_hash = ?'
    ).bind(attempts, nowIso, credential.user_id, credential.password_hash).run();
  }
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

async function resolvePortalAccount(db, identifier) {
  const chave = identifier.trim().toLowerCase();
  if (!chave || chave.length > 254) return null;

  // Mesma lógica de desambiguação de biblioteca-travessia/autenticacao/login.ts:
  // um identificador homônimo entre e-mail e login_name bloqueia escolha implícita.
  const row = await db.prepare(`
    WITH candidatos AS (
      SELECT id FROM users WHERE lower(email) = ?
      UNION
      SELECT user_id FROM student_accounts WHERE lower(login_name) = ?
    ),
    vinculos AS (
      SELECT s.user_id, 'student' AS audience, 'estudante' AS perfil, 3 AS prioridade
      FROM student_accounts s
      JOIN children c ON c.id = s.child_id
      JOIN families f ON f.id = c.family_id
      WHERE lower(s.login_name) = ? AND c.status <> 'archived' AND f.status <> 'archived'
      UNION ALL
      SELECT u2.id AS user_id, 'staff' AS audience, 'administrador' AS perfil, 0 AS prioridade
      FROM users u2
      JOIN user_roles r ON r.user_id = u2.id
      WHERE lower(u2.email) = ? AND r.role_id = 'admin'
      UNION ALL
      SELECT u3.id AS user_id, 'family' AS audience, 'familiar' AS perfil, 1 AS prioridade
      FROM users u3
      JOIN user_roles r ON r.user_id = u3.id
      JOIN family_memberships m ON m.user_id = u3.id
      JOIN families f ON f.id = m.family_id
      WHERE lower(u3.email) = ? AND r.role_id = 'guardian' AND m.status = 'active' AND f.status <> 'archived'
      UNION ALL
      SELECT u4.id AS user_id, 'staff' AS audience, 'educador' AS perfil, 2 AS prioridade
      FROM users u4
      JOIN user_roles r ON r.user_id = u4.id
      WHERE lower(u4.email) = ? AND r.role_id = 'educator'
    )
    SELECT u.id, u.display_name, u.email, u.status, v.perfil, v.audience
    FROM vinculos v
    JOIN users u ON u.id = v.user_id
    WHERE u.status = 'active'
      AND u.id IN (SELECT id FROM candidatos)
      AND (SELECT count(*) FROM candidatos) = 1
    ORDER BY v.prioridade ASC, v.audience ASC
    LIMIT 1
  `).bind(chave, chave, chave, chave, chave, chave).first();

  return row || null;
}

async function authenticateUser(identifier, password, env) {
  if (env && env.PORTAL_LOGIN_URL) {
    const res = await fetch(env.PORTAL_LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        identifier,
        email: identifier,
        login: identifier,
        username: identifier,
        password
      })
    });
    if (!res.ok) return { error: 'Não foi possível entrar. Confira seu e-mail/usuário e senha.', status: 401 };
    const data = await res.json().catch(() => ({}));
    const u = data.user || data.usuario || data;
    if (!u || !(u.id || u.sub || u.email)) {
      return { error: 'Não foi possível entrar. Confira seu e-mail/usuário e senha.', status: 401 };
    }
    return {
      user: {
        id: String(u.id || u.sub || u.email),
        name: String(u.name || u.display_name || u.nome || identifier),
        email: String(u.email || ''),
        role: String(u.role || u.perfil || 'estudante')
      }
    };
  }

  const db = env && (env.AUTH_DB || env.DB);
  if (!db) {
    return { error: 'Banco D1 de autenticação não configurado na Cloudflare.', status: 503 };
  }

  const cleanPassword = String(password || '');
  if (cleanPassword.length > PASSWORD_MAX_LENGTH) {
    await verifyPortalCredential(null, cleanPassword);
    return { error: 'Não foi possível entrar. Confira seu e-mail/usuário e senha.', status: 401 };
  }

  const account = await resolvePortalAccount(db, identifier);
  const credential = account
    ? await db.prepare(
        `SELECT user_id, algorithm, salt, password_hash, iterations,
                must_change_password, failed_attempts, locked_until
         FROM password_credentials
         WHERE user_id = ?
         LIMIT 1`
      ).bind(account.id).first()
    : null;

  const passwordMatches = await verifyPortalCredential(credential, cleanPassword);
  const locked = credentialIsLocked(credential);

  if (!account || !credential || !passwordMatches || locked) {
    if (credential && !locked) {
      await registerFailedAttempt(db, credential);
    }
    return { error: 'Não foi possível entrar. Confira seu e-mail/usuário e senha.', status: 401 };
  }

  if (Number(credential.must_change_password) === 1) {
    return {
      error: 'Você precisa definir uma senha definitiva no Portal Travessia (portal.travessiaeducacao.com.br) antes de acessar os jogos.',
      status: 403
    };
  }

  const nowIso = new Date().toISOString();
  await db.prepare(
    'UPDATE password_credentials SET failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE user_id = ?'
  ).bind(nowIso, account.id).run();

  return {
    user: {
      id: String(account.id),
      name: String(account.display_name || account.email || identifier),
      email: String(account.email || ''),
      role: String(account.perfil || 'estudante')
    }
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

    const identifier = String(body.login || body.email || body.username || body.identifier || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return jsonResponse({ error: 'Informe seu usuário/e-mail e sua senha.' }, 400);
    }

    const result = await authenticateUser(identifier, password, env);
    if (!result.user) {
      return jsonResponse({ error: result.error }, result.status || 401);
    }

    const { user } = result;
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