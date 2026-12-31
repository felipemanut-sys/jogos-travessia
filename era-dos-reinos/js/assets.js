/* =========================================================================
   ERA DOS REINOS — CAMADA DE ASSETS (.WEBP + FALLBACK AUTOMÁTICO PARA SVG)
   =========================================================================
   Conecta as 11 artes .webp oficiais em `./assets/` com fallback imediato
   para o SVG inline via `onerror` caso qualquer imagem falhe ao carregar.
   Construções e capitais continuam em SVG inline sem requisições extras.
   ========================================================================= */

(function (global) {
  'use strict';

  const EraAssets = {
    USE_WEBP_ASSETS: true,

    WEBP_MANIFEST: {
      // Capa oficial
      cover: './assets/capa-era-dos-reinos.webp',
      // Terrenos do mapa 8x5
      'terrain-plains': './assets/terreno-planicie.webp',
      'terrain-forest': './assets/terreno-floresta.webp',
      'terrain-mountain': './assets/terreno-montanha.webp',
      'terrain-river': './assets/terreno-rio.webp',
      // Brasões das 3 civilizações
      'emblem-franks': './assets/brasao-franco.webp',
      'emblem-abbasids': './assets/brasao-abassida.webp',
      'emblem-byzantines': './assets/brasao-bizantino.webp',
      // Maravilhas das 3 civilizações
      'wonder-franks': './assets/maravilha-catedral.webp',
      'wonder-abbasids': './assets/maravilha-casa-sabedoria.webp',
      'wonder-byzantines': './assets/maravilha-santa-sofia.webp'
    },

    _failedKeys: new Set(),

    renderWithFallback(key, svgMarkup, imgClass, altText, opts) {
      if (!this.USE_WEBP_ASSETS || this._failedKeys.has(key)) {
        return svgMarkup;
      }
      const src = this.WEBP_MANIFEST[key];
      if (!src) {
        return svgMarkup;
      }
      const options = opts || {};
      const safeAlt = String(altText || '').replace(/"/g, '&quot;');
      const safeKey = String(key).replace(/'/g, "\\'");
      const cls = imgClass || 'w-full h-full object-contain pointer-events-none';
      const wrapCls = options.wrapClass || 'asset-webp-wrap inline-flex items-center justify-center w-full h-full';
      const loadingAttr = options.loading === 'eager' ? 'eager' : 'lazy';
      return (
        `<span class="${wrapCls}">` +
          `<img src="${src}" alt="${safeAlt}" class="${cls}" loading="${loadingAttr}" decoding="async" ` +
            `onerror="window.EraAssets && window.EraAssets.handleImageError(this, '${safeKey}')" />` +
          `<span class="asset-svg-fallback hidden items-center justify-center w-full h-full">${svgMarkup}</span>` +
        `</span>`
      );
    },

    renderEmblem(civId, svgMarkup, imgClass, altText, lazy) {
      return this.renderWithFallback(
        `emblem-${civId}`,
        svgMarkup,
        imgClass || 'era-emblem-img',
        altText || `Brasão ${civId}`,
        { loading: lazy ? 'lazy' : 'eager' }
      );
    },

    renderWonder(civId, svgMarkup, imgClass, altText) {
      return this.renderWithFallback(
        `wonder-${civId}`,
        svgMarkup,
        imgClass || 'era-wonder-img',
        altText || `Maravilha ${civId}`,
        { loading: 'lazy', wrapClass: 'asset-webp-wrap era-wonder-wrap' }
      );
    },

    handleImageError(imgEl, key) {
      if (key) this._failedKeys.add(key);
      try {
        if (imgEl) {
          imgEl.style.display = 'none';
          const fallback = imgEl.nextElementSibling;
          if (fallback) {
            fallback.classList.remove('hidden');
            fallback.classList.add('inline-flex');
          }
        }
      } catch (e) {}
    }
  };

  global.EraAssets = EraAssets;
})(window);
