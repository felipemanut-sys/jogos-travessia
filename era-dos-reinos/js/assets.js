/* =========================================================================
   ERA DOS REINOS — CAMADA DE ASSETS (SVG INLINE + SUPORTE A .WEBP COM FALLBACK)
   =========================================================================
   Por padrão, todos os ícones e terrenos usam os SVGs inline aprovados (zero
   requisições extras ou 404). Quando novas artes .webp forem adicionadas em
   `./assets/`, basta listar o arquivo em `WEBP_MANIFEST` abaixo (ou ativar
   `USE_WEBP_ASSETS = true`): se qualquer imagem falhar ao carregar, o fallback
   automático exibe o SVG inline instantaneamente.
   ========================================================================= */

(function (global) {
  'use strict';

  const EraAssets = {
    // Ative para true quando arquivos .webp estiverem publicados em ./assets/
    USE_WEBP_ASSETS: false,

    // Mapeamento pronto para futura troca por arquivos .webp em ./assets/
    WEBP_MANIFEST: {
      // Terrenos
      'terrain-plains': './assets/terrain-plains.webp',
      'terrain-forest': './assets/terrain-forest.webp',
      'terrain-mountain': './assets/terrain-mountain.webp',
      'terrain-river': './assets/terrain-river.webp',
      // Capitais por Era
      'city-era-1': './assets/city-era-1.webp',
      'city-era-2': './assets/city-era-2.webp',
      'city-era-3': './assets/city-era-3.webp',
      // Construções Nível 1 e Nível 2
      'building-farm-1': './assets/building-farm-lv1.webp',
      'building-farm-2': './assets/building-farm-lv2.webp',
      'building-lumber-1': './assets/building-lumber-lv1.webp',
      'building-lumber-2': './assets/building-lumber-lv2.webp',
      'building-quarry-1': './assets/building-quarry-lv1.webp',
      'building-quarry-2': './assets/building-quarry-lv2.webp',
      'building-market-1': './assets/building-market-lv1.webp',
      'building-market-2': './assets/building-market-lv2.webp',
      'building-scholar-1': './assets/building-scholar-lv1.webp',
      'building-scholar-2': './assets/building-scholar-lv2.webp',
      'building-defense-1': './assets/building-defense-lv1.webp',
      'building-defense-2': './assets/building-defense-lv2.webp',
      'building-wonder-1': './assets/building-wonder.webp',
      // Brasões das civilizações
      'emblem-franks': './assets/emblem-franks.webp',
      'emblem-abbasids': './assets/emblem-abbasids.webp',
      'emblem-byzantines': './assets/emblem-byzantines.webp'
    },

    // Registra caminhos que falharam em tempo de execução para não tentar novamente
    _failedKeys: new Set(),

    /**
     * Envolve um SVG inline com suporte opcional a .webp e fallback automático.
     * Se `USE_WEBP_ASSETS` estiver desativado ou o asset não existir/falhar,
     * retorna diretamente o SVG inline.
     */
    renderWithFallback(key, svgMarkup, imgClass, altText) {
      if (!this.USE_WEBP_ASSETS || this._failedKeys.has(key)) {
        return svgMarkup;
      }
      const src = this.WEBP_MANIFEST[key];
      if (!src) {
        return svgMarkup;
      }
      const safeAlt = String(altText || '').replace(/"/g, '&quot;');
      const safeKey = String(key).replace(/'/g, "\\'");
      const cls = imgClass || 'w-full h-full object-contain pointer-events-none';
      return (
        `<span class="asset-webp-wrap inline-flex items-center justify-center w-full h-full">` +
          `<img src="${src}" alt="${safeAlt}" class="${cls}" loading="lazy" decoding="async" ` +
            `onerror="window.EraAssets && window.EraAssets.handleImageError(this, '${safeKey}')" />` +
          `<span class="asset-svg-fallback hidden items-center justify-center w-full h-full">${svgMarkup}</span>` +
        `</span>`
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
