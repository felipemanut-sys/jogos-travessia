/* =========================================================================
   ERA DOS REINOS — CAMADA DE ASSETS (.WEBP POR CIVILIZAÇÃO + FALLBACK SVG)
   =========================================================================
   Conecta todas as 60 artes .webp oficiais em `./assets/` (capa, 3 brasões,
   3 maravilhas 16:9, 14 artes de interface/pergaminho/névoa/HUD/medalhão, 15
   terrenos exclusivos por civilização incluindo rio-simples, e 24 sprites de
   construções por civilização), sempre com fallback imediato para o SVG
   inline via `onerror` caso qualquer imagem falhe ao carregar.
   ========================================================================= */

(function (global) {
  'use strict';

  const CIV_PREFIX = {
    franks: 'franco',
    abbasids: 'abassida',
    byzantines: 'bizantino'
  };

  const BUILDING_SLUG = {
    farm: 'fazenda',
    lumber: 'serraria',
    quarry: 'pedreira',
    market: 'mercado',
    scholar: 'biblioteca',
    defense: 'muralha',
    capital: 'capital',
    wonder: 'maravilha'
  };

  const TERRAIN_SLUG = {
    plains: 'planicie',
    forest: 'floresta',
    mountain: 'montanha',
    river: 'rio',
    'river-simple': 'rio-simples'
  };

  const manifest = {
    // Capa oficial
    cover: './assets/capa-era-dos-reinos.webp',
    // Molduras, textura medieval e tema pergaminho/hexagonal/HUD modular
    'ui-corner-ornament': './assets/ornamento-canto.webp',
    'ui-medieval-frame': './assets/moldura-medieval.webp',
    'ui-table-texture': './assets/textura-mesa.webp',
    'ui-map-parchment': './assets/fundo-pergaminho-mapa.webp',
    'ui-counselor-parchment': './assets/pergaminho-conselheiro.webp',
    'ui-scroll-top': './assets/pergaminho-topo.webp',
    'ui-scroll-mid': './assets/pergaminho-meio.webp',
    'ui-scroll-bot': './assets/pergaminho-base.webp',
    'ui-wax-seal': './assets/selo-cera-vermelho.webp',
    'ui-turn-medallion': './assets/medalhao-turno.webp',
    'ui-fog-hex-sepia': './assets/nevoa-hex-sepia.webp',
    'ui-hud-wood-bar': './assets/hud-barra-madeira.webp',
    'ui-hud-wood-strip': './assets/hud-faixa-madeira.webp',
    'ui-hud-bronze-plaque': './assets/hud-placa-bronze.webp',
    // Brasões das 3 civilizações
    'emblem-franks': './assets/brasao-franco.webp',
    'emblem-abbasids': './assets/brasao-abassida.webp',
    'emblem-byzantines': './assets/brasao-bizantino.webp',
    // Maravilhas 16:9 das 3 civilizações
    'wonder-franks': './assets/maravilha-catedral.webp',
    'wonder-abbasids': './assets/maravilha-casa-sabedoria.webp',
    'wonder-byzantines': './assets/maravilha-santa-sofia.webp',
    // Terrenos do Reino Franco (arquivos base)
    'terrain-franks-plains': './assets/terreno-planicie.webp',
    'terrain-franks-forest': './assets/terreno-floresta.webp',
    'terrain-franks-mountain': './assets/terreno-montanha.webp',
    'terrain-franks-river': './assets/terreno-rio.webp',
    'terrain-franks-river-simple': './assets/terreno-rio-simples.webp',
    // Aliases de retrocompatibilidade
    'terrain-plains': './assets/terreno-planicie.webp',
    'terrain-forest': './assets/terreno-floresta.webp',
    'terrain-mountain': './assets/terreno-montanha.webp',
    'terrain-river': './assets/terreno-rio.webp',
    'terrain-river-simple': './assets/terreno-rio-simples.webp',
    // Terrenos do Califado Abássida
    'terrain-abbasids-plains': './assets/terreno-abassida-planicie.webp',
    'terrain-abbasids-forest': './assets/terreno-abassida-floresta.webp',
    'terrain-abbasids-mountain': './assets/terreno-abassida-montanha.webp',
    'terrain-abbasids-river': './assets/terreno-abassida-rio.webp',
    'terrain-abbasids-river-simple': './assets/terreno-abassida-rio-simples.webp',
    // Terrenos do Império Bizantino
    'terrain-byzantines-plains': './assets/terreno-bizantino-planicie.webp',
    'terrain-byzantines-forest': './assets/terreno-bizantino-floresta.webp',
    'terrain-byzantines-mountain': './assets/terreno-bizantino-montanha.webp',
    'terrain-byzantines-river': './assets/terreno-bizantino-rio.webp',
    'terrain-byzantines-river-simple': './assets/terreno-bizantino-rio-simples.webp'
  };

  // Registra os 24 sprites de construções (8 estruturas x 3 civilizações)
  Object.keys(CIV_PREFIX).forEach((civId) => {
    const prefix = CIV_PREFIX[civId];
    Object.keys(BUILDING_SLUG).forEach((buildingId) => {
      const slug = BUILDING_SLUG[buildingId];
      manifest[`sprite-${civId}-${buildingId}`] = `./assets/sprite-${prefix}-${slug}.webp`;
    });
  });

  const EraAssets = {
    USE_WEBP_ASSETS: true,
    WEBP_MANIFEST: manifest,
    _failedKeys: new Set(),

    getTerrainPath(civId, terrainKey) {
      const civ = CIV_PREFIX[civId] ? civId : 'franks';
      const key = `terrain-${civ}-${terrainKey}`;
      return this.WEBP_MANIFEST[key] || this.WEBP_MANIFEST[`terrain-${terrainKey}`] || null;
    },

    getBuildingSpritePath(civId, buildingId) {
      const civ = CIV_PREFIX[civId] ? civId : 'franks';
      const key = `sprite-${civ}-${buildingId}`;
      return this.WEBP_MANIFEST[key] || null;
    },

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

    renderTerrainBg(civId, terrainKey, svgMarkup, flipX) {
      const civ = CIV_PREFIX[civId] ? civId : 'franks';
      const key = `terrain-${civ}-${terrainKey}`;
      const wrapClass = flipX ? 'tile-terrain-wrap terrain-flip-x' : 'tile-terrain-wrap';
      const slug = TERRAIN_SLUG[terrainKey] || terrainKey;
      return this.renderWithFallback(key, svgMarkup, 'tile-terrain-bg', slug, {
        loading: 'eager',
        wrapClass
      });
    },

    renderBuildingSprite(civId, buildingId, svgMarkup, imgClass, altText, lazy) {
      const civ = CIV_PREFIX[civId] ? civId : 'franks';
      const key = `sprite-${civ}-${buildingId}`;
      const wrapClass = lazy
        ? 'asset-webp-wrap inline-flex items-center justify-center w-full h-full'
        : 'asset-webp-wrap tile-sprite-wrap';
      return this.renderWithFallback(
        key,
        svgMarkup,
        imgClass || 'tile-sprite-img',
        altText || buildingId,
        { loading: lazy ? 'lazy' : 'eager', wrapClass }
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
