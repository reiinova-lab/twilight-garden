// Layout: where the two panels, the HUD and the footer sit for a given window
// size. Pure numbers, no drawing, so input and render agree on every rect.
import { CONFIG } from './config.js';

export function computeLayout(width, height) {
  const { margin, panelGap, hudHeight, footerHeight, sceneWidth, sceneHeight } = CONFIG;
  const top = hudHeight;
  const availW = width - margin * 2 - panelGap;
  const availH = height - top - footerHeight - margin;

  // The two panels sit side by side, each fitted to the scene's aspect ratio.
  let panelW = Math.floor(availW / 2);
  let panelH = Math.floor((panelW * sceneHeight) / sceneWidth);
  if (panelH > availH) {
    panelH = Math.floor(availH);
    panelW = Math.floor((panelH * sceneWidth) / sceneHeight);
  }
  panelW = Math.max(120, panelW);
  panelH = Math.max(90, panelH);

  const totalW = panelW * 2 + panelGap;
  const x0 = Math.round((width - totalW) / 2);
  const y0 = Math.round(top + (availH - panelH) / 2);

  return {
    width,
    height,
    hud: { x: 0, y: 0, w: width, h: hudHeight },
    footer: { x: 0, y: height - footerHeight, w: width, h: footerHeight },
    panels: [
      { x: x0, y: y0, w: panelW, h: panelH },
      { x: x0 + panelW + panelGap, y: y0, w: panelW, h: panelH },
    ],
    sceneWidth,
    sceneHeight,
  };
}

// Scene units to panel pixels.
export function scaleOf(panel) {
  return Math.min(panel.w / CONFIG.sceneWidth, panel.h / CONFIG.sceneHeight);
}

// The panel's centre offset so the scene is centred inside the panel.
export function offsetOf(panel) {
  const s = scaleOf(panel);
  return {
    s,
    ox: panel.x + (panel.w - CONFIG.sceneWidth * s) / 2,
    oy: panel.y + (panel.h - CONFIG.sceneHeight * s) / 2,
  };
}

// Which panel (0 or 1) holds a page point, or -1.
export function panelAt(layout, px, py) {
  for (let i = 0; i < layout.panels.length; i++) {
    const p = layout.panels[i];
    if (px >= p.x && px < p.x + p.w && py >= p.y && py < p.y + p.h) return i;
  }
  return -1;
}

// Page point to scene units inside a panel (may fall outside the scene box).
export function toScene(panel, px, py) {
  const { s, ox, oy } = offsetOf(panel);
  return { x: (px - ox) / s, y: (py - oy) / s };
}
