// Tunable constants shared by every module: the scene's own coordinate
// space, the layout rhythm and the colours of the frame around the panels.
export const CONFIG = {
  // Every scene is drawn in this fixed unit space and fitted into its panel,
  // so props are placed by hand in round numbers and never distort.
  sceneWidth: 1000,
  sceneHeight: 750,

  margin: 26,
  panelGap: 22,
  hudHeight: 74,
  footerHeight: 30,

  // Hit radius a difference gives a click that lands near it, in scene units.
  clickSlack: 10,

  hintPenaltyMs: 10_000,
  hintsPerLevel: 3,

  colors: {
    page: '#0b0d1a',
    frame: '#12162b',
    frameEdge: '#2a3157',
    ink: '#e8ecff',
    inkDim: '#98a1c9',
    found: '#4ef0a5',
    miss: '#ff5d73',
    hint: '#ffd166',
    panelEdge: '#1d2340',
  },
};
