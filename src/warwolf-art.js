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
