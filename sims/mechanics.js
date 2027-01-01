// ==================== MECHANICS SIMS (ม.4) ====================
(() => {
  const { add } = SIM;
  const G10 = 10;
  const rad = d => d * Math.PI / 180;

  // ---------- 1. VECTORS ----------
  add({
    id: 'vectors',
    params: [
      { k: 'F1', label: 'แรง F₁', min: 0, max: 10, step: 1, val: 3, unit: 'N' },
      { k: 'F2', label: 'แรง F₂', min: 0, max: 10, step: 1, val: 2, unit: 'N' },
      { k: 'th', label: 'มุมระหว่างแรง θ', min: 0, max: 180, step: 5, val: 60, unit: '°' }
    ],
    reset() {},
    step(s, p) {
      const a = rad(p.th);
      s.Rx = p.F1 + p.F2 * Math.cos(a);
      s.Ry = p.F2 * Math.sin(a);
      s.R = Math.hypot(s.Rx, s.Ry);
      s.ang = Math.atan2(s.Ry, s.Rx) * 180 / Math.PI;
    },
    draw(g, s, p) {
      g.clear();
      const ox = 250, oy = 290, k = 22, a = rad(p.th);
      const x1 = ox + p.F1 * k, y1 = oy;
      const x2 = ox + p.F2 * k * Math.cos(a), y2 = oy - p.F2 * k * Math.sin(a);
      const rx = ox + s.Rx * k, ry = oy - s.Ry * k;
      g.line(x1, y1, rx, ry, g.C.muted, 1.5, [6, 5]);
      g.line(x2, y2, rx, ry, g.C.muted, 1.5, [6, 5]);
      g.arrow(ox, oy, x1, y1, g.C.primary, 4, 'F₁');
      g.arrow(ox, oy, x2, y2, g.C.success, 4, 'F₂');
      g.circle(x2, y2, 11, g.C.success + '33', g.C.success, 2);
      g.arrow(ox, oy, rx, ry, g.C.coin, 5, 'R');
      g.circle(ox, oy, 7, g.C.fg);
      g.panel(470, 20, 230, 96);
      g.text(`R = ${s.R.toFixed(2)} N`, 485, 50, g.C.coin, 18);
      g.text(`ทำมุม ${s.ang.toFixed(1)}° กับ F₁`, 485, 76, g.C.fg, 13);
      g.text('✋ ลากปลายลูกศร F₂ ได้เลย!', 485, 102, g.C.success, 12);
    },
    drag(mx, my, s, p) {
      const dx = mx - 250, dy = 290 - my;
      const dist = Math.hypot(dx, dy) / 22;
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      p.F2 = Math.max(0, Math.min(10, Math.round(dist)));
      p.th = Math.max(0, Math.min(180, Math.round(ang / 5) * 5));
      return ['F2', 'th'];
    },
    readout: s => [['แรงลัพธ์ R', s.R.toFixed(2) + ' N'], ['องค์ประกอบแกน x', s.Rx.toFixed(2) + ' N'], ['องค์ประกอบแกน y', s.Ry.toFixed(2) + ' N']],
    challenges: [
      { t: 'ตั้ง F₁ = 3 N และ F₂ = 4 N แล้วหามุมที่ทำให้แรงลัพธ์ = 5 N', c: (s, p) => p.F1 === 3 && p.F2 === 4 && Math.abs(s.R - 5) < 0.01 },
      { t: 'ทำให้แรงลัพธ์เป็นศูนย์ (สมดุล) โดยที่แรงทั้งสองไม่เป็นศูนย์', c: (s, p) => p.F1 > 0 && s.R < 0.01 },
      { t: 'ทำให้แรงลัพธ์มากที่สุดเท่าที่เป็นไปได้ (20 N)', c: s => s.R > 19.99 }
    ]
  });

  // ---------- 2. KINEMATICS ----------
  add({
    id: 'kinematics',
    params: [
      { k: 'u', label: 'ความเร็วต้น u', min: 0, max: 20, step: 1, val: 12, unit: 'm/s' },
      { k: 'a', label: 'ความเร่ง a', min: -5, max: 5, step: 0.5, val: -1, unit: 'm/s²' }
    ],
    reset(s, p) { Object.assign(s, { x: 0, v: p.u, t: 0, done: false, hist: [[0, p.u]] }); },
    step(s, p, dt) {
      if (s.done || !dt) return;
      let h = dt;
      if (p.a < 0 && s.v + p.a * h <= 0) { h = -s.v / p.a; s.done = true; }
      s.x += s.v * h + 0.5 * p.a * h * h;
      s.v = s.done ? 0 : s.v + p.a * h;
      s.t += h;
      if (s.x >= 100) { s.x = 100; s.done = true; }
      if (s.t > 30 || (s.v === 0 && p.a <= 0)) s.done = true;
      if (s.t - s.hist[s.hist.length - 1][0] > 0.1 || s.done) s.hist.push([s.t, s.v]);
    },
    draw(g, s) {
      g.clear();
      const gy = 300, x0 = 40, k = 6.3;
      g.ground(gy);
      for (let m = 0; m <= 100; m += 10) {
        const X = x0 + m * k;
        g.line(X, gy, X, gy + 10, g.C.muted, 2);
        g.text(m + '', X, gy + 28, g.C.muted, 12, 'center');
      }
      const fx = x0 + 50 * k;
      g.line(fx, gy, fx, gy - 60, g.C.fg, 3);
      g.rect(fx, gy - 60, 26, 16, g.C.error);
      g.rect(x0 + 100 * k - 3, gy - 70, 6, 70, g.C.fg);
      const cx = x0 + s.x * k;
      g.rect(cx - 34, gy - 30, 60, 20, g.C.primary);
      g.rect(cx - 22, gy - 44, 32, 16, g.C.primary);
      g.rect(cx - 16, gy - 41, 20, 10, g.C.bg);
      g.circle(cx - 20, gy - 8, 8, g.C.fg);
      g.circle(cx + 14, gy - 8, 8, g.C.fg);
      if (s.v > 0.05) g.arrow(cx, gy - 62, cx + s.v * 5, gy - 62, g.C.success, 3, 'v');
      // v-t graph
      const px = 420, py = 20, pw = 280, ph = 150;
      g.panel(px, py, pw, ph);
      g.text('กราฟ v–t', px + 10, py + 20, g.C.fg, 13);
      g.text('พื้นที่ใต้กราฟ = ระยะทาง', px + 90, py + 20, g.C.muted, 11);
      const bx = px + 30, by = py + ph - 18, gw = pw - 45, gh = ph - 48;
      g.line(bx, by, bx + gw, by, g.C.muted, 1.5);
      g.line(bx, by, bx, by - gh, g.C.muted, 1.5);
      const tmax = Math.max(10, s.t);
      const vmax = Math.max(20, ...s.hist.map(h => h[1]));
      const ctx = g.ctx;
      // Ghost curves from previous runs
      (s.ghosts || []).forEach(gh => {
        ctx.save();
        ctx.strokeStyle = g.C.warning + '99';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        gh.hist.forEach(([t, v], i) => {
          const X = bx + (t / tmax) * gw, Y = by - (v / vmax) * gh;
          if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
        });
        ctx.stroke();
        ctx.restore();
      });
      ctx.strokeStyle = g.C.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      s.hist.forEach(([t, v], i) => {
        const X = bx + (t / tmax) * gw, Y = by - (v / vmax) * gh;
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.stroke();
    },
    captureGhost: s => ({ hist: s.hist.map(h => [...h]) }),
    readout: s => [['เวลา t', s.t.toFixed(2) + ' s'], ['ความเร็ว v', s.v.toFixed(2) + ' m/s'], ['ระยะทาง s', s.x.toFixed(2) + ' m']],
    challenges: [
      { t: 'เบรกให้รถหยุดตรงธงแดงที่ 50 m พอดี (คลาดได้ ±1 m)', c: s => s.done && s.v === 0 && Math.abs(s.x - 50) <= 1 },
      { t: 'ไปถึงเส้นชัย 100 m ภายใน 5 วินาที', c: s => s.x >= 100 && s.t <= 5.02 },
      { t: 'วิ่งด้วยความเร็วคงที่ (a = 0) จนถึงเส้นชัย', c: (s, p) => p.a === 0 && p.u > 0 && s.x >= 100 }
    ]
  });

  // ---------- 3. NEWTON'S LAWS ----------
  add({
    id: 'newton',
    params: [
      { k: 'F', label: 'แรงดึง F', min: 0, max: 60, step: 2, val: 30, unit: 'N' },
      { k: 'f', label: 'แรงเสียดทาน f', min: 0, max: 40, step: 2, val: 10, unit: 'N' },
      { k: 'm', label: 'มวลกล่อง m', min: 1, max: 20, step: 1, val: 5, unit: 'kg' },
      { k: 'v0', label: 'ความเร็วเริ่มต้น v₀', min: 0, max: 10, step: 1, val: 0, unit: 'm/s' }
    ],
    reset(s, p) { Object.assign(s, { x: 0, v: p.v0, t: 0, a: 0, fr: 0 }); },
    step(s, p, dt) {
      if (s.v <= 1e-9 && p.F <= p.f) { s.fr = p.F; s.a = 0; s.v = 0; }
      else { s.fr = p.f; s.a = (p.F - p.f) / p.m; }
      if (!dt) return;
      s.v = Math.max(0, s.v + s.a * dt);
      s.x += s.v * dt;
      s.t += dt;
    },
    draw(g, s, p) {
      g.clear();
      const gy = 300;
      g.ground(gy);
      const off = (s.x * 30) % 60;
      for (let X = -60; X < g.W + 60; X += 60) g.line(X - off, gy + 6, X - off - 24, gy + 34, g.C.border, 3);
      const size = 50 + p.m * 3, bx = 330 - size / 2;
      g.rect(bx, gy - size, size, size, g.C.warning, g.C.fg, 3);
      g.text(p.m + ' kg', bx + size / 2, gy - size / 2 + 6, '#1a1204', 16, 'center');
      if (p.F > 0) g.arrow(bx + size, gy - size / 2, bx + size + p.F * 3, gy - size / 2, g.C.success, 5, 'F');
      if (s.fr > 0) g.arrow(bx, gy - 10, bx - s.fr * 3, gy - 10, g.C.error, 5, 'f');
      g.panel(470, 20, 230, 100);
      g.text(`ΣF = ${(p.F - s.fr).toFixed(0)} N`, 485, 50, g.C.fg, 18);
      g.text(`a = ΣF/m = ${s.a.toFixed(2)} m/s²`, 485, 78, g.C.accent, 15);
      g.text(s.a === 0 ? (s.v > 0 ? 'ความเร็วคงที่ (กฎข้อ 1)' : 'อยู่นิ่ง (กฎข้อ 1)') : 'มีความเร่ง (กฎข้อ 2)', 485, 104, g.C.muted, 13);
    },
    readout: (s, p) => [['แรงลัพธ์ ΣF', (p.F - s.fr).toFixed(0) + ' N'], ['ความเร่ง a', s.a.toFixed(2) + ' m/s²'], ['ความเร็ว v', s.v.toFixed(2) + ' m/s']],
    challenges: [
      { t: 'ทำให้กล่องมีความเร่ง a = 2 m/s² พอดี', c: s => Math.abs(s.a - 2) < 1e-9 },
      { t: 'กฎข้อ 1: ให้กล่องเคลื่อนที่ด้วยความเร็วคงที่ (v₀ > 0 และ ΣF = 0)', c: (s, p) => p.v0 > 0 && p.F === p.f && s.t > 1 },
      { t: 'ออกแรงดึงแต่กล่องไม่ขยับเลย (แรงเสียดทานสถิต)', c: (s, p) => p.F > 0 && p.v0 === 0 && p.F <= p.f && s.t > 1 }
    ]
  });

  // ---------- 4. EQUILIBRIUM / MOMENTS ----------
  add({
    id: 'equilibrium',
    params: [
      { k: 'm1', label: 'มวลซ้าย m₁', min: 1, max: 10, step: 1, val: 4, unit: 'kg' },
      { k: 'd1', label: 'ระยะซ้าย d₁', min: 0.5, max: 4, step: 0.5, val: 2, unit: 'm' },
      { k: 'm2', label: 'มวลขวา m₂', min: 1, max: 10, step: 1, val: 2, unit: 'kg' },
      { k: 'd2', label: 'ระยะขวา d₂', min: 0.5, max: 4, step: 0.5, val: 2, unit: 'm' }
    ],
    reset(s) { s.ang = 0; s.t = 0; },
    step(s, p, dt) {
      s.Ml = p.m1 * G10 * p.d1;
      s.Mr = p.m2 * G10 * p.d2;
      s.M = s.Mr - s.Ml;
      const target = Math.max(-0.28, Math.min(0.28, s.M * 0.004));
      s.ang += (target - s.ang) * Math.min(1, dt * 5);
      s.t += dt;
    },
    draw(g, s, p) {
      g.clear();
      const cx = 360, cy = 270, k = 70, ctx = g.ctx;
      g.ground(340);
      ctx.fillStyle = g.C.muted;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 40, 340); ctx.lineTo(cx + 40, 340); ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.ang);
      g.rect(-4.2 * k, -8, 8.4 * k, 12, g.C.primary, g.C.fg, 2);
      for (let d = 0.5; d <= 4; d += 0.5) { g.line(d * k, -8, d * k, 4, g.C.bg, 2); g.line(-d * k, -8, -d * k, 4, g.C.bg, 2); }
      const box = (d, m, col) => {
        const sz = 26 + m * 3.4;
        g.rect(d * k - sz / 2, -8 - sz, sz, sz, col, g.C.fg, 2);
        g.text(m + 'kg', d * k, -8 - sz / 2 + 5, '#111', 13, 'center');
      };
      box(-p.d1, p.m1, g.C.success);
      box(p.d2, p.m2, g.C.warning);
      ctx.restore();
      g.circle(cx, cy, 6, g.C.fg);
      g.panel(20, 20, 300, 96);
      g.text(`Mทวน = m₁gd₁ = ${s.Ml.toFixed(0)} N·m`, 35, 48, g.C.success, 14);
      g.text(`Mตาม = m₂gd₂ = ${s.Mr.toFixed(0)} N·m`, 35, 72, g.C.warning, 14);
      const st = Math.abs(s.M) < 1e-9 ? 'สมดุล ✓' : (s.M > 0 ? 'เอียงลงขวา' : 'เอียงลงซ้าย');
      g.text(st + ' · ✋ ลากกล่องซ้าย/ขวาได้', 35, 100, Math.abs(s.M) < 1e-9 ? g.C.coin : g.C.muted, 13);
    },
    drag(mx, my, s, p) {
      if (mx < 360) {
        p.d1 = Math.max(0.5, Math.min(4, Math.round(((360 - mx) / 70) * 2) / 2));
        return ['d1'];
      }
      p.d2 = Math.max(0.5, Math.min(4, Math.round(((mx - 360) / 70) * 2) / 2));
      return ['d2'];
    },
    readout: s => [['โมเมนต์ทวนเข็ม', s.Ml.toFixed(0) + ' N·m'], ['โมเมนต์ตามเข็ม', s.Mr.toFixed(0) + ' N·m'], ['ผลต่าง ΣM', s.M.toFixed(0) + ' N·m']],
    challenges: [
      { t: 'ทำให้คานสมดุล ทั้งที่มวลสองข้างไม่เท่ากัน', c: (s, p) => Math.abs(s.M) < 1e-9 && p.m1 !== p.m2 },
      { t: 'คานงัด: ใช้ m₂ = 1 kg ยกกล่อง m₁ = 4 kg ให้ลอยขึ้น', c: (s, p) => p.m2 === 1 && p.m1 === 4 && s.M > 0 },
      { t: 'ให้ m₁ = 8 kg อยู่ที่ d₁ = 1 m แล้วจัดฝั่งขวาให้สมดุล', c: (s, p) => p.m1 === 8 && p.d1 === 1 && Math.abs(s.M) < 1e-9 }
    ]
  });

  // ---------- 5. ENERGY (BOUNCING BALL) ----------
  add({
    id: 'energy',
    params: [
      { k: 'h', label: 'ความสูงเริ่มต้น h', min: 1, max: 10, step: 1, val: 8, unit: 'm' },
      { k: 'e', label: 'ความยืดหยุ่นการเด้ง', min: 0.5, max: 1, step: 0.05, val: 0.8, unit: '' },
      { k: 'm', label: 'มวลลูกบอล m', min: 1, max: 5, step: 1, val: 1, unit: 'kg' }
    ],
    reset(s, p) { const E = p.m * G10 * p.h; Object.assign(s, { y: p.h, v: 0, E0: E, E, impact: 0, bounces: 0, t: 0 }); },
    step(s, p, dt) {
      if (dt && s.E > 0.001) {
        s.v -= G10 * dt;
        s.y += s.v * dt;
        s.t += dt;
        if (s.y <= 0) {
          s.impact = Math.sqrt((2 * s.E) / p.m);
          const nv = s.impact * p.e;
          s.E = 0.5 * p.m * nv * nv;
          s.y = 0;
          s.v = nv;
          s.bounces++;
          SFX.pop();
          if (s.E < 0.01) { s.E = 0; s.v = 0; }
        }
      }
      s.Ep = Math.min(p.m * G10 * Math.max(0, s.y), s.E);
      s.Ek = Math.max(0, s.E - s.Ep);
      s.Q = s.E0 - s.E;
    },
    draw(g, s, p) {
      g.clear();
      const gy = 370, k = 30, bx = 220;
      g.ground(gy);
      g.line(90, gy, 90, gy - 10 * k, g.C.muted, 2);
      for (let m = 0; m <= 10; m += 2) { g.line(84, gy - m * k, 96, gy - m * k, g.C.muted, 2); g.text(m + ' m', 78, gy - m * k + 4, g.C.muted, 11, 'right'); }
      g.line(bx - 30, gy - p.h * k, bx + 30, gy - p.h * k, g.C.muted, 1.5, [5, 4]);
      g.circle(bx, gy - s.y * k - (12 + p.m * 2), 12 + p.m * 2, g.C.accent, g.C.fg);
      const bars = [['Eₚ', s.Ep, g.C.primary], ['Eₖ', s.Ek, g.C.success], ['สูญเสีย', s.Q, g.C.warning]];
      bars.forEach(([n, val, col], i) => {
        const X = 440 + i * 90, hgt = s.E0 ? (val / s.E0) * 260 : 0;
        g.rect(X, gy - 260, 56, 260, null, g.C.border, 2);
        g.rect(X, gy - hgt, 56, hgt, col);
        g.text(n, X + 28, gy + 20, col, 13, 'center');
        g.text(val.toFixed(0) + ' J', X + 28, gy - 268, g.C.fg, 12, 'center');
      });
    },
    readout: s => [['พลังงานศักย์ Eₚ', s.Ep.toFixed(1) + ' J'], ['พลังงานจลน์ Eₖ', s.Ek.toFixed(1) + ' J'], ['สูญเสียเป็นความร้อน/เสียง', s.Q.toFixed(1) + ' J']],
    challenges: [
      { t: 'ปล่อยลูกบอลให้กระทบพื้นด้วยอัตราเร็ว 10 m/s พอดี', c: s => Math.abs(s.impact - 10) < 0.05 },
      { t: 'ทำให้ลูกบอลเด้งกลับสูงเท่าเดิมทุกครั้ง (ไม่สูญเสียพลังงาน)', c: (s, p) => p.e === 1 && s.bounces >= 1 },
      { t: 'ทำให้เด้งครั้งแรกแล้วสูญเสียพลังงานไป 75%', c: (s, p) => p.e === 0.5 && s.bounces >= 1 }
    ]
  });

  // ---------- 6. MOMENTUM & COLLISIONS ----------
  add({
    id: 'momentum',
    params: [
      { k: 'm1', label: 'มวลรถ A (m₁)', min: 1, max: 10, step: 1, val: 2, unit: 'kg' },
      { k: 'u1', label: 'ความเร็วรถ A', min: 0, max: 10, step: 1, val: 6, unit: 'm/s' },
      { k: 'm2', label: 'มวลรถ B (m₂)', min: 1, max: 10, step: 1, val: 4, unit: 'kg' },
      { k: 'u2', label: 'ความเร็วรถ B', min: -10, max: 10, step: 1, val: 0, unit: 'm/s' },
      { k: 'mode', label: 'ชนิดการชน', options: ['ยืดหยุ่น (เด้ง)', 'ไม่ยืดหยุ่น (ติดกัน)'], val: 0 }
    ],
    reset(s, p) { Object.assign(s, { x1: 12, x2: 36, v1: p.u1, v2: p.u2, hit: false, t: 0, p0: p.m1 * p.u1 + p.m2 * p.u2 }); },
    step(s, p, dt) {
      if (!dt || s.t > 12) return;
      s.x1 += s.v1 * dt;
      s.x2 += s.v2 * dt;
      s.t += dt;
      if (!s.hit && s.x2 - s.x1 <= 4 && s.v1 > s.v2) {
        s.hit = true;
        SFX.pop();
        const { m1, m2 } = p, a = s.v1, b = s.v2;
        if (p.mode === 0) {
          s.v1 = ((m1 - m2) * a + 2 * m2 * b) / (m1 + m2);
          s.v2 = ((m2 - m1) * b + 2 * m1 * a) / (m1 + m2);
        } else {
          s.v1 = s.v2 = (m1 * a + m2 * b) / (m1 + m2);
        }
      }
    },
    draw(g, s, p) {
      g.clear();
      const gy = 300, X = x => 20 + x * 11.3;
      g.ground(gy);
      const cart = (x, m, v, col, name) => {
        const h = 24 + m * 4, cx = X(x);
        g.rect(cx - 22, gy - 12 - h, 44, h, col, g.C.fg, 2);
        g.text(name, cx, gy - 12 - h / 2 + 5, '#111', 14, 'center');
        g.circle(cx - 12, gy - 7, 7, g.C.fg);
        g.circle(cx + 12, gy - 7, 7, g.C.fg);
        g.text(m + ' kg', cx, gy - 20 - h, g.C.fg, 12, 'center');
        if (Math.abs(v) > 0.05) g.arrow(cx, gy - 42 - h, cx + v * 8, gy - 42 - h, col, 3, v.toFixed(1));
      };
      cart(s.x1, p.m1, s.v1, g.C.primary, 'A');
      cart(s.x2, p.m2, s.v2, g.C.warning, 'B');
      const pNow = p.m1 * s.v1 + p.m2 * s.v2;
      g.panel(20, 20, 330, 96);
      g.text(`Σp ก่อนชน = ${s.p0.toFixed(1)} kg·m/s`, 35, 48, g.C.fg, 14);
      g.text(`Σp ตอนนี้ = ${pNow.toFixed(1)} kg·m/s`, 35, 74, g.C.coin, 14);
      g.text(s.hit ? 'ชนแล้ว! โมเมนตัมรวมยังเท่าเดิม' : 'รอการชน...', 35, 100, g.C.muted, 13);
    },
    readout: (s, p) => [
      ['Σp ก่อนชน', s.p0.toFixed(2) + ' kg·m/s'],
      ['Σp ตอนนี้', (p.m1 * s.v1 + p.m2 * s.v2).toFixed(2) + ' kg·m/s'],
      ['Eₖ รวม', (0.5 * p.m1 * s.v1 ** 2 + 0.5 * p.m2 * s.v2 ** 2).toFixed(1) + ' J']
    ],
    challenges: [
      { t: 'ชนแบบยืดหยุ่นแล้วรถ A หยุดนิ่งทันที (ส่งโมเมนตัมให้ B ทั้งหมด)', c: (s, p) => p.mode === 0 && s.hit && p.u1 > 0 && Math.abs(s.v1) < 1e-9 },
      { t: 'ชนแบบติดกันแล้วทั้งสองคันหยุดนิ่ง', c: (s, p) => p.mode === 1 && s.hit && Math.abs(s.v1) < 1e-9 },
      { t: 'ทำให้รถ A เด้งถอยหลังหลังชน', c: s => s.hit && s.v1 < -0.1 }
    ]
  });

  // ---------- 7. PROJECTILE ----------
  add({
    id: 'projectile',
    params: [
      { k: 'th', label: 'มุมยิง θ', min: 10, max: 80, step: 1, val: 30, unit: '°' },
      { k: 'u', label: 'ความเร็วต้น u', min: 5, max: 30, step: 1, val: 18, unit: 'm/s' }
    ],
    reset(s, p) {
      const a = rad(p.th);
      Object.assign(s, { vx: p.u * Math.cos(a), vy0: p.u * Math.sin(a), t: 0, x: 0, y: 0, maxY: 0, landed: false });
      s.T = (2 * s.vy0) / G10;
      s.R = s.vx * s.T;
    },
    step(s, p, dt) {
      if (s.landed || !dt) return;
      s.t = Math.min(s.T, s.t + dt);
      s.x = s.vx * s.t;
      s.y = s.vy0 * s.t - 0.5 * G10 * s.t * s.t;
      s.maxY = Math.max(s.maxY, s.y);
      if (s.t >= s.T) { s.landed = true; s.y = 0; s.x = s.R; SFX.pop(); }
    },
    draw(g, s, p) {
      g.clear();
      const gy = 370, x0 = 40, k = 7.5;
      g.ground(gy);
      for (let m = 0; m <= 80; m += 10) g.text(m + ' m', x0 + m * k, gy + 22, g.C.muted, 11, 'center');
      const tx = x0 + 40 * k;
      [18, 12, 6].forEach((r, i) => g.rect(tx - r, gy - 4, r * 2, 6, i % 2 ? '#ffffff' : g.C.error));
      g.line(tx, gy, tx, gy - 40, g.C.fg, 2);
      g.rect(tx, gy - 40, 20, 12, g.C.error);
      g.text('เป้า 40 m', tx, gy - 48, g.C.error, 12, 'center');
      // Ghost trajectories from previous shots
      (s.ghosts || []).forEach(gh => {
        g.ctx.save();
        g.ctx.strokeStyle = g.C.purple + 'bb';
        g.ctx.lineWidth = 2.5;
        g.ctx.setLineDash([6, 5]);
        g.ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const t = (gh.T * i) / 40;
          const gx = x0 + gh.vx * t * k, gy2 = gy - (gh.vy0 * t - 5 * t * t) * k;
          if (i) g.ctx.lineTo(gx, gy2); else g.ctx.moveTo(gx, gy2);
        }
        g.ctx.stroke();
        g.ctx.restore();
      });
      g.ctx.fillStyle = g.C.accent;
      for (let i = 0; i <= 40; i++) {
        const t = (s.t * i) / 40;
        g.ctx.fillRect(x0 + s.vx * t * k - 1.5, gy - (s.vy0 * t - 5 * t * t) * k - 1.5, 3, 3);
      }
      const a = rad(p.th);
      g.line(x0, gy, x0 + Math.cos(a) * 34, gy - Math.sin(a) * 34, g.C.fg, 10);
      g.circle(x0, gy, 14, g.C.muted);
      const bx = x0 + s.x * k, by = gy - s.y * k;
      g.circle(bx, by, 8, g.C.coin, g.C.fg);
      if (!s.landed) {
        const vy = s.vy0 - G10 * s.t;
        g.arrow(bx, by, bx + s.vx * 2.5, by, g.C.success, 3, 'vx');
        g.arrow(bx, by, bx, by - vy * 2.5, g.C.primary, 3, 'vy');
      }
      g.panel(470, 20, 230, 96);
      g.text(`สูงสุด H = ${s.maxY.toFixed(1)} m`, 485, 50, g.C.warning, 15);
      g.text(`ระยะตก = ${s.landed ? s.x.toFixed(1) + ' m' : '...'}`, 485, 76, g.C.success, 15);
      g.text('✋ ลากบนจอเพื่อเล็งยิงปืนใหญ่!', 485, 102, g.C.accent, 12);
    },
    drag(mx, my, s, p) {
      const dx = Math.max(10, mx - 40), dy = Math.max(10, 370 - my);
      p.th = Math.max(10, Math.min(80, Math.round(Math.atan2(dy, dx) * 180 / Math.PI)));
      p.u = Math.max(5, Math.min(30, Math.round(Math.hypot(dx, dy) / 10)));
      return ['th', 'u'];
    },
    captureGhost: s => ({ vx: s.vx, vy0: s.vy0, T: s.T }),
    readout: s => [['เวลา t', s.t.toFixed(2) + ' s'], ['ระยะแนวราบ x', s.x.toFixed(1) + ' m'], ['ความสูง y', s.y.toFixed(1) + ' m']],
    challenges: [
      { t: 'ยิงให้ตกโดนเป้าที่ 40 m (คลาดได้ ±1 m)', c: s => s.landed && Math.abs(s.x - 40) <= 1 },
      { t: 'ยิงโดนเป้า 40 m อีกครั้ง ด้วยมุมที่ไม่ใช่ 45°', c: (s, p) => s.landed && Math.abs(s.x - 40) <= 1 && p.th !== 45 },
      { t: 'ยิงให้ลูกกระสุนขึ้นสูงเกิน 25 m', c: s => s.maxY > 25 }
    ]
  });
})();
