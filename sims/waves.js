// ==================== WAVES, LIGHT & SOUND SIMS (ม.5) ====================
(() => {
  const { add } = SIM;
  const TAU = Math.PI * 2;
  const rad = d => d * Math.PI / 180;

  // ---------- 8. SHM PENDULUM ----------
  const PLANETS = [9.8, 1.6, 3.7];
  add({
    id: 'shm',
    params: [
      { k: 'L', label: 'ความยาวเชือก L', min: 0.1, max: 3, step: 0.01, val: 1.5, unit: 'm' },
      { k: 'A', label: 'มุมปล่อย (แอมพลิจูด)', min: 5, max: 40, step: 5, val: 20, unit: '°' },
      { k: 'pl', label: 'สถานที่ทดลอง', options: ['โลก (g = 9.8)', 'ดวงจันทร์ (g = 1.6)', 'ดาวอังคาร (g = 3.7)'], val: 0 }
    ],
    reset(s, p) { Object.assign(s, { th: rad(p.A), w: 0, t: 0 }); },
    step(s, p, dt) {
      const gv = PLANETS[p.pl];
      s.T = TAU * Math.sqrt(p.L / gv);
      if (!dt) return;
      const h = dt / 6;
      for (let i = 0; i < 6; i++) { s.w += -(gv / p.L) * Math.sin(s.th) * h; s.th += s.w * h; }
      s.t += dt;
    },
    draw(g, s, p) {
      g.clear();
      const ox = 300, oy = 30, len = p.L * 110;
      g.rect(ox - 80, oy - 10, 160, 10, g.C.muted);
      g.line(ox, oy, ox, oy + 340, g.C.border, 1.5, [5, 5]);
      const bx = ox + Math.sin(s.th) * len, by = oy + Math.cos(s.th) * len;
      g.line(ox, oy, bx, by, g.C.fg, 2);
      g.circle(bx, by, 16, g.C.purple, g.C.fg);
      g.circle(ox, oy, 5, g.C.coin);
      g.panel(480, 20, 220, 110);
      g.text(`คาบ T = ${s.T.toFixed(2)} s`, 495, 50, g.C.purple, 17);
      g.text(`ความถี่ f = ${(1 / s.T).toFixed(2)} Hz`, 495, 78, g.C.success, 14);
      g.text(`เวลาผ่านไป ${s.t.toFixed(1)} s`, 495, 104, g.C.muted, 13);
      g.text('T = 2π√(L/g)', 495, 124, g.C.muted, 12);
    },
    readout: s => [['คาบ T', s.T.toFixed(3) + ' s'], ['ความถี่ f', (1 / s.T).toFixed(3) + ' Hz'], ['มุมขณะนี้', (s.th * 180 / Math.PI).toFixed(1) + '°']],
    challenges: [
      { t: 'บนโลก ปรับความยาวเชือกให้คาบ T = 2.00 s (±0.02 s)', c: (s, p) => p.pl === 0 && Math.abs(s.T - 2) < 0.02 },
      { t: 'บนดวงจันทร์ ทำให้คาบเท่ากับลูกตุ้ม 1 m บนโลก (≈ 2.0 s)', c: (s, p) => p.pl === 1 && Math.abs(s.T - 2.007) < 0.05 },
      { t: 'ทำให้ลูกตุ้มแกว่งเร็วมาก (คาบน้อยกว่า 0.7 s)', c: s => s.T < 0.7 }
    ]
  });

  // ---------- 9. MECHANICAL WAVE ----------
  add({
    id: 'wave',
    params: [
      { k: 'f', label: 'ความถี่ f', min: 0.5, max: 3, step: 0.25, val: 1, unit: 'Hz' },
      { k: 'A', label: 'แอมพลิจูด A', min: 0.2, max: 1, step: 0.1, val: 0.6, unit: 'm' },
      { k: 'v', label: 'อัตราเร็วคลื่น v (ตัวกลาง)', min: 1, max: 6, step: 0.5, val: 3, unit: 'm/s' }
    ],
    reset(s) { s.t = 0; },
    step(s, p, dt) { s.t += dt; s.lam = p.v / p.f; },
    draw(g, s, p) {
      g.clear();
      const x0 = 40, k = 80, mid = 220, ak = 90, ctx = g.ctx;
      const y = x => mid - p.A * ak * Math.sin(TAU * (x / s.lam - p.f * s.t));
      g.line(x0, mid, x0 + 8 * k, mid, g.C.border, 1.5, [5, 5]);
      ctx.strokeStyle = g.C.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 320; i++) { const x = (i / 320) * 8; const X = x0 + x * k; if (i) ctx.lineTo(X, y(x)); else ctx.moveTo(X, y(x)); }
      ctx.stroke();
      for (let x = 0; x <= 8; x += 0.5) g.circle(x0 + x * k, y(x), 3, g.C.fg);
      g.line(x0 + 2 * k, mid - 110, x0 + 2 * k, mid + 110, g.C.error, 1, [3, 4]);
      g.circle(x0 + 2 * k, y(2), 9, g.C.error, g.C.fg);
      if (s.lam <= 8) {
        g.line(x0, 60, x0 + s.lam * k, 60, g.C.coin, 3);
        g.line(x0, 52, x0, 68, g.C.coin, 3);
        g.line(x0 + s.lam * k, 52, x0 + s.lam * k, 68, g.C.coin, 3);
        g.text(`λ = ${s.lam.toFixed(2)} m`, x0 + (s.lam * k) / 2, 48, g.C.coin, 14, 'center');
      }
      for (let m = 0; m <= 8; m++) g.text(m + ' m', x0 + m * k, 380, g.C.muted, 11, 'center');
      g.text('จุดแดงสั่นขึ้น-ลงอยู่ที่เดิม แต่พลังงานวิ่งไปทางขวา →', 360, 350, g.C.muted, 13, 'center');
    },
    readout: (s, p) => [['ความยาวคลื่น λ = v/f', s.lam.toFixed(2) + ' m'], ['คาบ T = 1/f', (1 / p.f).toFixed(2) + ' s'], ['อัตราเร็ว v', p.v.toFixed(1) + ' m/s']],
    challenges: [
      { t: 'ทำให้ความยาวคลื่น λ = 2 m พอดี', c: s => Math.abs(s.lam - 2) < 1e-9 },
      { t: 'ทำให้จุดสีแดงสั่นครบ 1 รอบในเวลา 0.5 s', c: (s, p) => p.f === 2 },
      { t: 'ตั้งความถี่ 3 Hz แล้วเลือกตัวกลางให้ได้ λ = 1 m', c: (s, p) => p.f === 3 && Math.abs(s.lam - 1) < 1e-9 }
    ]
  });

  // ---------- 10. LIGHT: CONVEX LENS ----------
  add({
    id: 'light',
    params: [
      { k: 'f', label: 'ความยาวโฟกัส f', min: 5, max: 20, step: 1, val: 10, unit: 'cm' },
      { k: 's', label: 'ระยะวัตถุ s', min: 3, max: 50, step: 1, val: 30, unit: 'cm' }
    ],
    reset() {},
    step(s, p) {
      s.inf = p.s === p.f;
      s.si = s.inf ? Infinity : (p.s * p.f) / (p.s - p.f);
      s.m = s.inf ? Infinity : -s.si / p.s;
    },
    draw(g, s, p) {
      g.clear();
      const cx = 360, ax = 200, k = 6.5, H = 45, W = g.W;
      g.line(0, ax, W, ax, g.C.muted, 1.5);
      g.ctx.fillStyle = g.C.accent + '55';
      g.ctx.beginPath();
      g.ctx.ellipse(cx, ax, 12, 150, 0, 0, Math.PI * 2);
      g.ctx.fill();
      g.line(cx, ax - 150, cx, ax + 150, g.C.accent, 2);
      [-2, -1, 1, 2].forEach(n => { const X = cx + n * p.f * k; g.circle(X, ax, 4, g.C.fg); g.text((Math.abs(n) === 2 ? '2F' : 'F'), X, ax + 22, g.C.muted, 12, 'center'); });
      const ox = cx - p.s * k, ty = ax - H;
      g.arrow(ox, ax, ox, ty, g.C.success, 4);
      g.text('วัตถุ', ox, ax + 40, g.C.success, 13, 'center');
      // ray 1: parallel then through F
      g.line(ox, ty, cx, ty, g.C.coin, 2);
      const fX = cx + p.f * k, slope1 = (ax - ty) / (fX - cx);
      g.line(cx, ty, W, ty + slope1 * (W - cx), g.C.coin, 2);
      // ray 2: through center
      const slope2 = (ax - ty) / (cx - ox);
      g.line(ox, ty, W, ty + slope2 * (W - ox), g.C.error, 2);
      if (!s.inf && Math.abs(s.si) < 120) {
        const ix = cx + s.si * k, iy = ax - s.m * H;
        if (s.si < 0) {
          g.line(cx, ty, ix, iy, g.C.coin, 1.5, [5, 5]);
          g.line(ox, ty, ix, iy, g.C.error, 1.5, [5, 5]);
        }
        g.arrow(ix, ax, ix, iy, g.C.purple, 4);
        g.text(s.si > 0 ? 'ภาพจริง' : 'ภาพเสมือน', ix, s.m < 0 ? iy + 22 : iy - 10, g.C.purple, 13, 'center');
      }
      g.panel(20, 300, 330, 84);
      g.text(s.inf ? 'วัตถุอยู่ที่ F → ไม่เกิดภาพ (ภาพที่อนันต์)' : `s′ = ${s.si.toFixed(1)} cm · m = ${s.m.toFixed(2)}`, 35, 328, g.C.fg, 14);
      g.text('1/f = 1/s + 1/s′ · m = −s′/s', 35, 356, g.C.muted, 12);
      g.text('✋ ลากลูกศรสีเขียว (วัตถุ) เข้า–ออกหน้าเลนส์ได้!', 35, 376, g.C.success, 11);
    },
    drag(mx, my, s, p) {
      if (mx < 350) {
        p.s = Math.max(3, Math.min(50, Math.round((360 - mx) / 6.5)));
        return ['s'];
      }
      return [];
    },
    readout: s => [
      ['ระยะภาพ s′', s.inf ? '∞' : s.si.toFixed(1) + ' cm'],
      ['กำลังขยาย m', s.inf ? '∞' : s.m.toFixed(2) + ' เท่า'],
      ['ชนิดภาพ', s.inf ? 'ไม่เกิดภาพ' : (s.si > 0 ? 'ภาพจริง หัวกลับ' : 'ภาพเสมือน หัวตั้ง')]
    ],
    challenges: [
      { t: 'ทำให้ได้ภาพจริงขนาดเท่าวัตถุ (m = −1)', c: s => !s.inf && Math.abs(s.m + 1) < 1e-9 },
      { t: 'ใช้เลนส์เป็นแว่นขยาย: ได้ภาพเสมือนหัวตั้ง', c: s => !s.inf && s.si < 0 },
      { t: 'ทำให้ได้ภาพจริงขยายใหญ่ 2 เท่า (m = −2)', c: s => !s.inf && Math.abs(s.m + 2) < 1e-9 }
    ]
  });

  // ---------- 11. SOUND: DOPPLER EFFECT ----------
  const VS = 340, F0 = 500, PXS = 110;
  add({
    id: 'sound',
    params: [
      { k: 'vs', label: 'ความเร็วแหล่งกำเนิดเสียง', min: 0, max: 500, step: 10, val: 100, unit: 'm/s' }
    ],
    reset(s) { Object.assign(s, { t: 0, sx: 80, fronts: [], lastEmit: -1 }); },
    step(s, p, dt) {
      s.ff = p.vs < VS ? (F0 * VS) / (VS - p.vs) : Infinity;
      s.fb = (F0 * VS) / (VS + p.vs);
      if (!dt) return;
      s.t += dt;
      s.sx += (p.vs / VS) * PXS * dt;
      if (s.sx > 660) { s.sx = 80; s.fronts = []; }
      if (s.t - s.lastEmit >= 0.22) { s.fronts.push({ x: s.sx, t0: s.t }); s.lastEmit = s.t; }
      s.fronts = s.fronts.filter(f => (s.t - f.t0) * PXS < 800);
    },
    draw(g, s, p) {
      g.clear();
      const cy = 200;
      s.fronts.forEach(f => {
        const r = (s.t - f.t0) * PXS;
        g.ctx.globalAlpha = Math.max(0.15, 1 - r / 700);
        g.circle(f.x, cy, r, null, g.C.accent, 2);
      });
      g.ctx.globalAlpha = 1;
      g.circle(s.sx, cy, 12, g.C.error, g.C.fg);
      g.text('🔊', s.sx, cy - 20, g.C.fg, 18, 'center');
      g.text('👂 ผู้ฟังด้านหน้า', 640, 370, g.C.success, 13, 'center');
      g.text('👂 ผู้ฟังด้านหลัง', 80, 370, g.C.warning, 13, 'center');
      g.panel(20, 20, 330, 100);
      g.text(`ต้นกำเนิด f₀ = ${F0} Hz · v = ${VS} m/s`, 35, 46, g.C.muted, 13);
      g.text(`ด้านหน้าได้ยิน ${isFinite(s.ff) ? s.ff.toFixed(0) + ' Hz (แหลมขึ้น)' : 'คลื่นกระแทก! 💥'}`, 35, 74, g.C.success, 14);
      g.text(`ด้านหลังได้ยิน ${s.fb.toFixed(0)} Hz (ทุ้มลง)`, 35, 100, g.C.warning, 14);
    },
    readout: (s, p) => [
      ['ความถี่ด้านหน้า', isFinite(s.ff) ? s.ff.toFixed(0) + ' Hz' : 'คลื่นกระแทก'],
      ['ความถี่ด้านหลัง', s.fb.toFixed(0) + ' Hz'],
      ['เลขมัค (vs / v)', (p.vs / VS).toFixed(2)]
    ],
    challenges: [
      { t: 'ทำให้ผู้ฟังด้านหน้าได้ยินความถี่เป็น 2 เท่า (1000 Hz)', c: (s, p) => p.vs === 170 },
      { t: 'ทำให้ผู้ฟังด้านหลังได้ยินเสียงต่ำกว่า 300 Hz', c: s => s.fb < 300 },
      { t: 'ทำให้แหล่งกำเนิดเร็วเท่า/เกินเสียง จนเกิดคลื่นกระแทก', c: (s, p) => p.vs >= VS }
    ]
  });
})();
