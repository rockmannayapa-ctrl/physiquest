// ==================== 8-BIT RETRO SOUND FX ====================
window.SFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.06, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(0.001, c.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, c.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + dur + 0.02);
  }

  return {
    setEnabled(val) { enabled = !!val; },
    isEnabled() { return enabled; },
    click() { tone(520, 0.05, 'square', 0.035); },
    correct() {
      tone(523.25, 0.09, 'square', 0.055, 0);
      tone(659.25, 0.09, 'square', 0.055, 0.07);
      tone(783.99, 0.16, 'square', 0.06, 0.14);
    },
    wrong() {
      tone(220, 0.13, 'sawtooth', 0.05, 0);
      tone(165, 0.22, 'sawtooth', 0.05, 0.11);
    },
    levelUp() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.06, i * 0.08));
    },
    photon() {
      tone(880, 0.08, 'triangle', 0.05, 0);
      tone(1320, 0.12, 'sine', 0.045, 0.05);
    }
  };
})();

// ==================== PIXEL ART ENGINE ====================
window.PixelSim = (() => {
  const VW = 160;
  const VH = 90;

  // Virtual offscreen pixel buffer
  const buf = document.createElement('canvas');
  buf.width = VW;
  buf.height = VH;
  const bctx = buf.getContext('2d');
  bctx.imageSmoothingEnabled = false;

  // Tiny 3x5 pixel digits / helpers via crisp integer rects
  function px(x, y, color, w = 1, h = 1) {
    bctx.fillStyle = color;
    bctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function pxLine(x0, y0, x1, y1, color, step = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, count = 0;
    while (true) {
      if (count % step === 0) px(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
      count++;
    }
  }

  function pxCircle(cx, cy, r, color, filled = true) {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    if (filled) {
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          if (x * x + y * y <= r * r + r * 0.25) px(cx + x, cy + y, color);
        }
      }
    } else {
      for (let a = 0; a < 360; a += 6) {
        const rad = a * Math.PI / 180;
        px(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r, color);
      }
    }
  }

  function drawSky(isLight, t = 0, showStars = true) {
    if (isLight) {
      px(0, 0, '#cde8ff', VW, 28);
      px(0, 28, '#dff0ff', VW, 28);
      px(0, 56, '#eef7ff', VW, 34);
      // Pixel sun
      pxCircle(138, 16, 6, '#fde047');
      pxCircle(138, 16, 4, '#fef08a');
      // Fluffy pixel clouds
      const cx1 = ((t * 4) % (VW + 36)) - 22;
      const cx2 = ((t * 2.5 + 80) % (VW + 36)) - 22;
      [[cx1, 16], [cx2, 26]].forEach(([x, y]) => {
        px(x, y, '#ffffff', 16, 4);
        px(x + 3, y - 3, '#ffffff', 9, 3);
      });
    } else {
      px(0, 0, '#091021', VW, 30);
      px(0, 30, '#0e1730', VW, 30);
      px(0, 60, '#142140', VW, 30);
      if (showStars) {
        const stars = [[12,9],[29,18],[48,7],[67,22],[84,11],[106,15],[124,6],[143,21],[18,34],[136,36],[95,28],[55,31]];
        stars.forEach(([sx, sy], i) => {
          const twinkle = Math.sin(t * 2.6 + i * 1.9) > 0.25;
          px(sx, sy, twinkle ? '#fef9c3' : '#64748b', 1, 1);
          if (twinkle && i % 4 === 0) {
            px(sx - 1, sy, '#94a3b8'); px(sx + 1, sy, '#94a3b8');
          }
        });
      }
      // Subtle pixel moon
      pxCircle(139, 15, 5, '#e2e8f0');
      pxCircle(141, 14, 4, '#091021');
    }
  }

  function drawTiledGround(y, isLight) {
    const top = isLight ? '#4ade80' : '#22c55e';
    const soil1 = isLight ? '#a16207' : '#3b2b1d';
    const soil2 = isLight ? '#854d0e' : '#2a1f15';
    px(0, y, top, VW, 3);
    px(0, y + 3, soil1, VW, VH - (y + 3));
    for (let x = 0; x < VW; x += 8) {
      px(x, y + 3, soil2, 4, 3);
      px(x + 4, y + 7, soil2, 4, 3);
      px(x, y + 11, soil2, 4, 3);
    }
    for (let x = 2; x < VW; x += 9) px(x, y + 1, isLight ? '#86efac' : '#4ade80', 2, 1);
  }

  function drawCar(x, y, bodyColor = '#38bdf8') {
    const ix = Math.round(x), iy = Math.round(y);
    // Body
    px(ix, iy - 6, bodyColor, 18, 5);
    px(ix + 4, iy - 10, bodyColor, 9, 4);
    // Window
    px(ix + 6, iy - 9, '#e0f2fe', 5, 3);
    // Headlight & tail light
    px(ix + 17, iy - 5, '#fef08a', 2, 2);
    px(ix - 1, iy - 5, '#fb7185', 1, 2);
    // Wheels
    pxCircle(ix + 4, iy - 1, 2, '#0f172a');
    px(ix + 4, iy - 1, '#94a3b8');
    pxCircle(ix + 14, iy - 1, 2, '#0f172a');
    px(ix + 14, iy - 1, '#94a3b8');
  }

  function drawCrate(x, y, size = 14) {
    const ix = Math.round(x), iy = Math.round(y) - size;
    px(ix, iy, '#d97706', size, size);
    px(ix + 1, iy + 1, '#f59e0b', size - 2, size - 2);
    px(ix, iy, '#78350f', size, 1);
    px(ix, iy + size - 1, '#78350f', size, 1);
    px(ix, iy, '#78350f', 1, size);
    px(ix + size - 1, iy, '#78350f', 1, size);
    pxLine(ix + 2, iy + 2, ix + size - 3, iy + size - 3, '#92400e');
    pxLine(ix + size - 3, iy + 2, ix + 2, iy + size - 3, '#92400e');
  }

  function drawArrowH(x0, x1, y, color) {
    pxLine(x0, y, x1, y, color);
    pxLine(x0, y + 1, x1, y + 1, color);
    const dir = x1 >= x0 ? 1 : -1;
    px(x1 - dir * 2, y - 2, color, 2, 2);
    px(x1 - dir * 2, y + 2, color, 2, 2);
    px(x1 - dir * 1, y - 1, color, 2, 1);
    px(x1 - dir * 1, y + 2, color, 2, 1);
  }

  function drawText(text, x, y, color = '#f8fafc', size = 10, align = 'left') {
    // Crisp bitmap-like label drawn after scaling onto target canvas
    return { text, x, y, color, size, align };
  }

  function blit(target, labels = []) {
    const ctx = target.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(buf, 0, 0, VW, VH, 0, 0, target.width, target.height);

    const sx = target.width / VW;
    const sy = target.height / VH;
    labels.forEach(l => {
      ctx.font = `bold ${Math.max(12, Math.round(l.size))}px "Noto Sans Thai", "Courier New", sans-serif`;
      ctx.textAlign = l.align;
      // Subtle pixel outline for legibility
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(l.text, l.x * sx + 1, l.y * sy + 1);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x * sx, l.y * sy);
    });
    ctx.textAlign = 'left';
  }

  function isLightMode() {
    return document.body.classList.contains('light');
  }

  // ===== HERO ANIMATED PIXEL BANNER (QUEST MAP) =====
  function renderHero(canvas, t) {
    if (!canvas) return;
    const light = isLightMode();
    drawSky(light, t);

    // Distant pixel hills
    px(0, 62, light ? '#86efac' : '#1b3a4b', VW, 14);
    for (let x = 0; x < VW; x += 28) {
      px(x + 4, 57, light ? '#4ade80' : '#14532d', 16, 6);
    }
    drawTiledGround(72, light);

    // Left: mini projectile arc
    px(10, 66, '#475569', 10, 6);
    px(16, 62, '#94a3b8', 7, 4);
    for (let i = 0; i < 8; i++) {
      const f = i / 8;
      const ax = 22 + f * 52;
      const ay = 62 - Math.sin(f * Math.PI) * 34;
      px(ax, ay, '#38bdf8', 2, 2);
    }
    const bt = (t * 0.65) % 1;
    pxCircle(22 + bt * 52, 62 - Math.sin(bt * Math.PI) * 34, 2, '#facc15');

    // Middle: pixel lab tower with glowing window
    px(82, 46, light ? '#cbd5e1' : '#334155', 22, 26);
    px(80, 44, '#38bdf8', 26, 3);
    px(88, 52, '#fef08a', 4, 5);
    px(95, 52, '#fef08a', 4, 5);
    px(90, 62, '#0f172a', 6, 10);

    // Right: floating pixel atom
    const acx = 128, acy = 44 + Math.sin(t * 2) * 2;
    pxCircle(acx, acy, 12, light ? '#2563eb' : '#38bdf8', false);
    pxCircle(acx, acy, 7, light ? '#9333ea' : '#c084fc', false);
    pxCircle(acx, acy, 3, '#fb7185');
    pxCircle(acx + Math.cos(t * 3.5) * 12, acy + Math.sin(t * 3.5) * 12, 2, '#4ade80');
    pxCircle(acx + Math.cos(-t * 5) * 7, acy + Math.sin(-t * 5) * 7, 1, '#facc15');

    // Small pixel wave pond foreground
    for (let x = 114; x < 156; x += 2) {
      const wy = 75 + Math.round(Math.sin(x * 0.35 + t * 5) * 1.5);
      px(x, wy, '#38bdf8', 2, 2);
    }

    const txtCol = light ? '#0f172a' : '#f8fafc';
    blit(canvas, [
      drawText('PIXEL LAB READY', 8, 12, '#facc15', 11, 'left'),
      drawText('v = u + at', 46, 25, txtCol, 11, 'center'),
      drawText('E = hf', 128, 25, '#c084fc', 11, 'center')
    ]);
  }

  // ===== 8 INTERACTIVE PIXEL SIMULATIONS (THEORY LAB) =====
  function renderSim(canvas, type, params, t) {
    if (!canvas) return;
    const light = isLightMode();
    const txt = light ? '#0f172a' : '#f8fafc';
    const labels = [];

    if (type === 'kinematics') {
      drawSky(light, t);
      drawTiledGround(68, light);
      // Road stripe
      px(0, 62, light ? '#475569' : '#1e293b', VW, 8);
      const u = params.u, a = params.a;
      const cycleT = 5;
      const simT = params.playing ? (t % cycleT) : Math.min(cycleT, params.manualT || 2.5);
      const s = u * simT + 0.5 * a * simT * simT;
      const v = u + a * simT;
      const carX = 10 + Math.min(126, (s / 80) * 126);

      // Moving road dashes
      const offset = (s * 4) % 16;
      for (let x = -16; x < VW + 16; x += 16) {
        px(x - offset, 65, '#facc15', 6, 1);
      }
      // Distance poles
      for (let m = 0; m <= 80; m += 20) {
        const pxPos = 18 + (m / 80) * 126;
        px(pxPos, 54, '#94a3b8', 1, 8);
        px(pxPos - 1, 52, '#ef4444', 3, 2);
      }
      // Trail dust
      if (v > 2) {
        px(carX - 4 - ((t * 14) % 4), 59, '#cbd5e1', 2, 2);
        px(carX - 7 - ((t * 10) % 5), 57, '#94a3b8', 2, 2);
      }
      drawCar(carX, 62, '#38bdf8');
      labels.push(
        drawText(`t = ${simT.toFixed(1)}s`, 6, 14, txt, 12),
        drawText(`v = ${v.toFixed(1)} m/s`, 6, 26, '#38bdf8', 12),
        drawText(`s = ${s.toFixed(1)} m`, 154, 14, '#4ade80', 12, 'right')
      );
      blit(canvas, labels);
      return { simT, v, s };
    }

    if (type === 'newton') {
      drawSky(light, t);
      drawTiledGround(68, light);
      const netF = Math.max(0, params.force - params.friction);
      const acc = netF / params.mass;
      const move = params.playing ? ((0.5 * acc * (t % 4) * (t % 4) * 3) % 90) : 28;
      const bx = 34 + (acc > 0 ? move * 0.6 : 0);

      drawCrate(bx, 68, 16);
      // Force arrow right
      const fLen = Math.min(40, Math.round(params.force * 0.65));
      if (fLen > 3) drawArrowH(bx + 17, bx + 17 + fLen, 58, '#4ade80');
      // Friction arrow left
      const frLen = Math.min(34, Math.round(params.friction * 1.1));
      if (frLen > 3) {
        drawArrowH(bx - 1, bx - 1 - frLen, 65, '#fb7185');
        // Friction sparks when moving
        if (acc > 0) {
          for (let i = 0; i < 4; i++) {
            const sx = bx - ((t * 26 + i * 7) % 10);
            const sy = 67 - ((i * 3 + Math.floor(t * 10)) % 4);
            px(sx, sy, i % 2 === 0 ? '#facc15' : '#fb923c', 1, 1);
          }
        }
      }

      labels.push(
        drawText(`${params.mass} kg`, bx + 8, 61, '#0f172a', 11, 'center'),
        drawText(`F = ${params.force} N`, 154, 14, '#4ade80', 12, 'right'),
        drawText(`f = ${params.friction} N`, 154, 26, '#fb7185', 12, 'right'),
        drawText(acc > 0 ? `a = ${acc.toFixed(2)} m/s² →` : 'ΣF = 0 (ไม่เร่ง)', 6, 14, txt, 12)
      );
      blit(canvas, labels);
      return { netF, acc };
    }

    if (type === 'projectile') {
      drawSky(light, t);
      drawTiledGround(74, light);
      const rad = params.angle * Math.PI / 180;
      const u = params.speed, g = 10;
      const maxH = (u * u * Math.sin(rad) ** 2) / (2 * g);
      const range = (u * u * Math.sin(2 * rad)) / g;
      const tTot = (2 * u * Math.sin(rad)) / g;
      const scale = Math.min(130 / 100, 56 / 52);

      // Cannon base
      px(10, 68, '#475569', 10, 6);
      pxLine(15, 68, 15 + Math.cos(rad) * 10, 68 - Math.sin(rad) * 10, '#cbd5e1');
      pxLine(15, 67, 15 + Math.cos(rad) * 10, 67 - Math.sin(rad) * 10, '#94a3b8');

      // Dotted trajectory
      for (let i = 0; i <= 26; i++) {
        const ti = (tTot * i) / 26;
        const x = 16 + u * Math.cos(rad) * ti * scale;
        const y = 73 - (u * Math.sin(rad) * ti - 0.5 * g * ti * ti) * scale;
        if (x < VW && y > 0 && y <= 74) px(x, y, '#38bdf8', 1, 1);
      }

      // Animated cannonball
      const bt = params.playing ? (t % (tTot + 0.6)) : tTot * 0.5;
      const curT = Math.min(bt, tTot);
      const bx = 16 + u * Math.cos(rad) * curT * scale;
      const by = 73 - (u * Math.sin(rad) * curT - 0.5 * g * curT * curT) * scale;
      pxCircle(bx, by, 3, '#facc15');
      px(bx - 1, by - 1, '#fef9c3', 2, 1);

      // Flag at landing range
      const rx = Math.min(VW - 6, 16 + range * scale);
      px(rx, 61, '#f8fafc', 1, 13);
      px(rx + 1, 61, '#fb7185', 6, 4);

      labels.push(
        drawText(`H = ${maxH.toFixed(1)} m`, 6, 14, '#fbbf24', 12),
        drawText(`R = ${range.toFixed(1)} m`, 154, 14, '#4ade80', 12, 'right'),
        drawText(`T = ${tTot.toFixed(2)} s`, 6, 26, txt, 12)
      );
      blit(canvas, labels);
      return { maxH, range, tTot };
    }

    if (type === 'energy') {
      drawSky(light, t, false);
      drawTiledGround(76, light);
      // Brick tower on left
      px(10, 22, light ? '#94a3b8' : '#334155', 28, 54);
      px(8, 19, '#38bdf8', 32, 3);
      for (let y = 26; y < 74; y += 8) {
        px(10, y, light ? '#cbd5e1' : '#1e293b', 28, 1);
      }

      const ratio = params.playing ? (0.5 - 0.5 * Math.cos(t * 2.2)) : params.dropRatio;
      const totalE = 200; // m=2, g=10, h=10
      const ek = totalE * ratio;
      const ep = totalE - ek;
      const hCurr = 10 * (1 - ratio);

      // Falling glowing ball
      const by = 18 + ratio * 52;
      pxCircle(58, by, 5, '#38bdf8');
      px(56, by - 2, '#e0f2fe', 2, 2);
      // Height line
      for (let y = Math.round(by + 6); y < 75; y += 3) px(58, y, '#94a3b8');

      // Pixel RPG bars
      const maxH = 44;
      const epH = Math.round((ep / totalE) * maxH);
      const ekH = Math.round((ek / totalE) * maxH);
      // Ep bar frame
      px(98, 28, '#475569', 18, maxH + 4);
      px(100, 30, '#0f172a', 14, maxH);
      px(100, 30 + (maxH - epH), '#38bdf8', 14, epH);
      // Ek bar frame
      px(126, 28, '#475569', 18, maxH + 4);
      px(128, 30, '#0f172a', 14, maxH);
      px(128, 30 + (maxH - ekH), '#4ade80', 14, ekH);

      labels.push(
        drawText(`h=${hCurr.toFixed(1)}m`, 58, 12, txt, 11, 'center'),
        drawText(`Ep`, 107, 84, '#38bdf8', 12, 'center'),
        drawText(`Ek`, 135, 84, '#4ade80', 12, 'center'),
        drawText(`${ep.toFixed(0)}J`, 107, 23, '#38bdf8', 11, 'center'),
        drawText(`${ek.toFixed(0)}J`, 135, 23, '#4ade80', 11, 'center')
      );
      blit(canvas, labels);
      return { ep, ek, hCurr };
    }

    if (type === 'shm') {
      drawSky(light, t, false);
      // Ceiling beam
      px(20, 10, '#64748b', 120, 5);
      const L = params.length; // m
      const g = 10;
      const T = 2 * Math.PI * Math.sqrt(L / g);
      const omega = Math.sqrt(g / L);
      const maxAng = 0.52;
      const ang = maxAng * Math.cos(omega * (params.playing ? t * 1.4 : 0.4));
      const lenPx = 18 + L * 18;
      const ox = 80, oy = 15;
      const bx = ox + Math.sin(ang) * lenPx;
      const by = oy + Math.cos(ang) * lenPx;

      // Equilibrium guide
      for (let y = oy; y < 82; y += 3) px(ox, y, '#334155');
      // String & Bob
      pxLine(ox, oy, bx, by, '#e2e8f0');
      pxCircle(bx, by, 6, '#c084fc');
      px(bx - 2, by - 2, '#f3e8ff', 2, 2);
      px(ox - 2, oy - 1, '#facc15', 4, 3);

      labels.push(
        drawText(`L = ${L.toFixed(1)} m`, 6, 26, txt, 12),
        drawText(`T = ${T.toFixed(2)} s`, 154, 26, '#c084fc', 12, 'right'),
        drawText(`f = ${(1 / T).toFixed(2)} Hz`, 6, 82, '#4ade80', 12)
      );
      blit(canvas, labels);
      return { T, f: 1 / T };
    }

    if (type === 'wave') {
      drawSky(light, t, false);
      const vWave = 10;
      const freq = params.freq;
      const ampPx = Math.round(params.amp * 0.25);
      const lam = vWave / freq;
      const midY = 50;

      // Water fill pixel-by-pixel
      for (let x = 0; x < VW; x++) {
        const phase = (x / VW) * freq * Math.PI * 2 - (params.playing ? t * freq * 2.2 : 0);
        const wy = Math.round(midY - Math.sin(phase) * ampPx);
        px(x, wy, '#38bdf8', 1, 2);
        px(x, wy + 2, light ? '#0284c7' : '#0369a1', 1, VH - (wy + 2));
      }

      // Floating pixel buoy (moves ONLY vertically!)
      const buoyX = 76;
      const bPhase = (buoyX / VW) * freq * Math.PI * 2 - (params.playing ? t * freq * 2.2 : 0);
      const buoyY = Math.round(midY - Math.sin(bPhase) * ampPx);
      px(buoyX - 3, buoyY - 5, '#fb7185', 6, 5);
      px(buoyX - 1, buoyY - 9, '#fef08a', 2, 4);

      // Wavelength indicator bar
      const cycleW = Math.min(VW - 12, Math.round(VW / freq));
      px(6, 22, '#facc15', cycleW, 2);
      px(6, 19, '#facc15', 2, 8);
      px(6 + cycleW - 2, 19, '#facc15', 2, 8);

      labels.push(
        drawText(`λ = ${lam.toFixed(2)} m`, 10, 14, '#facc15', 12),
        drawText(`v = ${vWave} m/s`, 154, 14, txt, 12, 'right'),
        drawText(`ทุ่นขยับขึ้น-ลง`, buoyX, 83, '#fef9c3', 11, 'center')
      );
      blit(canvas, labels);
      return { vWave, lam };
    }

    if (type === 'circuit') {
      px(0, 0, light ? '#f1f5f9' : '#0b1222', VW, VH);
      // Grid dots
      for (let y = 10; y < VH; y += 10) {
        for (let x = 10; x < VW; x += 10) px(x, y, light ? '#cbd5e1' : '#1e293b');
      }

      const mode = params.mode || 'series';
      const V = params.volt, r1 = params.r1, r2 = params.r2;
      const rTot = mode === 'series' ? (r1 + r2) : ((r1 * r2) / (r1 + r2));
      const I = V / rTot;
      const P = V * I;
      const wireCol = light ? '#334155' : '#94a3b8';

      // Main outer loop
      px(26, 22, wireCol, 108, 2);
      px(26, 68, wireCol, 108, 2);
      px(26, 22, wireCol, 2, 48);
      px(132, 22, wireCol, 2, 48);

      if (mode === 'series') {
        // R1 and R2 blocks on top
        px(46, 17, '#38bdf8', 24, 12);
        px(48, 19, '#0f172a', 20, 8);
        px(88, 17, '#fbbf24', 24, 12);
        px(90, 19, '#0f172a', 20, 8);
      } else {
        // Parallel branch
        px(54, 12, wireCol, 52, 2);
        px(54, 34, wireCol, 52, 2);
        px(54, 12, wireCol, 2, 24);
        px(104, 12, wireCol, 2, 24);
        px(68, 7, '#38bdf8', 24, 11);
        px(70, 9, '#0f172a', 20, 7);
        px(68, 29, '#fbbf24', 24, 11);
        px(70, 31, '#0f172a', 20, 7);
      }

      // Battery at bottom
      px(66, 63, '#4ade80', 26, 12);
      px(68, 65, '#0f172a', 22, 8);

      // Pixel bulb glowing proportional to P
      const glow = Math.min(1, P / 120);
      if (glow > 0.15) pxCircle(133, 45, 4 + Math.round(glow * 5), 'rgba(250, 204, 21, 0.35)');
      pxCircle(133, 45, 5, glow > 0.4 ? '#fef08a' : (glow > 0.12 ? '#facc15' : '#475569'));

      // Animated electron dots flowing around loop!
      const speed = Math.min(80, 10 + I * 11);
      const perim = 308;
      for (let k = 0; k < 10; k++) {
        const d = ((params.playing ? t * speed : 0) + (k * perim / 10)) % perim;
        let ex, ey;
        if (d < 108) { ex = 26 + d; ey = 22; }
        else if (d < 154) { ex = 132; ey = 22 + (d - 108); }
        else if (d < 262) { ex = 132 - (d - 154); ey = 68; }
        else { ex = 26; ey = 68 - (d - 262); }
        px(ex - 1, ey - 1, '#22d3ee', 3, 3);
      }

      labels.push(
        drawText(`${V}V`, 79, 73, '#4ade80', 11, 'center'),
        drawText(mode === 'series' ? 'อนุกรม' : 'ขนาน', 26, 13, '#c084fc', 11, 'left'),
        drawText(`I=${I.toFixed(2)}A`, 154, 13, '#38bdf8', 12, 'right'),
        drawText(`P=${P.toFixed(1)}W`, 154, 83, '#facc15', 12, 'right')
      );
      blit(canvas, labels);
      return { rTot, I, P };
    }

    // Default: Bohr Atom Pixel Simulation
    px(0, 0, light ? '#f0f7ff' : '#080e1d', VW, VH);
    const acx = 68, acy = 46;
    const n1 = params.n1 || 3;
    const n2 = params.n2 || 2;
    const radii = [0, 11, 20, 29, 38];

    // Draw orbital shells
    for (let n = 1; n <= 4; n++) {
      pxCircle(acx, acy, radii[n], n === n1 || n === n2 ? '#38bdf8' : (light ? '#94a3b8' : '#243554'), false);
    }

    // Nucleus
    pxCircle(acx, acy, 5, '#fb7185');
    px(acx - 2, acy - 2, '#facc15', 2, 2);
    px(acx + 1, acy + 1, '#fef9c3', 2, 2);

    // Electron orbits on active jump between n1 and n2
    const cycle = (t * 0.55) % 1;
    const curN = cycle < 0.5 ? n1 : n2;
    const r = radii[curN];
    const ex = acx + Math.cos(t * (5 - curN * 0.7)) * r;
    const ey = acy + Math.sin(t * (5 - curN * 0.7)) * r;
    pxCircle(ex, ey, 3, '#4ade80');
    px(ex - 1, ey - 1, '#bbf7d0', 1, 1);

    // Energy levels: E_n = -13.6 / n^2 eV
    const e1 = -13.6 / (n1 * n1);
    const e2 = -13.6 / (n2 * n2);
    const dE = Math.abs(e1 - e2);
    const isEmit = n1 > n2;
    const pCol = dE > 2.5 ? '#c084fc' : dE > 1.8 ? '#38bdf8' : dE > 1.0 ? '#4ade80' : '#fb7185';

    // Emitted / absorbed photon pixel wave!
    if (dE > 0.01) {
      const pStart = 104 + ((t * 32) % 36);
      for (let i = 0; i < 12; i++) {
        const py = 46 + Math.round(Math.sin(i * 1.1 + t * 14) * 3);
        px(pStart + i, py, pCol, 1, 2);
      }
      px(pStart + 12, 45, '#ffffff', 2, 3);
    }

    labels.push(
      drawText(`n=${n1} → n=${n2}`, 154, 15, '#38bdf8', 12, 'right'),
      drawText(`ΔE = ${dE.toFixed(2)} eV`, 154, 28, pCol, 12, 'right'),
      drawText(n1 === n2 ? 'ไม่มีการเปลี่ยนชั้น' : (isEmit ? 'คายโฟตอน ✦' : 'ดูดกลืนโฟตอน'), 154, 80, isEmit ? '#facc15' : '#4ade80', 11, 'right')
    );
    blit(canvas, labels);
    return { dE, isEmit };
  }

  // ===== PIXEL PROBLEM DIAGRAM (ARENA) =====
  function renderProblem(canvas, type) {
    if (!canvas) return;
    const light = isLightMode();
    const txt = light ? '#0f172a' : '#f8fafc';
    const labels = [];

    if (type === 'measurement') {
      px(0, 0, light ? '#eef6ff' : '#0b1326', VW, VH);
      pxLine(40, 70, 110, 70, '#38bdf8'); pxLine(40, 71, 110, 71, '#38bdf8');
      pxLine(110, 70, 110, 26, '#4ade80'); pxLine(111, 70, 111, 26, '#4ade80');
      pxLine(40, 70, 110, 26, '#facc15'); pxLine(40, 69, 110, 25, '#facc15');
      labels.push(drawText('เวกเตอร์ลัพธ์', 70, 20, '#facc15', 12, 'center'));
    } else if (type === 'kinematics') {
      return renderSim(canvas, 'kinematics', { u: 6, a: 2, playing: false, manualT: 2 }, 0);
    } else if (type === 'newton') {
      return renderSim(canvas, 'newton', { force: 25, friction: 0, mass: 4, playing: false }, 0);
    } else if (type === 'newton_friction') {
      return renderSim(canvas, 'newton', { force: 30, friction: 10, mass: 5, playing: false }, 0);
    } else if (type === 'equilibrium') {
      drawSky(light, 0, false);
      // Seesaw fulcrum
      for (let i = 0; i < 14; i++) px(80 - i / 2, 54 + i, '#94a3b8', i + 1, 1);
      px(26, 51, '#38bdf8', 108, 4);
      drawCrate(36, 51, 12);
      drawCrate(112, 51, 10);
      labels.push(drawText('ΣMตาม = ΣMทวน', 80, 18, '#facc15', 12, 'center'));
    } else if (type === 'energy') {
      return renderSim(canvas, 'energy', { dropRatio: 0.25, playing: false }, 0);
    } else if (type === 'momentum') {
      drawSky(light, 0, false);
      drawTiledGround(68, light);
      drawCar(26, 68, '#38bdf8');
      drawArrowH(46, 68, 60, '#facc15');
      drawCar(94, 68, '#fb7185');
      labels.push(drawText('p = m·v · ชน!', 80, 18, '#facc15', 12, 'center'));
    } else if (type === 'projectile') {
      return renderSim(canvas, 'projectile', { angle: 35, speed: 22, playing: false }, 0);
    } else if (type === 'circular') {
      px(0, 0, light ? '#eef6ff' : '#0b1326', VW, VH);
      pxCircle(80, 46, 26, '#38bdf8', false);
      pxCircle(80, 46, 3, '#facc15');
      pxCircle(106, 46, 5, '#4ade80');
      pxLine(80, 46, 106, 46, '#fb7185');
      labels.push(drawText('Fc = mv²/r', 80, 14, '#facc15', 12, 'center'));
    } else if (type === 'shm') {
      return renderSim(canvas, 'shm', { length: 1.5, playing: false }, 0.4);
    } else if (type === 'wave' || type === 'sound') {
      return renderSim(canvas, 'wave', { freq: type === 'sound' ? 4 : 2.5, amp: 44, playing: false }, 0);
    } else if (type === 'light') {
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      px(78, 16, '#38bdf8', 4, 60);
      pxCircle(80, 46, 20, '#38bdf8', false);
      pxLine(20, 46, 140, 46, '#475569', 2);
      pxLine(26, 26, 78, 36, '#facc15');
      pxLine(82, 36, 134, 56, '#4ade80');
      labels.push(drawText('1/f = 1/s + 1/s′', 80, 14, '#facc15', 11, 'center'));
    } else if (type === 'electrostatics') {
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      pxCircle(48, 46, 10, '#fb7185');
      pxCircle(112, 46, 10, '#38bdf8');
      pxLine(58, 46, 102, 46, '#facc15', 2);
      labels.push(
        drawText('+', 48, 50, '#fff', 14, 'center'),
        drawText('−', 112, 50, '#fff', 14, 'center'),
        drawText('F = kq₁q₂ / r²', 80, 16, '#facc15', 11, 'center')
      );
    } else if (type === 'circuit') {
      return renderSim(canvas, 'circuit', { volt: 20, r1: 4, r2: 6, mode: 'series', playing: false }, 0);
    } else if (type === 'magnetism') {
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      px(30, 32, '#ef4444', 32, 26);
      px(98, 32, '#3b82f6', 32, 26);
      for (let y = 36; y <= 54; y += 6) pxLine(62, y, 98, y, '#4ade80', 2);
      labels.push(
        drawText('N', 46, 49, '#fff', 14, 'center'),
        drawText('S', 114, 49, '#fff', 14, 'center'),
        drawText('F = ILB sin θ', 80, 16, '#facc15', 11, 'center')
      );
    } else if (type === 'heat') {
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      px(44, 30, '#38bdf8', 36, 40);
      px(46, 48, '#0284c7', 32, 20);
      // Pixel flames
      for (let x = 50; x < 74; x += 8) {
        px(x, 70, '#f97316', 5, 8);
        px(x + 1, 68, '#facc15', 3, 5);
      }
      // Thermometer
      px(108, 22, '#94a3b8', 8, 46);
      px(110, 34, '#ef4444', 4, 30);
      pxCircle(112, 68, 6, '#ef4444');
      labels.push(drawText('Q = mcΔT', 80, 16, '#fb923c', 12, 'center'));
    } else if (type === 'fluid') {
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      px(26, 36, '#0284c7', 108, 44);
      px(26, 34, '#38bdf8', 108, 3);
      drawCrate(70, 56, 20);
      labels.push(drawText('FB = ρVg ↑', 80, 16, '#38bdf8', 12, 'center'));
    } else if (type === 'atom') {
      return renderSim(canvas, 'atom', { n1: 3, n2: 2, playing: false }, 0);
    } else {
      // nuclear
      px(0, 0, light ? '#eef6ff' : '#0b1222', VW, VH);
      pxCircle(56, 46, 12, '#fb7185');
      pxCircle(52, 42, 4, '#facc15');
      pxCircle(60, 50, 4, '#c084fc');
      pxCircle(114, 36, 4, '#4ade80');
      pxLine(68, 44, 108, 36, '#4ade80', 2);
      labels.push(drawText('สลายตัวกัมมันตรังสี', 80, 16, '#c084fc', 11, 'center'));
    }

    blit(canvas, labels);
  }

  return { renderHero, renderSim, renderProblem };
})();
