/**
 * Cloudflare Worker entrypoint — jogos.travessiaeducacao.com.br
 *
 * Permite publicar este repositório diretamente pelo fluxo padrão
 * "Workers e Pages -> Criar aplicativo -> Do repositório Git -> GitHub",
 * mantendo exatamente os módulos de middleware e API em ./functions/.
 */

import { onRequest as middleware } from './functions/_middleware.js';
import { onRequestGet as authGet, onRequestPost as authPost } from './functions/api/auth.js';
import { onRequestGet as savesGet, onRequestPut as savesPut } from './functions/api/saves.js';
import { onRequestGet as recordsGet, onRequestPost as recordsPost } from './functions/api/records.js';

const BLOCKED_EXACT_PATHS = new Set([
  '/worker.js',
  '/wrangler.toml',
  '/schema.sql',
  '/README.md',
  '/.assetsignore'
]);

function isBlockedPath(pathname) {
  if (BLOCKED_EXACT_PATHS.has(pathname)) return true;
  if (pathname === '/functions' || pathname.startsWith('/functions/')) return true;
  return pathname.split('/').some((seg) => seg.startsWith('.') && seg.length > 0);
}

function methodNotAllowed(allowed) {
  return new Response(JSON.stringify({ error: 'Método não permitido.' }), {
    status: 405,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Allow': allowed
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    if (isBlockedPath(path)) {
      return new Response('Not Found', { status: 404 });
    }

    const context = {
      request,
      env,
      data: {},
      waitUntil: ctx && typeof ctx.waitUntil === 'function' ? ctx.waitUntil.bind(ctx) : () => {},
      async next() {
        if (path === '/api/auth') {
          if (method === 'GET') return authGet(context);
          if (method === 'POST') return authPost(context);
          return methodNotAllowed('GET, POST');
        }
        if (path === '/api/saves') {
          if (method === 'GET') return savesGet(context);
          if (method === 'PUT') return savesPut(context);
          return methodNotAllowed('GET, PUT');
        }
        if (path === '/api/records') {
          if (method === 'GET') return recordsGet(context);
          if (method === 'POST') return recordsPost(context);
          return methodNotAllowed('GET, POST');
        }
        if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
          return new Response('Binding ASSETS não configurado.', { status: 500 });
        }
        return env.ASSETS.fetch(request);
      }
    };

    return middleware(context);
  }
};
