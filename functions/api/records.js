/**
 * Cloudflare Pages Function — Placar de Recordes da Escola por Pista (Grid Zero).
 * Rota: /api/records
 * Binding D1 esperado: DB
 *
 * Métodos:
 *   GET  /api/records                -> Melhor tempo (#1) de cada pista
 *   GET  /api/records?track=<id>     -> Recorde #1 + top 5 da pista específica
 *   POST /api/records                -> { trackId, bestLapMs, driverName, teamShort }
 */

const MIN_LAP_MS = 8_000;
const MAX_LAP_MS = 300_000;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function sanitizeTrackId(val) {
  const s = String(val || '').trim().toLowerCase();
  return /^[a-z0-9_-]{2,32}$/.test(s) ? s : null;
}

function sanitizeText(val, maxLen, fallback) {
  const s = String(val || '').replace(/[\r\n\t<>]/g, '').trim().slice(0, maxLen);
  return s || fallback;
}

function getAuthenticatedUser(context) {
  const user = context.data && context.data.user;
  return user && user.id ? user : null;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ error: 'D1 binding DB não configurado.' }, 503);
  }
  const user = getAuthenticatedUser(context);
  if (!user) {
    return jsonResponse({ error: 'Login obrigatório para consultar recordes.' }, 401);
  }

  try {
    const url = new URL(request.url);
    const trackParam = url.searchParams.get('track');

    if (trackParam) {
      const trackId = sanitizeTrackId(trackParam);
      if (!trackId) {
        return jsonResponse({ error: 'Parâmetro track inválido.' }, 400);
      }

      const { results } = await env.DB.prepare(
        `SELECT track_id, user_id, driver_name, team_short, best_lap_ms, updated_at
         FROM track_records
         WHERE track_id = ?
         ORDER BY best_lap_ms ASC
         LIMIT 5`
      ).bind(trackId).all();

      const top = (results || []).map((r) => ({
        trackId: r.track_id,
        driverName: r.driver_name,
        teamShort: r.team_short,
        bestLapMs: Number(r.best_lap_ms),
        updatedAt: Number(r.updated_at),
        isMe: String(r.user_id) === String(user.id)
      }));

      return jsonResponse({
        ok: true,
        trackId,
        record: top[0] || null,
        top
      });
    }

    const { results } = await env.DB.prepare(
      `SELECT r.track_id, r.user_id, r.driver_name, r.team_short, r.best_lap_ms, r.updated_at
       FROM track_records r
       INNER JOIN (
         SELECT track_id, MIN(best_lap_ms) AS min_ms
         FROM track_records
         GROUP BY track_id
       ) best ON best.track_id = r.track_id AND best.min_ms = r.best_lap_ms`
    ).all();

    const records = {};
    for (const r of results || []) {
      if (!records[r.track_id]) {
        records[r.track_id] = {
          trackId: r.track_id,
          driverName: r.driver_name,
          teamShort: r.team_short,
          bestLapMs: Number(r.best_lap_ms),
          updatedAt: Number(r.updated_at),
          isMe: String(r.user_id) === String(user.id)
        };
      }
    }

    return jsonResponse({ ok: true, records });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao consultar recordes no D1.' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ error: 'D1 binding DB não configurado.' }, 503);
  }
  const user = getAuthenticatedUser(context);
  if (!user) {
    return jsonResponse({ error: 'Login obrigatório para registrar recorde.' }, 401);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const trackId = sanitizeTrackId(body.trackId || body.track);
    const bestLapMs = Math.round(Number(body.bestLapMs));
    const driverName = sanitizeText(body.driverName || user.name, 40, 'Piloto');
    const teamShort = sanitizeText(body.teamShort, 5, 'TRV').toUpperCase();
    const now = Date.now();

    if (!trackId) {
      return jsonResponse({ error: 'Identificador de pista inválido.' }, 400);
    }
    if (!Number.isFinite(bestLapMs) || bestLapMs < MIN_LAP_MS || bestLapMs > MAX_LAP_MS) {
      return jsonResponse({ error: 'Tempo de volta fora da faixa válida.' }, 400);
    }

    const userId = String(user.id);
    const existingMine = await env.DB.prepare(
      'SELECT id, best_lap_ms FROM track_records WHERE track_id = ? AND user_id = ? LIMIT 1'
    ).bind(trackId, userId).first();

    let isNewPersonalBest = false;
    if (!existingMine) {
      await env.DB.prepare(
        `INSERT INTO track_records (track_id, user_id, driver_name, team_short, best_lap_ms, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(trackId, userId, driverName, teamShort, bestLapMs, now).run();
      isNewPersonalBest = true;
    } else if (bestLapMs < Number(existingMine.best_lap_ms)) {
      await env.DB.prepare(
        `UPDATE track_records
         SET driver_name = ?, team_short = ?, best_lap_ms = ?, updated_at = ?
         WHERE id = ?`
      ).bind(driverName, teamShort, bestLapMs, now, existingMine.id).run();
      isNewPersonalBest = true;
    }

    const topRow = await env.DB.prepare(
      `SELECT track_id, user_id, driver_name, team_short, best_lap_ms, updated_at
       FROM track_records
       WHERE track_id = ?
       ORDER BY best_lap_ms ASC
       LIMIT 1`
    ).bind(trackId).first();

    const schoolRecord = topRow
      ? {
          trackId: topRow.track_id,
          driverName: topRow.driver_name,
          teamShort: topRow.team_short,
          bestLapMs: Number(topRow.best_lap_ms),
          updatedAt: Number(topRow.updated_at),
          isMe: String(topRow.user_id) === userId
        }
      : null;

    const isNewSchoolRecord = Boolean(
      isNewPersonalBest && schoolRecord && schoolRecord.isMe && schoolRecord.bestLapMs === bestLapMs
    );

    return jsonResponse({
      ok: true,
      trackId,
      isNewPersonalBest,
      isNewSchoolRecord,
      schoolRecord
    });
  } catch (err) {
    return jsonResponse({ error: 'Falha ao salvar recorde no D1.' }, 500);
  }
}
