// MAGNETSPAN — tuning constants for the polarity bridge builder.
// Every number here is a gameplay decision, not a magic literal buried
// in the physics loop: change a value here and the whole game retunes.
export const SPAN = {
  viewWidth: 1280,
  viewHeight: 720,
  gravity: 0.42,
  airDrag: 0.995,
  substeps: 3,
  constraintPasses: 24,
  magnetReach: 150,
  magnetPull: 0.055,
  magnetPush: 0.075,
  snapRadius: 26,
  nodeRadius: 7,
  cartRadius: 10,
  waterY: 648,
  groundY: 470,
};

export const SPAN_COST = {
  woodBeam: 10,
  steelBeam: 25,
  magnetNode: 15,
  rope: 8,
  budget: 400,
};

export const SPAN_BREAK = {
  wood: 0.34,
  steel: 0.55,
  rope: 0.22,
  magnetLink: 0.45,
};

export const SPAN_LEVELS = [
  { id: 0, name: 'Mill Creek', gapLeft: 330, gapRight: 950, drop: 0, crates: 2, par: 260 },
  { id: 1, name: 'Iron Gorge', gapLeft: 260, gapRight: 1020, drop: 26, crates: 3, par: 320 },
  { id: 2, name: 'Widow Canyon', gapLeft: 190, gapRight: 1090, drop: 52, crates: 4, par: 400 },
];

export const SPAN_TOOLS = [
  { id: 'wood', label: 'WOOD BEAM', key: '1', hint: 'drag node to node' },
  { id: 'steel', label: 'STEEL BEAM', key: '2', hint: 'strong, pricey' },
  { id: 'magnetN', label: 'MAGNET N', key: '3', hint: 'red north pole' },
  { id: 'magnetS', label: 'MAGNET S', key: '4', hint: 'blue south pole' },
  { id: 'rope', label: 'ROPE', key: '5', hint: 'holds, never pushes' },
  { id: 'erase', label: 'ERASE', key: '6', hint: 'click a beam' },
];

export const SPAN_PALETTE = {
  skyTop: '#1d2f4d',
  skyBottom: '#7fb0c9',
  cliff: '#6b4a2f',
  cliffDark: '#4c3320',
  wood: '#b07a3f',
  woodDark: '#7d5527',
  steel: '#8fa3b5',
  steelDark: '#5d7183',
  north: '#e5484d',
  south: '#3e7bfa',
  rope: '#d9c27a',
  cart: '#f2a541',
  water: '#2e6f8e',
};
