/**
 * Cloudflare Pages / Worker Function — Salvamento de progresso por jogo em D1.
 * Rota: /api/games/:slug/progress
 * Binding D1 esperado: DB (tabela existente `game_saves`).
 *
 * Métodos:
 *   GET /api/games/:slug/progress  -> { ok, game, updatedAt, payload, data }
 *   PUT /api/games/:slug/progress  { payload | data, updatedAt? }
 */

const MAX_PAYLOAD_BYTES = 950_000;
const PROGRESS_PATH_RE = /^\/api\/games\/([a-z0-9_-]{2,40})\/progress$/;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function sanitizeSlug(val) {
  const s = String(val || '').trim().toLowerCase();
  return /^[a-z0-9_-]{2,40}$/.test(s) ? s : null;
}

function resolveGameSlug(context) {
  const fromParams = context.params && context.params.slug;
  if (fromParams) return sanitizeSlug(fromParams);
  try {
    const pathname = new URL(context.request.url).pathname;
    const match = pathname.match(PROGRESS_PATH_RE);
    return match ? sanitizeSlug(match[1]) : null;
  } catch (err) {
    return null;
  }
}

function getAuthenticatedUserId(context) {
  const user = context.data && context.data.user;
  return user && user.id ? String(user.id) : null;
}

export async function onRequestGet(context) {
  const { env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ error: 'D1 binding DB não configurado.' }, 503);
  }

  const userId = getAuthenticatedUserId(context);
  if (!userId) {
    return jsonResponse({ error: 'Login obrigatório para ler progresso.' }, 401);
  }

  const game = resolveGameSlug(context);
  if (!game) {
    return jsonResponse({ error: 'Parâmetro game inválido.' }, 400);
  }

  try {
    const row = await env.DB.prepare(
      'SELECT data_json, updated_at FROM game_saves WHERE game_slug = ? AND user_id = ? LIMIT 1'
    ).bind(game, userId).first();

    if (!row) {
      return jsonResponse({
        ok: true,
        game,
        updatedAt: null,
        payload: null,
        data: null
      });
    }

    const parsed = JSON.parse(row.data_json);
    return jsonResponse({
      ok: true,
      game,
      updatedAt: row.updated_at,
      payload: parsed,
      data: parsed
    });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao ler progresso no D1.' }, 500);
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ error: 'D1 binding DB não configurado.' }, 503);
  }

  const userId = getAuthenticatedUserId(context);
  if (!userId) {
    return jsonResponse({ error: 'Login obrigatório para salvar progresso.' }, 401);
  }

  const game = resolveGameSlug(context);
  if (!game) {
    return jsonResponse({ error: 'Parâmetro game inválido.' }, 400);
  }

  try {
    const rawText = await request.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ error: 'Payload excede o limite permitido.' }, 413);
    }

    const body = JSON.parse(rawText);
    const payload = body && (body.payload !== undefined ? body.payload : body.data);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonResponse({ error: 'Dados inválidos para salvamento.' }, 400);
    }

    const updatedAt = Number(body.updatedAt || payload.updatedAt) || Date.now();
    const dataJson = JSON.stringify(payload);

    const existing = await env.DB.prepare(
      'SELECT id, updated_at FROM game_saves WHERE game_slug = ? AND user_id = ? LIMIT 1'
    ).bind(game, userId).first();

    if (existing) {
      if (existing.updated_at > updatedAt) {
        return jsonResponse({
          ok: true,
          skipped: true,
          game,
          updatedAt: existing.updated_at
        });
      }
      await env.DB.prepare(
        'UPDATE game_saves SET data_json = ?, updated_at = ? WHERE id = ?'
      ).bind(dataJson, updatedAt, existing.id).run();
    } else {
      await env.DB.prepare(
        'INSERT INTO game_saves (game_slug, user_id, save_code, data_json, updated_at) VALUES (?, ?, NULL, ?, ?)'
      ).bind(game, userId, dataJson, updatedAt).run();
    }

    return jsonResponse({ ok: true, game, userId, updatedAt });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao salvar progresso no D1.' }, 500);
  }
}
