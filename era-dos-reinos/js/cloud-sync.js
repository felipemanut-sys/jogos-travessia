/* =========================================================================
   ERA DOS REINOS — CLOUDSYNC (PORTAL JOGOS TRAVESSIA /api/auth + /api/saves)
   =========================================================================
   Mantém SafeStorage local (`era_dos_reinos_save_v4`,
   `era_dos_reinos_medalhas_v1` e `era_dos_reinos_codice_v1`) como salvamento
   imediato e fallback offline.
   Quando o estudante está autenticado no portal jogos.travessiaeducacao.com.br,
   sincroniza `{ game_state, medals, codex, updatedAt }` com debounce de ~1.5s
   via `/api/saves?game=era-dos-reinos` (Cloudflare D1 `game_saves`, sem expor
   credenciais no frontend).
   ========================================================================= */

(function (global) {
  'use strict';

  const GAME_SLUG = 'era-dos-reinos';
  const DEBOUNCE_MS = 1500;

  const EraDosReinosCloudSync = {
    connected: false,
    user: null,
    _timer: null,
    _pendingPayload: null,
    _saving: false,

    async init(handlers) {
      if (typeof window === 'undefined' || window.location.protocol === 'file:') {
        return false;
      }
      try {
        const authRes = await fetch('/api/auth', { credentials: 'include' });
        if (!authRes.ok) return false;
        const authData = await authRes.json();
        if (!authData || !authData.authenticated || !authData.user) return false;

        this.user = authData.user;
        this.connected = true;

        const remote = await this.load();
        if (remote && handlers && typeof handlers.onRemoteLoaded === 'function') {
          handlers.onRemoteLoaded(remote);
        }
        return true;
      } catch (e) {
        this.connected = false;
        return false;
      }
    },

    async load() {
      if (!this.connected) return null;
      try {
        const res = await fetch('/api/saves?game=' + encodeURIComponent(GAME_SLUG), {
          credentials: 'include'
        });
        if (res.status === 404) return null;
        if (!res.ok) return null;
        const json = await res.json();
        if (!json || !json.data || typeof json.data !== 'object') return null;

        const data = json.data;
        const updatedAt = Number(json.updatedAt || data.updatedAt) || 0;
        return {
          game_state: data.game_state !== undefined ? data.game_state : (data.civId ? data : null),
          medals: Array.isArray(data.medals) ? data.medals : [],
          codex: Array.isArray(data.codex) ? data.codex : [],
          updatedAt
        };
      } catch (e) {
        return null;
      }
    },

    scheduleSave(gameState, medals, codex) {
      if (!this.connected) return;
      const now = Date.now();
      this._pendingPayload = {
        game_state: gameState || null,
        medals: Array.isArray(medals) ? medals : [],
        codex: Array.isArray(codex) ? codex : [],
        updatedAt: now
      };
      if (this._timer) clearTimeout(this._timer);
      this._timer = setTimeout(() => {
        this._timer = null;
        this.flush();
      }, DEBOUNCE_MS);
    },

    async flush() {
      if (!this.connected || !this._pendingPayload || this._saving) return false;
      const payload = this._pendingPayload;
      this._pendingPayload = null;
      this._saving = true;
      try {
        const res = await fetch('/api/saves', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: GAME_SLUG,
            updatedAt: payload.updatedAt || Date.now(),
            data: payload
          })
        });
        return res.ok;
      } catch (e) {
        return false;
      } finally {
        this._saving = false;
        if (this._pendingPayload && !this._timer) {
          this._timer = setTimeout(() => {
            this._timer = null;
            this.flush();
          }, DEBOUNCE_MS);
        }
      }
    }
  };

  // Tenta enviar pendências ao sair da página (sem travar navegação)
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      if (EraDosReinosCloudSync.connected && EraDosReinosCloudSync._pendingPayload) {
        try {
          const payload = EraDosReinosCloudSync._pendingPayload;
          EraDosReinosCloudSync._pendingPayload = null;
          fetch('/api/saves', {
            method: 'PUT',
            credentials: 'include',
            keepalive: true,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              game: GAME_SLUG,
              updatedAt: payload.updatedAt || Date.now(),
              data: payload
            })
          }).catch(() => {});
        } catch (e) {}
      }
    });
  }

  global.EraDosReinosCloudSync = EraDosReinosCloudSync;
})(window);
