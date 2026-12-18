window.__ModuleLoader__.load({
  id: 'dsh-huawei-style',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

/*
 * dsh-huawei-style — cartoon Wolf Warrior mascot.
 *
 * A chibi action-hero reinterpretation of the user's reference photo:
 * tanned, buzz-cut fighter with a dog-tag necklace, black wristwatch and
 * dark cargo trousers, drawn in a warm flat-cartoon style.  All eight
 * workflow states have their own hand-authored pose and looping motion.
 *
 * Public renderer contract (kept for the plugin template and tests):
 *   { W, H, STATES, draw(canvas, state, time, options) }
 *
 * The drawing code is deterministic Canvas 2D with no DOM access beyond the
 * supplied canvas and no image/network dependencies.
 */
function createHuaweiMascotRenderer() {
  'use strict';

  const W = 256;
  const H = 256;
  const STATES = ['idle', 'thinking', 'working', 'conducting', 'notification', 'error', 'happy', 'sleeping'];
  const TAU = Math.PI * 2;
  const PI = Math.PI;

  const INK = '#3b231c';
  const INK_DEEP = '#241514';
  const SKIN = '#efb27c';
  const SKIN_LIGHT = '#ffd09d';
  const SKIN_SHADE = '#d18a59';
  const SKIN_DEEP = '#b86f45';
  const HAIR = '#251b1a';
  const HAIR_HI = '#574239';
  const PANTS = '#2e353d';
  const PANTS_HI = '#465362';
  const PANTS_DARK = '#1d2329';
  const BOOT = '#2b1d19';
  const BOOT_HI = '#5b3c2e';
  const RED = '#d92826';
  const RED_LIGHT = '#ff5a45';
  const RED_DARK = '#93151a';
  const RED_DEEP = '#5b1115';
  const OLIVE = '#596545';
  const OLIVE_DARK = '#3b452e';
  const GOLD = '#ffd24b';
  const GOLD_DARK = '#c88a1e';
  const SILVER = '#dfe6ea';
  const SILVER_DARK = '#737d84';
  const CREAM = '#fffaf0';
  const BUBBLE_LINE = '#47627a';
  const RAIN_BLUE = '#4a9fe8';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* ------------------------------------------------------------------ *
   * Small path helpers
   * ------------------------------------------------------------------ */

  function rrPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function fillStroke(ctx, fill, stroke, lw) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function starPath(ctx, cx, cy, outer, inner, points, rot) {
    ctx.beginPath();
    const n = points * 2;
    for (let i = 0; i < n; i += 1) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot - PI / 2 + (i * PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outer, inner, points, rot, fill, stroke, lw) {
    starPath(ctx, cx, cy, outer, inner, points, rot);
    fillStroke(ctx, fill, stroke || null, lw || 1);
  }

  function drawSpark(ctx, cx, cy, r, color, rot) {
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha;
    starPath(ctx, cx, cy, r, r * 0.32, 4, rot || 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawShadow(ctx, cx, cy, rx, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.18);
    const g = ctx.createRadialGradient(0, 0, rx * 0.16, 0, 0, rx);
    g.addColorStop(0, 'rgba(42, 24, 18, ' + (alpha || 0.18) + ')');
    g.addColorStop(0.65, 'rgba(42, 24, 18, ' + ((alpha || 0.18) * 0.55) + ')');
    g.addColorStop(1, 'rgba(42, 24, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function limb(ctx, pts, width, fill, outline, ow) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline || INK;
    ctx.lineWidth = width + (ow === undefined ? 2.2 : ow) * 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  }

  function drawFist(ctx, x, y, r, skin) {
    const rad = r || 5.8;
    const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
    g.addColorStop(0, SKIN_LIGHT);
    g.addColorStop(0.72, skin || SKIN);
    g.addColorStop(1, SKIN_SHADE);
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    fillStroke(ctx, g, INK, 2.2);
    ctx.strokeStyle = 'rgba(110, 56, 30, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - rad * 0.35, y + rad * 0.18);
    ctx.quadraticCurveTo(x, y + rad * 0.3, x + rad * 0.38, y + rad * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - rad * 0.28, y - rad * 0.28, rad * 0.28, PI * 1.02, PI * 1.62);
    ctx.strokeStyle = 'rgba(255, 238, 208, 0.5)';
    ctx.stroke();
  }

  function drawBoot(ctx, x, y, rot, flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(flip || 1, 1);
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.quadraticCurveTo(-8, -1, -6, 4);
    ctx.lineTo(12, 5);
    ctx.quadraticCurveTo(17.5, 4.5, 16.5, 0);
    ctx.quadraticCurveTo(14.5, -4.5, 7, -6.5);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -7, 0, 6);
    g.addColorStop(0, BOOT_HI);
    g.addColorStop(0.55, BOOT);
    g.addColorStop(1, '#1c1210');
    fillStroke(ctx, g, INK, 2.2);
    ctx.fillStyle = '#150e0d';
    rrPath(ctx, -6, 3.2, 23.5, 3.2, 1.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 180, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -4.5);
    ctx.quadraticCurveTo(14, -2.5, 15, 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#8f684a';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(1 + i * 2.3, -4.6 + i * 0.9);
      ctx.lineTo(-1.6 + i * 2.3, -2.2 + i * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  function cargoPocket(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    rrPath(ctx, -4.5, -6, 9, 12, 2.4);
    fillStroke(ctx, PANTS_HI, INK, 1.7);
    ctx.strokeStyle = 'rgba(15, 20, 25, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.2, -2.4);
    ctx.lineTo(4.2, -2.4);
    ctx.stroke();
    ctx.fillStyle = GOLD_DARK;
    ctx.beginPath();
    ctx.arc(0, -2.4, 1.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-3, 1);
    ctx.lineTo(-3, 4.2);
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Legs / hips
   * ------------------------------------------------------------------ */

  function hipBlock(ctx, y, w) {
    const width = w || 27;
    rrPath(ctx, -width / 2, (y || -35) - 4, width, 13, 5);
    const g = ctx.createLinearGradient(0, -39, 0, -26);
    g.addColorStop(0, PANTS_HI);
    g.addColorStop(0.5, PANTS);
    g.addColorStop(1, PANTS_DARK);
    fillStroke(ctx, g, INK, 2.3);
    ctx.fillStyle = '#1b2026';
    rrPath(ctx, -width / 2 + 1, -37, width - 2, 4.2, 1.8);
    ctx.fill();
    ctx.fillStyle = GOLD_DARK;
    rrPath(ctx, -3.2, -37.6, 6.4, 4.6, 1.4);
    ctx.fill();
    ctx.strokeStyle = INK_DEEP;
    ctx.lineWidth = 1;
    rrPath(ctx, -3.2, -37.6, 6.4, 4.6, 1.4);
    ctx.stroke();
  }

  function legSheen(ctx, a, b, c) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawLegsStand(ctx) {
    const lp = [[-7, -31], [-10, -20], [-11, -9]];
    const rp = [[7, -31], [10, -20], [11, -9]];
    limb(ctx, lp, 11.5, PANTS, INK, 2.2);
    limb(ctx, rp, 11.5, PANTS, INK, 2.2);
    legSheen(ctx, [-9, -27], [-11.5, -20], [-12.5, -12]);
    legSheen(ctx, [9, -27], [11.5, -20], [12.5, -12]);
    hipBlock(ctx, -35, 27);
    cargoPocket(ctx, -15.2, -21, -0.07);
    cargoPocket(ctx, 15.2, -21, 0.07);
    drawBoot(ctx, -13, -5, 0.02, -1);
    drawBoot(ctx, 13, -5, -0.02, 1);
  }

  function drawLegsAction(ctx) {
    const lp = [[-7, -31], [-17, -20], [-23, -9]];
    const rp = [[7, -31], [17, -20], [23, -9]];
    limb(ctx, lp, 11.5, PANTS, INK, 2.2);
    limb(ctx, rp, 11.5, PANTS, INK, 2.2);
    legSheen(ctx, [-10, -26], [-18, -19], [-23, -13]);
    legSheen(ctx, [10, -26], [18, -19], [23, -13]);
    hipBlock(ctx, -35, 27);
    cargoPocket(ctx, -17.5, -19, -0.32);
    cargoPocket(ctx, 17.5, -19, 0.32);
    drawBoot(ctx, -24, -5, -0.08, -1);
    drawBoot(ctx, 24, -5, 0.08, 1);
  }

  function drawLegsJump(ctx) {
    const lp = [[-7, -31], [-16, -25], [-23, -15]];
    const rp = [[7, -31], [15, -23], [21, -12]];
    limb(ctx, lp, 11.5, PANTS, INK, 2.2);
    limb(ctx, rp, 11.5, PANTS, INK, 2.2);
    legSheen(ctx, [-10, -27], [-16, -23], [-21, -17]);
    legSheen(ctx, [10, -26], [15, -21], [19, -14]);
    hipBlock(ctx, -35, 27);
    cargoPocket(ctx, -18.2, -21, -0.7);
    cargoPocket(ctx, 16.2, -19, 0.6);
    drawBoot(ctx, -24.5, -12.5, -0.38, -1);
    drawBoot(ctx, 22.5, -9.5, 0.28, 1);
  }

  function drawLegsSeated(ctx) {
    hipBlock(ctx, -29, 27);
    const lp = [[-8, -24], [-20, -13], [-3, -8]];
    const rp = [[8, -24], [20, -13], [3, -8]];
    limb(ctx, lp, 11, PANTS, INK, 2.2);
    limb(ctx, rp, 11, PANTS, INK, 2.2);
    drawBoot(ctx, -2, -5, 0.55, 1);
    drawBoot(ctx, 2, -5, -0.55, -1);
    cargoPocket(ctx, -16.5, -13, -0.55);
    cargoPocket(ctx, 16.5, -13, 0.55);
  }

  /* ------------------------------------------------------------------ *
   * Torso, scarf, arms
   * ------------------------------------------------------------------ */

  function drawScarfTail(ctx, t, dir, ox, oy, len, amp, phase) {
    const base = amp === undefined ? 2.4 : amp;
    const ph = phase || 0;
    const w1 = Math.sin(t * 4.1 + ph) * base;
    const w2 = Math.sin(t * 4.1 + 0.9 + ph) * base * 1.5;
    const w3 = Math.sin(t * 4.1 + 1.8 + ph) * base * 1.7;
    const c1x = ox + dir * len * 0.34;
    const c1y = oy + len * 0.06 + w1;
    const c2x = ox + dir * len * 0.68;
    const c2y = oy + len * 0.16 + w2;
    const ex = ox + dir * len;
    const ey = oy + len * 0.20 + w3;
    const stroke = (color, width) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.stroke();
      ctx.restore();
    };
    stroke(RED_DEEP, 10.6);
    stroke(RED_DARK, 8.6);
    stroke(RED, 5.8);
    stroke('rgba(255, 165, 125, 0.5)', 1.5);
    // Notched ribbon end.
    ctx.save();
    ctx.fillStyle = RED_DARK;
    ctx.strokeStyle = RED_DEEP;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ex - 3, ey - 4);
    ctx.lineTo(ex + dir * 4.5, ey + 0.5);
    ctx.lineTo(ex - 2, ey + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTorso(ctx) {
    const g = ctx.createLinearGradient(-18, -62, 18, -32);
    g.addColorStop(0, SKIN_LIGHT);
    g.addColorStop(0.52, SKIN);
    g.addColorStop(1, SKIN_SHADE);
    ctx.beginPath();
    ctx.moveTo(-17, -57.5);
    ctx.bezierCurveTo(-21.5, -52, -17, -39, -12, -31.5);
    ctx.quadraticCurveTo(0, -28.5, 12, -31.5);
    ctx.bezierCurveTo(17, -39, 21.5, -52, 17, -57.5);
    ctx.quadraticCurveTo(10, -62.5, 0, -62);
    ctx.quadraticCurveTo(-10, -62.5, -17, -57.5);
    ctx.closePath();
    fillStroke(ctx, g, INK, 2.5);

    // Shoulder caps.
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 62, 34, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-14.5, -53.5, 5.2, 0.2, 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14.5, -53.5, 5.2, 1.44, 2.94);
    ctx.stroke();

    // Chest / abdomen definition, kept light so the torso stays clean.
    ctx.strokeStyle = 'rgba(112, 56, 30, 0.56)';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(-12.5, -50.5);
    ctx.quadraticCurveTo(-6.5, -45.5, 0, -48.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12.5, -50.5);
    ctx.quadraticCurveTo(6.5, -45.5, 0, -48.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(112, 56, 30, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.lineTo(0, -35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -40.5);
    ctx.quadraticCurveTo(0, -38.4, 6, -40.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -35.8);
    ctx.quadraticCurveTo(0, -33.8, 5, -35.8);
    ctx.stroke();

    // Gentle highlight down the left chest.
    ctx.strokeStyle = 'rgba(255, 240, 214, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -55.5);
    ctx.quadraticCurveTo(-13, -49.5, -11.5, -43.5);
    ctx.stroke();
    ctx.restore();

    // Red scarf wrapped loosely round the neck.
    const sg = ctx.createLinearGradient(-15, -62, 15, -53);
    sg.addColorStop(0, RED_LIGHT);
    sg.addColorStop(0.45, RED);
    sg.addColorStop(1, RED_DARK);
    ctx.beginPath();
    ctx.moveTo(-15.5, -62);
    ctx.quadraticCurveTo(-10, -56.5, 0, -57.5);
    ctx.quadraticCurveTo(10, -56.5, 15.5, -62);
    ctx.quadraticCurveTo(18.5, -56.5, 13.5, -53);
    ctx.quadraticCurveTo(0, -49.5, -13.5, -53);
    ctx.quadraticCurveTo(-18.5, -56.5, -15.5, -62);
    ctx.closePath();
    fillStroke(ctx, sg, RED_DEEP, 1.8);
    ctx.strokeStyle = 'rgba(80, 10, 14, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-8, -58.6);
    ctx.quadraticCurveTo(-1, -55.8, 6.5, -58.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 175, 145, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-10.5, -59.6);
    ctx.quadraticCurveTo(-5, -56.8, 1, -57.4);
    ctx.stroke();

    // Dog-tag cord and two brushed-steel tags.
    ctx.save();
    ctx.strokeStyle = '#2a2220';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -60.5);
    ctx.lineTo(-2.5, -45.8);
    ctx.moveTo(12, -60.5);
    ctx.lineTo(2.5, -46);
    ctx.stroke();
    const tag = (x, y, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const tg = ctx.createLinearGradient(-3, -4, 3, 4);
      tg.addColorStop(0, '#ffffff');
      tg.addColorStop(0.45, SILVER);
      tg.addColorStop(1, '#98a4ab');
      rrPath(ctx, -3.1, -3.8, 6.2, 7.6, 1.4);
      fillStroke(ctx, tg, '#59646b', 1.05);
      ctx.fillStyle = '#59646b';
      ctx.beginPath();
      ctx.arc(0, -2.6, 0.7, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-1.7, -0.5);
      ctx.lineTo(-1.7, 2.2);
      ctx.stroke();
      ctx.restore();
    };
    tag(-2.8, -43.1, -0.22);
    tag(2.8, -44.2, 0.16);
    ctx.restore();

    // Belt and buckle.
    rrPath(ctx, -13.5, -35.4, 27, 4.8, 2.2);
    fillStroke(ctx, '#1e2328', INK, 1.8);
    rrPath(ctx, -3.6, -36, 7.2, 5.2, 1.6);
    fillStroke(ctx, GOLD, INK_DEEP, 1.2);
  }

  function drawWatch(ctx, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const x = b[0] - ux * 4.6;
    const y = b[1] - uy * 4.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(uy, ux));
    rrPath(ctx, -4.6, -5, 8.4, 10, 2.8);
    fillStroke(ctx, '#1e1e21', INK_DEEP, 1.7);
    ctx.beginPath();
    ctx.arc(-0.3, 0, 3.4, 0, TAU);
    fillStroke(ctx, '#242a2f', '#a8b4bc', 1.5);
    ctx.fillStyle = '#eaf4fa';
    ctx.beginPath();
    ctx.arc(-0.3, 0, 2.1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3c4a55';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-0.3, 0);
    ctx.lineTo(-0.3, -1.45);
    ctx.moveTo(-0.3, 0);
    ctx.lineTo(0.85, 0.55);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(-4.5, -4.2, 2.2, 1);
    ctx.restore();
  }

  function drawArm(ctx, pts, opts) {
    const o = opts || {};
    limb(ctx, pts, o.width || 10.4, SKIN, INK, 2.2);
    // Warm highlight along the upper arm.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 238, 206, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(pts[0][0], pts[1][0], 0.2) - 1.2, lerp(pts[0][1], pts[1][1], 0.2) - 1.2);
    ctx.lineTo(lerp(pts[0][0], pts[1][0], 0.75) - 1.2, lerp(pts[0][1], pts[1][1], 0.75) - 1.2);
    ctx.stroke();
    ctx.restore();
    if (o.watch) drawWatch(ctx, pts[1], pts[2]);
    if (!o.noHand) drawFist(ctx, pts[2][0], pts[2][1], o.handR || 5.9);
  }

  /* ------------------------------------------------------------------ *
   * Head and expressions
   * ------------------------------------------------------------------ */

  function drawOpenEye(ctx, cx, cy, irisDx, irisDy, rx, ry, irisR) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fillStyle = '#fffaf2';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + irisDx, cy + irisDy, irisR, 0, TAU);
    ctx.fillStyle = '#7a4a27';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + irisDx, cy + irisDy + 0.3, irisR * 0.58, 0, TAU);
    ctx.fillStyle = '#221410';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + irisDx - irisR * 0.38, cy + irisDy - irisR * 0.42, irisR * 0.35, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + irisDx + irisR * 0.36, cy + irisDy + irisR * 0.36, irisR * 0.16, 0, TAU);
    ctx.fillStyle = 'rgba(255, 240, 205, 0.7)';
    ctx.fill();
    ctx.restore();
  }

  function drawClosedEye(ctx, cx, cy, upward) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (upward) {
      ctx.moveTo(cx - 5.4, cy + 1.4);
      ctx.quadraticCurveTo(cx, cy - 5, cx + 5.4, cy + 1.4);
    } else {
      ctx.moveTo(cx - 5.4, cy);
      ctx.quadraticCurveTo(cx, cy + 4.2, cx + 5.4, cy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSpiralEye(ctx, cx, cy, r, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 38; i += 1) {
      const a = i * 0.44;
      const rad = (i / 38) * r;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSweatDrop(ctx, x, y, scale, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.bezierCurveTo(4.5, -1.5, 5.2, 3.6, 0, 5.5);
    ctx.bezierCurveTo(-5.2, 3.6, -4.5, -1.5, 0, -7);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -7, 0, 6);
    g.addColorStop(0, '#dff6ff');
    g.addColorStop(0.6, '#62bdf4');
    g.addColorStop(1, '#2e83c5');
    fillStroke(ctx, g, '#24526f', 1.4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(-1.4, 0.5, 1.1, 2, -0.25, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFace(ctx, expr, t) {
    const blinkPhase = ((t % 3.5) + 3.5) % 3.5;
    const blinking = blinkPhase > 3.32;
    const normalBrows = () => {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, -7.2);
      ctx.quadraticCurveTo(-11.5, -9.8, -5, -5.6);
      ctx.moveTo(17, -7.2);
      ctx.quadraticCurveTo(11.5, -9.8, 5, -5.6);
      ctx.stroke();
      ctx.restore();
    };

    // Cheek warmth.
    ctx.save();
    ctx.fillStyle = 'rgba(224, 108, 86, 0.17)';
    ctx.beginPath();
    ctx.ellipse(-13.2, 9.2, 4.4, 2.3, -0.12, 0, TAU);
    ctx.ellipse(13.2, 9.2, 4.4, 2.3, 0.12, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (expr === 'thinking') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, -8.4);
      ctx.quadraticCurveTo(-11.5, -12.5, -5, -8.2);
      ctx.moveTo(17, -8.2);
      ctx.quadraticCurveTo(11.5, -10.8, 5, -6.6);
      ctx.stroke();
      ctx.restore();
      drawOpenEye(ctx, -10, 1.2, 1.7, -1.5, 5.1, 6.1, 3.35);
      drawOpenEye(ctx, 10, 1.2, 1.7, -1.5, 5.1, 6.1, 3.35);
      // Small pensive mouth.
      ctx.beginPath();
      ctx.ellipse(2.4, 12.8, 2.1, 1.8, 0.08, 0, TAU);
      fillStroke(ctx, '#6e2d2a', INK, 1.4);
    } else if (expr === 'focused') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17.2, -5.2);
      ctx.lineTo(-5.4, -1.8);
      ctx.moveTo(17.2, -5.2);
      ctx.lineTo(5.4, -1.8);
      ctx.stroke();
      ctx.restore();
      drawOpenEye(ctx, -10, 2.2, 1.15, 0.1, 5.0, 5.0, 3.15);
      drawOpenEye(ctx, 10, 2.2, 1.15, 0.1, 5.0, 5.0, 3.15);
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4.2, 12.4);
      ctx.quadraticCurveTo(1, 10.6, 6.2, 12.1);
      ctx.stroke();
      ctx.restore();
    } else if (expr === 'wide') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17.4, -9.4);
      ctx.quadraticCurveTo(-11.2, -13.4, -4.8, -9.8);
      ctx.moveTo(17.4, -9.4);
      ctx.quadraticCurveTo(11.2, -13.4, 4.8, -9.8);
      ctx.stroke();
      ctx.restore();
      drawOpenEye(ctx, -10, 1.2, 0.35, 0.1, 5.6, 7.0, 2.9);
      drawOpenEye(ctx, 10, 1.2, 0.35, 0.1, 5.6, 7.0, 2.9);
      ctx.beginPath();
      ctx.ellipse(0, 13.2, 3.15, 3.6, 0, 0, TAU);
      fillStroke(ctx, '#642625', INK, 1.6);
      ctx.fillStyle = '#f6a4a0';
      ctx.beginPath();
      ctx.ellipse(0, 15.1, 1.6, 1.15, 0, 0, TAU);
      ctx.fill();
    } else if (expr === 'proud') {
      normalBrows();
      if (blinking) {
        drawClosedEye(ctx, -10, 1.7, false);
        drawClosedEye(ctx, 10, 1.7, false);
      } else {
        drawOpenEye(ctx, -10, 1.2, 0.85, -0.9, 5.15, 6.05, 3.35);
        drawOpenEye(ctx, 10, 1.2, 0.85, -0.9, 5.15, 6.05, 3.35);
      }
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.4, 11.8);
      ctx.quadraticCurveTo(0, 15.8, 7.6, 10.8);
      ctx.stroke();
      ctx.restore();
    } else if (expr === 'happy') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, -8.5);
      ctx.quadraticCurveTo(-11.5, -11.3, -5.2, -8.2);
      ctx.moveTo(17, -8.5);
      ctx.quadraticCurveTo(11.5, -11.3, 5.2, -8.2);
      ctx.stroke();
      ctx.restore();
      drawClosedEye(ctx, -10, 2.4, true);
      drawClosedEye(ctx, 10, 2.4, true);
      // Open, laughing mouth.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-8.6, 9.8);
      ctx.quadraticCurveTo(0, 12, 8.6, 9.8);
      ctx.quadraticCurveTo(6.6, 20.2, 0, 20.2);
      ctx.quadraticCurveTo(-6.6, 20.2, -8.6, 9.8);
      ctx.closePath();
      fillStroke(ctx, '#6a2424', INK, 2.0);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#fff8ef';
      ctx.fillRect(-7, 9.5, 14, 4.1);
      ctx.fillStyle = '#f57f83';
      ctx.beginPath();
      ctx.ellipse(0, 19.2, 5.2, 3.1, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    } else if (expr === 'spiral') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, -8.4);
      ctx.quadraticCurveTo(-11.5, -4.6, -5.2, -7.2);
      ctx.moveTo(17, -8.4);
      ctx.quadraticCurveTo(11.5, -4.6, 5.2, -7.2);
      ctx.stroke();
      ctx.restore();
      drawSpiralEye(ctx, -10, 2.2, 5.2, t);
      drawSpiralEye(ctx, 10, 2.2, 5.2, -t);
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.2, 13);
      ctx.quadraticCurveTo(-3.2, 10.8, -0.4, 13);
      ctx.quadraticCurveTo(2.4, 15.2, 5.4, 12.8);
      ctx.stroke();
      ctx.restore();
    } else if (expr === 'sleep') {
      ctx.save();
      ctx.strokeStyle = HAIR;
      ctx.lineWidth = 2.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16.5, -6.4);
      ctx.quadraticCurveTo(-11.5, -8.6, -5.5, -6.6);
      ctx.moveTo(16.5, -6.4);
      ctx.quadraticCurveTo(11.5, -8.6, 5.5, -6.6);
      ctx.stroke();
      ctx.restore();
      drawClosedEye(ctx, -10, 2.2, false);
      drawClosedEye(ctx, 10, 2.2, false);
      ctx.beginPath();
      ctx.ellipse(1, 13.2, 2.35, 2.15, 0, 0, TAU);
      fillStroke(ctx, '#5b2525', INK, 1.5);
    } else {
      // idle (also fallback)
      normalBrows();
      if (blinking) {
        drawClosedEye(ctx, -10, 1.7, false);
        drawClosedEye(ctx, 10, 1.7, false);
      } else {
        drawOpenEye(ctx, -10, 1.2, 0.55, 0, 5.15, 6.1, 3.35);
        drawOpenEye(ctx, 10, 1.2, 0.55, 0, 5.15, 6.1, 3.35);
      }
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.2, 12);
      ctx.quadraticCurveTo(0.8, 15.4, 7.7, 11.2);
      ctx.stroke();
      ctx.restore();
    }

    // Nose (tiny, warm).
    ctx.save();
    ctx.strokeStyle = 'rgba(112, 58, 34, 0.68)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.5, 4.2);
    ctx.quadraticCurveTo(2.4, 6.4, 0.2, 7.4);
    ctx.stroke();
    ctx.restore();

    // Error sweat drops.
    if (expr === 'spiral') {
      const fall = ((t * 1.6) % 1 + 1) % 1;
      drawSweatDrop(ctx, 21, -6 + fall * 12, 0.72, 1 - Math.max(0, (fall - 0.72) / 0.28));
    }
  }

  function drawHeadLocal(ctx, expr, t) {
    // Ears.
    for (const side of [-1, 1]) {
      const ex = side * 20.2;
      ctx.beginPath();
      ctx.ellipse(ex, 3.2, 4.3, 6.0, side * 0.1, 0, TAU);
      const eg = ctx.createLinearGradient(ex - 4, 0, ex + 4, 6);
      eg.addColorStop(0, SKIN_LIGHT);
      eg.addColorStop(1, SKIN_SHADE);
      fillStroke(ctx, eg, INK, 2.2);
      ctx.strokeStyle = 'rgba(112, 58, 34, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(ex - side * 0.3, 3.3, 2.5, side > 0 ? -1.2 : 1.85, side > 0 ? 1.1 : 4.3);
      ctx.stroke();
    }

    // Face silhouette.
    const fg = ctx.createLinearGradient(-18, -22, 18, 20);
    fg.addColorStop(0, SKIN_LIGHT);
    fg.addColorStop(0.55, SKIN);
    fg.addColorStop(1, SKIN_SHADE);
    ctx.beginPath();
    ctx.moveTo(-18.5, -7.5);
    ctx.bezierCurveTo(-21.5, -17.5, -15.8, -24.5, -7.5, -26.6);
    ctx.quadraticCurveTo(0, -28.4, 7.5, -26.6);
    ctx.bezierCurveTo(15.8, -24.5, 21.5, -17.5, 18.5, -7.5);
    ctx.lineTo(18.2, 4.5);
    ctx.bezierCurveTo(16.8, 14.2, 8.6, 21.2, 0, 21.8);
    ctx.bezierCurveTo(-8.6, 21.2, -16.8, 14.2, -18.2, 4.5);
    ctx.closePath();
    fillStroke(ctx, fg, INK, 2.5);

    // Jaw shading.
    ctx.save();
    ctx.strokeStyle = 'rgba(121, 63, 36, 0.24)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15.5, 12.8);
    ctx.quadraticCurveTo(-9, 20, 0, 20.8);
    ctx.quadraticCurveTo(9, 20, 15.5, 12.8);
    ctx.stroke();
    ctx.restore();

    // Buzz-cut hair cap.
    const hg = ctx.createLinearGradient(-12, -28, 10, -8);
    hg.addColorStop(0, HAIR_HI);
    hg.addColorStop(0.48, HAIR);
    hg.addColorStop(1, '#18100f');
    ctx.beginPath();
    ctx.moveTo(-20.2, -6.4);
    ctx.bezierCurveTo(-23, -18.4, -15.2, -28.6, 0, -30.2);
    ctx.bezierCurveTo(15.2, -28.6, 23, -18.4, 20.2, -6.4);
    ctx.quadraticCurveTo(17.2, -12, 12.2, -12.5);
    ctx.quadraticCurveTo(8.2, -16.7, 2.4, -15.6);
    ctx.quadraticCurveTo(-2.2, -15.2, -6.8, -16.8);
    ctx.quadraticCurveTo(-12.6, -13.4, -20.2, -6.4);
    ctx.closePath();
    fillStroke(ctx, hg, INK_DEEP, 2.1);

    // Bristle texture + top highlight for the short crew cut.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 210, 0.23)';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    const bristles = [[-14, -20, -12, -23], [-9, -24, -7, -27], [-3, -25, -2, -28.2], [4, -25.5, 5.5, -28], [10, -23.5, 12.5, -25.5], [15, -18.2, 17.2, -20.4]];
    for (const b of bristles) {
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[2], b[3]);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.18)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, -21.5);
    ctx.quadraticCurveTo(-6.5, -27.2, 0, -28.2);
    ctx.stroke();
    ctx.restore();

    // Sideburns.
    ctx.save();
    ctx.fillStyle = HAIR;
    ctx.beginPath();
    ctx.moveTo(-19.2, -9);
    ctx.quadraticCurveTo(-18.2, -1.5, -16.4, 1.2);
    ctx.quadraticCurveTo(-14.6, -2, -15.8, -8.8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(19.2, -9);
    ctx.quadraticCurveTo(18.2, -1.5, 16.4, 1.2);
    ctx.quadraticCurveTo(14.6, -2, 15.8, -8.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawFace(ctx, expr, t);

    // Forehead highlight.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 246, 226, 0.42)';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, -2.6);
    ctx.quadraticCurveTo(-10, -5.2, -6.5, -4.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawHeadAt(ctx, dx, dy, tilt, expr, t) {
    // Neck first so the chin overlaps it.
    ctx.save();
    ctx.translate(dx, dy + 19.5);
    rrPath(ctx, -6, -7, 12, 14, 4);
    fillStroke(ctx, SKIN_SHADE, INK, 2.2);
    ctx.restore();
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(tilt || 0);
    drawHeadLocal(ctx, expr, t);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Props and effects
   * ------------------------------------------------------------------ */

  function drawFlagPole(ctx, bx, by, tx, ty) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#45271a';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = '#bb8650';
    ctx.lineWidth = 2.35;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 236, 190, 0.62)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(bx - 0.7, by);
    ctx.lineTo(tx - 0.7, ty);
    ctx.stroke();
    // Finial.
    drawStar(ctx, tx, ty - 1.6, 3.4, 1.5, 5, 0, GOLD, '#6b4416', 1.1);
    ctx.restore();
  }

  function drawFlag(ctx, tipX, tipY, dir, fw, fh, t) {
    const amp = fh * 0.10;
    const edgeY = (u, v) => tipY + v * fh + Math.sin(t * 5.0 + u * 3.3 + v * 0.75) * amp * u;
    const px = (u) => tipX + dir * u * fw;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tipX, edgeY(0, 0));
    for (let i = 1; i <= 12; i += 1) {
      const u = i / 12;
      ctx.lineTo(px(u), edgeY(u, 0));
    }
    for (let i = 1; i <= 5; i += 1) {
      const v = i / 5;
      ctx.lineTo(px(1), edgeY(1, v));
    }
    for (let i = 11; i >= 0; i -= 1) {
      const u = i / 12;
      ctx.lineTo(px(u), edgeY(u, 1));
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(tipX, tipY, px(1), tipY + fh);
    g.addColorStop(0, '#f7483a');
    g.addColorStop(0.48, RED);
    g.addColorStop(1, '#99121a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#6b0f14';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Cloth folds.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tipX, edgeY(0, 0));
    for (let i = 1; i <= 12; i += 1) ctx.lineTo(px(i / 12), edgeY(i / 12, 0));
    for (let i = 1; i <= 5; i += 1) ctx.lineTo(px(1), edgeY(1, i / 5));
    for (let i = 11; i >= 0; i -= 1) ctx.lineTo(px(i / 12), edgeY(i / 12, 1));
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 190, 155, 0.28)';
    ctx.lineWidth = 1.5;
    for (const u of [0.3, 0.58, 0.82]) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i += 1) {
        const v = i / 6;
        const x = px(u);
        const y = edgeY(u, v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(70, 8, 14, 0.32)';
    for (const u of [0.42, 0.7]) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i += 1) {
        const v = i / 6;
        const x = px(u);
        const y = edgeY(u, v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // The five stars, laid out on the waving cloth.
    const fp = (u, v) => [px(u), edgeY(u, v)];
    const big = fp(0.21, 0.31);
    const sr = fh * 0.135;
    drawStar(ctx, big[0], big[1], sr, sr * 0.4, 5, dir > 0 ? 0 : PI, '#ffe04a');
    const smalls = [[0.41, 0.12], [0.49, 0.29], [0.45, 0.50], [0.35, 0.65]];
    for (const sm of smalls) {
      const p = fp(sm[0], sm[1]);
      const aim = Math.atan2(big[1] - p[1], big[0] - p[0]);
      drawStar(ctx, p[0], p[1], sr * 0.36, sr * 0.145, 5, aim + PI / 2, '#ffe04a');
    }
    ctx.restore();
  }

  function drawMuzzleFlash(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const k = 0.72 + 0.28 * hash(Math.floor(t * 42));
    ctx.rotate(-0.1 + 0.2 * Math.sin(t * 37));
    const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 11.5);
    g.addColorStop(0, 'rgba(255, 255, 235, 1)');
    g.addColorStop(0.25, 'rgba(255, 229, 128, 0.98)');
    g.addColorStop(0.6, 'rgba(255, 140, 36, 0.86)');
    g.addColorStop(1, 'rgba(255, 92, 16, 0)');
    ctx.fillStyle = g;
    starPath(ctx, 0, 0, 12.5 * k, 3.8, 7, 0.14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 190, 0.95)';
    starPath(ctx, 0.8, 0, 7.2 * k, 2.0, 6, -0.12);
    ctx.fill();
    ctx.restore();
  }

  function drawRifle(ctx, x, y, angle, t, firing, recoil) {
    ctx.save();
    ctx.translate(x - (recoil || 0), y);
    ctx.rotate(angle || 0);
    // Stock.
    ctx.beginPath();
    ctx.moveTo(-15.5, -0.5);
    ctx.lineTo(-13, -4.6);
    ctx.lineTo(-4.4, -4.2);
    ctx.lineTo(-3.4, 2.2);
    ctx.lineTo(-10.5, 3.2);
    ctx.closePath();
    fillStroke(ctx, '#3c4046', INK_DEEP, 2.0);
    // Hand grip.
    rrPath(ctx, -4.4, 1.4, 5.4, 8.2, 1.6);
    fillStroke(ctx, '#282c31', INK_DEEP, 1.7);
    // Curved magazine.
    ctx.beginPath();
    ctx.moveTo(6.2, 1.2);
    ctx.lineTo(11.2, 1.2);
    ctx.quadraticCurveTo(12.4, 6.2, 14.2, 10.2);
    ctx.lineTo(10.2, 11.2);
    ctx.quadraticCurveTo(8.0, 6.4, 6.2, 1.2);
    ctx.closePath();
    fillStroke(ctx, '#484d54', INK_DEEP, 1.9);
    // Receiver.
    rrPath(ctx, -5.2, -6.2, 22.4, 8.2, 2.4);
    fillStroke(ctx, '#50565e', INK_DEEP, 2.0);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    rrPath(ctx, -3.4, -5.0, 18.4, 1.8, 0.9);
    ctx.fill();
    // Handguard with ribs.
    rrPath(ctx, 17.0, -4.8, 12.0, 5.7, 2.0);
    fillStroke(ctx, '#2c3035', INK_DEEP, 1.9);
    ctx.strokeStyle = 'rgba(190, 205, 220, 0.36)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(20 + i * 3.1, -3.4);
      ctx.lineTo(20 + i * 3.1, 0);
      ctx.stroke();
    }
    // Sight, barrel, muzzle brake.
    ctx.fillStyle = '#1d2023';
    ctx.fillRect(28.5, -8.1, 2.3, 5.0);
    ctx.fillRect(29.0, -2.6, 10.0, 3.0);
    rrPath(ctx, 37.5, -3.6, 4.2, 5.0, 1.2);
    fillStroke(ctx, '#17191c', INK_DEEP, 1.5);
    // Sling.
    ctx.strokeStyle = '#8d6b43';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10.5, 2.3);
    ctx.quadraticCurveTo(0, 8.6, 15.8, 1.6);
    ctx.stroke();
    // Trigger guard.
    ctx.strokeStyle = INK_DEEP;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1.6, 4.4, 2.7, -0.2, PI * 0.92);
    ctx.stroke();
    if (firing) drawMuzzleFlash(ctx, 42.5, -1.2, t);
    ctx.restore();
  }

  function drawCasings(ctx, t, burstT, originX, originY) {
    for (let i = 0; i < 3; i += 1) {
      const age = burstT - i * 0.075;
      if (age < 0 || age > 0.4) continue;
      const px = originX + age * 48;
      const py = originY - age * 66 + age * age * 175;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(age * 15 + i * 0.8);
      ctx.globalAlpha = clamp(1 - age / 0.44, 0, 1);
      rrPath(ctx, -1.7, -1.05, 3.4, 2.1, 0.7);
      fillStroke(ctx, '#ffd36b', '#7c4a13', 0.8);
      ctx.restore();
    }
  }

  function drawWalkie(ctx, x, y, rot, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    rrPath(ctx, -6.2, -11.5, 12.4, 22, 3.2);
    fillStroke(ctx, '#30353b', INK_DEEP, 2.0);
    ctx.fillStyle = '#1d2024';
    rrPath(ctx, -5.0, -3.4, 10.0, 8.6, 1.6);
    ctx.fill();
    ctx.strokeStyle = '#7e8994';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-3.6, -2.0 + i * 1.9);
      ctx.lineTo(3.6, -2.0 + i * 1.9);
      ctx.stroke();
    }
    // Antenna and knob.
    ctx.strokeStyle = INK_DEEP;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.8, -11.2);
    ctx.lineTo(4.6, -22.5);
    ctx.stroke();
    ctx.strokeStyle = '#343a41';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(3.8, -11.2);
    ctx.lineTo(4.6, -22.5);
    ctx.stroke();
    ctx.fillStyle = '#ffd24b';
    rrPath(ctx, -4.8, -10.2, 3.2, 2.1, 0.8);
    ctx.fill();
    const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 5.2));
    ctx.fillStyle = 'rgba(109, 255, 154, ' + (0.45 + blink * 0.55) + ')';
    ctx.beginPath();
    ctx.arc(-1.2, -9.0, 1.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d8dde2';
    rrPath(ctx, 1.2, -7.2, 2.0, 2.0, 0.6);
    ctx.fill();
    ctx.restore();
  }

  function drawSignalArcs(ctx, x, y, t) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const phase = ((t * 1.6 + i * 0.22) % 1 + 1) % 1;
      const r = 5 + i * 4.2;
      ctx.globalAlpha = (1 - phase) * (0.3 + i * 0.2) + 0.1;
      ctx.strokeStyle = '#ffb52b';
      ctx.lineWidth = 2.2 - i * 0.35;
      ctx.beginPath();
      ctx.arc(x, y, r, -1.28, -0.24);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r, PI - 0.24 + PI * 0, PI + 1.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawThoughtBubble(ctx, cx, cy, t) {
    // Trailing little puffs from the head to the cloud bubble.
    ctx.save();
    for (const b of [[-22, 11, 2.5], [-18, 5, 3.1]]) {
      ctx.beginPath();
      ctx.arc(cx + b[0], cy + b[1], b[2], 0, TAU);
      fillStroke(ctx, CREAM, BUBBLE_LINE, 1.6);
    }
    // Cloud silhouette: filled lobes then a rounded outline.
    ctx.beginPath();
    ctx.arc(cx - 8.5, cy - 6.4, 8.2, 0, TAU);
    ctx.arc(cx + 8.6, cy - 6.1, 7.7, 0, TAU);
    ctx.arc(cx - 10.2, cy + 3.4, 8.0, 0, TAU);
    ctx.arc(cx + 10.0, cy + 3.2, 7.8, 0, TAU);
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.5, 17.6, 13.4, 0, 0, TAU);
    ctx.fillStyle = CREAM;
    ctx.fill();
    // Clip contents to the bubble oval.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.5, 16.2, 12.0, 0, 0, TAU);
    ctx.clip();
    // Mini rain cloud.
    ctx.fillStyle = '#7f98ae';
    ctx.beginPath();
    ctx.arc(cx - 4.2, cy - 4.4, 4.0, 0, TAU);
    ctx.arc(cx + 0.6, cy - 6.0, 4.8, 0, TAU);
    ctx.arc(cx + 5.2, cy - 4.2, 3.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8ea8bd';
    rrPath(ctx, cx - 5, cy - 4.2, 11.4, 4.4, 2.2);
    ctx.fill();
    // Falling raindrops.
    ctx.strokeStyle = RAIN_BLUE;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i += 1) {
      const fall = ((t * 0.95 + i * 0.5) % 1 + 1) % 1;
      const ry = cy + 1.2 + fall * 8.6;
      const rx = cx - 3.2 + i * 6.4;
      ctx.globalAlpha = 1 - Math.max(0, fall - 0.72) / 0.28;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 2.3);
      ctx.lineTo(rx, ry + 1.4);
      ctx.stroke();
    }
    ctx.restore();
    // Bubble outline and little shine.
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.5, 17.4, 13.2, 0, 0, TAU);
    ctx.strokeStyle = BUBBLE_LINE;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 7.2, cy - 6.6, 8.6, PI * 1.05, PI * 1.36);
    ctx.stroke();
    ctx.restore();
  }

  function drawAlertBadge(ctx, cx, cy, type, t) {
    const pulse = 1 + 0.055 * Math.sin(t * 6.4);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    const col = type === 'error' ? '#e2443f' : '#ffb52b';
    ctx.beginPath();
    ctx.arc(0, 1.3, 12.6, 0, TAU);
    ctx.fillStyle = 'rgba(36, 18, 14, 0.18)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 12.0, 0, TAU);
    fillStroke(ctx, col, INK_DEEP, 2.2);
    ctx.beginPath();
    ctx.arc(0, 0, 9.6, 0, TAU);
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (type === 'error') {
      ctx.beginPath();
      ctx.moveTo(-4.2, -4.2);
      ctx.lineTo(4.2, 4.2);
      ctx.moveTo(4.2, -4.2);
      ctx.lineTo(-4.2, 4.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -5.8);
      ctx.lineTo(0, 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 5.1, 1.8, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawZChar(ctx, x, y, s, color, outline) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const draw = () => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x + s, y + s);
    };
    ctx.strokeStyle = INK_DEEP;
    ctx.lineWidth = s * 0.36 + 1.6;
    draw();
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.30;
    draw();
    ctx.stroke();
    ctx.restore();
  }

  function drawZzz(ctx, t) {
    const rise = (Math.sin(t * 1.7) * 0.5 + 0.5) * 3.2;
    drawZChar(ctx, 83, 37 - rise * 0.4, 7.2, '#fff1bd', INK_DEEP);
    drawZChar(ctx, 91.5, 26 - rise * 0.75, 9.4, GOLD, INK_DEEP);
    drawZChar(ctx, 100.5, 12 - rise, 11.8, GOLD, INK_DEEP);
  }

  function drawConfetti(ctx, t) {
    const bits = [
      [22, 24, GOLD, 0.0], [34, 11, RED_LIGHT, 1.3], [103, 12, GOLD, 2.1],
      [115, 37, '#80d7ff', 3.0], [17, 58, '#ffffff', 4.2], [111, 80, RED, 5.0],
      [24, 90, GOLD, 5.7],
    ];
    ctx.save();
    for (let i = 0; i < bits.length; i += 1) {
      const b = bits[i];
      const ph = t * 2.2 + b[3];
      const x = b[0] + Math.sin(ph) * 3.2;
      const y = b[1] + Math.cos(ph * 1.2) * 3.0;
      const a = 0.62 + 0.3 * Math.sin(ph * 1.5);
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ph * 0.7);
      if (i % 3 === 0) {
        drawStar(ctx, 0, 0, 3.7, 1.55, 5, 0, b[2], 'rgba(60, 30, 16, 0.34)', 0.7);
      } else if (i % 3 === 1) {
        rrPath(ctx, -2.7, -1.1, 5.4, 2.2, 0.8);
        fillStroke(ctx, b[2], 'rgba(60, 30, 16, 0.3)', 0.7);
      } else {
        drawSpark(ctx, 0, 0, 4.4, b[2], ph);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawDuffel(ctx) {
    ctx.save();
    ctx.translate(-21, -9.5);
    ctx.rotate(-0.16);
    const g = ctx.createLinearGradient(-16, -11, 12, 11);
    g.addColorStop(0, '#6d7b54');
    g.addColorStop(0.6, OLIVE);
    g.addColorStop(1, OLIVE_DARK);
    rrPath(ctx, -15, -8.5, 30, 17, 8);
    fillStroke(ctx, g, INK, 2.2);
    ctx.strokeStyle = '#c8a469';
    ctx.lineWidth = 2.1;
    for (const x of [-7, 6]) {
      ctx.beginPath();
      ctx.moveTo(x, -8);
      ctx.lineTo(x, 8);
      ctx.stroke();
    }
    rrPath(ctx, -4.5, -4.8, 9, 5.5, 1.8);
    fillStroke(ctx, '#b99760', INK, 1.4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    rrPath(ctx, -11.5, -6.2, 7, 2.2, 1.1);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * The eight action states
   * ------------------------------------------------------------------ */

  function drawIdle(ctx, t) {
    const bob = Math.sin(t * 2.15) * 0.75;
    drawShadow(ctx, 64, 117.5, 25, 0.18);
    ctx.save();
    ctx.translate(64, 118 + bob);
    drawScarfTail(ctx, t, -1, -13, -55, 25, 2.0, 0.2);
    drawLegsStand(ctx);
    drawTorso(ctx);
    drawArm(ctx, [[-15, -55], [-21, -44], [-18, -33]], { handR: 5.8 });
    drawArm(ctx, [[15, -55], [21, -44], [18, -33]], { watch: true, handR: 5.8 });
    drawHeadAt(ctx, 0, -80, 0.018 * Math.sin(t * 1.8), 'idle', t);
    ctx.restore();
    // Quiet sparkle.
    const glint = (Math.sin(t * 2.2) + 1) * 0.5;
    if (glint > 0.25) {
      ctx.save();
      ctx.globalAlpha = (glint - 0.25) * 0.95;
      drawSpark(ctx, 94, 28, 2.6 + glint * 1.6, GOLD, t * 0.6);
      drawSpark(ctx, 24, 63, 1.7, '#ffffff', -t * 0.5);
      ctx.restore();
    }
  }

  function drawThinking(ctx, t) {
    const bob = Math.sin(t * 1.8) * 0.55;
    drawShadow(ctx, 62, 117.5, 25, 0.17);
    ctx.save();
    ctx.translate(62, 118 + bob);
    drawScarfTail(ctx, t, -1, -13, -55, 25, 1.7, 0.8);
    drawLegsStand(ctx);
    drawTorso(ctx);
    // Left arm folded across the waist.
    drawArm(ctx, [[-15, -55], [-20, -44], [1, -39.5]], { handR: 5.5 });
    drawHeadAt(ctx, 0, -80, -0.085, 'thinking', t);
    // Right hand resting at the chin (drawn after the head).
    drawArm(ctx, [[15, -55], [25, -46], [12, -62.5]], { watch: true, handR: 5.4 });
    ctx.restore();
    drawThoughtBubble(ctx, 102, 22, t);
  }

  function drawWorking(ctx, t) {
    const cyc = ((t % 0.95) + 0.95) % 0.95;
    const firing = cyc < 0.62;
    const recoil = firing ? 1.05 + 0.4 * Math.sin(cyc * 62) : 0;
    const bob = Math.sin(t * 6.2) * 0.35;
    // Speed lines behind the fighter.
    ctx.save();
    ctx.lineCap = 'round';
    const lines = [[12, 78, 30, 78, 0.42], [17, 88, 32, 88, 0.32], [8, 96, 24, 96, 0.25], [20, 69, 31, 69, 0.22]];
    for (let i = 0; i < lines.length; i += 1) {
      const l = lines[i];
      const shift = ((t * 36 + i * 9) % 12);
      ctx.strokeStyle = 'rgba(255, 180, 86, ' + l[4] + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(l[0] - shift, l[1]);
      ctx.lineTo(l[2] - shift, l[3]);
      ctx.stroke();
    }
    ctx.restore();
    drawShadow(ctx, 54, 118, 31, 0.18);
    ctx.save();
    ctx.translate(52, 118 + bob);
    drawScarfTail(ctx, t, -1, -13, -54, 28, 2.8, 0.6 + t * 0.2);
    drawLegsAction(ctx);
    drawTorso(ctx);
    // Both arms first without hands, then the rifle, then the fists on top.
    drawArm(ctx, [[-15, -55], [-3, -47], [37, -49.5]], { noHand: true });
    drawArm(ctx, [[15, -55], [23, -45], [25.4, -50.5]], { noHand: true, watch: true });
    drawRifle(ctx, 22, -48, 0.04, t, firing, recoil);
    drawFist(ctx, 25.4 - recoil, -50.5, 5.5);
    drawFist(ctx, 37, -49.5, 5.5);
    drawHeadAt(ctx, 0, -80, -0.02, 'focused', t);
    drawCasings(ctx, t, cyc, 36 - recoil, -54.5);
    ctx.restore();
    if (firing) {
      // A small amber glow near the muzzle ties the rifle into the fire mode.
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.beginPath();
      ctx.arc(111, 68, 21, 0, TAU);
      const gg = ctx.createRadialGradient(111, 68, 2, 111, 68, 21);
      gg.addColorStop(0, 'rgba(255, 173, 66, 0.23)');
      gg.addColorStop(1, 'rgba(255, 173, 66, 0)');
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawConducting(ctx, t) {
    const bob = Math.sin(t * 1.9) * 0.55;
    drawShadow(ctx, 51, 117.5, 28, 0.18);
    ctx.save();
    ctx.translate(48, 118 + bob);
    drawScarfTail(ctx, t, -1, -13, -55, 26, 2.2, 0.4);
    drawLegsStand(ctx);
    drawTorso(ctx);
    // Left fist planted on the hip.
    drawArm(ctx, [[-15, -55], [-23, -45], [-13.2, -36.5]], { handR: 5.8 });
    // Pole and flag stand behind the right forearm.
    drawFlagPole(ctx, 35, 1, 46, -107);
    drawFlag(ctx, 46, -107, 1, 29, 22.5, t);
    drawHeadAt(ctx, 0, -80, 0.035, 'proud', t);
    drawArm(ctx, [[15, -55], [24.5, -53], [39.2, -46]], { noHand: true, watch: true });
    drawFist(ctx, 39.2, -46, 5.5);
    ctx.restore();
    // A little gold accent near the flag.
    const gl = 0.65 + 0.35 * Math.sin(t * 2.8);
    ctx.save();
    ctx.globalAlpha = gl;
    drawSpark(ctx, 112, 15, 3.2, GOLD, t * 0.5);
    ctx.restore();
  }

  function drawNotification(ctx, t) {
    const bob = Math.sin(t * 5.0) * 0.7;
    drawShadow(ctx, 64, 117.5, 25.5, 0.18);
    ctx.save();
    ctx.translate(64, 118 + bob);
    drawScarfTail(ctx, t, -1, -13, -55, 26, 2.6, 1.1 + t * 0.15);
    drawLegsStand(ctx);
    drawTorso(ctx);
    // Left hand cupped beside the mouth.
    drawArm(ctx, [[-15, -55], [-21, -45], [-3.5, -54]], { handR: 5.4 });
    drawHeadAt(ctx, 0, -80, 0.045 * Math.sin(t * 3.1), 'wide', t);
    // Right arm brings the walkie-talkie up to the ear.
    drawArm(ctx, [[15, -55], [25.5, -50], [23.2, -67.2]], { noHand: true, watch: true });
    drawWalkie(ctx, 24.4, -81.5, -0.08, t);
    drawFist(ctx, 23.2, -67.4, 5.3);
    drawSignalArcs(ctx, 29.2, -103, t);
    ctx.restore();
    drawAlertBadge(ctx, 104, 22, 'alert', t);
  }

  function drawError(ctx, t) {
    const bob = Math.sin(t * 1.9) * 0.45;
    drawShadow(ctx, 62, 117.5, 28, 0.17);
    ctx.save();
    ctx.translate(62, 129 + bob);
    drawScarfTail(ctx, t, -1, -13, -55, 21, 1.1, 0.6);
    drawLegsSeated(ctx);
    drawTorso(ctx);
    // Left arm droops onto the knee.
    drawArm(ctx, [[-15, -55], [-22.5, -42], [-13, -25.5]], { handR: 5.5 });
    drawHeadAt(ctx, 0, -80, -0.07 + 0.025 * Math.sin(t * 3.3), 'spiral', t);
    // Right arm scratches the back of the head.
    drawArm(ctx, [[15, -55], [25, -70], [17, -93]], { noHand: true, watch: true });
    drawFist(ctx, 17, -93.5, 5.2);
    ctx.restore();
    // Smoke puffs above the head.
    const puff = (t * 0.45) % 1;
    for (let i = 0; i < 3; i += 1) {
      const u = (puff + i * 0.34) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - u) * 0.65;
      ctx.fillStyle = '#97a2ad';
      ctx.beginPath();
      ctx.arc(89 + i * 4.5 - u * 3, 25 - u * 15, 2.4 + u * 3.2, 0, TAU);
      ctx.arc(93 + i * 4.5 - u * 3, 24 - u * 15, 2.0 + u * 2.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    drawAlertBadge(ctx, 105, 24, 'error', t);
  }

  function drawHappy(ctx, t) {
    const jump = 5 + Math.abs(Math.sin(t * 4.4)) * 4.5;
    const rot = Math.sin(t * 4.4) * 0.025;
    drawShadow(ctx, 64, 117.5, 24 * (1 - jump * 0.018), 0.15);
    ctx.save();
    ctx.translate(64, 118 - jump);
    ctx.rotate(rot);
    drawScarfTail(ctx, t, -1, -13, -55, 30, 3.6, 0.4 + t * 0.28);
    drawLegsJump(ctx);
    drawTorso(ctx);
    // Left fist punches the air.
    drawArm(ctx, [[-15, -55], [-24, -64], [-25.5, -82]], { handR: 5.8 });
    // Pole + flag held high at the right.
    drawFlagPole(ctx, 26, -2, 34, -102);
    drawFlag(ctx, 34, -102, 1, 29, 22, t);
    drawHeadAt(ctx, 0, -80, 0.07 * Math.sin(t * 4.4 + 0.4), 'happy', t);
    drawArm(ctx, [[15, -55], [23.5, -56], [30.2, -61]], { noHand: true, watch: true });
    drawFist(ctx, 30.2, -61, 5.5);
    ctx.restore();
    drawConfetti(ctx, t);
  }

  function drawSleeping(ctx, t) {
    const bob = Math.sin(t * 1.55) * 0.85;
    drawShadow(ctx, 64, 117.5, 31, 0.17);
    ctx.save();
    ctx.translate(64, 128 + bob);
    drawDuffel(ctx);
    drawScarfTail(ctx, t, -1, -12, -55, 20, 0.9, 0.2);
    drawLegsSeated(ctx);
    drawTorso(ctx);
    // Both hands folded loosely in the lap.
    drawArm(ctx, [[-15, -55], [-19.5, -42], [-4.5, -32.5]], { handR: 5.5 });
    drawArm(ctx, [[15, -55], [19.5, -42], [4.5, -32.5]], { watch: true, handR: 5.5 });
    drawHeadAt(ctx, -4.5, -80, -0.21 + 0.025 * Math.sin(t * 1.55), 'sleep', t);
    ctx.restore();
    drawZzz(ctx, t);
  }

  function drawMascot(ctx, state, t) {
    const known = STATES.indexOf(state) >= 0 ? state : 'idle';
    ctx.save();
    if (known === 'thinking') drawThinking(ctx, t);
    else if (known === 'working') drawWorking(ctx, t);
    else if (known === 'conducting') drawConducting(ctx, t);
    else if (known === 'notification') drawNotification(ctx, t);
    else if (known === 'error') drawError(ctx, t);
    else if (known === 'happy') drawHappy(ctx, t);
    else if (known === 'sleeping') drawSleeping(ctx, t);
    else drawIdle(ctx, t);
    ctx.restore();
  }

  function draw(canvas, state, time, options) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const opts = options || {};
    const known = STATES.indexOf(state) >= 0 ? state : 'idle';
    const raw = Number.isFinite(Number(time)) ? Number(time) : 0;
    // Reduced-motion users get a representative, fully painted pose.
    const t = opts.reducedMotion ? 0.62 : Math.max(0, raw);
    ctx.save();
    ctx.setTransform(W / 128, 0, 0, H / 128, 0, 0);
    ctx.clearRect(0, 0, 128, 128);
    ctx.imageSmoothingEnabled = true;
    ctx.lineJoin = 'round';
    drawMascot(ctx, known, t);
    ctx.restore();
  }

  return { W, H, STATES, draw };
}

/*
 * dsh-huawei-style — animated 战狼 (Wolf Warrior) weather strip.
 *
 * A looping, hand-drawn cartoon action animation inside the shallow bottom
 * strip of the 160px composer weather band:
 *   run in → leap → fire two bursts → hold the red flag high → charge off.
 * The hero is a tiny cartoon reinterpretation of the Wolf Warrior poster the
 * user supplied (buzz cut, torn olive sleeveless shirt, red scarf, dog tags,
 * dark cargo trousers, boots) carrying a five-star red flag and a rifle.
 *
 * Everything is deterministic Canvas 2D for a given time so reduced-motion
 * mode freezes a representative, non-firing flag pose.  The whole drawing is
 * clipped to the band above the composer card: it never paints the card body,
 * never touches the DOM, pointer events, layout or host styles.
 */
function createHuaweiWarwolfArt() {
  'use strict';

  const TAU = Math.PI * 2;
  const CYCLE = 8.0;
  const REDUCED_TIME = 5.35; // flag-holder pose, no muzzle flash
  const MAX_SESSION_RISE = 56;
  const MAX_HERO_RISE = 40;
  const RUN_END = 1.35;
  const JUMP_END = 2.25;
  const LAND_END = 2.55;
  const FIRE_END = 4.45;
  const GRAB_END = 4.72;
  const FLAG_END = 6.55;
  const EXIT_END = 7.55;
  const DESIGN_TOP = 92;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeIn = (u) => Math.pow(clamp(u, 0, 1), 2.3);
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  const INK = '#321d17';
  const INK_DEEP = '#1f1210';
  const SKIN = '#e7a372';
  const SKIN_LIGHT = '#f7c18f';
  const SKIN_SHADE = '#c47e50';
  const HAIR = '#241a18';
  const HAIR_HI = '#534139';
  const SHIRT = '#5b6745';
  const SHIRT_LIGHT = '#7a875f';
  const SHIRT_DARK = '#39442c';
  const PANTS = '#2e353a';
  const PANTS_HI = '#46525b';
  const PANTS_DARK = '#1d2226';
  const BOOT = '#2b1c17';
  const BOOT_HI = '#5b3b2d';
  const RED = '#e32927';
  const RED_LIGHT = '#ff5d47';
  const RED_DARK = '#9d171a';
  const RED_DEEP = '#5a1114';
  const GOLD = '#ffd84b';
  const GOLD_DARK = '#b77b1f';
  const SILVER = '#dfe6ea';

  const FIRE = {
    light: {
      glow: ['rgba(255, 126, 42, 0.10)', 'rgba(255, 164, 74, 0.035)', 'rgba(255, 164, 74, 0)'],
      back: ['rgba(214, 64, 22, 0.22)', 'rgba(232, 94, 32, 0.13)', 'rgba(244, 128, 48, 0)'],
      mid: ['rgba(246, 102, 30, 0.25)', 'rgba(252, 150, 44, 0.14)', 'rgba(255, 196, 84, 0)'],
      core: ['rgba(255, 186, 62, 0.27)', 'rgba(255, 220, 122, 0.13)', 'rgba(255, 246, 196, 0)'],
      rim: ['rgba(206, 76, 26, 0)', 'rgba(206, 76, 26, 0.38)', 'rgba(246, 154, 58, 0.48)', 'rgba(206, 76, 26, 0.36)', 'rgba(206, 76, 26, 0)'],
      rimGlow: 'rgba(255, 132, 46, 0.10)',
      ember: 'rgba(236, 104, 34, 0.78)',
      emberHot: 'rgba(255, 212, 124, 0.82)',
      heroShadow: 'rgba(92, 36, 12, 0.20)',
    },
    dark: {
      glow: ['rgba(255, 106, 24, 0.15)', 'rgba(255, 162, 62, 0.055)', 'rgba(255, 162, 62, 0)'],
      back: ['rgba(190, 48, 16, 0.28)', 'rgba(224, 82, 22, 0.16)', 'rgba(242, 120, 38, 0)'],
      mid: ['rgba(244, 88, 22, 0.32)', 'rgba(255, 140, 34, 0.18)', 'rgba(255, 196, 78, 0)'],
      core: ['rgba(255, 184, 60, 0.32)', 'rgba(255, 224, 130, 0.15)', 'rgba(255, 248, 208, 0)'],
      rim: ['rgba(255, 132, 44, 0)', 'rgba(255, 132, 44, 0.46)', 'rgba(255, 204, 110, 0.58)', 'rgba(255, 132, 44, 0.42)', 'rgba(255, 132, 44, 0)'],
      rimGlow: 'rgba(255, 132, 40, 0.13)',
      ember: 'rgba(255, 142, 54, 0.82)',
      emberHot: 'rgba(255, 228, 152, 0.88)',
      heroShadow: 'rgba(0, 0, 0, 0.36)',
    },
  };

  /* ------------------------------------------------------------------ *
   * Low translucent fire bed (kept from the reviewed shallow-strip pass)
   * ------------------------------------------------------------------ */

  function flameLayer(ctx, width, band, time, count, seed, hMin, hMax, wMin, wMax, colors, cornerFade, scale, maxRise) {
    for (let i = 0; i < count; i += 1) {
      const s = seed + i * 17.31;
      const lane = clamp((i + 0.5 + (hash(s + 21) - 0.5) * 0.55) / count, 0, 1);
      const edge = cornerFade ? Math.min(1, Math.max(0, lane * 8), Math.max(0, (1 - lane) * 8)) : 1;
      const cx = (lane + (hash(s + 1) - 0.5) * (0.9 / count)) * width;
      const flick = 0.58 + 0.24 * Math.sin(time * (1.7 + hash(s + 5) * 1.5) + hash(s + 6) * TAU)
        + 0.18 * Math.sin(time * (3.6 + hash(s + 7) * 2.0) + hash(s + 8) * TAU);
      const h = Math.min(maxRise, Math.max(4 * scale, (hMin + (hMax - hMin) * flick) * scale));
      const w = (wMin + (wMax - wMin) * hash(s + 9)) * scale;
      const sway = Math.sin(time * (1.1 + hash(s + 10) * 1.2) + hash(s + 11) * TAU) * w * 0.58;
      const tipX = cx + sway + (hash(s + 12) - 0.5) * w * 0.95;
      const grad = ctx.createLinearGradient(0, band, 0, band - h);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.48, colors[1]);
      grad.addColorStop(1, colors[2]);
      ctx.globalAlpha = edge;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - w, band + 1);
      ctx.bezierCurveTo(cx - w * (0.9 + 0.12 * hash(s + 13)), band - h * 0.24, tipX - w * 0.52, band - h * 0.55, tipX, band - h);
      ctx.bezierCurveTo(tipX + w * 0.34, band - h * 0.48, cx + w * (0.84 + 0.12 * hash(s + 14)), band - h * 0.18, cx + w, band + 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFire(ctx, width, band, time, dark, maxRise) {
    const pal = dark ? FIRE.dark : FIRE.light;
    const rise = Math.min(band, Math.max(24, maxRise));
    const top = band - rise;
    const scale = rise / 56;

    const haze = ctx.createLinearGradient(0, band, 0, top);
    haze.addColorStop(0, pal.glow[0]);
    haze.addColorStop(0.55, pal.glow[1]);
    haze.addColorStop(1, pal.glow[2]);
    ctx.fillStyle = haze;
    ctx.fillRect(0, top, width, rise);

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const edgeFade = Math.max(28, width * 0.055);
    const fadeL = ctx.createLinearGradient(0, 0, edgeFade, 0);
    fadeL.addColorStop(0, 'rgba(0,0,0,1)');
    fadeL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fadeL;
    ctx.fillRect(0, top, edgeFade, rise);
    const fadeR = ctx.createLinearGradient(width, 0, width - edgeFade, 0);
    fadeR.addColorStop(0, 'rgba(0,0,0,1)');
    fadeR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fadeR;
    ctx.fillRect(width - edgeFade, top, edgeFade, rise);
    ctx.restore();

    for (let side = 0; side < 2; side += 1) {
      const gx = side === 0 ? width * 0.16 : width * 0.84;
      const poolRadius = Math.min(rise * 1.35, Math.max(44, width * 0.24));
      const rg = ctx.createRadialGradient(gx, band, 2, gx, band, poolRadius);
      rg.addColorStop(0, pal.glow[0]);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, top, width, rise);
    }

    flameLayer(ctx, width, band, time, Math.max(4, Math.ceil(width / 140)), 3.1, 24, 56, 12, 22, pal.back, true, scale, rise);
    flameLayer(ctx, width, band, time, Math.max(5, Math.ceil(width / 100)), 11.7, 12, 36, 7, 14, pal.mid, true, scale, rise);
    flameLayer(ctx, width, band, time, Math.max(3, Math.ceil(width / 180)), 23.4, 5, 20, 4, 9, pal.core, true, scale, rise);

    const embers = clamp(Math.round(width / 90), 4, 14);
    for (let i = 0; i < embers; i += 1) {
      const s = 71.3 + i * 9.17;
      const period = 0.085 + hash(s + 1) * 0.075;
      const u = ((time * period + hash(s + 2)) % 1 + 1) % 1;
      const baseX = ((hash(s + 3) * 0.94 + 0.03) * width) + Math.sin(time * (0.9 + hash(s + 4)) + u * 5.2) * (8 + hash(s + 5) * 10);
      const y = band - 3 - u * (rise * 0.9);
      const r = (0.65 + hash(s + 6) * 1.1) * scale * (1 - u * 0.45);
      const fade = Math.pow(Math.sin(Math.PI * u), 0.7);
      ctx.globalAlpha = fade * (dark ? 0.55 : 0.42);
      ctx.fillStyle = i % 3 === 0 ? pal.emberHot : pal.ember;
      ctx.beginPath();
      ctx.arc(baseX, y, r, 0, TAU);
      ctx.fill();
      if (i % 5 === 0) {
        ctx.globalAlpha = fade * 0.12;
        ctx.beginPath();
        ctx.arc(baseX, y, r * 3.1, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    const rim = ctx.createLinearGradient(0, 0, width, 0);
    rim.addColorStop(0, pal.rim[0]);
    rim.addColorStop(0.14, pal.rim[1]);
    rim.addColorStop(0.5, pal.rim[2]);
    rim.addColorStop(0.86, pal.rim[3]);
    rim.addColorStop(1, pal.rim[4]);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass += 1) {
      ctx.beginPath();
      for (let x = 2; x <= width - 2; x += 12) {
        const y = band - 1.2
          - (0.7 + 0.55 * Math.sin(x * 0.045 + time * 2.6) + 0.35 * Math.sin(x * 0.11 - time * 3.4));
        if (x === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pass === 0 ? pal.rimGlow : rim;
      ctx.lineWidth = pass === 0 ? 5.5 : 1.35;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Cartoon action-hero rig (design units: feet at y=0, up = negative y)
   * ------------------------------------------------------------------ */

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function paint(ctx, fill, stroke, lw) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function starPath(ctx, cx, cy, outer, inner, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot - Math.PI / 2 + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outer, inner, points, rot, fill, stroke, lw) {
    starPath(ctx, cx, cy, outer, inner, points, rot);
    paint(ctx, fill, stroke || null, lw || 1);
  }

  function capsule(ctx, pts, width, fill, outline, ow) {
    const edge = outline || INK;
    const border = ow === undefined ? 2.0 : ow;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge;
    ctx.lineWidth = width + border * 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawFist(ctx, x, y, r, skin) {
    const rad = r || 2.9;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    const g = ctx.createRadialGradient(x - rad * 0.3, y - rad * 0.35, rad * 0.12, x, y, rad);
    g.addColorStop(0, SKIN_LIGHT);
    g.addColorStop(0.72, skin || SKIN);
    g.addColorStop(1, SKIN_SHADE);
    paint(ctx, g, INK, 1.9);
  }

  function drawArm(ctx, pts, opts) {
    const o = opts || {};
    capsule(ctx, pts, o.width || 5.2, SKIN, INK, 1.9);
    // Warm highlight on the muscular upper arm.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 236, 204, 0.28)';
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(pts[0][0], pts[1][0], 0.22) - 0.7, lerp(pts[0][1], pts[1][1], 0.22) - 0.7);
    ctx.lineTo(lerp(pts[0][0], pts[1][0], 0.75) - 0.7, lerp(pts[0][1], pts[1][1], 0.75) - 0.7);
    ctx.stroke();
    ctx.restore();
    if (o.watch) {
      const dx = pts[2][0] - pts[1][0];
      const dy = pts[2][1] - pts[1][1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const wx = pts[2][0] - ux * 2.5;
      const wy = pts[2][1] - uy * 2.5;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(Math.atan2(uy, ux));
      rr(ctx, -2.3, -2.7, 4.3, 5.4, 1.3);
      paint(ctx, '#1f2024', INK_DEEP, 1.5);
      ctx.beginPath();
      ctx.arc(-0.2, 0, 1.75, 0, TAU);
      paint(ctx, '#dfeaf1', '#8a969f', 0.9);
      ctx.fillStyle = '#44535d';
      ctx.beginPath();
      ctx.arc(-0.2, 0, 0.55, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    if (!o.noHand) drawFist(ctx, pts[2][0], pts[2][1], o.handR || 2.9);
  }

  function drawBoot(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    ctx.moveTo(-4.2, -1.5);
    ctx.quadraticCurveTo(-4.9, 1.2, -2.5, 2.5);
    ctx.lineTo(4.9, 2.7);
    ctx.quadraticCurveTo(8.2, 2.2, 7.3, -0.3);
    ctx.quadraticCurveTo(6.0, -2.3, 1.2, -2.4);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -2.4, 0, 2.7);
    g.addColorStop(0, BOOT_HI);
    g.addColorStop(0.55, BOOT);
    g.addColorStop(1, '#170f0d');
    paint(ctx, g, INK, 2.0);
    ctx.fillStyle = '#130d0c';
    rr(ctx, -2.8, 2.1, 8.4, 1.4, 0.6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 180, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.2, -1.1);
    ctx.quadraticCurveTo(6.2, -0.5, 6.8, 0.6);
    ctx.stroke();
    ctx.restore();
  }

  function drawHip(ctx, y, w) {
    rr(ctx, -(w || 11.2) / 2, (y || -22.6) - 2.9, w || 11.2, 6.2, 2.5);
    const g = ctx.createLinearGradient(0, -25, 0, -18);
    g.addColorStop(0, PANTS_HI);
    g.addColorStop(0.55, PANTS);
    g.addColorStop(1, PANTS_DARK);
    paint(ctx, g, INK, 2.0);
    ctx.fillStyle = '#181d21';
    rr(ctx, -4.8, -23.4, 9.6, 1.6, 0.6);
    ctx.fill();
    ctx.fillStyle = GOLD_DARK;
    rr(ctx, -1.4, -23.8, 2.8, 2.1, 0.6);
    ctx.fill();
  }

  function drawStandLegs(ctx, crouch) {
    const c = crouch || 0;
    const kneeLeft = -12.5 + c * 1.6;
    const kneeRight = -12.1 + c * 1.6;
    capsule(ctx, [[-3.4, -22], [-7.4, kneeLeft], [-9.2, -2.9]], 5.8, PANTS, INK, 2.0);
    ctx.save();
    ctx.strokeStyle = PANTS_HI;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-5.2, -19.5);
    ctx.lineTo(-7.0, -13.4);
    ctx.stroke();
    ctx.restore();
    drawBoot(ctx, -9.2, -3.0, -0.03);
    capsule(ctx, [[3.4, -22], [7.8, kneeRight], [9.8, -2.9]], 5.8, PANTS, INK, 2.0);
    // Cargo pocket and leg highlight.
    ctx.save();
    rr(ctx, 4.0, -19.6, 3.5, 5.0, 1.0);
    paint(ctx, PANTS_HI, INK, 1.0);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(5.6, -18.5);
    ctx.lineTo(7.2, -12.8);
    ctx.stroke();
    ctx.restore();
    drawBoot(ctx, 9.8, -3.0, 0.03);
    drawHip(ctx, -23.3, 11.3);
  }

  function drawRunLegs(ctx, ph) {
    for (const s of [-1, 1]) {
      const swing = Math.sin(ph + (s > 0 ? 0 : Math.PI));
      const lift = Math.max(0, swing) * 3.2;
      const hip = [s * 2.6, -22];
      const knee = [s * 2.9 + swing * 6.4, -12.0 - Math.max(0, swing) * 1.6];
      const ankle = [s * 2.9 + swing * 11.4, -2.9 - lift];
      capsule(ctx, [hip, knee, ankle], 5.8, PANTS, INK, 2.0);
      ctx.save();
      ctx.strokeStyle = PANTS_HI;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(lerp(hip[0], knee[0], 0.25), lerp(hip[1], knee[1], 0.25) - 0.5);
      ctx.lineTo(lerp(hip[0], knee[0], 0.78), lerp(hip[1], knee[1], 0.78) - 0.5);
      ctx.stroke();
      ctx.restore();
      drawBoot(ctx, ankle[0], ankle[1] - 0.3, clamp(swing * 0.78, -0.62, 0.62));
    }
    drawHip(ctx, -23.0, 11.2);
  }

  function drawJumpLegs(ctx) {
    capsule(ctx, [[-2.6, -22], [-8.3, -16.2], [-12.8, -9.3]], 5.8, PANTS, INK, 2.0);
    drawBoot(ctx, -12.8, -9.6, -0.46);
    capsule(ctx, [[2.8, -22], [9.1, -15.8], [7.1, -7.8]], 5.8, PANTS, INK, 2.0);
    ctx.save();
    rr(ctx, 4.8, -18.6, 3.4, 4.8, 1.0);
    paint(ctx, PANTS_HI, INK, 1.0);
    ctx.restore();
    drawBoot(ctx, 7.1, -8.1, 0.25);
    drawHip(ctx, -22.7, 11.2);
  }

  function drawTorso(ctx) {
    // Bare chest/neck base visible through the torn V-neck and armholes.
    const skin = ctx.createLinearGradient(-8, -43, 8, -22);
    skin.addColorStop(0, SKIN_LIGHT);
    skin.addColorStop(0.55, SKIN);
    skin.addColorStop(1, SKIN_SHADE);
    ctx.beginPath();
    ctx.moveTo(-8.6, -42.4);
    ctx.quadraticCurveTo(0, -44.2, 8.6, -42.4);
    ctx.lineTo(6.2, -22.2);
    ctx.lineTo(-6.2, -22.2);
    ctx.closePath();
    paint(ctx, skin, INK, 2.1);

    // Olive sleeveless torn shirt.
    const shirt = ctx.createLinearGradient(-8, -43, 8, -21);
    shirt.addColorStop(0, SHIRT_LIGHT);
    shirt.addColorStop(0.48, SHIRT);
    shirt.addColorStop(1, SHIRT_DARK);
    ctx.beginPath();
    ctx.moveTo(-8.4, -41.6);
    ctx.lineTo(-4.5, -42.6);
    ctx.quadraticCurveTo(-4.1, -37.0, 0, -34.4);
    ctx.quadraticCurveTo(4.1, -37.0, 4.5, -42.6);
    ctx.lineTo(8.4, -41.6);
    ctx.quadraticCurveTo(9.6, -36.2, 6.4, -31.6);
    ctx.quadraticCurveTo(6.5, -27.0, 5.9, -22.4);
    ctx.lineTo(4.2, -21.2);
    ctx.lineTo(2.5, -22.8);
    ctx.lineTo(0.8, -21.0);
    ctx.lineTo(-0.9, -22.6);
    ctx.lineTo(-2.7, -21.1);
    ctx.lineTo(-4.4, -22.8);
    ctx.lineTo(-5.9, -22.2);
    ctx.quadraticCurveTo(-6.5, -27.0, -6.4, -31.6);
    ctx.quadraticCurveTo(-9.6, -36.2, -8.4, -41.6);
    ctx.closePath();
    paint(ctx, shirt, INK, 2.2);

    // Cloth creases and frayed marks.
    ctx.save();
    ctx.strokeStyle = 'rgba(27, 36, 20, 0.48)';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.6, -32.2);
    ctx.quadraticCurveTo(-3.4, -28.6, -4.4, -25.2);
    ctx.moveTo(4.8, -32.4);
    ctx.quadraticCurveTo(3.9, -29.6, 4.5, -27.0);
    ctx.moveTo(-1.0, -26.4);
    ctx.quadraticCurveTo(0.3, -25.3, 1.5, -26.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 232, 192, 0.20)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6.4, -37);
    ctx.lineTo(-5.3, -30.2);
    ctx.moveTo(5.4, -37.3);
    ctx.lineTo(5.0, -31.6);
    ctx.stroke();
    // Small shoulder tears.
    ctx.fillStyle = SKIN_SHADE;
    ctx.beginPath();
    ctx.moveTo(-8.3, -39.2);
    ctx.lineTo(-5.8, -37.4);
    ctx.lineTo(-6.7, -35.8);
    ctx.lineTo(-9.0, -36.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8.2, -40.4);
    ctx.lineTo(6.5, -38.4);
    ctx.lineTo(6.9, -36.8);
    ctx.lineTo(8.8, -37.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dog-tag chain and two steel tags.
    ctx.save();
    ctx.strokeStyle = '#2a2320';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.0, -42.3);
    ctx.lineTo(-1.3, -36.9);
    ctx.moveTo(5.0, -42.3);
    ctx.lineTo(1.3, -37.0);
    ctx.stroke();
    const tag = (x, y, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      rr(ctx, -1.65, -2.1, 3.3, 4.2, 0.7);
      paint(ctx, SILVER, '#566168', 0.8);
      ctx.fillStyle = '#58636a';
      ctx.beginPath();
      ctx.arc(0, -1.35, 0.34, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    tag(-1.2, -35.2, -0.18);
    tag(1.2, -35.8, 0.14);
    ctx.restore();
  }

  function drawScarfTails(ctx, t, len, amp, phase) {
    const tail = (ox, oy, l, a, ph, width) => {
      const w1 = Math.sin(t * 6.2 + ph) * a;
      const w2 = Math.sin(t * 6.2 + 0.9 + ph) * a * 1.45;
      const w3 = Math.sin(t * 6.2 + 1.8 + ph) * a * 1.65;
      const c1x = ox - l * 0.35;
      const c1y = oy + l * 0.04 + w1;
      const c2x = ox - l * 0.7;
      const c2y = oy + l * 0.10 + w2;
      const ex = ox - l;
      const ey = oy + l * 0.04 + w3;
      const stroke = (color, lw) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
        ctx.stroke();
        ctx.restore();
      };
      stroke(RED_DEEP, width + 1.9);
      stroke(RED_DARK, width);
      stroke(RED, width * 0.58);
    };
    tail(-5.2, -42.6, len, amp, phase, 2.8);
    tail(-4.8, -42.0, len * 0.78, amp * 0.9, phase + 0.8, 2.3);
  }

  function drawScarfBand(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    const stroke = (color, lw) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-6.4, -42.8);
      ctx.quadraticCurveTo(-1, -39.8, 1.2, -42.7);
      ctx.quadraticCurveTo(3.4, -39.9, 6.5, -42.8);
      ctx.stroke();
    };
    stroke(RED_DEEP, 5.6);
    stroke(RED_DARK, 3.8);
    stroke(RED, 2.1);
    ctx.beginPath();
    ctx.arc(-5.6, -42.7, 2.0, 0, TAU);
    paint(ctx, RED, RED_DEEP, 1.3);
    ctx.restore();
  }

  function drawHead(ctx, expr, tilt) {
    ctx.save();
    ctx.rotate(tilt || 0);
    // Ears.
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 8.2, 0.8, 1.75, 2.5, s * 0.1, 0, TAU);
      paint(ctx, SKIN_SHADE, INK, 1.7);
    }
    // Face.
    const fg = ctx.createLinearGradient(-7, -9, 7, 9);
    fg.addColorStop(0, SKIN_LIGHT);
    fg.addColorStop(0.55, SKIN);
    fg.addColorStop(1, SKIN_SHADE);
    ctx.beginPath();
    ctx.ellipse(0, 0.3, 8.2, 9.1, 0, 0, TAU);
    paint(ctx, fg, INK, 2.1);
    // Buzz-cut hair cap.
    const hg = ctx.createLinearGradient(-6, -10, 5, -2);
    hg.addColorStop(0, HAIR_HI);
    hg.addColorStop(0.45, HAIR);
    hg.addColorStop(1, '#18100f');
    ctx.beginPath();
    ctx.moveTo(-8.4, -1.7);
    ctx.bezierCurveTo(-9.6, -7.8, -5.8, -11.1, 0, -11.3);
    ctx.bezierCurveTo(5.8, -11.1, 9.6, -7.8, 8.4, -1.7);
    ctx.quadraticCurveTo(6.6, -4.2, 3.6, -4.4);
    ctx.quadraticCurveTo(1.2, -5.5, -0.8, -4.8);
    ctx.quadraticCurveTo(-4.6, -4.6, -8.4, -1.7);
    ctx.closePath();
    paint(ctx, hg, INK_DEEP, 1.85);
    // Bristle highlights.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 234, 212, 0.24)';
    ctx.lineWidth = 0.75;
    ctx.lineCap = 'round';
    for (const b of [[-5.6, -6.4, -4.7, -8.2], [-2.2, -8.2, -1.4, -9.7], [2.4, -8.1, 3.3, -9.5], [5.7, -6.2, 6.6, -7.5]]) {
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[2], b[3]);
      ctx.stroke();
    }
    ctx.restore();
    // Sideburns.
    ctx.fillStyle = HAIR;
    ctx.beginPath();
    ctx.moveTo(-8.2, -2.0);
    ctx.lineTo(-7.0, 0.2);
    ctx.lineTo(-6.5, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8.2, -2.0);
    ctx.lineTo(7.0, 0.2);
    ctx.lineTo(6.5, -3.2);
    ctx.closePath();
    ctx.fill();

    // Brows.
    ctx.save();
    ctx.strokeStyle = HAIR;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'proud' || expr === 'run') {
      ctx.moveTo(-6.0, -1.9);
      ctx.quadraticCurveTo(-4.2, -2.6, -1.9, -1.3);
      ctx.moveTo(6.0, -1.9);
      ctx.quadraticCurveTo(4.2, -2.6, 1.9, -1.3);
    } else {
      ctx.moveTo(-6.2, -1.4);
      ctx.lineTo(-1.9, -0.2);
      ctx.moveTo(6.2, -1.4);
      ctx.lineTo(1.9, -0.2);
    }
    ctx.stroke();
    ctx.restore();

    // Eyes.
    const eye = (cx) => {
      ctx.beginPath();
      ctx.ellipse(cx, 1.05, 1.35, 1.75, 0, 0, TAU);
      paint(ctx, '#fffaf2', INK, 0.75);
      ctx.beginPath();
      ctx.arc(cx + (expr === 'jump' ? 0.3 : 0.28), 1.2, 0.85, 0, TAU);
      ctx.fillStyle = '#3c2417';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 0.08, 0.82, 0.3, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    };
    eye(-3.05);
    eye(3.25);

    // Nose.
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 48, 28, 0.7)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.3, 2.2);
    ctx.quadraticCurveTo(1.2, 3.2, 0.1, 3.6);
    ctx.stroke();
    ctx.restore();

    // Mouth.
    ctx.save();
    ctx.lineCap = 'round';
    if (expr === 'jump') {
      ctx.beginPath();
      ctx.ellipse(0.6, 5.0, 1.25, 1.35, 0.08, 0, TAU);
      paint(ctx, '#5d2222', INK, 0.9);
    } else if (expr === 'fire') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-1.8, 4.8);
      ctx.lineTo(2.8, 4.5);
      ctx.stroke();
    } else if (expr === 'proud') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-2.2, 4.3);
      ctx.quadraticCurveTo(0.5, 6.1, 3.4, 4.0);
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-2.0, 4.6);
      ctx.quadraticCurveTo(0.4, 5.8, 2.8, 4.4);
      ctx.stroke();
    }
    ctx.restore();

    // Cheek warmth.
    ctx.save();
    ctx.fillStyle = 'rgba(214, 96, 74, 0.17)';
    ctx.beginPath();
    ctx.ellipse(-5.3, 4.1, 1.8, 1.0, 0, 0, TAU);
    ctx.ellipse(5.5, 4.1, 1.8, 1.0, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawFlagCloth(ctx, tipX, tipY, dir, fw, fh, t, amp) {
    const a = amp === undefined ? 1.1 : amp;
    const edgeY = (u, v) => tipY + v * fh + Math.sin(t * 7.2 + u * 3.4 + v * 0.8) * a * u;
    const px = (u) => tipX + dir * u * fw;
    const clothPath = () => {
      ctx.beginPath();
      ctx.moveTo(tipX, edgeY(0, 0));
      for (let i = 1; i <= 12; i += 1) ctx.lineTo(px(i / 12), edgeY(i / 12, 0));
      for (let i = 1; i <= 4; i += 1) ctx.lineTo(px(1), edgeY(1, i / 4));
      for (let i = 11; i >= 0; i -= 1) ctx.lineTo(px(i / 12), edgeY(i / 12, 1));
      ctx.closePath();
    };
    clothPath();
    const g = ctx.createLinearGradient(tipX, tipY, px(1), tipY + fh);
    g.addColorStop(0, '#ff5744');
    g.addColorStop(0.48, RED);
    g.addColorStop(1, '#96121a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#670f14';
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Fold highlights and shade.
    ctx.save();
    clothPath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 192, 152, 0.32)';
    ctx.lineWidth = 1.15;
    for (const u of [0.3, 0.58, 0.82]) {
      ctx.beginPath();
      for (let i = 0; i <= 5; i += 1) {
        const x = px(u);
        const y = edgeY(u, i / 5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(70, 8, 13, 0.34)';
    for (const u of [0.43, 0.7]) {
      ctx.beginPath();
      for (let i = 0; i <= 5; i += 1) {
        const x = px(u);
        const y = edgeY(u, i / 5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // Five yellow stars.
    const fp = (u, v) => [px(u), edgeY(u, v)];
    const big = fp(0.21, 0.31);
    const sr = fh * 0.155;
    drawStar(ctx, big[0], big[1], sr, sr * 0.41, 5, dir > 0 ? 0 : Math.PI, '#ffe04a');
    for (const sm of [[0.41, 0.12], [0.5, 0.29], [0.45, 0.51], [0.34, 0.67]]) {
      const p = fp(sm[0], sm[1]);
      const aim = Math.atan2(big[1] - p[1], big[0] - p[0]);
      drawStar(ctx, p[0], p[1], sr * 0.37, sr * 0.15, 5, aim + Math.PI / 2, '#ffe04a');
    }
  }

  function drawPole(ctx, bx, by, tx, ty, finialAtTip) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#462617';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = '#bd8b56';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.58)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(bx - 0.5, by);
    ctx.lineTo(tx - 0.5, ty);
    ctx.stroke();
    if (finialAtTip) drawStar(ctx, tx, ty - 1.6, 2.7, 1.15, 5, 0, GOLD, '#6a4315', 0.9);
    ctx.restore();
  }

  function drawBackFlag(ctx, t, streaming) {
    const tipX = 8.2;
    const tipY = -63.0;
    drawFlagCloth(ctx, tipX, tipY, -1, 26, 15, t, streaming ? 2.35 : 1.2);
    drawPole(ctx, -11.5, 0.8, tipX, tipY - 0.4, true);
  }

  function drawRifle(ctx, x, y, angle, t, firing, recoil) {
    ctx.save();
    ctx.translate(x - (recoil || 0), y);
    ctx.rotate(angle || 0);
    // Stock.
    ctx.beginPath();
    ctx.moveTo(-11.2, -0.4);
    ctx.lineTo(-9.4, -3.7);
    ctx.lineTo(-3.2, -3.3);
    ctx.lineTo(-2.5, 1.8);
    ctx.lineTo(-7.7, 2.5);
    ctx.closePath();
    paint(ctx, '#383d42', INK_DEEP, 1.7);
    // Grip.
    rr(ctx, -3.1, 1.1, 4.0, 6.2, 1.2);
    paint(ctx, '#272b30', INK_DEEP, 1.45);
    // Magazine.
    ctx.beginPath();
    ctx.moveTo(4.5, 1.0);
    ctx.lineTo(8.2, 1.0);
    ctx.quadraticCurveTo(9.2, 4.8, 10.8, 7.9);
    ctx.lineTo(7.7, 8.7);
    ctx.quadraticCurveTo(5.9, 5.0, 4.5, 1.0);
    ctx.closePath();
    paint(ctx, '#474d54', INK_DEEP, 1.55);
    // Receiver.
    rr(ctx, -3.8, -4.9, 16.7, 6.3, 1.8);
    paint(ctx, '#51575f', INK_DEEP, 1.65);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    rr(ctx, -2.4, -4.0, 13.7, 1.3, 0.6);
    ctx.fill();
    // Handguard.
    rr(ctx, 12.6, -3.8, 9.0, 4.4, 1.5);
    paint(ctx, '#2c3035', INK_DEEP, 1.55);
    ctx.strokeStyle = 'rgba(195, 210, 224, 0.38)';
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(14.8 + i * 2.3, -2.6);
      ctx.lineTo(14.8 + i * 2.3, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d2023';
    ctx.fillRect(21.0, -6.3, 1.8, 4.0);
    ctx.fillRect(21.5, -2.1, 8.0, 2.2);
    rr(ctx, 28.2, -2.8, 3.4, 3.8, 0.9);
    paint(ctx, '#16181b', INK_DEEP, 1.25);
    // Sling.
    ctx.strokeStyle = '#8e6b42';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-7.6, 1.9);
    ctx.quadraticCurveTo(0, 6.0, 11.8, 1.2);
    ctx.stroke();
    ctx.strokeStyle = INK_DEEP;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(1.2, 3.3, 1.9, -0.2, Math.PI * 0.92);
    ctx.stroke();
    if (firing) {
      // Muzzle flash.
      const mx = 32.0;
      const my = -1.2;
      const k = 0.72 + 0.28 * hash(Math.floor(t * 46));
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.08 + 0.14 * Math.sin(t * 41));
      const fg = ctx.createRadialGradient(0, 0, 0.4, 0, 0, 17.5);
      fg.addColorStop(0, 'rgba(255, 255, 236, 1)');
      fg.addColorStop(0.24, 'rgba(255, 230, 132, 0.98)');
      fg.addColorStop(0.58, 'rgba(255, 146, 42, 0.9)');
      fg.addColorStop(1, 'rgba(255, 92, 16, 0)');
      ctx.fillStyle = fg;
      starPath(ctx, 0, 0, 17.0 * k, 4.6, 7, 0.14);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 248, 200, 0.96)';
      starPath(ctx, 1.0, 0, 9.2 * k, 2.4, 6, -0.12);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCasings(ctx, t, burstT, originX, originY) {
    for (let i = 0; i < 3; i += 1) {
      const age = burstT - i * 0.07;
      if (age < 0 || age > 0.4) continue;
      const px = originX + age * 34;
      const py = originY - age * 44 + age * age * 112;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(age * 15 + i * 0.8);
      ctx.globalAlpha = clamp(1 - age / 0.44, 0, 1);
      rr(ctx, -1.25, -0.8, 2.5, 1.6, 0.5);
      paint(ctx, '#ffd36b', '#7c4a13', 0.6);
      ctx.restore();
    }
  }

  function drawDust(ctx, t, x, y) {
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const u = ((t * 1.4 + i * 0.31) % 1 + 1) % 1;
      ctx.globalAlpha = (1 - u) * 0.34;
      ctx.fillStyle = 'rgba(203, 157, 112, 0.8)';
      ctx.beginPath();
      ctx.arc(x - 2 - u * 9, y - 1.2 - u * 3.5, 1.2 + u * 1.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSpeedStreaks(ctx, t, x) {
    ctx.save();
    ctx.lineCap = 'round';
    const items = [[0.28, 0, 7], [0.5, 4, 5], [0.68, -2, 4]];
    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      ctx.strokeStyle = 'rgba(255, 190, 100, 0.34)';
      ctx.lineWidth = 0.85;
      const off = ((t * 18 + i * 4) % 7);
      ctx.beginPath();
      ctx.moveTo(x - 12 - off, it[0] * 3 + it[1]);
      ctx.lineTo(x - 12 - off - it[2], it[0] * 3 + it[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeroShadow(ctx, pal) {
    ctx.save();
    ctx.translate(0, 0.5);
    ctx.scale(1, 0.25);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    g.addColorStop(0, pal.heroShadow);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Action poses
   * ------------------------------------------------------------------ */

  function drawRunPose(ctx, t, ph, opts) {
    const o = opts || {};
    drawBackFlag(ctx, t, true);
    drawRunLegs(ctx, ph);
    // Scarf tails stream back first, band later.
    drawScarfTails(ctx, t, 17, 1.8 + (o.fast ? 1.2 : 0), 0.3);
    drawTorso(ctx);
    const swingR = Math.sin(ph);
    const swingL = -swingR;
    drawArm(ctx, [[-7.2, -41], [-10.4 + swingL * 4.6, -34.4], [-8.8 + swingL * 9.6, -29.4 + Math.abs(swingL) * 1.4]], {});
    drawArm(ctx, [[7.2, -41], [10.4 + swingR * 4.6, -34.4], [8.8 + swingR * 9.6, -29.4 + Math.abs(swingR) * 1.4]], { watch: true });
    drawScarfBand(ctx);
    // Neck and head.
    ctx.save();
    ctx.translate(0, -51.2);
    rr(ctx, -2.7, 8.4, 5.4, 4.5, 1.5);
    paint(ctx, SKIN_SHADE, INK, 1.8);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -51.2);
    drawHead(ctx, 'run', 0.035);
    ctx.restore();
    if (o.fast) drawSpeedStreaks(ctx, t, 0);
    drawDust(ctx, t, -6, -0.2);
  }

  function drawJumpPose(ctx, t) {
    drawBackFlag(ctx, t, true);
    drawJumpLegs(ctx);
    drawScarfTails(ctx, t, 19, 2.7, 0.9);
    drawTorso(ctx);
    // Trailing arm.
    drawArm(ctx, [[-7.2, -41], [-12.2, -46.6], [-11.4, -53.7]], {});
    drawScarfBand(ctx);
    ctx.save();
    ctx.translate(0, -51.2);
    rr(ctx, -2.7, 8.4, 5.4, 4.5, 1.5);
    paint(ctx, SKIN_SHADE, INK, 1.8);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -51.2);
    drawHead(ctx, 'jump', 0.07);
    ctx.restore();
    // Forward arm holding the rifle upward.
    drawArm(ctx, [[7.2, -41], [12.2, -42.6], [14.8, -48.0]], { noHand: true, watch: true });
    drawRifle(ctx, 12.8, -45.2, -0.48, t, false, 0);
    drawFist(ctx, 14.8, -48.0, 2.8);
  }

  function drawStandPose(ctx, t, crouch, mode) {
    drawBackFlag(ctx, t, mode === 'ready');
    drawStandLegs(ctx, crouch);
    drawScarfTails(ctx, t, mode === 'ready' ? 13 : 16, 1.1, 0.5);
    drawTorso(ctx);
    if (mode === 'ready') {
      // Stowing the rifle low while stepping up to the pole.
      drawArm(ctx, [[-7.2, -41], [-12.3, -34.2], [-6.1, -28.8]], {});
      drawArm(ctx, [[7.2, -41], [11.0, -35.5], [8.2, -31.6]], { noHand: true, watch: true });
      drawRifle(ctx, 3.6, -32.1, 0.72, t, false, 0);
      drawFist(ctx, 8.2, -31.6, 2.8);
      drawScarfBand(ctx);
      drawNeckHead(ctx, 'proud', 0.02);
    } else {
      // Braced firing stance.
      const localT = t - LAND_END;
      const cyc = ((localT % 0.95) + 0.95) % 0.95;
      const firing = cyc < 0.62;
      const recoil = firing ? 0.75 + 0.4 * Math.sin(cyc * 64) : 0;
      drawArm(ctx, [[-7.2, -41], [4.2, -36.7], [15.2 - recoil, -37.2]], { noHand: true });
      drawArm(ctx, [[7.2, -41], [12.8, -35.4], [5.8 - recoil, -36.0]], { noHand: true, watch: true });
      drawRifle(ctx, 2.2, -36.2, 0.02, t, firing, recoil);
      drawFist(ctx, 5.8 - recoil, -36.0, 2.75);
      drawFist(ctx, 15.2 - recoil, -37.2, 2.75);
      drawScarfBand(ctx);
      drawNeckHead(ctx, 'fire', -0.025);
      drawCasings(ctx, t, cyc, 12.0 - recoil, -40.2);
    }
  }

  function drawNeckHead(ctx, expr, tilt) {
    ctx.save();
    ctx.translate(0, -51.2);
    rr(ctx, -2.7, 8.4, 5.4, 4.5, 1.5);
    paint(ctx, SKIN_SHADE, INK, 1.8);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -51.2);
    drawHead(ctx, expr, tilt);
    ctx.restore();
  }

  function drawFlagPose(ctx, t) {
    drawStandLegs(ctx, 0);
    drawScarfTails(ctx, t, 15, 1.5, 0.4 + t * 0.15);
    drawTorso(ctx);
    // Soft warm halo behind the flag hero.
    ctx.save();
    const halo = ctx.createRadialGradient(14, -54, 4, 14, -54, 38);
    halo.addColorStop(0, 'rgba(255, 178, 84, 0.14)');
    halo.addColorStop(0.55, 'rgba(255, 128, 48, 0.055)');
    halo.addColorStop(1, 'rgba(255, 128, 48, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(14, -54, 38, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Upright flagpole + big waving five-star red flag.
    const tipX = 14.0;
    const tipY = -86.8;
    drawFlagCloth(ctx, tipX, tipY, 1, 25.2, 16.2, t, 1.25);
    drawPole(ctx, 10.4, 0.4, tipX, tipY - 0.4, true);
    // Left fist on the hip.
    drawArm(ctx, [[-7.2, -41], [-12.3, -34.1], [-6.2, -28.6]], {});
    drawScarfBand(ctx);
    drawNeckHead(ctx, 'proud', 0.055 + 0.012 * Math.sin(t * 2.2));
    // Right arm holds the pole.
    drawArm(ctx, [[7.2, -41], [12.5, -37.6], [11.6, -33.2]], { noHand: true, watch: true });
    drawFist(ctx, 11.6, -33.2, 2.8);
    // Small gold/red celebratory motes drifting around the flag.
    const motes = [[4, -76, GOLD, 0.0], [24, -79, '#fff2b4', 1.1], [35, -63, GOLD, 2.1], [28, -48, RED_LIGHT, 3.0], [-9, -62, GOLD, 4.2], [3, -58, '#fff2b4', 5.1]];
    ctx.save();
    for (let i = 0; i < motes.length; i += 1) {
      const m = motes[i];
      const ph2 = t * 1.9 + m[3];
      const mx = m[0] + Math.sin(ph2) * 2.2;
      const my = m[1] - ((t * 3.4 + i * 2.2) % 7) + Math.cos(ph2) * 0.9;
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(ph2 * 1.6);
      drawStar(ctx, mx, my, i % 2 === 0 ? 1.8 : 1.35, i % 2 === 0 ? 0.75 : 0.55, 4, ph2 * 0.5, m[2]);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * Timeline
   * ------------------------------------------------------------------ */

  function drawHero(ctx, width, band, time, dark, pal, maxRise, heroMode) {
    const rise = Math.min(band, Math.max(24, maxRise));
    const u = (rise - 2) / DESIGN_TOP;
    const groundY = band - 2;
    const stageX = width - Math.max(46, Math.min(90, width * 0.095));
    const runStart = heroMode ? stageX - 17 : Math.max(24, stageX - Math.max(130, width * 0.29));
    const t = ((time % CYCLE) + CYCLE) % CYCLE;

    let mode = '';
    let x = stageX;
    let lift = 0;
    let ph = 0;
    let fast = false;
    let crouch = 0;

    if (t < RUN_END) {
      mode = 'run';
      const p = t / RUN_END;
      x = lerp(runStart, stageX - 10, easeInOut(p));
      lift = Math.abs(Math.sin(p * 4.4 * Math.PI + 0.4)) * 1.35;
      ph = 0.4 + p * 4.6 * Math.PI;
    } else if (t < JUMP_END) {
      mode = 'jump';
      const p = (t - RUN_END) / (JUMP_END - RUN_END);
      x = lerp(stageX - 10, stageX, easeOut(p));
      lift = Math.sin(p * Math.PI) * 9.2;
    } else if (t < LAND_END) {
      mode = 'fire';
      crouch = 1 - (t - JUMP_END) / (LAND_END - JUMP_END);
      x = stageX;
    } else if (t < FIRE_END) {
      mode = 'fire';
      x = stageX;
    } else if (t < GRAB_END) {
      mode = 'ready';
      x = stageX;
    } else if (t < FLAG_END) {
      mode = 'flag';
      x = stageX;
      lift = Math.sin(t * 2.3) * 0.32;
    } else if (t < EXIT_END) {
      mode = 'run';
      fast = true;
      const p = (t - FLAG_END) / (EXIT_END - FLAG_END);
      x = stageX + easeIn(p) * (width - stageX + 74);
      lift = Math.abs(Math.sin(p * 3.8 * Math.PI + 0.3)) * 1.55;
      ph = 0.3 + p * 4.0 * Math.PI;
    } else {
      return;
    }

    ctx.save();
    ctx.globalAlpha = heroMode ? 0.93 : 0.95;
    ctx.translate(x, groundY);
    ctx.scale(u, u);
    drawHeroShadow(ctx, pal);
    ctx.translate(0, -lift);
    if (mode === 'run') drawRunPose(ctx, t, ph, { fast });
    else if (mode === 'jump') drawJumpPose(ctx, t);
    else if (mode === 'fire') drawStandPose(ctx, t, crouch, 'fire');
    else if (mode === 'ready') drawStandPose(ctx, t, 0, 'ready');
    else if (mode === 'flag') drawFlagPose(ctx, t);
    ctx.restore();
  }

  function render(ctx, options) {
    if (!ctx) return;
    const opts = options || {};
    const width = Math.max(0, Number(opts.width) || 0);
    const band = Math.max(0, Number(opts.band) || 160);
    if (width <= 0 || band <= 0) return;
    const dark = !!opts.dark;
    const reduced = !!opts.reduced;
    const heroMode = !!opts.hero;
    const t = reduced ? REDUCED_TIME : Math.max(0, Number(opts.time) || 0);
    const pal = dark ? FIRE.dark : FIRE.light;
    const maxRise = Math.min(band, heroMode ? MAX_HERO_RISE : MAX_SESSION_RISE);

    ctx.save();
    // Hard guarantee: flames, embers and the hero never paint over the card
    // body or any control; only the weather band above the card top edge.
    ctx.beginPath();
    ctx.rect(0, 0, width, band);
    ctx.clip();
    ctx.globalAlpha = 1;
    drawFire(ctx, width, band, t, dark, maxRise);
    drawHero(ctx, width, band, t, dark, pal, maxRise, heroMode);
    ctx.restore();
  }

  return { render, CYCLE, REDUCED_TIME, MAX_SESSION_RISE, MAX_HERO_RISE };
}

/*
 * Composer weather runtime for dsh-huawei-style.
 * Adapted from dsh-composer-weather v0.1.2
 * https://github.com/moonmoonCL/dsh-composer-weather
 * Copyright (c) 2026 dsh-composer-weather contributors.
 * Licensed under the MIT License; see LICENSE-dsh-composer-weather.txt.
 *
 * Changes: embedded as a factory inside the host plugin bundle, slot ids and
 * storage key are namespaced, registration happens through dsh-huawei-style's
 * existing apply(ctx), and Canvas sprite creation is guarded for headless tests.
 * The snow rendering and animation engine is otherwise unchanged.
 * Wolf Warrior mode, its flame/hero renderer and the four-way config card
 * are original additions for dsh-huawei-style.
 */
function createHuaweiComposerWeather(require) {
    const React = require('react');
    const h = React.createElement;
    // react-dom is part of the DSH browser shared-module table. Keep the
    // import optional so an unusual host without it still gets the session
    // overlay rather than failing the whole plugin.
    let createPortal = null;
    try {
      const ReactDOM = require('react-dom');
      if (ReactDOM && typeof ReactDOM.createPortal === 'function') createPortal = ReactDOM.createPortal;
    } catch {
      createPortal = null;
    }

    const PACKAGE = 'dsh-huawei-style';
    const NS = 'huawei-weather';
    const STORAGE_KEY = 'dsh.huaweiComposerWeather.v1';
    const DEFAULT_WEATHER = 'auto';
    const BAND = 160;
    const RIDGE_STEP = 2;
    const MAX_RIDGE = 4.6;
    const TAU = Math.PI * 2;
    const warwolfArt = createHuaweiWarwolfArt();

    /* ------------------------------------------------------------------ *
     * Bilingual runtime copy (configuration card)
     * ------------------------------------------------------------------ */

    const STRINGS = {
      en: {
        title: 'Weather',
        hint: 'Choose the weather above the composer: Auto follows the session state between light snow, fine rain, Wolf Warrior and Off; you can also pin any one mode. It is ambient animation only: it never reads your draft, never handles clicks or keys, and never restyles the composer.',
        snow: 'Snow',
        rain: 'Rain',
        auto: 'Auto',
        warwolf: 'Wolf Warrior',
        off: 'Off',
        snowDesc: 'Snow dust, a thin snow rim, and delicate frost in two corners. Quiet and cool.',
        rainDesc: 'Fine slanted rain with tiny rings where drops meet the top rim. Clear and light.',
        autoDesc: 'Follow the session automatically: snow when idle, rain while thinking or on alerts, Wolf Warrior while executing or celebrating, and Off during a quiet minute.',
        warwolfDesc: 'Low-opacity flames and embers in a shallow strip above the composer, with a tiny cartoon Wolf Warrior raising the red flag, running, jumping and firing. It stays click-through and hides while you scroll away from the latest message.',
        offDesc: 'Turn off the weather animation above the composer.',
        current: 'Current: ',
        saved: 'Saved in this browser.',
        saveFailed: 'Applied on this page, but the browser could not save this choice.',
      },
      zh: {
        title: '天气',
        hint: '输入框上方天气：自动会随会话状态在细雪、细雨、战狼与关闭之间切换，也可以手动固定任意一种。它只做纯氛围动画：不读取输入内容，不接管点击或按键，也不改动输入框样式。',
        snow: '细雪',
        rain: '细雨',
        auto: '自动',
        warwolf: '战狼',
        off: '关闭',
        snowDesc: '雪尘、薄雪檐与两角霜花，安静清冷。',
        rainDesc: '细斜雨丝落在上沿，溅起一圈圈很小的水环，清透轻盈。',
        autoDesc: '跟随会话状态自动切换：空闲时细雪，思考、等待或出错时细雨，执行任务与完成时战狼，静置一分钟后关闭。',
        warwolfDesc: '输入框上沿浅窄区域里的低透明度火焰与火星，配一名举着红旗奔跑、跳跃、开枪的卡通战狼；不拦截点击，向上翻阅历史消息时自动隐藏。',
        offDesc: '关闭输入框上方的天气动画，界面保持原样。',
        current: '当前：',
        saved: '选择已保存在此浏览器。',
        saveFailed: '已在本页生效，但浏览器未能保存这个选择。',
      },
    };

    /* ------------------------------------------------------------------ *
     * Small shared preference store
     * ------------------------------------------------------------------ */

    function normalizeWeather(value) {
      return value === 'auto' || value === 'snow' || value === 'rain' || value === 'warwolf' || value === 'off' ? value : null;
    }

    function readStoredWeather() {
      try {
        return normalizeWeather(window.localStorage.getItem(STORAGE_KEY)) || DEFAULT_WEATHER;
      } catch {
        return DEFAULT_WEATHER;
      }
    }

    let currentPreference = readStoredWeather();
    let autoWeatherState = 'idle';
    let currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
    const weatherListeners = new Set();

    function getWeather() {
      return currentWeather;
    }

    function getWeatherPreference() {
      return currentPreference;
    }

    function subscribeWeather(listener) {
      weatherListeners.add(listener);
      return () => {
        weatherListeners.delete(listener);
      };
    }

    function emitWeather() {
      for (const listener of Array.from(weatherListeners)) {
        try {
          listener();
        } catch {
          /* one bad subscriber must not stop the others */
        }
      }
    }

    function setWeather(next) {
      const valid = normalizeWeather(next);
      if (!valid) return false;
      let saved = true;
      try {
        window.localStorage.setItem(STORAGE_KEY, valid);
      } catch {
        saved = false;
      }
      const previousPreference = currentPreference;
      const previousWeather = currentWeather;
      currentPreference = valid;
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      if (previousPreference !== currentPreference || previousWeather !== currentWeather) emitWeather();
      return saved;
    }

    function setAutoWeatherState(state) {
      const next = normalizeAutoWeatherState(state);
      if (next === autoWeatherState) return;
      autoWeatherState = next;
      if (currentPreference !== 'auto') return;
      const nextWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      if (nextWeather !== currentWeather) {
        currentWeather = nextWeather;
        emitWeather();
      }
    }

    function clearAutoWeatherState() {
      setAutoWeatherState('idle');
    }

    function refreshWeatherFromStorage() {
      const next = readStoredWeather();
      if (next === currentPreference) return;
      currentPreference = next;
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      emitWeather();
    }

    function useWeather() {
      const [value, setValue] = React.useState(getWeatherPreference);
      React.useEffect(
        () => subscribeWeather(() => setValue(getWeatherPreference())),
        [],
      );
      return value;
    }

    /* ------------------------------------------------------------------ *
     * Math helpers
     * ------------------------------------------------------------------ */

    function mulberry32(seed) {
      let a = seed >>> 0;
      return function rand() {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

    function smoothstep(edge0, edge1, value) {
      const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    }

    function isDarkTheme() {
      return document.body.hasAttribute('data-ds-dark-theme');
    }

    /* ------------------------------------------------------------------ *
     * Pre-rendered sprites (one per theme, reused by every frame)
     * ------------------------------------------------------------------ */

    function makeSnowSprite(theme) {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
      const cv = document.createElement('canvas');
      if (!cv || typeof cv.getContext !== 'function') return null;
      cv.width = 32;
      cv.height = 32;
      const g = cv.getContext('2d');
      if (!g) return null;
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      if (theme === 'dark') {
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.2, 'rgba(255,255,255,0.96)');
        grad.addColorStop(0.42, 'rgba(242,249,255,0.52)');
        grad.addColorStop(0.7, 'rgba(226,241,255,0.12)');
        grad.addColorStop(1, 'rgba(226,241,255,0)');
      } else {
        grad.addColorStop(0, 'rgba(74,136,210,0.98)');
        grad.addColorStop(0.22, 'rgba(93,153,222,0.9)');
        grad.addColorStop(0.5, 'rgba(130,182,238,0.4)');
        grad.addColorStop(0.78, 'rgba(166,205,246,0.08)');
        grad.addColorStop(1, 'rgba(166,205,246,0)');
      }
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      return cv;
    }

    const snowSprites = {
      dark: makeSnowSprite('dark'),
      light: makeSnowSprite('light'),
    };

    function drawSoftHaze(target, cx, cy, rx, ry, rgb, peakAlpha) {
      target.save();
      target.translate(cx, cy);
      target.scale(1, ry / rx);
      const grad = target.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, `rgba(${rgb},${peakAlpha})`);
      grad.addColorStop(0.42, `rgba(${rgb},${(peakAlpha * 0.38).toFixed(4)})`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      target.fillStyle = grad;
      target.beginPath();
      target.arc(0, 0, rx, 0, TAU);
      target.fill();
      target.restore();
    }

    /* ================================================================== *
     * Ambient engine
     *
     * The canvas is local to the weather surface: y = 0..BAND is the sky
     * band above the composer; the composer card occupies y = BAND..BAND+h.
     * The session surface and the blank-session fallback share this engine.
     * ================================================================== */

    function createAmbientEngine(canvas, options = {}) {
      if (!canvas || typeof canvas.getContext !== 'function') return null;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const heroSurface = !!options.hero;
      const getWeatherValue = typeof options.getWeather === 'function' ? options.getWeather : getWeather;
      const subscribeWeatherValue = typeof options.subscribeWeather === 'function'
        ? options.subscribeWeather
        : subscribeWeather;
      // Optional background slice for the blank home: the main Canvas owns the
      // full simulation, and this second Canvas mirrors only its sky band so
      // that it can sit behind the host's hero content.
      const skyCanvas = options.skyCanvas && typeof options.skyCanvas.getContext === 'function'
        ? options.skyCanvas
        : null;
      const skyCtx = skyCanvas ? skyCanvas.getContext('2d') : null;

      let width = 0;
      let height = 0;
      let radius = 24;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      let weather = normalizeWeather(getWeatherValue()) || DEFAULT_WEATHER;
      let dark = isDarkTheme();
      let time = 0;
      let destroyed = false;
      let active = true;
      let running = false;
      let rafId = 0;
      let nextFrameAt = 0;
      let lastDrawAt = 0;
      let visible = true;

      const motionQuery = null;
      // Always animate: the plugin's animation is explicitly requested.
      let reduced = false;

      let snowFlakes = [];
      let ridge = [];
      let frostLayer = null;
      let frostLayerKey = '';
      let rainDrops = [];
      let rainRipples = [];

      /* ---------- local geometry ---------- */

      const bandBottom = () => BAND;
      const leftEdge = () => 10;
      const rightEdge = () => width - 10;

      function contourTop(x) {
        const r = Math.min(radius, width * 0.5, height * 0.5);
        if (x < r) {
          const dx = r - x;
          return BAND + r - Math.sqrt(Math.max(0, r * r - dx * dx));
        }
        if (x > width - r) {
          const dx = x - (width - r);
          return BAND + r - Math.sqrt(Math.max(0, r * r - dx * dx));
        }
        return BAND;
      }

      function shoulderEnvelope(localX) {
        const margin = 10;
        const ramp = 24;
        return smoothstep(margin, margin + ramp, localX)
          * smoothstep(margin, margin + ramp, width - localX);
      }

      /* ============================================================== *
       * SNOW
       * ============================================================== */

      function baselineAt(localX, t) {
        const drift = t * 0.03;
        const wave = 1.7
          + 0.46 * Math.sin(localX * 0.046 + 0.6 + drift)
          + 0.28 * Math.sin(localX * 0.112 + 2.1 - drift * 0.6)
          + 0.14 * Math.cos(localX * 0.205 + 0.4);
        return clamp(wave, 0.55, 2.8) * shoulderEnvelope(localX);
      }

      function resetRidge() {
        const cols = Math.max(8, Math.ceil(width / RIDGE_STEP) + 1);
        ridge = new Array(cols);
        for (let i = 0; i < cols; i += 1) {
          ridge[i] = baselineAt(Math.min(width, i * RIDGE_STEP), time);
        }
      }

      function ridgeHeightAt(x) {
        if (ridge.length < 3) return 0;
        if (x <= 10 || x >= width - 10) return 0;
        const pos = clamp(x / RIDGE_STEP, 0, ridge.length - 1);
        const i0 = Math.floor(pos);
        const i1 = Math.min(ridge.length - 1, i0 + 1);
        return Math.max(0, ridge[i0] * (1 - (pos - i0)) + ridge[i1] * (pos - i0));
      }

      function depositSnow(x, spriteSize) {
        if (ridge.length < 4) return;
        const env = shoulderEnvelope(x);
        if (env < 0.04) return;
        const center = Math.round(x / RIDGE_STEP);
        const cap = MAX_RIDGE * (0.35 + 0.65 * env);
        const gain = 0.2 + spriteSize * 0.042;
        for (let d = -3; d <= 3; d += 1) {
          const idx = center + d;
          if (idx < 0 || idx >= ridge.length) continue;
          const weight = Math.exp(-(d * d) / (2 * 1.55 * 1.55));
          const room = clamp(1 - ridge[idx] / cap, 0, 1);
          ridge[idx] = Math.min(cap, ridge[idx] + gain * weight * Math.pow(room, 1.25));
        }
      }

      function relaxRidge(dt) {
        if (ridge.length < 4) return;
        const smooth = Math.min(1, dt * 1.3);
        const melt = 1 - Math.exp(-dt * 0.72);
        const regrow = 1 - Math.exp(-dt * 0.18);
        for (let i = 1; i < ridge.length - 1; i += 1) {
          const localX = Math.min(width, i * RIDGE_STEP);
          const env = shoulderEnvelope(localX);
          const cap = MAX_RIDGE * (0.35 + 0.65 * env);
          const avg = (ridge[i - 1] + ridge[i + 1]) * 0.5;
          ridge[i] += (avg - ridge[i]) * smooth;
          const base = baselineAt(localX, time);
          if (ridge[i] > base) ridge[i] -= (ridge[i] - base) * melt;
          else ridge[i] += (base - ridge[i]) * regrow;
          ridge[i] = clamp(ridge[i], 0, cap);
        }
        ridge[0] = 0;
        ridge[ridge.length - 1] = 0;
      }

      function spawnSnowFlake(flake, initial) {
        const depth = 0.25 + Math.random() * 0.75;
        flake.depth = depth;
        flake.x = 12 + Math.random() * Math.max(1, width - 24);
        flake.y = initial
          ? -6 + Math.random() * (BAND - 2)
          : -4 - Math.random() * 26;
        flake.vy = (15 + depth * 24) * (0.9 + Math.random() * 0.2);
        flake.size = 3.2 + depth * 4.0;
        flake.alpha = 0.34 + depth * 0.58;
        flake.phase = Math.random() * TAU;
        flake.swayAmp = 5 + Math.random() * 11 * (0.62 + depth * 0.38);
        flake.swayFreq = 0.55 + Math.random() * 0.65;
        return flake;
      }

      function initSnow() {
        resetRidge();
        buildFrostSpec();
        const count = clamp(Math.round(32 * (width / 820)), 10, 60);
        snowFlakes = Array.from({ length: count }, () => spawnSnowFlake({}, true));
      }

      function stepSnow(dt) {
        const ambientWind = Math.sin(time * 0.19) * 4.2 + Math.sin(time * 0.07 + 1.1) * 2.2;
        const lo = leftEdge();
        const hi = rightEdge();
        for (let i = 0; i < snowFlakes.length; i += 1) {
          const f = snowFlakes[i];
          const swayV = Math.cos(time * f.swayFreq + f.phase) * f.swayAmp * f.swayFreq;
          f.x += (swayV + ambientWind * (0.45 + f.depth * 0.55)) * dt;
          f.y += f.vy * dt;
          if (f.x < lo) f.x += 2 * dt * 14;
          if (f.x > hi) f.x -= 2 * dt * 14;
          const surface = contourTop(f.x) - ridgeHeightAt(f.x) * 0.9;
          if (f.y >= surface) {
            if (f.x > lo && f.x < hi) depositSnow(f.x, f.size);
            spawnSnowFlake(f, false);
            continue;
          }
          if (f.y > BAND + 4 || f.y < -44) spawnSnowFlake(f, false);
        }
        relaxRidge(dt);
      }

      function drawSnowRidge() {
        if (ridge.length < 4) return;
        const cols = ridge.length;
        const bottom = new Array(cols);
        const top = new Array(cols);
        let peak = 0;
        for (let i = 0; i < cols; i += 1) {
          const x = Math.min(width, i * RIDGE_STEP);
          const y = contourTop(x) + 1.1;
          bottom[i] = y;
          top[i] = y - ridge[i] - 1.1;
          if (ridge[i] > peak) peak = ridge[i];
        }
        if (peak < 0.08) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0.5, bottom[0]);
        ctx.lineTo(0.5, top[0]);
        for (let i = 1; i < cols - 1; i += 1) {
          const midX = (i + 0.5) * RIDGE_STEP;
          const midY = (top[i] + top[i + 1]) * 0.5;
          ctx.quadraticCurveTo(i * RIDGE_STEP, top[i], midX, midY);
        }
        ctx.lineTo(Math.min(width, (cols - 1) * RIDGE_STEP), top[cols - 1]);
        for (let i = cols - 1; i >= 0; i -= 1) {
          ctx.lineTo(Math.min(width, i * RIDGE_STEP), bottom[i]);
        }
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, BAND - MAX_RIDGE, 0, BAND + 2);
        if (dark) {
          grad.addColorStop(0, 'rgba(255,255,255,0.99)');
          grad.addColorStop(0.62, 'rgba(246,250,255,0.97)');
          grad.addColorStop(1, 'rgba(213,228,246,0.93)');
          ctx.shadowColor = 'rgba(255,255,255,0.26)';
          ctx.shadowBlur = 5;
        } else {
          grad.addColorStop(0, 'rgba(235,247,255,0.99)');
          grad.addColorStop(0.55, 'rgba(192,225,252,0.97)');
          grad.addColorStop(1, 'rgba(141,191,241,0.93)');
          ctx.shadowColor = 'rgba(93,151,213,0.26)';
          ctx.shadowBlur = 4;
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();

        if (!dark) {
          ctx.save();
          ctx.beginPath();
          for (let i = 1; i < cols - 1; i += 1) {
            const x = Math.min(width, i * RIDGE_STEP);
            const y = contourTop(x) - ridge[i];
            if (i === 1) ctx.moveTo(x, y);
            else {
              const px = (i - 1) * RIDGE_STEP;
              const py = contourTop(px) - ridge[i - 1];
              ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
            }
          }
          const crest = ctx.createLinearGradient(0, 0, width, 0);
          crest.addColorStop(0, 'rgba(92,148,210,0)');
          crest.addColorStop(0.09, 'rgba(92,148,210,0.42)');
          crest.addColorStop(0.91, 'rgba(92,148,210,0.42)');
          crest.addColorStop(1, 'rgba(92,148,210,0)');
          ctx.strokeStyle = crest;
          ctx.lineWidth = 0.7;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
      }

      function renderSnowDust() {
        const sprite = dark ? snowSprites.dark : snowSprites.light;
        for (let i = 0; i < snowFlakes.length; i += 1) {
          const f = snowFlakes[i];
          const fadeIn = smoothstep(0, 26, f.y);
          const fadeOut = 1 - smoothstep(BAND - 3, BAND + 5, f.y);
          const alpha = clamp(f.alpha * fadeIn * fadeOut, 0, 1);
          if (alpha < 0.012) continue;
          ctx.globalAlpha = alpha;
          if (sprite) ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);
        }
        ctx.globalAlpha = 1;
        drawSnowRidge();
      }

      /* ---------- corner frost: generated once per geometry, drawn under content ---------- */

      function buildFrostSpec() {
        const rand = mulberry32(0xF2057);
        const w = Math.max(1, width);
        const hh = Math.max(1, height);
        const needles = [];
        const grains = [];

        function addCorner(kind, cfg) {
          const r = Math.min(cfg.reachX, w * 0.44);
          const ry = Math.min(cfg.reachY, hh * 0.68);
          for (let i = 0; i < cfg.needles; i += 1) {
            let x;
            let y;
            let angle;
            let len;
            const edge = rand();
            if (kind === 'tr') {
              if (edge < 0.57) {
                const dist = Math.pow(rand(), 1.55) * r;
                x = w - dist;
                y = rand() * 1.8;
                angle = Math.PI / 2 + (rand() - 0.56) * 1.0;
                len = (12 + rand() * 52) * (0.5 + 0.5 * (1 - dist / r));
              } else if (edge < 0.955) {
                const dist = Math.pow(rand(), 1.5) * ry;
                x = w - rand() * 1.5;
                y = dist;
                angle = Math.PI - (rand() - 0.44) * 0.86;
                len = (10 + rand() * 40) * (0.48 + 0.52 * (1 - dist / ry));
              } else {
                x = w - 4 - rand() * 6;
                y = 4 + rand() * 6;
                angle = Math.PI * (0.7 + rand() * 0.4);
                len = 32 + rand() * 56;
              }
              x = Math.min(w - 0.5, Math.max(0.5, x));
              y = Math.min(hh - 0.5, Math.max(0.5, y));
            } else {
              if (edge < 0.56) {
                const dist = Math.pow(rand(), 1.5) * r;
                x = dist;
                y = hh - rand() * 1.5;
                angle = -Math.PI / 2 - (rand() - 0.45) * 0.92;
                len = (10 + rand() * 38) * (0.45 + 0.55 * (1 - dist / r));
              } else {
                const dist = Math.pow(rand(), 1.5) * ry;
                x = rand() * 1.5;
                y = hh - dist;
                angle = (rand() - 0.5) * 0.88;
                len = (10 + rand() * 34) * (0.45 + 0.55 * (1 - dist / ry));
              }
              x = Math.min(w - 0.5, Math.max(0.5, x));
              y = Math.min(hh - 0.5, Math.max(0.5, y));
            }
            needles.push({
              x, y, angle, len,
              width: 0.34 + rand() * 0.46,
              alpha: (0.15 + rand() * 0.27) * cfg.alphaScale,
              depth: rand() < cfg.branching ? 2 : 1,
              seed: Math.floor(rand() * 0x7fffffff),
            });
          }
          for (let i = 0; i < cfg.grains; i += 1) {
            let x;
            let y;
            let alpha;
            const dx = Math.pow(rand(), 2.0) * r * 1.18;
            const dy = Math.pow(rand(), 2.15) * ry * 1.12;
            if (kind === 'tr') {
              x = w - dx;
              y = dy;
              alpha = (0.1 + rand() * 0.34) * (1 - 0.5 * dx / (r * 1.18));
            } else {
              x = dx;
              y = hh - dy;
              alpha = (0.08 + rand() * 0.26) * (1 - 0.5 * dx / (r * 1.18));
            }
            if (x < 0 || x > w || y < 0 || y > hh) continue;
            grains.push({
              x, y,
              size: 0.34 + rand() * 0.82,
              alpha: alpha * 1.16 * cfg.alphaScale,
            });
          }
        }

        addCorner('tr', {
          reachX: 205, reachY: 92, needles: 58, grains: 250,
          alphaScale: 1, branching: 0.46,
        });
        addCorner('bl', {
          reachX: 112, reachY: 64, needles: 22, grains: 96,
          alphaScale: 0.72, branching: 0.32,
        });
        paintFrostLayer(needles, grains);
      }

      function drawFern(target, x, y, angle, len, lineWidth, alpha, depth, rand, rgb) {
        const bend = (rand() - 0.5) * 0.58;
        const segments = 5;
        let px = x;
        let py = y;
        target.beginPath();
        target.moveTo(px, py);
        for (let s = 1; s <= segments; s += 1) {
          const t = s / segments;
          const a = angle + bend * t;
          px += Math.cos(a) * (len / segments);
          py += Math.sin(a) * (len / segments);
          target.lineTo(px, py);
        }
        target.strokeStyle = `rgba(${rgb},${clamp(alpha, 0, 1).toFixed(4)})`;
        target.lineWidth = lineWidth;
        target.lineCap = 'round';
        target.lineJoin = 'round';
        target.stroke();
        if (depth > 0) {
          const childCount = 2 + Math.floor(rand() * 2);
          for (let k = 0; k < childCount; k += 1) {
            const t = 0.28 + 0.6 * ((k + rand()) / childCount);
            const a = angle + bend * t * t;
            const bx = x + Math.cos(angle + bend * t * 0.5) * len * t;
            const by = y + Math.sin(angle + bend * t * 0.5) * len * t;
            const side = (k % 2 === 0 ? 1 : -1) * (0.44 + rand() * 0.5);
            const branchLen = len * (0.22 + rand() * 0.3) * (1 - t * 0.35);
            drawFern(target, bx, by, a + side, branchLen, lineWidth * 0.72, alpha * 0.74, depth - 1, rand, rgb);
          }
        }
      }

      function traceCardPath(target, w, hh, r) {
        const rr = Math.min(r, w * 0.5, hh * 0.5);
        target.beginPath();
        target.moveTo(rr, 0);
        target.lineTo(w - rr, 0);
        target.quadraticCurveTo(w, 0, w, rr);
        target.lineTo(w, hh - rr);
        target.quadraticCurveTo(w, hh, w - rr, hh);
        target.lineTo(rr, hh);
        target.quadraticCurveTo(0, hh, 0, hh - rr);
        target.lineTo(0, rr);
        target.quadraticCurveTo(0, 0, rr, 0);
        target.closePath();
      }

      function frostKey() {
        return `${Math.round(width)}|${Math.round(height)}|${Math.round(radius)}|${dpr}|${dark ? 'dark' : 'light'}`;
      }

      function paintFrostLayer(needles, grains) {
        frostLayer = null;
        frostLayerKey = '';
        if (width <= 0 || height <= 0) return;
        const layer = document.createElement('canvas');
        layer.width = Math.max(1, Math.round(width * dpr));
        layer.height = Math.max(1, Math.round(height * dpr));
        const g = layer.getContext('2d');
        if (!g) return;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const pal = dark
          ? { haze: '196,224,255', needle: '232,243,255', grain: '236,246,255', hazePeak: 0.155 }
          : { haze: '104,158,222', needle: '52,112,184', grain: '58,120,192', hazePeak: 0.16 };

        // The whole frost texture is rasterised once into this offscreen layer.
        g.save();
        traceCardPath(g, width, height, radius);
        g.clip();
        drawSoftHaze(g, width, 0, Math.min(230, width * 0.4), Math.min(96, height * 0.7), pal.haze, pal.hazePeak);
        drawSoftHaze(g, 0, height, Math.min(126, width * 0.24), Math.min(68, height * 0.5), pal.haze, pal.hazePeak * (dark ? 0.68 : 0.72));
        for (let i = 0; i < needles.length; i += 1) {
          const n = needles[i];
          drawFern(g, n.x, n.y, n.angle, n.len, n.width, n.alpha, n.depth, mulberry32(n.seed), pal.needle);
        }
        g.fillStyle = `rgb(${pal.grain})`;
        for (let i = 0; i < grains.length; i += 1) {
          const grain = grains[i];
          g.globalAlpha = clamp(grain.alpha, 0, 1);
          g.fillRect(grain.x, grain.y, grain.size, grain.size * 0.9);
        }
        g.globalAlpha = 1;
        g.restore();
        frostLayer = layer;
        frostLayerKey = frostKey();
      }

      function ensureFrostLayer() {
        if (width <= 0 || height <= 0) return false;
        const key = frostKey();
        if (frostLayer && frostLayerKey === key) return true;
        frostLayer = null;
        frostLayerKey = '';
        buildFrostSpec();
        return Boolean(frostLayer && frostLayerKey === key);
      }

      /* ============================================================== *
       * RAIN
       * ============================================================== */

      function rainPalette() {
        return dark
          ? { streak: '176,212,244', rim: '184,220,250', ripple: '194,225,252', streakAlpha: 1.12, rimAlpha: 0.44, rippleAlpha: 0.62 }
          : { streak: '52,107,166', rim: '64,122,184', ripple: '54,114,178', streakAlpha: 0.94, rimAlpha: 0.38, rippleAlpha: 0.56 };
      }

      function spawnDrop(drop, initial) {
        const depth = Math.random();
        drop.x = 8 + Math.random() * Math.max(1, width - 16);
        drop.y = initial ? Math.random() * (BAND + 8) : -8 - Math.random() * 34;
        drop.len = 7 + depth * 10;
        drop.vy = 170 + depth * 160;
        drop.slant = 0.14 + depth * 0.05;
        drop.alpha = (0.16 + depth * 0.34) * rainPalette().streakAlpha;
        drop.width = 0.55 + depth * 0.6;
        return drop;
      }

      function initRain() {
        const count = clamp(Math.round(34 * (width / 820)), 11, 64);
        rainDrops = Array.from({ length: count }, () => spawnDrop({}, true));
        rainRipples = [];
      }

      function stepRain(dt) {
        for (let i = 0; i < rainDrops.length; i += 1) {
          const d = rainDrops[i];
          d.x -= d.vy * d.slant * dt;
          d.y += d.vy * dt;
          if (d.x < leftEdge()) {
            d.x = rightEdge();
            d.y = -Math.random() * 26;
          } else if (d.x > rightEdge()) {
            d.x = leftEdge();
            d.y = -Math.random() * 26;
          }
          const surface = contourTop(d.x);
          if (d.y >= surface) {
            if (d.x > 14 && d.x < width - 14 && d.y < BAND + 14 && rainRipples.length < 30) {
              const life = 0.32 + Math.random() * 0.28;
              rainRipples.push({ x: d.x, y: surface, life, maxLife: life, maxR: 4 + Math.random() * 7 });
            }
            spawnDrop(d, false);
          }
        }
        for (let i = rainRipples.length - 1; i >= 0; i -= 1) {
          const r = rainRipples[i];
          r.life -= dt;
          if (r.life <= 0) rainRipples.splice(i, 1);
        }
      }

      function seedStillRipples() {
        for (let i = 0; i < 4; i += 1) {
          const x = width * (0.18 + i * 0.21) + Math.random() * 30;
          const maxLife = 0.4 + Math.random() * 0.15;
          rainRipples.push({
            x,
            y: contourTop(x),
            life: maxLife * (0.24 + i * 0.15),
            maxLife,
            maxR: 5 + Math.random() * 5,
          });
        }
      }

      function renderRain() {
        const pal = rainPalette();

        // A faint wet sheen along the very top rim.
        ctx.save();
        const rimGrad = ctx.createLinearGradient(0, 0, width, 0);
        rimGrad.addColorStop(0, `rgba(${pal.rim},0)`);
        rimGrad.addColorStop(0.12, `rgba(${pal.rim},${pal.rimAlpha})`);
        rimGrad.addColorStop(0.5, `rgba(${pal.rim},${(pal.rimAlpha * 1.25).toFixed(3)})`);
        rimGrad.addColorStop(0.88, `rgba(${pal.rim},${pal.rimAlpha})`);
        rimGrad.addColorStop(1, `rgba(${pal.rim},0)`);
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(16, BAND - 0.35);
        ctx.lineTo(width - 16, BAND - 0.35);
        ctx.stroke();
        ctx.restore();

        // Fine slanted streaks, each a small soft gradient.
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < rainDrops.length; i += 1) {
          const d = rainDrops[i];
          const fadeIn = smoothstep(0, 22, d.y);
          const fadeOut = 1 - smoothstep(BAND - 4, BAND + 2, d.y);
          const alpha = clamp(d.alpha * fadeIn * fadeOut, 0, 1);
          if (alpha < 0.012) continue;
          const tx = d.x + d.len * d.slant;
          const ty = d.y - d.len;
          const grad = ctx.createLinearGradient(tx, ty, d.x, d.y);
          grad.addColorStop(0, `rgba(${pal.streak},0)`);
          grad.addColorStop(0.35, `rgba(${pal.streak},${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${pal.streak},${alpha.toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = d.width;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }
        ctx.restore();

        // Tiny rings where drops meet the rim.
        ctx.save();
        for (let i = 0; i < rainRipples.length; i += 1) {
          const r = rainRipples[i];
          const p = 1 - clamp(r.life / r.maxLife, 0, 1);
          const ease = 1 - (1 - p) * (1 - p);
          const rr = 1 + (r.maxR - 1) * ease;
          const alpha = Math.pow(1 - p, 1.7) * pal.rippleAlpha * (dark ? 1 : 0.95);
          if (alpha < 0.01) continue;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = `rgb(${pal.ripple})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y + 0.4, rr, Math.max(0.8, rr * 0.3), 0, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* ============================================================== *
       * Simulation / render loop
       * ============================================================== */

      function resetWeather() {
        time = 0;
        if (weather === 'snow') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initSnow();
          rainDrops = [];
          rainRipples = [];
        } else if (weather === 'rain') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initRain();
        } else if (weather === 'warwolf' || weather === 'off') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          rainDrops = [];
          rainRipples = [];
        }
      }

      function step(dt) {
        time += dt;
        if (weather === 'snow') stepSnow(dt);
        else if (weather === 'rain') stepRain(dt);
      }

      function render() {
        if (destroyed || width <= 0 || height <= 0) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, BAND + height);
        ctx.globalAlpha = 1;
        if (weather === 'snow') {
          // Blit the cached frost texture first, then the volatile snow dust
          // and thin rim. No frost vectors are redrawn on animation frames.
          if (ensureFrostLayer() && frostLayer) {
            ctx.drawImage(frostLayer, 0, BAND, width, height);
          }
          renderSnowDust();
        } else if (weather === 'rain') {
          renderRain();
        } else if (weather === 'warwolf') {
          const contentHost = typeof canvas.closest === 'function' ? canvas.closest('[data-conversation-content]') : null;
          const scroller = contentHost && typeof contentHost.querySelector === 'function'
            ? contentHost.querySelector('[data-conversation-scroll]')
            : null;
          const followingTail = !scroller || !!(contentHost.querySelector('[data-chat-following-tail]'));
          if (heroSurface || followingTail) {
            warwolfArt.render(ctx, { width, height, band: BAND, dark, time, reduced, hero: heroSurface });
          }
        }
        ctx.globalAlpha = 1;
        mirrorSky();
      }

      function mirrorSky() {
        if (!skyCanvas || !skyCtx || destroyed) return;
        try {
          const bandPx = Math.min(canvas.height, Math.max(1, Math.round(BAND * dpr)));
          if (skyCanvas.width !== canvas.width) skyCanvas.width = canvas.width;
          if (skyCanvas.height !== bandPx) skyCanvas.height = bandPx;
          skyCtx.setTransform(1, 0, 0, 1, 0, 0);
          skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);
          skyCtx.drawImage(canvas, 0, 0, canvas.width, bandPx, 0, 0, skyCanvas.width, skyCanvas.height);
        } catch {
          // Mirroring only supplies the background band; a transient context
          // failure must never affect the local in-card weather.
        }
      }

      function settleStill() {
        if (weather === 'snow') {
          for (let i = 0; i < 144; i += 1) step(0.05);
        } else if (weather === 'rain') {
          for (let i = 0; i < 60; i += 1) step(0.05);
          rainRipples = [];
          seedStillRipples();
        }
        render();
      }

      function frame(now) {
        if (!running) return;
        rafId = window.requestAnimationFrame(frame);
        if (now + 0.5 < nextFrameAt) return;
        const elapsed = lastDrawAt > 0 ? (now - lastDrawAt) / 1000 : 1 / 60;
        const dt = clamp(elapsed, 0.001, 0.05);
        lastDrawAt = now;
        nextFrameAt = now + 1000 / 60;
        if (reduced || !active || !visible || document.hidden) return;
        step(dt);
        render();
      }

      function wantsToRun() {
        return active && !destroyed && !reduced && visible && !document.hidden;
      }

      function updateRunning() {
        const want = wantsToRun();
        if (want) {
          if (!running) {
            running = true;
            lastDrawAt = 0;
            nextFrameAt = performance.now();
            rafId = window.requestAnimationFrame(frame);
          }
        } else if (running || rafId) {
          running = false;
          if (rafId) window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      /* ---------- geometry / lifecycle ---------- */

      function resize(nextWidth, nextHeight, nextRadius) {
        if (destroyed) return;
        if (!(Number.isFinite(nextWidth) && Number.isFinite(nextHeight))) return;
        const w = Math.max(1, nextWidth);
        const hh = Math.max(1, nextHeight);
        const r = Number.isFinite(nextRadius) ? Math.max(0, nextRadius) : 24;
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
        const widthChanged = width === 0 || Math.abs(w - width) > 0.5;
        const geometryChanged = widthChanged
          || Math.abs(hh - height) > 0.5
          || Math.abs(r - radius) > 0.5
          || nextDpr !== dpr;
        if (!geometryChanged && canvas.width > 0) {
          if (!running) render();
          return;
        }
        width = w;
        height = hh;
        radius = r;
        dpr = nextDpr;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round((BAND + height) * dpr));
        if (skyCanvas) {
          skyCanvas.width = canvas.width;
          skyCanvas.height = Math.max(1, Math.round(BAND * dpr));
        }
        if (widthChanged) {
          resetWeather();
          if (reduced) settleStill();
          else render();
        } else {
          // Height, radius and DPR changes preserve the running simulation;
          // the frost cache invalidates itself from frostKey().
          if (reduced) render();
          else render();
        }
      }

      const unsubscribePreference = subscribeWeatherValue(() => {
        if (destroyed) return;
        const next = normalizeWeather(getWeatherValue()) || DEFAULT_WEATHER;
        if (next === weather) return;
        weather = next;
        resetWeather();
        if (reduced) settleStill();
        else render();
        updateRunning();
      });

      const themeObserver = new MutationObserver(() => {
        if (destroyed) return;
        const next = isDarkTheme();
        if (next === dark) return;
        dark = next;
        render();
      });
      themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] });

      let intersectionObserver = null;
      if (options.target && typeof IntersectionObserver === 'function') {
        intersectionObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.target === options.target) visible = entry.isIntersecting;
            }
            updateRunning();
          },
          { rootMargin: '80px' },
        );
        intersectionObserver.observe(options.target);
      }

      const onVisibility = () => updateRunning();
      const onMotionChange = () => {
        // Always animate regardless of OS reduced-motion reporting.
        reduced = false;
        updateRunning();
      };

      document.addEventListener('visibilitychange', onVisibility);
      if (motionQuery) {
        if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
        else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);
      }

      return {
        resize,
        start() {
          active = true;
          updateRunning();
        },
        stop() {
          active = false;
          updateRunning();
        },
        destroy() {
          if (destroyed) return;
          destroyed = true;
          active = false;
          running = false;
          if (rafId) window.cancelAnimationFrame(rafId);
          rafId = 0;
          unsubscribePreference();
          themeObserver.disconnect();
          if (intersectionObserver) intersectionObserver.disconnect();
          document.removeEventListener('visibilitychange', onVisibility);
          if (motionQuery) {
            if (typeof motionQuery.removeEventListener === 'function') motionQuery.removeEventListener('change', onMotionChange);
            else if (typeof motionQuery.removeListener === 'function') motionQuery.removeListener(onMotionChange);
          }
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          rainDrops = [];
          rainRipples = [];
          if (skyCtx) {
            try { skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height); } catch { /* detached */ }
          }
        },
      };
    }

    /* ================================================================== *
     * React surfaces
     * ================================================================== */

    /**
     * Session composers: mounted through DSH's official
     * `conversation.input.overlay` slot inside the composer's overlay anchor.
     */
    function SessionWeather() {
      const canvasRef = React.useRef(null);

      React.useEffect(() => {
        const canvas = canvasRef.current;
        const card = canvas && canvas.closest('[data-composer-card]');
        if (!canvas || !card || typeof canvas.getContext !== 'function') return undefined;

        const engine = createAmbientEngine(canvas, { getWeather, subscribeWeather, target: card });
        if (!engine) return undefined;

        let resizeObserver = null;
        let scheduled = 0;

        const sync = () => {
          const rect = card.getBoundingClientRect();
          if (rect.width < 1 || rect.height < 1) return;
          const cs = window.getComputedStyle(card);
          const radius = parseFloat(cs.borderTopLeftRadius) || parseFloat(cs.borderTopRightRadius) || 24;
          canvas.style.height = `${BAND + rect.height}px`;
          engine.resize(rect.width, rect.height, radius);
          engine.start();
        };

        sync();
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(sync);
          resizeObserver.observe(card);
        }
        const onResize = () => {
          if (scheduled) return;
          scheduled = window.requestAnimationFrame(() => {
            scheduled = 0;
            sync();
          });
        };
        window.addEventListener('resize', onResize);

        return () => {
          window.removeEventListener('resize', onResize);
          if (scheduled) window.cancelAnimationFrame(scheduled);
          if (resizeObserver) resizeObserver.disconnect();
          engine.destroy();
        };
      }, []);

      return h('canvas', {
        ref: canvasRef,
        'data-dcw-session': '',
        'aria-hidden': 'true',
        style: {
          position: 'absolute',
          left: '0px',
          top: `-${BAND}px`,
          width: '100%',
          height: `${BAND}px`,
          display: 'block',
          pointerEvents: 'none',
          zIndex: -1,
        },
      });
    }

    /**
     * Blank new-session composers have no `[data-composer-overlay]` anchor on
     * DSH 0.3.0-rc.2, so `conversation.input.overlay` is not mounted there.
     *
     * The official `conversation.hero.frame` HOC is rendered only inside the
     * Conversation view and receives `hero: true` only for that blank home.
     * While that condition holds:
     * - the main Canvas is portaled into the composer card, isolated above
     *   its background and clipped to the card's own region, below its text
     *   and controls;
     * - a background Canvas inside this layer mirrors only the sky band with
     *   negative z-index inside the positioned conversation body, so the
     *   host's hero headline, workspace row and card paint above it.
     * Everything follows layout by construction and unmounts entirely as soon
     * as the blank home ends — no app-wide fixed layer, no global observer
     * during a Session, and no retained engine.
     */
    function HeroWeatherFrame({ hero, children }) {
      const skyRef = React.useRef(null);
      return h(
        'div',
        { className: 'dcw-hero-frame', 'data-dcw-hero-frame': '' },
        hero
          ? h('canvas', {
              ref: skyRef,
              'data-dcw-blank-sky': '',
              'aria-hidden': 'true',
              style: {
                position: 'absolute',
                left: '0px',
                top: '0px',
                width: '0px',
                height: '0px',
                display: 'block',
                pointerEvents: 'none',
                zIndex: -1,
              },
            })
          : null,
        children,
        hero && createPortal ? h(BlankWeatherSurface, { skyRef }) : null,
      );
    }

    function BlankWeatherSurface({ skyRef }) {
      const [host, setHost] = React.useState(null);

      React.useEffect(() => {
        let stopped = false;
        let scheduled = 0;

        function pickBlankCard() {
          const cards = document.querySelectorAll('[data-composer-card]');
          let best = null;
          let bestArea = 0;
          for (const el of cards) {
            if (el.querySelector('[data-composer-overlay]')) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 200 || rect.height < 40) continue;
            if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) continue;
            const cs = window.getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none') continue;
            const area = rect.width * rect.height;
            if (area > bestArea) {
              best = el;
              bestArea = area;
            }
          }
          return best;
        }

        function sync() {
          if (stopped) return;
          const next = pickBlankCard();
          setHost((previous) => (previous === next ? previous : next));
        }

        function schedule() {
          if (stopped || scheduled) return;
          scheduled = window.requestAnimationFrame(() => {
            scheduled = 0;
            sync();
          });
        }

        // This surface exists only while `hero === true`, so the observer is
        // alive only on the blank home — never during a Session.
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
        window.addEventListener('resize', schedule);
        sync();
        return () => {
          stopped = true;
          observer.disconnect();
          window.removeEventListener('resize', schedule);
          if (scheduled) window.cancelAnimationFrame(scheduled);
        };
      }, []);

      if (!host || !createPortal) return null;
      return createPortal(h(BlankWeatherCanvas, { card: host, skyRef }), host);
    }

    function BlankWeatherCanvas({ card, skyRef }) {
      const canvasRef = React.useRef(null);

      React.useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !card || typeof canvas.getContext !== 'function') return undefined;

        const skyCanvas = skyRef && skyRef.current;
        const skyHost = skyCanvas && typeof skyCanvas.closest === 'function'
          ? skyCanvas.closest('[data-conversation-content]')
          : null;
        const engine = createAmbientEngine(canvas, {
          getWeather,
          subscribeWeather,
          target: card,
          skyCanvas,
          hero: true,
        });
        if (!engine) return undefined;

        let resizeObserver = null;
        let hostObserver = null;
        let scheduled = 0;

        function sync() {
          const rect = card.getBoundingClientRect();
          if (rect.width < 1 || rect.height < 1) return;
          const cs = window.getComputedStyle(card);
          const radius = parseFloat(cs.borderTopLeftRadius) || parseFloat(cs.borderTopRightRadius) || 24;
          canvas.style.height = `${BAND + rect.height}px`;
          if (skyCanvas && skyHost) {
            const hostRect = skyHost.getBoundingClientRect();
            skyCanvas.style.left = `${rect.left - hostRect.left + skyHost.scrollLeft}px`;
            skyCanvas.style.top = `${rect.top - BAND - hostRect.top + skyHost.scrollTop}px`;
            skyCanvas.style.width = `${rect.width}px`;
            skyCanvas.style.height = `${BAND}px`;
          }
          engine.resize(rect.width, rect.height, radius);
          engine.start();
        }

        function schedule() {
          if (scheduled) return;
          scheduled = window.requestAnimationFrame(() => {
            scheduled = 0;
            sync();
          });
        }

        sync();
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(schedule);
          resizeObserver.observe(card);
          if (skyHost) {
            hostObserver = new ResizeObserver(schedule);
            hostObserver.observe(skyHost);
          }
        }
        window.addEventListener('resize', schedule);
        return () => {
          window.removeEventListener('resize', schedule);
          if (resizeObserver) resizeObserver.disconnect();
          if (hostObserver) hostObserver.disconnect();
          if (scheduled) window.cancelAnimationFrame(scheduled);
          engine.destroy();
        };
      }, [card, skyRef]);

      return h('canvas', {
        ref: canvasRef,
        'data-dcw-blank-session': '',
        'aria-hidden': 'true',
        style: {
          position: 'absolute',
          left: '0px',
          top: `-${BAND}px`,
          width: '100%',
          height: `${BAND}px`,
          display: 'block',
          pointerEvents: 'none',
          zIndex: -1,
          // The sky band above the card is supplied by the mirrored
          // background Canvas; this local layer shows only the card region.
          clipPath: `inset(${BAND}px 0 0 0)`,
        },
      });
    }

    /** A small static, theme-aware weather thumbnail for the picker. */
    function WeatherSwatch({ kind }) {
      if (kind === 'auto') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('g', { fill: 'currentColor' },
            h('circle', { cx: 13, cy: 11, r: 1.3, opacity: 0.85 }),
            h('circle', { cx: 20, cy: 16, r: 1.0, opacity: 0.6 }),
            h('circle', { cx: 26, cy: 9, r: 1.15, opacity: 0.78 }),
          ),
          h('path', {
            d: 'M31 19 C33 14 35 12 37 16 C39 10 42 14 44 19 Z',
            fill: '#e85a20', opacity: 0.85,
          }),
          h('path', {
            d: 'M8 6 C15 1 23 2 29 5 M29 5 L25 6 M29 5 L27 1 M48 18 C49 23 47 27 43 30 M43 30 L47 29 M43 30 L45 26',
            fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #4278c8)',
            strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: 0.8,
          }),
        );
      }
      if (kind === 'off') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('path', {
            d: 'M20 15 H36', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.8, strokeLinecap: 'round', opacity: 0.55,
          }),
        );
      }
      if (kind === 'warwolf') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('path', {
            d: 'M7 31 C8 25 10 22 12 17 C13 21 15 22 16 12 C18 18 20 22 22 14 C23 20 25 27 27 31 Z',
            fill: '#e85a20', opacity: 0.82,
          }),
          h('path', {
            d: 'M28 31 C29 26 31 23 32 18 C33 22 35 24 36 14 C38 21 40 25 43 13 C44 22 47 26 50 31 Z',
            fill: '#f39236', opacity: 0.68,
          }),
          h('g', { fill: '#e76a20', opacity: 0.8 },
            h('circle', { cx: 20, cy: 8, r: 1.0 }),
            h('circle', { cx: 36, cy: 7, r: 1.1 }),
            h('circle', { cx: 45, cy: 9.5, r: 0.8 }),
          ),
        );
      }
      const snow = kind === 'snow';
      return h('svg', {
        className: 'dcw-swatch',
        viewBox: '0 0 56 36',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', {
          x: 6, y: 24, width: 44, height: 9, rx: 4.5,
          fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
        }),
        snow
          ? h(React.Fragment, null,
              h('g', { fill: 'currentColor' },
                h('circle', { cx: 12, cy: 8.5, r: 1.25, opacity: 0.9 }),
                h('circle', { cx: 19.5, cy: 16.5, r: 0.95, opacity: 0.66 }),
                h('circle', { cx: 27, cy: 10, r: 1.45, opacity: 0.82 }),
                h('circle', { cx: 34.5, cy: 18.5, r: 0.95, opacity: 0.62 }),
                h('circle', { cx: 23, cy: 21.5, r: 1.05, opacity: 0.75 }),
                h('circle', { cx: 37, cy: 7.5, r: 0.85, opacity: 0.55 }),
              ),
              h('path', {
                d: 'M9 23.3 Q14 21.7 18 22.4 T27 22.7 T37 22.1 T47 23.2',
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1.15, strokeLinecap: 'round', opacity: 0.8,
              }),
              h('g', {
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 0.8, strokeLinecap: 'round', opacity: 0.55,
              },
                h('path', { d: 'M54 1 L45 12 M54 1 L50 14 M54 1 L40 7 M54 1 L52 10' }),
                h('path', { d: 'M7 34 L15 27 M7 34 L12 25 M7 34 L18 31' }),
              ),
            )
          : h(React.Fragment, null,
              h('g', {
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1.15, strokeLinecap: 'round', opacity: 0.78,
              },
                h('path', { d: 'M14 4.5 L11.7 10.7 M25 8.5 L22.7 14.8 M35 4.5 L32.7 10.7 M43 10 L40.8 15.5 M20 16.5 L18.2 21' }),
              ),
              h('g', {
                fill: 'none', stroke: 'currentColor', strokeWidth: 0.9, opacity: 0.55,
              },
                h('ellipse', { cx: 17, cy: 23.6, rx: 3.5, ry: 1.1 }),
                h('ellipse', { cx: 32, cy: 23.6, rx: 2.7, ry: 0.85 }),
                h('ellipse', { cx: 43.5, cy: 23.6, rx: 2.1, ry: 0.65 }),
              ),
              h('path', {
                d: 'M9 22.9 L47 22.9', fill: 'none',
                stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1, strokeLinecap: 'round', opacity: 0.5,
              }),
            ),
      );
    }

    /**
     * Configuration card rendered on this bundle's page in Plugins.
     * The host supplies `t` through the slot's `locale` option.
     */
    function WeatherConfig(props) {
      const weather = useWeather();
      const effectiveWeather = getWeather();
      const fallback = (typeof navigator !== 'undefined' && navigator.language || '').toLowerCase().startsWith('zh')
        ? STRINGS.zh
        : STRINGS.en;
      const t = props && typeof props.t === 'function'
        ? props.t
        : (key) => fallback[key] ?? STRINGS.en[key] ?? key;
      const [failed, setFailed] = React.useState(false);

      const choose = (value) => {
        if (value === weather) return;
        setFailed(!setWeather(value));
      };

      const options = [
        { value: 'auto', name: 'auto', desc: 'autoDesc' },
        { value: 'snow', name: 'snow', desc: 'snowDesc' },
        { value: 'rain', name: 'rain', desc: 'rainDesc' },
        { value: 'warwolf', name: 'warwolf', desc: 'warwolfDesc' },
        { value: 'off', name: 'off', desc: 'offDesc' },
      ];

      return h('section', {
        className: 'dcw-config',
        'data-dcw-config': '',
        'aria-label': t('title'),
      },
        h('div', { className: 'dcw-config-head' },
          h('h3', { className: 'dcw-config-title' }, t('title')),
          h('p', { className: 'dcw-config-hint' }, t('hint')),
        ),
        h('div', {
          className: 'dcw-options',
          role: 'radiogroup',
          'aria-label': t('title'),
        }, options.map((option) => h('label', {
          key: option.value,
          className: 'dcw-option',
          'data-selected': String(weather === option.value),
        },
          h('input', {
            type: 'radio',
            name: 'dcw-weather',
            value: option.value,
            checked: weather === option.value,
            onChange: () => choose(option.value),
          }),
          h('span', { className: 'dcw-option-text' },
            h('span', { className: 'dcw-option-name' }, t(option.name)),
            h('span', { className: 'dcw-option-desc' }, t(option.desc)),
          ),
          h(WeatherSwatch, { kind: option.value }),
        ))),
        h('div', {
          className: 'dcw-config-foot',
          role: 'status',
          'aria-live': 'polite',
        }, failed
          ? t('saveFailed')
          : `${t('current')}${weather === 'auto' ? t('auto') + ' → ' + t(effectiveWeather) : t(weather)} · ${t('saved')}`),
      );
    }

    /* ------------------------------------------------------------------ *
     * Styles owned by this plugin (removed with its activation)
     * ------------------------------------------------------------------ */

    const CSS_TEXT = `
/* Put each weather Canvas in the composer card's own stacking context:
   above the card background/shadows, below every text and control child. */
[data-composer-card]:has([data-dcw-session]),
[data-composer-card]:has([data-dcw-blank-session]) {
  isolation: isolate;
}

/* Layout-neutral HOC frame; its background sky Canvas sits behind all
   conversation content in the positioned conversation body, while the card
   portal stays clipped to the card's own region. */
.dcw-hero-frame {
  display: contents;
}

[data-conversation-content]:has([data-dcw-blank-sky]) {
  isolation: isolate;
}

.dcw-config {
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-sizing: border-box;
  width: 100%;
  padding: 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-1, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  font-family: inherit;
}

.dcw-config-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dcw-config-title {
  margin: 0;
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}

.dcw-config-hint {
  margin: 0;
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-tertiary, #8b93a3));
  font-size: 12px;
  line-height: 18px;
}

.dcw-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.dcw-option:has(input[value="auto"]) {
  grid-column: 1 / -1;
}

.dcw-option {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  padding: 12px 13px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.dcw-option:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}

.dcw-option[data-selected="true"] {
  border-color: var(--dsw-alias-brand-primary, #5b8def);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b8def) 9%, transparent);
}

.dcw-option input {
  flex: none;
  width: 14px;
  height: 14px;
  margin: 3px 0 0;
  accent-color: var(--dsw-alias-brand-primary, #4c8bd8);
  cursor: pointer;
}

.dcw-option:has(input:focus-visible) {
  outline: 2px solid var(--dsw-alias-brand-primary, #5b8def);
  outline-offset: 2px;
}

.dcw-option-text {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 3px;
  min-width: 0;
}

.dcw-option-name {
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 13px;
  font-weight: 600;
  line-height: 19px;
}

.dcw-option-desc {
  color: var(--dsw-alias-label-secondary, #5f6f84);
  font-size: 12px;
  line-height: 18px;
}

.dcw-swatch {
  flex: none;
  align-self: center;
  width: 56px;
  height: 36px;
  margin-left: auto;
  color: var(--dsw-alias-label-secondary, #5f6f84);
}

.dcw-config-foot {
  color: var(--dsw-alias-label-secondary, #5f6f84);
  font-size: 11.5px;
  line-height: 16px;
}

@media (max-width: 520px) {
  .dcw-options { grid-template-columns: 1fr; }
}
`;

    /* ------------------------------------------------------------------ *
     * Plugin entry
     * ------------------------------------------------------------------ */


    function normalizeAutoWeatherState(state) {
      switch (state) {
        case 'idle':
        case 'thinking':
        case 'working':
        case 'conducting':
        case 'notification':
        case 'error':
        case 'happy':
        case 'sleeping':
          return state;
        default:
          return 'idle';
      }
    }

    function autoWeatherForState(state) {
      switch (normalizeAutoWeatherState(state)) {
        case 'working':
        case 'conducting':
        case 'happy':
          return 'warwolf';
        case 'thinking':
        case 'notification':
        case 'error':
          return 'rain';
        case 'sleeping':
          return 'off';
        case 'idle':
        default:
          return 'snow';
      }
    }

    function resolveWeatherMode(preference, state) {
      const valid = normalizeWeather(preference) || DEFAULT_WEATHER;
      return valid === 'auto' ? autoWeatherForState(state) : valid;
    }

    function applyWeather(ctx) {
      currentPreference = readStoredWeather();
      autoWeatherState = 'idle';
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);

      ctx.effect(
        () => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }),
        'dsh-huawei-style: composer weather locale',
      );

      ctx.effect(() => {
        const previous = document.getElementById('dsh-huawei-weather-styles');
        if (previous) previous.remove();
        const style = document.createElement('style');
        style.id = 'dsh-huawei-weather-styles';
        style.textContent = CSS_TEXT;
        document.head.appendChild(style);
        return () => {
          style.remove();
        };
      }, 'dsh-huawei-style: composer weather styles');

      ctx.effect(() => {
        const onStorage = (event) => {
          if (event.key === STORAGE_KEY || event.key === null) refreshWeatherFromStorage();
        };
        window.addEventListener('storage', onStorage);
        return () => {
          window.removeEventListener('storage', onStorage);
        };
      }, 'dsh-huawei-style: cross-tab weather preference sync');

      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay',
        id: 'huawei-weather',
        order: -9,
        locale: NS,
      }, SessionWeather));

      ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
        name: 'conversation.hero.frame',
        id: 'huawei-weather-blank',
        order: 100,
        locale: NS,
      }, HeroWeatherFrame));

      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE,
        locale: NS,
      }, WeatherConfig));
    }

    return {
      applyWeather,
      setSessionState: setAutoWeatherState,
      clearSessionState: clearAutoWeatherState,
      getWeather,
      getWeatherPreference,
    };
}


    const mascotRenderer = createHuaweiMascotRenderer();
    const huaweiWeather = createHuaweiComposerWeather(require);
    const MASCOT_LABELS = {
      idle: '华为战狼吉祥物：待机',
      thinking: '华为战狼吉祥物：思考中',
      working: '华为战狼吉祥物：工作中',
      conducting: '华为战狼吉祥物：指挥子代理中',
      notification: '华为战狼吉祥物：等待你的操作',
      error: '华为战狼吉祥物：遇到错误',
      happy: '华为战狼吉祥物：完成',
      sleeping: '华为战狼吉祥物：睡着了',
    };

    const CSS = `
/* dsh-huawei-style: Huawei-style red flower mark + HUAWEI wordmark */
.hw-mark:not(#dsh-huawei-style) {
  display: inline-block !important;
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 0 !important;
  position: static !important;
  transform: none !important;
  clip-path: none !important;
  filter: none !important;
  background-image: url("data:image/png;base64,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") !important;
  background-position: center center !important;
  background-repeat: no-repeat !important;
  background-size: contain !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-wordmark:not(#dsh-huawei-style) {
  display: inline-block !important;
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 0 !important;
  position: static !important;
  transform: none !important;
  clip-path: none !important;
  filter: none !important;
  background-color: currentColor !important;
  background-image: none !important;
  -webkit-mask-image: url("data:image/png;base64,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") !important;
  mask-image: url("data:image/png;base64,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") !important;
  -webkit-mask-repeat: no-repeat !important;
  mask-repeat: no-repeat !important;
  -webkit-mask-position: center center !important;
  mask-position: center center !important;
  -webkit-mask-size: contain !important;
  mask-size: contain !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-sidebar-mark:not(#dsh-huawei-style) {
  width: 24px !important;
  height: 24px !important;
  min-width: 24px !important;
}
.hw-sidebar-wordmark:not(#dsh-huawei-style) {
  width: 72px !important;
  height: 12.36px !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
}
.hw-hero-lockup:not(#dsh-huawei-style) {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 12px 10px !important;
  max-width: 100% !important;
  height: auto !important;
  line-height: 1 !important;
  user-select: none !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-hero-brand:not(#dsh-huawei-style) {
  display: inline-flex !important;
  flex: none !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 12px !important;
  height: 68px !important;
  line-height: 1 !important;
}
.hw-hero-title-group:not(#dsh-huawei-style) {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: center !important;
  align-items: center !important;
  column-gap: 7px !important;
  row-gap: 4px !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
.hw-hero-slogan:not(#dsh-huawei-style) {
  display: inline-block !important;
  margin: 0 !important;
  padding: 0 !important;
  font-family: inherit !important;
  font-size: 26px !important;
  line-height: 32px !important;
  font-weight: 500 !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
  white-space: nowrap !important;
}
.hw-hero-badge:not(#dsh-huawei-style) {
  display: inline-block !important;
  align-self: flex-start !important;
  margin: 2px 0 0 0 !important;
  padding: 1px 7px 0 !important;
  border: 0.5px solid var(--dsw-alias-interactive-bg-hover, transparent) !important;
  border-radius: 999px !important;
  background: var(--dsw-alias-state-business-tertiary, transparent) !important;
  color: var(--dsw-alias-label-primary-bluish, currentColor) !important;
  font-family: var(--ds-font-family-code, ui-monospace, monospace) !important;
  font-size: 12px !important;
  line-height: 18px !important;
  font-weight: 500 !important;
  white-space: nowrap !important;
  text-transform: none !important;
  letter-spacing: normal !important;
}
.hw-hero-mark:not(#dsh-huawei-style) {
  width: 68px !important;
  height: 68px !important;
  min-width: 68px !important;
}
.hw-hero-wordmark:not(#dsh-huawei-style) {
  width: 146px !important;
  height: 25.06px !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
}
/* The slot outlet wraps our components in a display:contents [data-slot] anchor.
   Let its direct host wrapper (the hero fish hitbox) shrink inside the headline row so
   the lockup's brand/title groups can wrap on narrow panes. Do not restyle other host nodes. */
html body *:has(> [data-slot="conversation.hero.brand.mark"]):not(#dsh-huawei-style) {
  flex: 0 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
/* Clear decorative pseudo-elements on the stable slot anchors and their host wrappers, so
   another skin's ::before/::after art cannot overlap ours. Do not override host layout
   states such as the collapsed-rail hover (the host relies on them for its own mark). */
html body :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])::before,
html body :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])::after,
html body *:has(> :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::before,
html body *:has(> :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::after,
html body *:has(> * > :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::before,
html body *:has(> * > :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::after {
  content: none !important;
  display: none !important;
}
/* The hero slot replaces the entire brand line (its slogan and badge are rendered inside
   .hw-hero-lockup), so hide the host's sibling title/preview-badge nodes. The renderer's
   stable [data-slot] anchor lets this work even across display:contents wrappers. */
html body *:has(> * > [data-slot="conversation.hero.brand.mark"]):not(#dsh-huawei-style) > :not(:has([data-slot="conversation.hero.brand.mark"])) {
  display: none !important;
}
@media (max-width: 440px) {
  .hw-hero-lockup:not(#dsh-huawei-style) {
    gap: 8px !important;
  }
  .hw-hero-brand:not(#dsh-huawei-style) {
    height: 52px !important;
    gap: 8px !important;
  }
  .hw-hero-mark:not(#dsh-huawei-style) {
    width: 52px !important;
    height: 52px !important;
    min-width: 52px !important;
  }
  .hw-hero-wordmark:not(#dsh-huawei-style) {
    width: 112px !important;
    height: 19.23px !important;
  }
  .hw-hero-title-group:not(#dsh-huawei-style) {
    column-gap: 5px !important;
  }
  .hw-hero-slogan:not(#dsh-huawei-style) {
    font-size: 20px !important;
    line-height: 28px !important;
    white-space: normal !important;
    text-align: center !important;
  }
}
/* Cartoon Wolf Warrior mascot standing on the composer card's top edge. The
   slot anchor is a zero-height, absolute overlay at the card's top-left, so
   anchor the mascot to its bottom-right and let it rise above the card. */
.hw-mascot-root:not(#dsh-huawei-style) {
  position: absolute !important;
  right: 132px !important;
  bottom: 0 !important;
  transform: translateY(5px) !important;
  width: 104px !important;
  height: 104px !important;
  z-index: 2 !important;
  margin: 0 !important;
  padding: 0 !important;
  pointer-events: none !important;
  user-select: none !important;
  line-height: 0 !important;
  visibility: visible !important;
  opacity: 1 !important;
  background: transparent !important;
  box-shadow: none !important;
  border: 0 !important;
  overflow: visible !important;
}
.hw-mascot-canvas:not(#dsh-huawei-style) {
  display: block !important;
  width: 104px !important;
  height: 104px !important;
  max-width: none !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  image-rendering: auto !important;
  filter: drop-shadow(0 3px 4px rgba(42, 20, 12, 0.22)) !important;
  pointer-events: none !important;
}
@media (max-width: 640px) {
  .hw-mascot-root:not(#dsh-huawei-style) {
    right: 114px !important;
    width: 72px !important;
    height: 72px !important;
  }
  .hw-mascot-canvas:not(#dsh-huawei-style) {
    width: 72px !important;
    height: 72px !important;
  }
}
`;

    function HuaweiSidebarMark() {
      return h('span', {
        className: 'hw-mark hw-sidebar-mark',
        role: 'img',
        'aria-label': 'HUAWEI',
      });
    }

    function HuaweiSidebarName() {
      return h('span', {
        className: 'hw-wordmark hw-sidebar-wordmark',
        'aria-hidden': 'true',
      });
    }

    function HuaweiHeroBrand() {
      return h(
        'span',
        { className: 'hw-hero-lockup' },
        h(
          'span',
          { className: 'hw-hero-brand', role: 'img', 'aria-label': 'HUAWEI' },
          h('span', { className: 'hw-mark hw-hero-mark', 'aria-hidden': 'true' }),
          h('span', { className: 'hw-wordmark hw-hero-wordmark', 'aria-hidden': 'true' }),
        ),
        h(
          'span',
          { className: 'hw-hero-title-group' },
          h('span', { className: 'hw-hero-slogan' }, '构建万物互联的智能世界'),
          h('span', { className: 'hw-hero-badge' }, '遥遥领先'),
        ),
      );
    }

    function HuaweiMascot(props) {
      const { useSessionStatus, useSessions, useSession, useChat, sessionId } = props;

      // One compact string selector keeps snapshot subscriptions cheap while the
      // stream updates: unrelated session-list fields do not re-render the mascot.
      const subagentEncoded = useSessions((snapshot) => {
        if (!snapshot || !snapshot.projectionsBySession) return '';
        const projection = snapshot.projectionsBySession[sessionId];
        const catalog = projection && projection.values && projection.values.subagentCatalog;
        if (!catalog || !catalog.length) return '';
        const entries = [];
        for (let i = 0; i < catalog.length; i++) {
          const entry = catalog[i];
          if (!entry || entry.id === undefined || entry.id === null) continue;
          const summary = snapshot.byId && snapshot.byId[entry.id];
          entries.push(String(entry.id) + '=' + (summary && summary.running === true ? '1' : '0'));
        }
        return entries.join('\u0001');
      });

      const statusCode = useSessionStatus((status) => {
        if (!status) return '0:0:0';
        let pending = false;
        let ownRunning = false;
        let subRunning = 0;
        const own = status.get(sessionId);
        if (own) {
          if (own.pendingInteraction) pending = true;
          if (own.running === true) ownRunning = true;
        }
        if (subagentEncoded) {
          const entries = subagentEncoded.split('\u0001');
          for (let i = 0; i < entries.length; i++) {
            const item = entries[i];
            const eq = item.lastIndexOf('=');
            const id = eq >= 0 ? item.slice(0, eq) : item;
            const fallbackRunning = eq >= 0 && item.charAt(eq + 1) === '1';
            const st = status.get(id);
            if (st) {
              if (st.pendingInteraction) pending = true;
              const isRunning = st.running === undefined ? fallbackRunning : st.running === true;
              if (isRunning) subRunning += 1;
            } else if (fallbackRunning) {
              subRunning += 1;
            }
          }
        }
        return (pending ? '1' : '0') + ':' + (ownRunning ? '1' : '0') + ':' + subRunning;
      });
      const statusParts = statusCode.split(':');
      const pending = statusParts[0] === '1';
      const statusOwnRunning = statusParts[1] === '1';
      const subagentsRunning = parseInt(statusParts[2], 10) || 0;

      const sessionRunning = useSession((session) => (session ? session.running === true : false));
      const running = statusOwnRunning || sessionRunning;

      const openTurn = useChat((chat) => {
        if (!chat || !chat.timeline) return -1;
        const order = chat.timeline.turnOrder;
        const turns = chat.timeline.turns;
        if (!order || !turns) return -1;
        for (let i = order.length - 1; i >= 0; i--) {
          const loc = turns.get(order[i]);
          if (loc && loc.status === 'open') return typeof loc.turn === 'number' ? loc.turn : order[i];
        }
        return -1;
      });

      const runningCallsCount = useChat((chat) => {
        const calls = chat && chat.legacy && chat.legacy.runningCalls;
        return calls ? calls.length : 0;
      });

      const partialKind = useChat((chat) => {
        const partial = chat && chat.legacy && chat.legacy.partial;
        const blocks = partial && partial.blocks;
        if (!blocks || !blocks.length) return '';
        let out = '';
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          const kind = block && block.kind;
          if (kind === 'text') out += 't';
          else if (kind === 'reasoning') out += 'r';
          else if (kind === 'tool-call') out += 'c';
          else if (kind === 'image') out += 'i';
          else out += 'o';
        }
        return out;
      });

      const lastEndedKey = useChat((chat) => {
        if (!chat || !chat.timeline) return '';
        const order = chat.timeline.turnOrder;
        const turns = chat.timeline.turns;
        if (!order || !turns) return '';
        for (let i = order.length - 1; i >= 0; i--) {
          const loc = turns.get(order[i]);
          if (!loc) continue;
          const end = loc.end;
          const reason = end && end.data && end.data.reason && end.data.reason.kind;
          if (reason) return String(loc.turn) + ':' + String(reason);
        }
        return '';
      });

      const lastErrorSeq = useChat((chat) => {
        const nodes = chat && chat.legacy && chat.legacy.nodes;
        if (!nodes || !nodes.length) return 0;
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node) continue;
          if (node.kind === 'turn-error') return Number(node.seq) || 0;
          if (
            node.kind === 'tool-result' &&
            node.isError === true &&
            !(node.error && node.error.name === 'AbortError')
          ) {
            return Number(node.seq) || 0;
          }
        }
        return 0;
      });

      const [moment, setMoment] = useState({ kind: null, until: 0, nonce: 0 });
      const triggerMoment = useCallback((kind) => {
        const hold = kind === 'error' ? 4800 : 5200;
        setMoment((prev) => ({ kind, until: Date.now() + hold, nonce: prev.nonce + 1 }));
      }, []);

      const seenRef = useRef({ sessionId: null, endKey: '', errSeq: 0 });
      useEffect(() => {
        const seen = seenRef.current;
        if (seen.sessionId !== sessionId) {
          seen.sessionId = sessionId;
          seen.endKey = lastEndedKey;
          seen.errSeq = lastErrorSeq;
          setMoment((prev) => (prev.kind ? { kind: null, until: 0, nonce: prev.nonce } : prev));
          return;
        }
        if (lastEndedKey !== seen.endKey) {
          seen.endKey = lastEndedKey;
          const idx = lastEndedKey.lastIndexOf(':');
          const reason = idx >= 0 ? lastEndedKey.slice(idx + 1) : '';
          if (reason === 'completed') triggerMoment('happy');
          else if (reason === 'error' || reason === 'blocked') triggerMoment('error');
        }
        if (lastErrorSeq > seen.errSeq) {
          seen.errSeq = lastErrorSeq;
          triggerMoment('error');
        } else if (lastErrorSeq < seen.errSeq) {
          seen.errSeq = lastErrorSeq;
        }
      }, [sessionId, lastEndedKey, lastErrorSeq, triggerMoment]);

      useEffect(() => {
        if (!moment.kind) return undefined;
        const wait = moment.until - Date.now();
        if (wait <= 0) {
          setMoment((prev) => (prev.nonce === moment.nonce ? { kind: null, until: 0, nonce: prev.nonce } : prev));
          return undefined;
        }
        const timer = setTimeout(() => {
          setMoment((prev) => (prev.nonce === moment.nonce ? { kind: null, until: 0, nonce: prev.nonce } : prev));
        }, wait + 40);
        return () => clearTimeout(timer);
      }, [moment]);
      const activeMoment = moment.kind && moment.until > Date.now() ? moment.kind : null;

      let derived = 'idle';
      if (activeMoment === 'error') derived = 'error';
      else if (pending) derived = 'notification';
      else if (activeMoment === 'happy') derived = 'happy';
      else if (subagentsRunning > 0) derived = 'conducting';
      else if (running || openTurn >= 0) {
        if (runningCallsCount > 0) derived = 'working';
        else if (partialKind) derived = partialKind.charAt(partialKind.length - 1) === 'r' ? 'thinking' : 'working';
        else derived = 'thinking';
      }

      const quietRef = useRef(Date.now());
      const wasActiveRef = useRef(false);
      const lastSessionRef = useRef(sessionId);
      const [sleepy, setSleepy] = useState(false);
      useEffect(() => {
        if (lastSessionRef.current === sessionId) return;
        lastSessionRef.current = sessionId;
        quietRef.current = Date.now();
        wasActiveRef.current = false;
        setSleepy(false);
      }, [sessionId]);
      useEffect(() => {
        if (derived !== 'idle') {
          wasActiveRef.current = true;
          quietRef.current = Date.now();
          if (sleepy) setSleepy(false);
          return undefined;
        }
        if (wasActiveRef.current) {
          wasActiveRef.current = false;
          quietRef.current = Date.now();
        }
        if (sleepy) return undefined;
        const remaining = 60000 - (Date.now() - quietRef.current);
        if (remaining <= 0) {
          setSleepy(true);
          return undefined;
        }
        const timer = setTimeout(() => setSleepy(true), remaining + 30);
        return () => clearTimeout(timer);
      }, [derived, sessionId, sleepy]);

      const displayState = derived === 'idle' && sleepy ? 'sleeping' : derived;
      const canvasRef = useRef(null);

      useEffect(() => {
        huaweiWeather.setSessionState(displayState);
      }, [displayState]);

      useEffect(
        () => () => {
          huaweiWeather.clearSessionState();
        },
        [],
      );

      // Always animate the mascot: the user explicitly requested animated
      // states, even when Windows/Chromium reports reduced motion.
      const reducedMotion = false;

      useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const startedAt = performance.now();
        const baseTime = 1.15;
        mascotRenderer.draw(canvas, displayState, baseTime, { reducedMotion });
        if (reducedMotion) return undefined;
        let raf = 0;
        let lastPaint = 0;
        let stopped = false;
        const frame = (now) => {
          if (stopped) return;
          if (!document.hidden && now - lastPaint >= 50) {
            lastPaint = now;
            const t = baseTime + (now - startedAt) / 1000;
            mascotRenderer.draw(canvas, displayState, t, { reducedMotion: false });
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => {
          stopped = true;
          cancelAnimationFrame(raf);
        };
      }, [displayState, reducedMotion]);

      return h(
        'span',
        { className: 'hw-mascot-root', 'data-state': displayState },
        h('canvas', {
          ref: canvasRef,
          className: 'hw-mascot-canvas',
          width: mascotRenderer.W,
          height: mascotRenderer.H,
          role: 'img',
          'aria-label': MASCOT_LABELS[displayState] || MASCOT_LABELS.idle,
          lang: 'zh-CN',
        }),
      );
    }

    const plugin = {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const previous = document.getElementById('dsh-huawei-style');
          if (previous) previous.remove();
          const style = document.createElement('style');
          style.id = 'dsh-huawei-style';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => {
            style.remove();
          };
        }, 'dsh-huawei-style: brand stylesheet');

        const register = (name, component) =>
          ctx.slots.inject(name, () =>
            ctx.slots.register({ name, priority: -1000 }, component),
          );

        register('sidebar.brand.mark', HuaweiSidebarMark);
        register('sidebar.brand.name', HuaweiSidebarName);
        register('conversation.hero.brand.mark', HuaweiHeroBrand);
        ctx.slots.inject('conversation.input.overlay', () =>
          ctx.slots.register(
            { name: 'conversation.input.overlay', id: 'huawei-pixel-mascot', order: -10, label: '华为战狼吉祥物' },
            HuaweiMascot,
          ),
        );
        huaweiWeather.applyWeather(ctx);
      },
    };
    /* Cordis validates an apply() return as a disposable effect; keep the
     * runtime API on the plugin object for tests instead of returning it. */
    Object.defineProperty(plugin, 'weather', { value: huaweiWeather });
    return plugin;
  },
});
