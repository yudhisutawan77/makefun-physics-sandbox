// MAGNETSPAN — game loop and state: build, launch, watch it hold or
// break, score the cargo, rebuild. One mechanic in one sentence:
// build a bridge from magnet blocks that pull and push by polarity,
// then drive a loaded cart across before the bridge falls.
import { SPAN, SPAN_COST } from './config.js';
import { makeSpanWorld, spanStep, spanBridgeCost } from './physics.js';
import { makeSpanLevel, buildCliffAnchors, makeSpanCart, makeSpanCrates, buildDemoBridge, dropLoadTest, makeDemoRandom, spanCartDrive } from './world.js';
import { spanCartStatus, spanScoreRun } from './world.js';
import { makeSpanToolbar, spanToolbarLayout, makeSpanPointer, spanPointerDown, spanPointerMove, spanPointerUp, spanKeyDown } from './input.js';
import { spanDrawSky, spanDrawCliffs, spanDrawRiver, spanDrawMagnetField, spanDrawBridge, spanDrawCart, spanDrawToolbar, spanDrawGhost, spanDrawBanner } from './render.js';
import { spanSceneForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function spanFitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function spanScaleCanvas() {
  const sx = canvas.width / SPAN.viewWidth;
  const sy = canvas.height / SPAN.viewHeight;
  const s = Math.min(sx, sy);
  const ox = (canvas.width - SPAN.viewWidth * s) / 2;
  const oy = (canvas.height - SPAN.viewHeight * s) / 2;
  ctx.setTransform(s, 0, 0, s, ox, oy);
  return s;
}

function spanToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / SPAN.viewWidth;
  const sy = canvas.height / SPAN.viewHeight;
  const s = Math.min(sx, sy);
  const ox = (canvas.width - SPAN.viewWidth * s) / 2;
  const oy = (canvas.height - SPAN.viewHeight * s) / 2;
  return { x: (clientX - rect.left - ox) / s, y: (clientY - rect.top - oy) / s };
}

export function makeSpanGame() {
  const world = makeSpanWorld();
  const level = makeSpanLevel(1);
  buildCliffAnchors(world, level);
  const cart = makeSpanCart(world, level);
  const crates = makeSpanCrates(world, cart, level, makeDemoRandom());
  const toolbar = spanToolbarLayout(makeSpanToolbar());
  const pointer = makeSpanPointer();
  const game = {
    world, level, cart, crates,
    toolbar, pointer,
    levelIndex: 1,
    drive: spanCartDrive(cart, 0.9),
    running: true,
    over: false,
    score: { delivered: 0, total: level.crates, cartHome: 0, cost: 0, score: 0 },
    banner: null,
    onAction,
  };
  function onAction(id) {
    if (id === 'launch') {
      if (!game.cart.launched) {
        game.cart.launched = true;
        game.toolbar.message = 'Cart rolling! Like poles push, opposites hold — watch the midspan.';
      }
    } else if (id === 'load') {
      dropLoadTest(game.world, game.level, makeDemoRandom());
      game.toolbar.message = 'Heavy load dropped on the midspan. Hold… hold…';
    } else if (id === 'clear') {
      spanResetBridge(game);
      game.toolbar.message = 'Bridge cleared. Anchors stay — build again, cheaper this time.';
    } else if (id === 'level') {
      spanNextLevel(game);
    } else if (id === 'reset') {
      spanResetGame(game);
    }
  }
  game.onAction = onAction;
  return game;
}

export function spanResetBridge(game) {
  game.world.points = game.world.points.filter((p) => p.anchor || p.kind === 'cart' || p.kind === 'crate');
  game.world.struts = game.world.struts.filter((s) => s.a.kind === 'cart' || s.b.kind === 'cart' || s.a.kind === 'crate' || s.b.kind === 'crate');
  game.toolbar.spent = 0;
  game.cart.launched = false;
  game.cart.arrived = false;
  game.cart.lost = false;
  game.banner = null;
  game.over = false;
}

export function spanResetGame(game) {
  const keepIndex = game.levelIndex;
  const fresh = makeSpanGame();
  fresh.levelIndex = keepIndex;
  Object.assign(game, fresh);
  game.level = makeSpanLevel(keepIndex);
}

export function spanNextLevel(game) {
  game.levelIndex = (game.levelIndex + 1) % 3;
  const fresh = makeSpanGame();
  fresh.levelIndex = game.levelIndex;
  fresh.level = makeSpanLevel(game.levelIndex);
  Object.assign(game, fresh);
  game.toolbar.message = `Level: ${game.level.name} — a wider gorge, more crates, same magnets.`;
}

function spanTick(game) {
  if (!game.running) return;
  spanStep(game.world, game.level, game.cart.launched ? game.drive : null);
  const status = spanCartStatus(game.cart, game.level);
  game.score = spanScoreRun(game.cart, game.crates, game.level, game.world);
  if (status.arrived && !game.over) {
    game.over = true;
    // Stop the cart dead on the far bank instead of letting momentum
    // roll it off the edge of the world.
    for (const p of game.cart.parts) { p.px = p.x; p.py = p.y; }
    for (const c of game.crates) { c.px = c.x; c.py = c.y; }
    game.banner = { text: 'CARGO DELIVERED!', sub: `Cart + ${game.score.delivered}/${game.score.total} crates across ${game.level.name} — score ${game.score.score}.`, color: '#2e9e5b' };
    statusLine.textContent = game.banner.sub;
  } else if (status.lost && !game.over) {
    game.over = true;
    game.banner = { text: 'INTO THE RIVER!', sub: 'The cart is lost. Rebuild the bridge — magnets hold where wood snaps.', color: '#ff5d3a' };
    statusLine.textContent = game.banner.sub;
  } else if (game.world.breaks > 0 && !game.banner && !game.over) {
    game.toolbar.message = `A beam snapped (${game.world.breaks} breaks). Magnet pairs can carry the midspan.`;
  }
}

function spanDraw(game) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  spanScaleCanvas();
  const t = game.world.time;
  spanDrawSky(ctx, game.level, t);
  spanDrawCliffs(ctx, game.level);
  spanDrawRiver(ctx, t);
  spanDrawMagnetField(ctx, game.world);
  spanDrawBridge(ctx, game.world);
  spanDrawCart(ctx, game.cart, game.crates);
  spanDrawGhost(ctx, game);
  spanDrawToolbar(ctx, game);
  if (game.banner) spanDrawBanner(ctx, game.banner.text, game.banner.sub, game.banner.color);
}

function spanWireInput(game) {
  canvas.addEventListener('pointerdown', (e) => {
    const p = spanToWorld(e.clientX, e.clientY);
    spanPointerDown(game, p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = spanToWorld(e.clientX, e.clientY);
    spanPointerMove(game, p.x, p.y);
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = spanToWorld(e.clientX, e.clientY);
    spanPointerUp(game, p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') e.preventDefault();
    spanKeyDown(game, e.key);
  });
}

function spanBootShotMode() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const scene = spanSceneForShot(shot, 1);
  const toolbar = spanToolbarLayout(makeSpanToolbar());
  toolbar.spent = 120;
  toolbar.message = shot === 'built'
    ? 'Demo bridge ready — press LAUNCH CART or drag your own beams.'
    : shot === 'crossing'
      ? 'Cart mid-span! The deck sags — magnets pull it together.'
      : shot === 'collapse'
        ? 'BRIDGE DOWN — too much load on the midspan.'
        : 'CARGO DELIVERED — cart + crates across Iron Gorge.';
  const game = {
    world: scene.world, level: scene.level, cart: scene.cart, crates: scene.crates,
    toolbar, pointer: makeSpanPointer(),
    levelIndex: 1, drive: scene.drive, running: false, over: false,
    score: spanScoreRun(scene.cart, scene.crates, scene.level, scene.world),
    banner: scene.banner,
    onAction(id) { if (id === 'launch') { scene.cart.launched = true; game.running = true; } },
  };
  if (shot === 'result') game.score = { delivered: 3, total: 3, cartHome: 1, cost: 26, score: 512 };
  return game;
}

function spanBoot() {
  spanFitCanvas();
  window.addEventListener('resize', spanFitCanvas);
  const shotGame = spanBootShotMode();
  const game = shotGame || makeSpanGame();
  if (!shotGame) {
    buildDemoBridge(game.world, game.level, makeDemoRandom());
    game.toolbar.spent = 120;
    game.toolbar.message = 'A demo bridge is up — launch the cart, or clear it and build your own.';
  }
  spanWireInput(game);
  let last = performance.now();
  function frame(now) {
    const dt = now - last;
    last = now;
    if (game.running && dt < 250) spanTick(game);
    spanDraw(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

spanBoot();
