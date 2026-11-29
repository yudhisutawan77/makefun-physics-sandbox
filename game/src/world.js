// MAGNETSPAN — the gorge, the cart, the crates and the preset bridges.
// The world owns the level geometry (cliffs, anchors, river), the cart
// the player launches, and the deterministic demo bridge that the
// screenshot scenes and the "Load test" button both build from.
import { SPAN, SPAN_LEVELS } from './config.js';
import { makeSpanPoint, spanAddPoint, spanAddStrut } from './physics.js';
import { makeSeededRandom, seededRange } from './random.js';

export function makeSpanLevel(index) {
  const def = SPAN_LEVELS[index % SPAN_LEVELS.length];
  const groundY = SPAN.groundY + def.drop;
  const anchors = [];
  for (let i = 0; i < 3; i++) {
    anchors.push({ x: def.gapLeft - 6, y: groundY - 14 - i * 46 });
    anchors.push({ x: def.gapRight + 6, y: groundY - 14 - i * 46 });
  }
  return { ...def, groundY, anchors };
}

export function buildCliffAnchors(world, level) {
  const made = [];
  for (const a of level.anchors) {
    made.push(spanAddPoint(world, makeSpanPoint(a.x, a.y, { pinned: true, anchor: true })));
  }
  return made;
}

export function makeSpanCart(world, level) {
  const gy = level.groundY;
  const sx = level.gapLeft - 110;
  const body = [
    spanAddPoint(world, makeSpanPoint(sx - 26, gy - 34, { kind: 'cart', radius: SPAN.cartRadius })),
    spanAddPoint(world, makeSpanPoint(sx + 26, gy - 34, { kind: 'cart', radius: SPAN.cartRadius })),
    spanAddPoint(world, makeSpanPoint(sx - 26, gy - 66, { kind: 'cart', radius: SPAN.cartRadius })),
    spanAddPoint(world, makeSpanPoint(sx + 26, gy - 66, { kind: 'cart', radius: SPAN.cartRadius })),
  ];
  const wheels = [
    spanAddPoint(world, makeSpanPoint(sx - 18, gy - 12, { kind: 'cart', radius: 11 })),
    spanAddPoint(world, makeSpanPoint(sx + 18, gy - 12, { kind: 'cart', radius: 11 })),
  ];
  const parts = body.concat(wheels);
  const chassis = [
    spanAddStrut(world, body[0], body[1], 'steel'),
    spanAddStrut(world, body[2], body[3], 'steel'),
    spanAddStrut(world, body[0], body[2], 'steel'),
    spanAddStrut(world, body[1], body[3], 'steel'),
    spanAddStrut(world, body[0], body[3], 'steel'),
    spanAddStrut(world, body[1], body[2], 'steel'),
    spanAddStrut(world, body[0], wheels[0], 'steel'),
    spanAddStrut(world, body[1], wheels[1], 'steel'),
    spanAddStrut(world, wheels[0], wheels[1], 'steel'),
  ];
  // A cart chassis is a vehicle, not a bridge: it never snaps from
  // bumps. Only the player's bridge is allowed to break.
  for (const s of chassis) if (s) s.maxStrain = 2.5;
  return { parts, body, wheels, launched: false, arrived: false, lost: false, startX: sx };
}

export function makeSpanCrates(world, cart, level, rng) {
  const crates = [];
  for (let i = 0; i < level.crates; i++) {
    const cx = cart.startX - 14 + i * 24;
    const cy = level.groundY - 80 - (i >= 2 ? 22 : 0);
    const c = spanAddPoint(world, makeSpanPoint(cx, cy, { kind: 'crate', radius: 11 }));
    crates.push(c);
    const tieA = spanAddStrut(world, c, cart.body[2], 'rope');
    const tieB = spanAddStrut(world, c, cart.body[3], 'rope');
    // Crate ties are straps, not player rope: they hold through the
    // bumps of a crossing and only give way in a real collapse.
    if (tieA) tieA.maxStrain = 0.6;
    if (tieB) tieB.maxStrain = 0.6;
  }
  return crates;
}

export function spanCartDrive(cart, speed) {
  const maxSpeed = 2.4;
  return function drive(world) {
    if (!cart.launched || cart.arrived || cart.lost) return;
    for (const w of cart.wheels) {
      if (w.pinned || w.dead) continue;
      const vx = w.x - w.px;
      if (vx < maxSpeed) w.ax += speed;
    }
    for (const b of cart.body) {
      if (b.pinned || b.dead) continue;
      const vx = b.x - b.px;
      if (vx < maxSpeed) b.ax += speed * 0.35;
    }
  };
}

export function spanCartStatus(cart, level) {
  const front = Math.max(...cart.parts.map((p) => p.x));
  const top = Math.min(...cart.parts.map((p) => p.y));
  if (front > level.gapRight + 40 && top < level.groundY) {
    cart.arrived = true;
  }
  const sunk = cart.parts.every((p) => p.y > SPAN.waterY + 30);
  const scattered = cart.parts.every((p) => p.dead || p.y > SPAN.waterY);
  if ((sunk || scattered) && !cart.arrived) cart.lost = true;
  return { front, arrived: cart.arrived, lost: cart.lost };
}

export function spanScoreRun(cart, crates, level, world) {
  const delivered = crates.filter((c) => !c.dead && c.x > level.gapRight + 20 && c.y < level.groundY).length;
  const cartHome = cart.arrived ? 1 : 0;
  const cost = world.struts.filter((s) => !s.broken).length;
  const score = delivered * 100 + cartHome * 150 + Math.max(0, level.par - cost * 2);
  return { delivered, total: level.crates, cartHome, cost, score };
}

// A sturdy demo bridge: a Warren truss of wood with steel chords and
// magnet pairs at the midspan that pull the deck together. Built with
// the same calls the player uses, so the screenshots show a real
// player-built structure, not a baked image.
export function buildDemoBridge(world, level, rng) {
  const gy = level.groundY;
  const left = level.gapLeft;
  const right = level.gapRight;
  const spanLen = right - left;
  const bays = 6;
  const deck = [];
  const under = [];
  for (let i = 0; i <= bays; i++) {
    const x = left + (spanLen * i) / bays;
    const sag = Math.sin((i / bays) * Math.PI) * 16;
    deck.push(spanAddPoint(world, makeSpanPoint(x, gy - 6 + sag, { kind: 'joint' })));
    under.push(spanAddPoint(world, makeSpanPoint(x, gy + 66 - sag * 0.4, { kind: 'joint' })));
  }
  const anchors = world.points.filter((p) => p.anchor);
  // The deck ends are bolted straight to the cliff face (pinned
  // nodes), not hung from a strut: a strut from an anchor to the deck
  // end would stand across the cart's path like a post, and a short
  // one stretches and snaps under the deck's own weight. The anchor
  // bolts stay as points the player can build from.
  deck[0].pinned = true;
  deck[bays].pinned = true;
  for (let i = 0; i < bays; i++) {
    spanAddStrut(world, deck[i], deck[i + 1], 'wood');
    spanAddStrut(world, under[i], under[i + 1], 'wood');
    if (i > 0) spanAddStrut(world, deck[i], under[i], 'wood');
    spanAddStrut(world, deck[i + 1], under[i], 'steel');
    spanAddStrut(world, deck[i], under[i + 1], 'steel');
  }
  const mid = Math.floor(bays / 2);
  const north = spanAddPoint(world, makeSpanPoint(deck[mid].x - 30, deck[mid].y + 34, { pole: 'N', kind: 'magnet' }));
  const south = spanAddPoint(world, makeSpanPoint(deck[mid].x + 30, deck[mid].y + 34, { pole: 'S', kind: 'magnet' }));
  spanAddStrut(world, north, deck[mid], 'wood');
  spanAddStrut(world, south, deck[mid], 'wood');
  spanAddStrut(world, north, under[mid], 'rope');
  spanAddStrut(world, south, under[mid], 'rope');
  return { deck, top: under, north, south };
}

export function dropLoadTest(world, level, rng) {
  const midX = (level.gapLeft + level.gapRight) / 2;
  const load = spanAddPoint(world, makeSpanPoint(midX + seededRange(rng, -20, 20), level.groundY - 260, { kind: 'crate', radius: 16 }));
  load.py = load.y - 6;
  return load;
}

export function makeDemoRandom() {
  return makeSeededRandom(20261129);
}
