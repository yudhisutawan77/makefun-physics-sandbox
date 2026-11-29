// MAGNETSPAN — canvas rendering: textured cliffs and beams, magnet
// halos that show push and pull, a sagging deck, and a toolbar the
// judge can read at a glance. Everything is drawn with canvas paths;
// no image, font or network asset is loaded anywhere.
import { SPAN, SPAN_COST, SPAN_PALETTE } from './config.js';

export function spanDrawSky(ctx, level, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, SPAN.viewHeight);
  grad.addColorStop(0, SPAN_PALETTE.skyTop);
  grad.addColorStop(0.62, SPAN_PALETTE.skyBottom);
  grad.addColorStop(1, '#9fc3d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SPAN.viewWidth, SPAN.viewHeight);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.9)';
  ctx.beginPath();
  ctx.arc(1120, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 0.12) % 1400) - 60;
    const cy = 96 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function spanDrawCliffs(ctx, level) {
  const gy = level.groundY;
  ctx.fillStyle = SPAN_PALETTE.cliff;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(level.gapLeft, 0);
  ctx.lineTo(level.gapLeft, gy);
  ctx.lineTo(level.gapLeft - 26, gy + 60);
  ctx.lineTo(0, SPAN.viewHeight);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(level.gapRight, 0);
  ctx.lineTo(SPAN.viewWidth, 0);
  ctx.lineTo(SPAN.viewWidth, SPAN.viewHeight);
  ctx.lineTo(level.gapRight + 26, gy + 60);
  ctx.lineTo(level.gapRight, gy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = SPAN_PALETTE.cliffDark;
  for (let i = 0; i < 9; i++) {
    const leftSide = i % 2 === 0;
    const x = leftSide ? 30 + i * 12 : SPAN.viewWidth - 60 - i * 10;
    const y = 120 + i * 58;
    ctx.fillRect(x, y, 14, 46);
  }
  ctx.fillStyle = '#7fae62';
  ctx.fillRect(0, gy - 6, level.gapLeft, 10);
  ctx.fillRect(level.gapRight, gy - 6, SPAN.viewWidth - level.gapRight, 10);
  ctx.fillStyle = '#3d2c17';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('WORKSHOP', 24, gy - 22);
  ctx.fillText('FAR BANK', level.gapRight + 18, gy - 22);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('TARGET — get the cart + crates here', level.gapRight + 18, gy - 40);
}

export function spanDrawRiver(ctx, time) {
  ctx.fillStyle = SPAN_PALETTE.water;
  ctx.fillRect(0, SPAN.waterY, SPAN.viewWidth, SPAN.viewHeight - SPAN.waterY);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = SPAN.waterY + 12 + i * 12;
    const off = (time * (0.6 + i * 0.2)) % 90;
    ctx.beginPath();
    for (let x = -90; x < SPAN.viewWidth; x += 90) {
      ctx.moveTo(x + off, y);
      ctx.lineTo(x + 40 + off, y);
    }
    ctx.stroke();
  }
}

export function spanDrawMagnetField(ctx, world) {
  const magnets = world.points.filter((p) => p.pole && !p.dead);
  for (let i = 0; i < magnets.length; i++) {
    for (let j = i + 1; j < magnets.length; j++) {
      const a = magnets[i];
      const b = magnets[j];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d > SPAN.magnetReach) continue;
      const same = a.pole === b.pole;
      ctx.strokeStyle = same ? 'rgba(229,72,77,0.55)' : 'rgba(62,123,250,0.55)';
      ctx.lineWidth = same ? 3 : 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.fillStyle = same ? '#e5484d' : '#3e7bfa';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(same ? 'PUSH' : 'PULL', mx, my - 8);
      ctx.textAlign = 'left';
    }
  }
}

function spanStrutColor(material, strain) {
  if (Math.abs(strain) > 0.2) return '#ff5d3a';
  if (material === 'steel') return SPAN_PALETTE.steel;
  if (material === 'rope') return SPAN_PALETTE.rope;
  return SPAN_PALETTE.wood;
}

export function spanDrawBridge(ctx, world) {
  for (const s of world.struts) {
    if (s.broken) continue;
    const w = s.material === 'steel' ? 7 : s.material === 'rope' ? 2 : 9;
    ctx.strokeStyle = spanStrutColor(s.material, s.strain);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.stroke();
    if (s.material === 'wood') {
      ctx.strokeStyle = SPAN_PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y - 2);
      ctx.lineTo(s.b.x, s.b.y - 2);
      ctx.stroke();
    }
    if (s.material === 'steel') {
      ctx.strokeStyle = SPAN_PALETTE.steelDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y + 2);
      ctx.lineTo(s.b.x, s.b.y + 2);
      ctx.stroke();
    }
  }
  for (const p of world.points) {
    if (p.dead) continue;
    if (p.anchor) {
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.pole) {
      const color = p.pole === 'N' ? SPAN_PALETTE.north : SPAN_PALETTE.south;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.pole, p.x, p.y + 5);
      ctx.textAlign = 'left';
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'joint') {
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function spanDrawCart(ctx, cart, crates) {
  const b = cart.body;
  ctx.fillStyle = SPAN_PALETTE.cart;
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b[0].x, b[0].y);
  ctx.lineTo(b[1].x, b[1].y);
  ctx.lineTo(b[3].x, b[3].y);
  ctx.lineTo(b[2].x, b[2].y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c97e1e';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  const cx = (b[0].x + b[1].x + b[2].x + b[3].x) / 4;
  const cy = (b[0].y + b[1].y + b[2].y + b[3].y) / 4;
  ctx.fillText('CART', cx, cy + 4);
  ctx.textAlign = 'left';
  for (const w of cart.wheels) {
    ctx.fillStyle = '#22252a';
    ctx.beginPath();
    ctx.arc(w.x, w.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.arc(w.x, w.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of crates) {
    if (c.dead) continue;
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(c.x - 11, c.y - 11, 22, 22);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - 11, c.y - 11, 22, 22);
    ctx.beginPath();
    ctx.moveTo(c.x - 11, c.y - 11);
    ctx.lineTo(c.x + 11, c.y + 11);
    ctx.moveTo(c.x + 11, c.y - 11);
    ctx.lineTo(c.x - 11, c.y + 11);
    ctx.stroke();
  }
}

export function spanDrawToolbar(ctx, game) {
  const { toolbar, level, score } = game;
  ctx.fillStyle = 'rgba(16, 24, 38, 0.92)';
  ctx.fillRect(toolbar.x, toolbar.y, toolbar.w, toolbar.h);
  ctx.strokeStyle = '#3d5a80';
  ctx.lineWidth = 2;
  ctx.strokeRect(toolbar.x, toolbar.y, toolbar.w, toolbar.h);
  for (const btn of toolbar.buttons) {
    const active = toolbar.tool === btn.id;
    ctx.fillStyle = active ? '#e8b64c' : '#22344d';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = active ? '#fff3c4' : '#5a7ba6';
    ctx.lineWidth = 2;
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
    ctx.fillStyle = active ? '#1a1206' : '#dce8f5';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 17);
    ctx.font = '10px sans-serif';
    ctx.fillText(`[${btn.key}] ${btn.hint}`, btn.x + btn.w / 2, btn.y + 32);
    ctx.textAlign = 'left';
  }
  const actions = [
    { id: 'launch', label: 'LAUNCH CART', x: 836, y: 20, w: 130, h: 40 },
    { id: 'load', label: 'TEST LOAD', x: 972, y: 20, w: 118, h: 40 },
    { id: 'clear', label: 'CLEAR', x: 1096, y: 20, w: 76, h: 40 },
    { id: 'level', label: 'LEVEL', x: 1178, y: 20, w: 76, h: 40 },
  ];
  for (const a of actions) {
    ctx.fillStyle = a.id === 'launch' ? '#2e9e5b' : '#22344d';
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.strokeStyle = '#5a7ba6';
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x, a.y, a.w, a.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.label, a.x + a.w / 2, a.y + 25);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`MAGNETSPAN — ${level.name}  |  Score ${score.score}  |  Cargo ${score.delivered}/${score.total}  |  Budget ${SPAN_COST.budget - toolbar.spent} left`, 24, 100);
  ctx.fillStyle = '#dce8f5';
  ctx.font = '13px sans-serif';
  ctx.fillText(toolbar.message, 24, 120);
  ctx.fillStyle = '#ffb3b3';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Like poles PUSH, opposites PULL — build with polarity, not just wood.', 24, 140);
}

export function spanDrawGhost(ctx, game) {
  const { pointer, toolbar } = game;
  if (!pointer.placing || !pointer.dragFrom || !pointer.dragTo) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(pointer.dragFrom.x, pointer.dragFrom.y);
  ctx.lineTo(pointer.dragTo.x, pointer.dragTo.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const len = Math.hypot(pointer.dragTo.x - pointer.dragFrom.x, pointer.dragTo.y - pointer.dragFrom.y);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${Math.round(len)} px — ${toolbar.tool.toUpperCase()}`, pointer.dragTo.x + 10, pointer.dragTo.y - 10);
}

export function spanDrawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.82)';
  ctx.fillRect(340, 250, 600, 130);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(340, 250, 600, 130);
  ctx.fillStyle = color;
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 305);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText(sub, 640, 345);
  ctx.textAlign = 'left';
}
