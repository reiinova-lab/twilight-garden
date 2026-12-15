// The game's rules and loop: a level's differences, the clicks that find or
// miss them, hints, the clock, and the flow from title to clear to next level.
// render.js draws the state this file keeps; input.js only sends intents.
import { CONFIG } from './config.js';
import { attachInput } from './input.js';
import { computeLayout, panelAt, toScene } from './layout.js';
import { makeLevel } from './scene.js';
import { render } from './render.js';

const canvas = document.getElementById('stage');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const BEST_KEY = 'twilight-garden-best';

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeBest(ms) {
  try {
    localStorage.setItem(BEST_KEY, String(ms));
  } catch {
    // private mode: the best time simply does not stick
  }
}

function makeState(seed) {
  return {
    mode: 'title',              // title | play | clear
    levelIndex: 0,
    level: makeLevel(seed),
    found: new Set(),
    misses: 0,
    hintsLeft: CONFIG.hintsPerLevel,
    elapsedMs: 0,
    levelMs: 0,
    nowMs: 0,
    hintProp: null,
    flash: null,                // { kind: 'miss' | 'hint', ms, panel, sceneX, sceneY }
    toast: null,                // { text, color, ms }
    bestMs: readBest(),
    levelsCleared: 0,
    rankLine: '',
  };
}

function seedFromUrl(fallback) {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const n = Number(raw);
  return raw !== null && Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

const state = makeState(seedFromUrl(1 + Math.floor(Math.random() * 1_000_000)));
let layout = computeLayout(canvas.width, canvas.height);
let lastFrame = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layout = computeLayout(w, h);
}

function say(message) {
  statusLine.textContent = message;
}

function startLevel(seed) {
  state.level = makeLevel(seed);
  state.found = new Set();
  state.misses = 0;
  state.hintsLeft = CONFIG.hintsPerLevel;
  state.levelMs = 0;
  state.hintProp = null;
  state.flash = null;
  state.mode = 'play';
  say(`Level ${state.levelIndex + 1}: find ${state.level.differences.length} differences.`);
}

function click(px, py) {
  if (state.mode === 'title') {
    startLevel(seedFromUrl(1 + Math.floor(Math.random() * 1_000_000)));
    return;
  }
  if (state.mode === 'clear') {
    state.levelIndex += 1;
    startLevel(seedFromUrl(1 + Math.floor(Math.random() * 1_000_000)));
    return;
  }
  const panelIndex = panelAt(layout, px, py);
  if (panelIndex === -1) return;
  const panel = layout.panels[panelIndex];
  const point = toScene(panel, px, py);

  let nearest = null;
  let nearestDist = Infinity;
  for (const prop of state.level.differences) {
    if (state.found.has(prop.id)) continue;
    const d = Math.hypot(prop.x - point.x, prop.y - point.y);
    if (d <= prop.r + CONFIG.clickSlack && d < nearestDist) {
      nearest = prop;
      nearestDist = d;
    }
  }

  if (nearest) {
    state.found.add(nearest.id);
    state.flash = { kind: 'found', ms: 600, panel, sceneX: nearest.x, sceneY: nearest.y };
    say(`Found one. ${state.level.differences.length - state.found.size} left.`);
    if (state.found.size === state.level.differences.length) clearLevel();
  } else {
    state.misses += 1;
    state.flash = { kind: 'miss', ms: 600, panel, sceneX: point.x, sceneY: point.y };
    state.toast = { text: 'not a difference', color: CONFIG.colors.miss, ms: 900 };
    say('That is not a difference.');
  }
}

function clearLevel() {
  state.mode = 'clear';
  state.levelsCleared += 1;
  const bonus = Math.max(0, 30_000 - state.levelMs) / 1000;
  const rank = Math.max(1, Math.round(100 - bonus * 2 - state.misses * 5));
  state.rankLine = `score ${Math.max(0, Math.round(bonus * 10 - state.misses * 5))}  ·  rank ~${rank} of 100`;
  if (!state.bestMs || state.levelMs < state.bestMs) {
    state.bestMs = Math.round(state.levelMs);
    writeBest(state.bestMs);
  }
  say('Level clear! Press Space for the next garden.');
}

function hint() {
  if (state.mode !== 'play' || state.hintsLeft <= 0) return;
  const left = state.level.differences.filter((p) => !state.found.has(p.id));
  if (left.length === 0) return;
  state.hintsLeft -= 1;
  state.levelMs += CONFIG.hintPenaltyMs;
  state.hintProp = left[Math.floor(Math.random() * left.length)];
  state.flash = { kind: 'hint', ms: 2500 };
  state.toast = { text: `hint: +${CONFIG.hintPenaltyMs / 1000}s`, color: CONFIG.colors.hint, ms: 1400 };
  say(`Hint: look near ${state.hintProp.id.replace('-', ' ')}. ${state.hintsLeft} hints left.`);
}

attachInput(canvas, {
  click,
  confirm() {
    click(-1, -1);   // title/clear advance on Space; during play Space does nothing
  },
  hint,
  restart() {
    if (state.mode === 'play') startLevel(state.level.seed);
  },
  next() {
    if (state.mode !== 'title') {
      state.levelIndex += 1;
      startLevel(seedFromUrl(1 + Math.floor(Math.random() * 1_000_000)));
    }
  },
});

function frame(now) {
  const dt = lastFrame ? Math.min(64, now - lastFrame) : 0;
  lastFrame = now;
  state.nowMs = now;

  if (state.mode === 'play') {
    state.levelMs += dt;
    state.elapsedMs += dt;
  }
  if (state.flash) {
    state.flash.ms -= dt;
    if (state.flash.ms <= 0) state.flash = null;
  }
  if (state.toast) {
    state.toast.ms -= dt;
    if (state.toast.ms <= 0) state.toast = null;
  }

  render(ctx, layout, state);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
