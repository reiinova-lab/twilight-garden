// The garden scene and its differences: every prop draws itself in the scene's
// unit space (CONFIG.sceneWidth by CONFIG.sceneHeight), in one of two states,
// as it is (altered = false) or with the level's difference (altered = true).
// A difference is one prop: its state flips, and it is hit at (x, y) within r.
import { CONFIG } from './config.js';
import { between, makeRandom } from './random.js';

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// ---- props: each draws itself, altered or not, and names its hit area ----

const PROP_POOL = [
  {
    id: 'moon',
    x: 150, y: 108, r: 60,
    draw(ctx, altered) {
      if (!altered) {
        circle(ctx, 150, 108, 44, '#f4ecc8');           // crescent: a disc...
        circle(ctx, 172, 94, 38, '#232a54');             // ...eaten by the sky
      } else {
        circle(ctx, 150, 108, 44, '#f4ecc8');            // full moon
        circle(ctx, 162, 120, 9, '#e6dcb0');
        circle(ctx, 134, 96, 6, '#e6dcb0');
      }
    },
  },
  {
    id: 'bird',
    x: 520, y: 150, r: 46,
    draw(ctx, altered) {
      if (!altered) return;
      ctx.strokeStyle = '#cfd6ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(496, 152); ctx.quadraticCurveTo(508, 138, 520, 152);
      ctx.quadraticCurveTo(532, 138, 544, 152);
      ctx.stroke();
    },
  },
  {
    id: 'lantern',
    x: 900, y: 230, r: 52,
    draw(ctx, altered) {
      const glow = altered ? 'rgba(120, 240, 220, 0.55)' : 'rgba(255, 208, 120, 0.55)';
      const lamp = altered ? '#7ef0dc' : '#ffd078';
      ctx.strokeStyle = '#5a4a3a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(900, 180); ctx.lineTo(900, 208); ctx.stroke();
      circle(ctx, 900, 230, 40, glow);
      ctx.fillStyle = '#3d3350';
      ctx.fillRect(884, 206, 32, 44);
      ctx.fillStyle = lamp;
      ctx.fillRect(890, 214, 20, 28);
    },
  },
  {
    id: 'flowers',
    x: 430, y: 620, r: 62,
    draw(ctx, altered) {
      const count = altered ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const x = 386 + i * 30;
        const h = 40 + (i % 2) * 10;
        ctx.strokeStyle = '#3f7a4d';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, 646); ctx.lineTo(x, 646 - h); ctx.stroke();
        const petal = i === 3 && altered ? '#ff8fb1' : (i % 2 === 0 ? '#ffb3c7' : '#ffd166');
        circle(ctx, x, 646 - h - 4, 8, petal);
        circle(ctx, x, 646 - h - 4, 3, '#fff3c4');
      }
    },
  },
  {
    id: 'pond',
    x: 720, y: 656, r: 70,
    draw(ctx, altered) {
      ellipse(ctx, 720, 656, 92, 34, '#2f5f86');
      ellipse(ctx, 720, 650, 80, 24, '#3d7fae');
      if (altered) {
        // a duck floating on the pond
        ellipse(ctx, 700, 642, 18, 11, '#ffe9a8');
        circle(ctx, 716, 630, 8, '#ffe9a8');
        circle(ctx, 720, 628, 2, '#333');
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath(); ctx.moveTo(724, 630); ctx.lineTo(734, 633); ctx.lineTo(724, 636); ctx.fill();
      }
    },
  },
  {
    id: 'fence',
    x: 170, y: 540, r: 62,
    draw(ctx, altered) {
      const pickets = altered ? 4 : 5;
      ctx.fillStyle = '#c9b79b';
      for (let i = 0; i < pickets; i++) {
        ctx.fillRect(80 + i * 34, 500, 16, 56);
      }
      ctx.fillRect(64, 514, 176, 10);
      ctx.fillRect(64, 540, 176, 10);
    },
  },
  {
    id: 'mushrooms',
    x: 250, y: 700, r: 46,
    draw(ctx, altered) {
      const cap = altered ? '#6fa8ff' : '#ff6b6b';
      for (const [x, s] of [[236, 1], [262, 0.7]]) {
        ctx.fillStyle = '#f2e6cf';
        ctx.fillRect(x - 3 * s, 694, 6 * s, 12 * s);
        ellipse(ctx, x, 694, 13 * s, 9 * s, cap);
        circle(ctx, x - 4 * s, 692, 2 * s, '#fff');
      }
    },
  },
  {
    id: 'cat',
    x: 560, y: 690, r: 52,
    draw(ctx, altered) {
      ellipse(ctx, 560, 700, 22, 14, '#2b2440');
      circle(ctx, 582, 686, 11, '#2b2440');
      ctx.fillStyle = '#2b2440';
      ctx.beginPath(); ctx.moveTo(576, 678); ctx.lineTo(579, 670); ctx.lineTo(583, 678); ctx.fill();
      ctx.beginPath(); ctx.moveTo(586, 678); ctx.lineTo(589, 670); ctx.lineTo(593, 678); ctx.fill();
      circle(ctx, 584, 686, 1.6, '#ffd166');
      circle(ctx, 590, 686, 1.6, '#ffd166');
      ctx.strokeStyle = '#2b2440';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(538, 700);
      if (altered) ctx.quadraticCurveTo(516, 690, 512, 664);   // tail up
      else ctx.quadraticCurveTo(516, 712, 514, 722);            // tail down
      ctx.stroke();
    },
  },
  {
    id: 'tree',
    x: 860, y: 470, r: 80,
    draw(ctx, altered) {
      ctx.fillStyle = '#5a4030';
      ctx.beginPath();
      ctx.moveTo(846, 560); ctx.lineTo(874, 560); ctx.lineTo(866, 456); ctx.lineTo(854, 456);
      ctx.closePath(); ctx.fill();
      circle(ctx, 860, 430, 58, '#2f6b4a');
      circle(ctx, 818, 452, 40, '#2a5f42');
      circle(ctx, 902, 452, 40, '#2a5f42');
      const apples = altered ? 3 : 2;
      for (let i = 0; i < apples; i++) circle(ctx, 836 + i * 24, 420 + (i % 2) * 22, 7, '#ff5d73');
    },
  },
  {
    id: 'star',
    x: 320, y: 80, r: 36,
    draw(ctx, altered) {
      if (!altered) return;
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? 12 : 5;
        const x = 320 + Math.cos(a) * rad;
        const y = 80 + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    },
  },
  {
    id: 'lamp-post',
    x: 60, y: 620, r: 44,
    draw(ctx, altered) {
      ctx.fillStyle = '#4a4160';
      ctx.fillRect(56, 560, 8, 120);
      circle(ctx, 60, 552, 12, altered ? '#9df0ff' : '#ffe08a');
    },
  },
  {
    id: 'rock',
    x: 480, y: 710, r: 42,
    draw(ctx, altered) {
      ellipse(ctx, 470, 712, 26, 15, altered ? '#8a7f9e' : '#6d6480');
      ellipse(ctx, 500, 716, 14, 9, altered ? '#6d6480' : '#8a7f9e');
    },
  },
];

// The sky's stars: fixed by seed so every frame and screenshot is identical.
function drawSky(ctx, random) {
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.sceneHeight);
  sky.addColorStop(0, '#141a3d');
  sky.addColorStop(0.55, '#2c2a5c');
  sky.addColorStop(1, '#4a3a63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.sceneWidth, CONFIG.sceneHeight);
  for (let i = 0; i < 70; i++) {
    const x = random() * CONFIG.sceneWidth;
    const y = random() * 430;
    const r = between(random, 0.7, 2.2);
    ctx.globalAlpha = between(random, 0.35, 0.95);
    circle(ctx, x, y, r, '#dfe6ff');
  }
  ctx.globalAlpha = 1;
}

// The ground: hills behind the horizon, then the lawn in front.
function drawGround(ctx) {
  ctx.fillStyle = '#1d3a35';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(280, 470, 520, 552);
  ctx.quadraticCurveTo(760, 620, 1000, 520);
  ctx.lineTo(1000, 750); ctx.lineTo(0, 750);
  ctx.closePath(); ctx.fill();

  const lawn = ctx.createLinearGradient(0, 540, 0, 750);
  lawn.addColorStop(0, '#24473c');
  lawn.addColorStop(1, '#162e28');
  ctx.fillStyle = lawn;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(500, 545, 1000, 610);
  ctx.lineTo(1000, 750); ctx.lineTo(0, 750);
  ctx.closePath(); ctx.fill();

  // a path curving to the pond
  ctx.fillStyle = '#3a3550';
  ctx.beginPath();
  ctx.moveTo(300, 750);
  ctx.quadraticCurveTo(520, 690, 640, 664);
  ctx.quadraticCurveTo(520, 718, 380, 750);
  ctx.closePath(); ctx.fill();
}

/**
 * Draw the whole garden. `differences` is the list of prop ids whose state is
 * altered in this level; `props` is the level's prop list (in draw order).
 */
export function drawScene(ctx, props, alteredIds, seed) {
  const random = makeRandom(seed);
  drawSky(ctx, random);
  drawGround(ctx);
  for (const prop of props) {
    ctx.save();
    prop.draw(ctx, alteredIds.has(prop.id));
    ctx.restore();
  }
}

/**
 * Build one level from a seed: pick `count` differences out of the pool (a
 * fixed few, so a level always has the same look) and return the props in
 * draw order with the altered ids.
 */
export function makeLevel(seed, count = 6) {
  const random = makeRandom(seed);
  const pool = PROP_POOL.slice();
  // shuffle, then take `count` as differences
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const differences = pool.slice(0, count);
  return {
    seed,
    props: PROP_POOL,
    differences,
    alteredIds: new Set(differences.map((d) => d.id)),
  };
}
