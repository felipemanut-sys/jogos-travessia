import { W, H, rand } from './constants.js';
import { game, canvas, ctx, initCanvas, resizeCanvas } from './state.js';
import { loadKeys, clearFrameInputs, initInputHandlers } from './input/controls.js';
import { loadRecords, loadSavedSession } from './storage/persistence.js';
import { Fighter } from './engine/fighter.js';
import { updateMatch, registerMatchUICallbacks } from './engine/match.js';
import { drawStage, drawComicFrame } from './render/stage.js';
import { drawFighter, drawProjectiles, drawEffects, drawArenaItem } from './render/fighters.js';
import { drawHUD } from './render/hud.js';
import {
  showOverlay,
  togglePause,
  updateSchemeButtons,
  updateDifficultyButtons,
  updateStageButtons,
  updateControlsFooter,
  renderKeysTable,
  renderVictoryModal,
  bindUI
} from './ui/screens.js';

let camZoom = 1;
function render() {
  if (!ctx || !canvas) return;
  ctx.save();
  ctx.scale(canvas.width / W, canvas.height / H);
  if (game.shake > 0) ctx.translate(rand(-game.shake, game.shake), rand(-game.shake, game.shake));
  const zTarget = game.superFlash ? 1.06 : game.phase === 'ko' ? 1.05 : 1;
  camZoom += (zTarget - camZoom) * (zTarget > camZoom ? 0.18 : 0.08);
  if (Math.abs(camZoom - 1) < 0.0005) camZoom = 1;
  ctx.save();
  if (camZoom !== 1) {
    ctx.translate(W / 2, H * 0.6);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-W / 2, -H * 0.6);
  }
  drawStage(ctx, game.currentStage);
  drawArenaItem(ctx);
  game.fighters.forEach((f) => drawFighter(ctx, f));
  drawProjectiles(ctx);
  drawEffects(ctx);
  ctx.restore();
  if (game.koFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${game.koFlash * 0.7})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'victory') {
    drawComicFrame(ctx);
    drawHUD(ctx);
  }
  ctx.restore();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (game.screen === 'playing') updateMatch(dt);
  render();
  clearFrameInputs();
  requestAnimationFrame(loop);
}

function init() {
  initCanvas();
  loadKeys();
  loadRecords();
  loadSavedSession();

  registerMatchUICallbacks({
    showOverlay,
    updateControlsFooter,
    renderVictory: renderVictoryModal
  });

  initInputHandlers({
    onPauseToggle: togglePause,
    onKeyRebound: () => {
      updateSchemeButtons();
      updateControlsFooter();
      renderKeysTable();
    }
  });

  bindUI();
  updateSchemeButtons();
  updateDifficultyButtons();
  updateStageButtons();
  updateControlsFooter();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  game.fighters = [new Fighter(game.p1Id, 0, false), new Fighter(game.p2Id, 1, true)];
  showOverlay('home');
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
