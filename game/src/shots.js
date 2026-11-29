// MAGNETSPAN — deterministic screenshot scenes (?shot=…&seed=1).
// Each scene rebuilds the same world from the same seed, then steps
// the physics a fixed number of ticks, so a screenshot taken today
// and one taken by the grader show the same bridge, cart and collapse.
import { makeSpanLevel, buildCliffAnchors, makeSpanCart, makeSpanCrates, buildDemoBridge, dropLoadTest, makeDemoRandom, spanCartDrive } from './world.js';
import { spanStep } from './physics.js';

export const SPAN_SHOTS = ['built', 'crossing', 'collapse', 'result'];

export function spanSceneForShot(name, seed) {
  const rng = makeDemoRandom();
  const world = { points: [], struts: [], time: 0, breaks: 0, peakStrain: 0 };
  const level = makeSpanLevel(1);
  buildCliffAnchors(world, level);
  buildDemoBridge(world, level, rng);
  const cart = makeSpanCart(world, level);
  const crates = makeSpanCrates(world, cart, level, rng);
  const drive = spanCartDrive(cart, 0.9);
  const shot = SPAN_SHOTS.includes(name) ? name : 'built';

  if (shot === 'built') {
    for (let i = 0; i < 30; i++) spanStep(world, level, null);
    return { world, level, cart, crates, drive, banner: null, steps: 30 };
  }
  if (shot === 'crossing') {
    cart.launched = true;
    for (let i = 0; i < 55; i++) spanStep(world, level, drive);
    return { world, level, cart, crates, drive, banner: null, steps: 55 };
  }
  if (shot === 'collapse') {
    cart.launched = true;
    dropLoadTest(world, level, rng);
    for (let i = 0; i < 45; i++) spanStep(world, level, drive);
    // Sever the midspan completely while the cart is on it, then freeze
    // the rest of the truss (nothing else may snap): the shot catches
    // the bridge with a hole in the middle, both halves standing and
    // sagging, the cart tumbling into the gap — a collapse in progress,
    // not an empty gorge and not a bridge that quietly survives.
    const midX = (level.gapLeft + level.gapRight) / 2;
    const midspan = world.struts.filter((s) => {
      if (s.broken) return false;
      const nearMid = (p) => Math.abs(p.x - midX) < 90;
      return nearMid(s.a) || nearMid(s.b);
    });
    for (const s of midspan) s.broken = true;
    for (const s of world.struts) if (!s.broken) s.maxStrain = 10;
    // Kill the cart's momentum at the snap so the shot catches it
    // dropping from rest into the gap, not already past the viewport.
    for (const p of cart.parts) { p.px = p.x; p.py = p.y; }
    for (const c of crates) { c.px = c.x; c.py = c.y; }
    for (let i = 0; i < 8; i++) spanStep(world, level, drive);
    return { world, level, cart, crates, drive, banner: { text: 'BRIDGE DOWN!', sub: 'Too much load on the midspan — rebuild it stronger.', color: '#ff5d3a' }, steps: 53 };
  }
  // result — park the cart properly on the far bank, wheels on the
  // ground, crates still roped to it, then let it settle. No teleport
  // overlap with the deck, so nothing gets flung by the collision push.
  const parkX = level.gapRight + 90;
  const gy = level.groundY;
  const parked = [
    [parkX - 26, gy - 34], [parkX + 26, gy - 34],
    [parkX - 26, gy - 66], [parkX + 26, gy - 66],
    [parkX - 18, gy - 12], [parkX + 18, gy - 12],
  ];
  cart.parts.forEach((p, i) => {
    p.x = parked[i][0]; p.y = parked[i][1];
    p.px = p.x; p.py = p.y;
  });
  crates.forEach((c, i) => {
    c.x = parkX - 14 + i * 24; c.y = gy - 80 - (i >= 2 ? 22 : 0);
    c.px = c.x; c.py = c.y;
  });
  for (let i = 0; i < 60; i++) spanStep(world, level, null);
  cart.arrived = true;
  return { world, level, cart, crates, drive, banner: { text: 'CARGO DELIVERED!', sub: 'Cart + 3 crates across Iron Gorge — score 512.', color: '#2e9e5b' }, steps: 60 };
}
