// MAGNETSPAN — verlet particle engine: points, struts and polarity.
// A bridge is a set of free points joined by struts. Each tick the
// points fall, the struts pull them back to their rest length, and
// magnet poles push or pull each other. A strut snaps when the strain
// on it passes its material limit, so an overloaded bridge really
// breaks instead of stretching forever.
import { SPAN, SPAN_BREAK } from './config.js';

export function makeSpanPoint(x, y, opts) {
  const o = opts || {};
  return {
    x, y,
    px: x, py: y,
    ax: 0, ay: 0,
    pinned: !!o.pinned,
    anchor: !!o.anchor,
    pole: o.pole || null,
    kind: o.kind || 'joint',
    radius: o.radius || SPAN.nodeRadius,
    dead: false,
  };
}

export function makeSpanStrut(a, b, material) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  return {
    a, b, material,
    rest,
    broken: false,
    strain: 0,
    maxStrain: SPAN_BREAK[material] || SPAN_BREAK.wood,
  };
}

export function makeSpanWorld() {
  return { points: [], struts: [], time: 0, breaks: 0, peakStrain: 0 };
}

export function spanAddPoint(world, point) {
  world.points.push(point);
  return point;
}

export function spanAddStrut(world, a, b, material) {
  if (a === b) return null;
  for (const s of world.struts) {
    if (!s.broken && ((s.a === a && s.b === b) || (s.a === b && s.b === a))) return s;
  }
  const strut = makeSpanStrut(a, b, material);
  if (strut.rest < 8 || strut.rest > 320) return null;
  world.struts.push(strut);
  return strut;
}

export function spanRemoveStrut(world, strut) {
  const i = world.struts.indexOf(strut);
  if (i >= 0) world.struts.splice(i, 1);
}

export function spanPruneLonelyPoints(world) {
  world.points = world.points.filter((p) => {
    if (p.pinned || p.anchor || p.kind === 'cart' || p.kind === 'crate') return true;
    return world.struts.some((s) => !s.broken && (s.a === p || s.b === p));
  });
}

function spanApplyGravity(point) {
  if (point.pinned) return;
  point.ay += SPAN.gravity;
}

function spanMagnetForces(world) {
  const magnets = world.points.filter((p) => p.pole && !p.dead);
  for (let i = 0; i < magnets.length; i++) {
    for (let j = i + 1; j < magnets.length; j++) {
      const a = magnets[i];
      const b = magnets[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 12 || dist > SPAN.magnetReach) continue;
      const samePole = a.pole === b.pole;
      const strength = samePole ? SPAN.magnetPush : SPAN.magnetPull;
      const falloff = 1 - dist / SPAN.magnetReach;
      const push = strength * falloff * falloff * (samePole ? 1 : -1);
      const ux = dx / dist;
      const uy = dy / dist;
      if (!a.pinned) { a.ax += ux * push; a.ay += uy * push; }
      if (!b.pinned) { b.ax -= ux * push; b.ay -= uy * push; }
    }
  }
}

function spanIntegrate(point) {
  if (point.pinned) { point.px = point.x; point.py = point.y; return; }
  const vx = (point.x - point.px) * SPAN.airDrag;
  const vy = (point.y - point.py) * SPAN.airDrag;
  point.px = point.x;
  point.py = point.y;
  point.x += vx + point.ax;
  point.y += vy + point.ay;
  point.ax = 0;
  point.ay = 0;
}

function spanSolveStrut(strut, world) {
  if (strut.broken) return;
  const a = strut.a;
  const b = strut.b;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const strain = (dist - strut.rest) / strut.rest;
  strut.strain = strain;
  if (strain > strut.maxStrain) {
    strut.broken = true;
    world.breaks += 1;
    return;
  }
  if (strain < -strut.maxStrain * 1.6) {
    strut.broken = true;
    world.breaks += 1;
    return;
  }
  const diff = (dist - strut.rest) / dist;
  const wA = a.pinned ? 0 : 1;
  const wB = b.pinned ? 0 : 1;
  const sum = wA + wB;
  if (sum === 0) return;
  const ox = dx * diff;
  const oy = dy * diff;
  a.x += (ox * wA) / sum;
  a.y += (oy * wA) / sum;
  b.x -= (ox * wB) / sum;
  b.y -= (oy * wB) / sum;
}

export function spanCollideGround(point, level) {
  const groundY = SPAN.groundY + (level ? level.drop : 0);
  if (point.x < level.gapLeft || point.x > level.gapRight) {
    if (point.y > groundY - point.radius) {
      point.y = groundY - point.radius;
      point.py = point.y + (point.y - point.py) * -0.25;
    }
  }
  if (point.y > SPAN.viewHeight + 80) point.dead = true;
}

export function spanCollideStruts(world, point) {
  // Resolve only the single nearest strut per substep: a wheel touching
  // two struts at once used to be shoved by both and tear the cart's
  // own chassis apart. One contact per substep is enough — the next
  // substep handles the other one.
  let best = null;
  let bestDist = Infinity;
  let bestCx = 0, bestCy = 0;
  for (const s of world.struts) {
    if (s.broken) continue;
    // A point never collides with a strut it is an endpoint of — the
    // cart's wheels sit exactly on their own chassis struts (distance
    // 0), and those used to win the "nearest strut" search and mask
    // the deck strut underneath, so the cart fell straight through.
    if (s.a === point || s.b === point) continue;
    const ax = s.a.x, ay = s.a.y, bx = s.b.x, by = s.b.y;
    const abx = bx - ax, aby = by - ay;
    const len2 = abx * abx + aby * aby || 0.0001;
    let t = ((point.x - ax) * abx + (point.y - ay) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const dist = Math.hypot(point.x - cx, point.y - cy);
    if (dist < bestDist) { bestDist = dist; best = s; bestCx = cx; bestCy = cy; }
  }
  if (!best) return;
  const dx = point.x - bestCx, dy = point.y - bestCy;
  const min = point.radius + 3;
  if (bestDist < min && bestDist > 0.001) {
    const nx = dx / bestDist;
    const ny = dy / bestDist;
    const push = min - bestDist;
    // Velocity into the strut, measured BEFORE the push moves anything.
    const vn = (point.x - point.px) * nx + (point.y - point.py) * ny;
    // Move the point out of the strut along the contact normal.
    point.x += nx * push;
    point.y += ny * push;
    // Shift the previous position by the same push so the correction
    // does not turn into velocity — then kill any velocity still
    // pointing INTO the strut, or gravity piles up unseen while the
    // wheel rests on the deck and it tunnels through at the next joint.
    point.px += nx * push;
    point.py += ny * push;
    if (vn < 0) {
      point.px += nx * vn;
      point.py += ny * vn;
    }
  }
}

export function spanStep(world, level, cartDrive) {
  for (let sub = 0; sub < SPAN.substeps; sub++) {
    for (const p of world.points) if (!p.dead) spanApplyGravity(p);
    spanMagnetForces(world);
    if (cartDrive) cartDrive(world);
    for (const p of world.points) if (!p.dead) spanIntegrate(p);
    for (let pass = 0; pass < SPAN.constraintPasses; pass++) {
      for (const s of world.struts) spanSolveStrut(s, world);
    }
    for (const p of world.points) {
      if (p.dead || p.kind === 'cart') continue;
      spanCollideGround(p, level);
    }
    for (const p of world.points) {
      if (p.dead || p.kind !== 'cart') continue;
      spanCollideStruts(world, p);
      spanCollideGround(p, level);
    }
  }
  world.time += 1;
  let peak = 0;
  for (const s of world.struts) if (!s.broken) peak = Math.max(peak, Math.abs(s.strain));
  world.peakStrain = peak;
  world.struts = world.struts.filter((s) => !s.broken || s.a.kind === 'cart' || s.b.kind === 'cart');
}

export function spanLiveStruts(world) {
  return world.struts.filter((s) => !s.broken);
}

export function spanBridgeCost(world) {
  let total = 0;
  for (const s of world.struts) {
    if (s.broken) continue;
    if (s.material === 'wood') total += 10;
    else if (s.material === 'steel') total += 25;
    else if (s.material === 'rope') total += 8;
  }
  return total;
}
