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
