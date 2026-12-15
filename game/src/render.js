// Drawing: the two panels, the markers on found differences, the HUD and the
// footer. It reads the game state and the layout, and never changes either.
import { CONFIG } from './config.js';
import { drawScene } from './scene.js';
import { offsetOf } from './layout.js';

const C = CONFIG.colors;
const EMPTY_SET = new Set();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Draw one panel: the scene inside it, clipped to its rounded frame.
function drawPanel(ctx, panel, level, foundIds, hintProp, flash, showAlterations) {
  const { s, ox, oy } = offsetOf(panel);
  ctx.save();
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.fillStyle = C.panelEdge;
  ctx.fill();
  ctx.clip();

  ctx.translate(ox, oy);
  ctx.scale(s, s);
  // the left picture is the garden as it is; the right one hides the differences
  drawScene(ctx, level.props, showAlterations ? level.alteredIds : EMPTY_SET, level.seed);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // markers over the differences found so far
  ctx.lineWidth = 3;
  for (const prop of level.differences) {
    if (!foundIds.has(prop.id)) continue;
    const x = ox + prop.x * s;
    const y = oy + prop.y * s;
    const r = prop.r * s;
    ctx.strokeStyle = C.found;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(78, 240, 165, 0.14)';
    ctx.fill();
  }
  // a hint ring, fading, on a difference not yet found
  if (hintProp && !foundIds.has(hintProp.id)) {
    const x = ox + hintProp.x * s;
    const y = oy + hintProp.y * s;
    ctx.strokeStyle = C.hint;
    ctx.globalAlpha = hintAlpha(flash);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, hintProp.r * s * 1.15, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // a missed click: a short red ring where the click landed
  if (flash && flash.kind === 'miss' && flash.panel === panel) {
    const a = flashAlpha(flash);
    ctx.save();
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
    ctx.clip();
    ctx.strokeStyle = C.miss;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3;
    const cx = ox + flash.sceneX * s;
    const cy = oy + flash.sceneY * s;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  ctx.strokeStyle = C.frameEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.stroke();
}

function flashAlpha(flash) {
  const t = Math.min(1, Math.max(0, flash.ms / 600));
  return t;
}

function hintAlpha(flash) {
  if (!flash || flash.kind !== 'hint') return 0.9;
  return Math.min(1, Math.max(0.15, flash.ms / 2500));
}

function formatMs(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// The HUD line: level, how many differences are left, time and hints.
function drawHud(ctx, layout, state) {
  const { hud } = layout;
  ctx.fillStyle = C.frame;
  ctx.fillRect(hud.x, hud.y, hud.w, hud.h);
  ctx.fillStyle = C.frameEdge;
  ctx.fillRect(hud.x, hud.y + hud.h - 1, hud.w, 1);

  const left = state.level.differences.length - state.found.size;
  text(ctx, `Level ${state.levelIndex + 1}`, 32, hud.h / 2 - 8, 20, C.ink);
  text(ctx, left === 0 ? 'all differences found' : `${left} difference${left === 1 ? '' : 's'} left`, 32, hud.h / 2 + 15, 14, left === 0 ? C.found : C.inkDim, 'left', '500');

  const marks = '●'.repeat(state.found.size) + '○'.repeat(left);
  text(ctx, marks, layout.width / 2, hud.h / 2, 15, C.found, 'center', '400');

  text(ctx, formatMs(state.elapsedMs), layout.width - 32, hud.h / 2 - 8, 20, C.ink, 'right');
  text(ctx, `hints left: ${state.hintsLeft}  (H)`, layout.width - 32, hud.h / 2 + 15, 14, C.inkDim, 'right', '500');
}

function drawFooter(ctx, layout, state) {
  const { footer } = layout;
  text(ctx, 'click a difference in either picture  ·  H hint  ·  R restart level  ·  N new level',
    layout.width / 2, footer.y + footer.h / 2, 13, C.inkDim, 'center', '400');
  if (state.toast && state.toast.ms > 0) {
    text(ctx, state.toast.text, layout.width / 2, footer.y - 24, 16, state.toast.color, 'center', '600');
  }
}

function drawTitle(ctx, layout, state) {
  ctx.fillStyle = 'rgba(11, 13, 26, 0.86)';
  ctx.fillRect(0, 0, layout.width, layout.height);
  const cx = layout.width / 2;
  const cy = layout.height / 2;
  text(ctx, 'Twilight Garden', cx, cy - 90, 52, C.ink, 'center', '700');
  text(ctx, 'Spot the difference', cx, cy - 42, 22, C.inkDim, 'center', '500');
  text(ctx, 'Click the differences between the two pictures.', cx, cy + 20, 17, C.ink, 'center', '400');
  text(ctx, 'Find them all before your mistakes add up.', cx, cy + 48, 17, C.ink, 'center', '400');
  const blink = Math.floor(state.nowMs / 500) % 2 === 0;
  if (blink) text(ctx, 'press Space or click to start', cx, cy + 120, 18, C.hint, 'center', '600');
  text(ctx, `best: ${state.bestMs ? formatMs(state.bestMs) : '--'}  ·  levels cleared: ${state.levelsCleared}`,
    cx, layout.height - 60, 14, C.inkDim, 'center', '500');
}

function drawLevelClear(ctx, layout, state) {
  ctx.fillStyle = 'rgba(11, 13, 26, 0.72)';
  ctx.fillRect(0, 0, layout.width, layout.height);
  const cx = layout.width / 2;
  const cy = layout.height / 2;
  text(ctx, 'Level clear!', cx, cy - 60, 44, C.found, 'center', '700');
  text(ctx, `time ${formatMs(state.levelMs)}  ·  ${state.misses} miss${state.misses === 1 ? '' : 'es'}`,
    cx, cy, 20, C.ink, 'center', '500');
  if (state.rankLine) text(ctx, state.rankLine, cx, cy + 40, 18, C.hint, 'center', '600');
  text(ctx, 'press Space for the next garden', cx, cy + 96, 17, C.inkDim, 'center', '500');
}

/** Draw one frame of the game. */
export function render(ctx, layout, state) {
  ctx.fillStyle = C.page;
  ctx.fillRect(0, 0, layout.width, layout.height);

  if (state.mode === 'title') {
    drawTitle(ctx, layout, state);
    return;
  }

  drawHud(ctx, layout, state);
  layout.panels.forEach((panel, index) => {
    drawPanel(ctx, panel, state.level, state.found, state.hintProp, state.flash, index === 1);
  });
  drawFooter(ctx, layout, state);

  if (state.mode === 'clear') drawLevelClear(ctx, layout, state);
}
