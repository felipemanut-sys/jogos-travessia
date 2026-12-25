/**
 * Cloudflare Pages Function — Endpoint único de salvamento para todos os jogos.
 * Rota: /api/saves
 * Binding D1 esperado no painel da Cloudflare Pages: DB
 *
 * Métodos:
 *   GET /api/saves?game=gridzero&code=GZ-XXXXXX
 *   PUT /api/saves  { game, code, updatedAt, data }
 */

const MAX_PAYLOAD_BYTES = 150_000;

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

function sanitizeCode(val) {
  const s = String(val || '').trim().toUpperCase();
  return /^[A-Z0-9-]{4,24}$/.test(s) ? s : null;
}

function getAuthenticatedUserId(context) {
  const user = context.data && context.data.user;
  return user && user.id ? String(user.id) : null;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ error: 'D1 binding DB não configurado.' }, 503);
  }

  const userId = getAuthenticatedUserId(context);
  if (!userId) {
    return jsonResponse({ error: 'Login obrigatório para ler saves.' }, 401);
  }

  try {
    const url = new URL(request.url);
    const game = sanitizeSlug(url.searchParams.get('game'));
    const code = sanitizeCode(url.searchParams.get('code'));

    if (!game) {
      return jsonResponse({ error: 'Parâmetro game inválido.' }, 400);
    }

    let row = await env.DB.prepare(
      'SELECT save_code, data_json, updated_at FROM game_saves WHERE game_slug = ? AND user_id = ? LIMIT 1'
    ).bind(game, userId).first();

    if (!row && code) {
      row = await env.DB.prepare(
        'SELECT save_code, data_json, updated_at FROM game_saves WHERE game_slug = ? AND save_code = ? AND user_id IS NULL LIMIT 1'
      ).bind(game, code).first();
    }

    if (!row) {
      return jsonResponse({ error: 'Save não encontrado.' }, 404);
    }

    return jsonResponse({
      ok: true,
      game,
      code: row.save_code,
      updatedAt: row.updated_at,
      data: JSON.parse(row.data_json)
    });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao ler save no D1.' }, 500);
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

  try {
    const rawText = await request.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ error: 'Payload excede o limite permitido.' }, 413);
    }

    const body = JSON.parse(rawText);
    const game = sanitizeSlug(body.game);
    const code = body.code || body.id ? sanitizeCode(body.code || body.id) : null;
    const updatedAt = Number(body.updatedAt) || Date.now();

    if (!game || !body.data || typeof body.data !== 'object') {
      return jsonResponse({ error: 'Dados inválidos para salvamento.' }, 400);
    }

    const dataJson = JSON.stringify(body.data);

    const existing = await env.DB.prepare(
      'SELECT id, save_code, updated_at FROM game_saves WHERE game_slug = ? AND user_id = ? LIMIT 1'
    ).bind(game, userId).first();

    if (existing) {
      if (existing.updated_at > updatedAt) {
        return jsonResponse({ ok: true, skipped: true, updatedAt: existing.updated_at });
      }
      await env.DB.prepare(
        'UPDATE game_saves SET save_code = COALESCE(?, save_code), data_json = ?, updated_at = ? WHERE id = ?'
      ).bind(code, dataJson, updatedAt, existing.id).run();
      return jsonResponse({ ok: true, game, userId, code: code || existing.save_code, updatedAt });
    } else {
      await env.DB.prepare(
        'INSERT INTO game_saves (game_slug, user_id, save_code, data_json, updated_at) VALUES (?, ?, ?, ?, ?)'
      ).bind(game, userId, code, dataJson, updatedAt).run();
    }

    return jsonResponse({ ok: true, game, userId, code, updatedAt });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao salvar no D1.' }, 500);
  }
}