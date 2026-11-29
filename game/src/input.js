// MAGNETSPAN — mouse, keyboard and the build toolbar.
// Click-drag places a beam between two joints (or an anchor); magnet
// tools drop a single pole node; erase removes the nearest strut. The
// toolbar is drawn on the canvas itself, so the screenshots show it.
import { SPAN, SPAN_TOOLS, SPAN_COST } from './config.js';
import { makeSpanPoint, spanAddPoint, spanAddStrut, spanRemoveStrut, spanPruneLonelyPoints } from './physics.js';

export function makeSpanToolbar() {
  return {
    x: 16, y: 12, w: 1248, h: 64,
    buttons: [],
    tool: 'wood',
    spent: 0,
    message: 'Drag from a joint or anchor to place a beam.',
  };
}

export function spanToolbarLayout(toolbar) {
  toolbar.buttons = SPAN_TOOLS.map((t, i) => ({
    ...t,
    x: 24 + i * 128,
    y: 20,
    w: 118,
    h: 40,
  }));
  return toolbar;
}

export function spanToolCost(tool) {
  if (tool === 'steel') return SPAN_COST.steelBeam;
  if (tool === 'rope') return SPAN_COST.rope;
  if (tool === 'magnetN' || tool === 'magnetS') return SPAN_COST.magnetNode;
  if (tool === 'erase') return 0;
  return SPAN_COST.woodBeam;
}

export function makeSpanPointer() {
  return {
    x: 0, y: 0, down: false,
    dragFrom: null,
    dragTo: null,
    hoverJoint: null,
    placing: false,
  };
}

export function spanNearestJoint(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist || SPAN.snapRadius;
  for (const p of world.points) {
    if (p.dead || p.kind === 'cart' || p.kind === 'crate') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

export function spanNearestStrut(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist || 18;
  for (const s of world.struts) {
    if (s.broken) continue;
    const ax = s.a.x, ay = s.a.y, bx = s.b.x, by = s.b.y;
    const abx = bx - ax, aby = by - ay;
    const len2 = abx * abx + aby * aby || 0.0001;
    let t = ((x - ax) * abx + (y - ay) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (ax + abx * t), y - (ay + aby * t));
    if (d < bestDist) { bestDist = d; best = s; }
  }
  return best;
}

export function spanToolbarHit(toolbar, x, y) {
  return toolbar.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}

export function spanActionHit(x, y) {
  const actions = [
    { id: 'launch', label: 'LAUNCH CART', x: 836, y: 20, w: 130, h: 40 },
    { id: 'load', label: 'TEST LOAD', x: 972, y: 20, w: 118, h: 40 },
    { id: 'clear', label: 'CLEAR', x: 1096, y: 20, w: 76, h: 40 },
    { id: 'level', label: 'LEVEL', x: 1178, y: 20, w: 76, h: 40 },
  ];
  return actions.find((a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) || null;
}

export function spanPointerDown(game, x, y) {
  const { toolbar, pointer, world } = game;
  const toolBtn = spanToolbarHit(toolbar, x, y);
  if (toolBtn) {
    toolbar.tool = toolBtn.id;
    toolbar.message = `Tool: ${toolBtn.label} — ${toolBtn.hint}.`;
    return;
  }
  const action = spanActionHit(x, y);
  if (action) {
    game.onAction(action.id);
    return;
  }
  if (y < 88) return;
  pointer.down = true;
  pointer.x = x;
  pointer.y = y;
  const tool = toolbar.tool;
  if (tool === 'erase') {
    const s = spanNearestStrut(world, x, y, 20);
    if (s) {
      spanRemoveStrut(world, s);
      spanPruneLonelyPoints(world);
      toolbar.message = 'Beam removed. The bridge remembers every cut.';
    }
    return;
  }
  if (tool === 'magnetN' || tool === 'magnetS') {
    if (toolbar.spent + SPAN_COST.magnetNode > SPAN_COST.budget) {
      toolbar.message = 'Out of budget — erase something first.';
      return;
    }
    const pole = tool === 'magnetN' ? 'N' : 'S';
    const node = spanAddPoint(world, makeSpanPoint(x, y, { pole, kind: 'magnet' }));
    const near = spanNearestJoint(world, x, y, 60);
    if (near && near !== node) spanAddStrut(world, node, near, 'rope');
    toolbar.spent += SPAN_COST.magnetNode;
    toolbar.message = pole === 'N'
      ? 'North magnet placed — red repels red, pulls blue.'
      : 'South magnet placed — blue repels blue, pulls red.';
    return;
  }
  const joint = spanNearestJoint(world, x, y, SPAN.snapRadius);
  pointer.dragFrom = joint || spanAddPoint(world, makeSpanPoint(x, y, { kind: 'joint' }));
  pointer.dragTo = { x, y };
  pointer.placing = true;
}

export function spanPointerMove(game, x, y) {
  const { pointer, world } = game;
  pointer.x = x;
  pointer.y = y;
  pointer.hoverJoint = spanNearestJoint(world, x, y, SPAN.snapRadius);
  if (pointer.placing && pointer.dragFrom) {
    pointer.dragTo = { x, y };
  }
}

export function spanPointerUp(game, x, y) {
  const { toolbar, pointer, world } = game;
  pointer.down = false;
  if (!pointer.placing || !pointer.dragFrom) { pointer.placing = false; return; }
  const from = pointer.dragFrom;
  const to = spanNearestJoint(world, x, y, SPAN.snapRadius);
  const end = to || spanAddPoint(world, makeSpanPoint(x, y, { kind: 'joint' }));
  const material = toolbar.tool === 'steel' ? 'steel' : toolbar.tool === 'rope' ? 'rope' : 'wood';
  const cost = spanToolCost(toolbar.tool);
  let placed = null;
  if (toolbar.spent + cost <= SPAN_COST.budget) {
    placed = spanAddStrut(world, from, end, material);
  }
  if (placed) {
    toolbar.spent += cost;
    toolbar.message = `${material.toUpperCase()} beam placed — ${SPAN_COST.budget - toolbar.spent} budget left.`;
  } else {
    toolbar.message = toolbar.spent + cost > SPAN_COST.budget
      ? 'Out of budget — erase something first.'
      : 'Too short or too long — try a span of 8 to 320 px.';
    if (!to) spanPruneLonelyPoints(world);
  }
  pointer.placing = false;
  pointer.dragFrom = null;
  pointer.dragTo = null;
}

export function spanKeyDown(game, key) {
  const { toolbar } = game;
  const found = SPAN_TOOLS.find((t) => t.key === key);
  if (found) {
    toolbar.tool = found.id;
    toolbar.message = `Tool: ${found.label} — ${found.hint}.`;
    return;
  }
  const lower = key.toLowerCase();
  if (lower === ' ' || lower === 'enter') game.onAction('launch');
  if (lower === 'l') game.onAction('load');
  if (lower === 'r') game.onAction('reset');
  if (lower === 'c') game.onAction('clear');
  if (lower === 'n') game.onAction('level');
}
