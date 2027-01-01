// ==================== ELECTRICITY & MAGNETISM SIMS (ม.5 - ม.6) ====================
(() => {
  const { add } = SIM;

  // ---------- 12. ELECTROSTATICS (COULOMB'S LAW) ----------
  add({
    id: 'electrostatics',
    params: [
      { k: 'q1', label: 'ประจุ q₁', min: -6, max: 6, step: 1, val: 4, unit: 'μC' },
      { k: 'q2', label: 'ประจุ q₂', min: -6, max: 6, step: 1, val: -3, unit: 'μC' },
      { k: 'r', label: 'ระยะห่าง r', min: 1, max: 6, step: 0.5, val: 3, unit: 'm' }
    ],
    reset() {},
    step(s, p) {
      // k = 9e9, q in uC (1e-6 C) => F in mN = 9 * |q1*q2| / r^2
      const prod = p.q1 * p.q2;
      s.F_mN = (9 * Math.abs(prod)) / (p.r * p.r);
      s.attract = prod < 0;
      s.repel = prod > 0;
      s.zero = prod === 0;
    },
    draw(g, s, p) {
      g.clear();
      const cy = 220;
      const distPx = p.r * 74;
      const x1 = 360 - distPx / 2;
      const x2 = 360 + distPx / 2;

      // Distance line
      g.line(x1, cy + 56, x2, cy + 56, g.C.muted, 2);
      g.line(x1, cy + 48, x1, cy + 64, g.C.muted, 2);
      g.line(x2, cy + 48, x2, cy + 64, g.C.muted, 2);
      g.text(`r = ${p.r.toFixed(1)} m`, 360, cy + 80, g.C.fg, 14, 'center');

      // Field lines between charges
      if (!s.zero) {
        const col = s.attract ? g.C.success : g.C.warning;
        for (let off = -18; off <= 18; off += 18) {
          g.line(x1, cy + off, x2, cy + off, col + '88', 1.5, [5, 4]);
        }
      }

      // Force arrows
      const aLen = Math.min(110, 18 + s.F_mN * 2.5);
      if (s.attract) {
        g.arrow(x1 + 26, cy - 28, x1 + 26 + aLen, cy - 28, g.C.success, 4, 'ดูด');
        g.arrow(x2 - 26, cy - 28, x2 - 26 - aLen, cy - 28, g.C.success, 4, 'ดูด');
      } else if (s.repel) {
        g.arrow(x1 - 26, cy - 28, x1 - 26 - aLen, cy - 28, g.C.error, 4, 'ผลัก');
        g.arrow(x2 + 26, cy - 28, x2 + 26 + aLen, cy - 28, g.C.error, 4, 'ผลัก');
      }

      const drawCharge = (x, q, name) => {
        const col = q > 0 ? g.C.error : (q < 0 ? g.C.primary : g.C.muted);
        const rad = 20 + Math.abs(q) * 2;
        g.circle(x, cy, rad, col, g.C.fg, 3);
        const sign = q > 0 ? `+${q}` : `${q}`;
        g.text(`${sign} μC`, x, cy + 5, '#ffffff', 13, 'center');
        g.text(name, x, cy - rad - 10, g.C.muted, 13, 'center');
      };
      drawCharge(x1, p.q1, 'q₁');
      drawCharge(x2, p.q2, 'q₂');

      g.panel(20, 20, 320, 96);
      g.text(`แรงไฟฟ้า F = ${s.F_mN.toFixed(2)} mN`, 35, 50, g.C.coin, 16);
      const stateTxt = s.zero ? 'ไม่มีแรงกระทำ (ประจุเป็น 0)' : (s.attract ? 'ประจุต่างชนิด → แรงดูดเข้าหากัน' : 'ประจุชนิดเดียวกัน → แรงผลักออกจากกัน');
      g.text(stateTxt, 35, 76, g.C.fg, 13);
      g.text('✋ ลากประจุเข้า–ออกซ้าย/ขวา เพื่อเปลี่ยน r ได้!', 35, 100, g.C.accent, 12);
    },
    drag(mx, my, s, p) {
      const half = Math.abs(mx - 360);
      p.r = Math.max(1, Math.min(6, Math.round(((half * 2) / 74) * 2) / 2));
      return ['r'];
    },
    readout: s => [
      ['ขนาดแรงไฟฟ้า F', s.F_mN.toFixed(2) + ' mN'],
      ['ทิศทางของแรง', s.zero ? 'ไม่มีแรง' : (s.attract ? 'แรงดูด' : 'แรงผลัก')],
      ['เทียบกับ r=1m', s.zero ? '0' : (1 / (s.F_mN ? 1 : 1)).toFixed(0) ? 'แปรผกผัน r²' : '-']
    ],
    challenges: [
      { t: 'ทำให้ประจุทั้งสอง "ผลักกัน" โดยมีประจุเป็นลบทั้งคู่', c: (s, p) => p.q1 < 0 && p.q2 < 0 && s.repel },
      { t: 'ตั้ง |q₁| = 4 μC, |q₂| = 4 μC และทำให้ F = 16.00 mN', c: (s, p) => Math.abs(p.q1) === 4 && Math.abs(p.q2) === 4 && Math.abs(s.F_mN - 16) < 0.05 },
      { t: 'ปรับค่าให้แรงไฟฟ้าแรงที่สุด (> 200 mN)', c: s => s.F_mN > 200 }
    ]
  });

  // ---------- 13. DC CIRCUITS ----------
  add({
    id: 'circuit',
    params: [
      { k: 'mode', label: 'รูปแบบวงจร', options: ['ต่ออนุกรม (Series)', 'ต่อขนาน (Parallel)'], val: 0 },
      { k: 'V', label: 'แรงดันแบตเตอรี่ V', min: 2, max: 24, step: 2, val: 12, unit: 'V' },
      { k: 'R1', label: 'ตัวต้านทาน R₁', min: 1, max: 12, step: 1, val: 4, unit: 'Ω' },
      { k: 'R2', label: 'ตัวต้านทาน R₂', min: 1, max: 12, step: 1, val: 2, unit: 'Ω' }
    ],
    reset(s) { s.t = 0; },
    step(s, p, dt) {
      s.t += dt;
      s.Rtot = p.mode === 0 ? (p.R1 + p.R2) : ((p.R1 * p.R2) / (p.R1 + p.R2));
      s.I = p.V / s.Rtot;
      s.P = p.V * s.I;
      s.I1 = p.mode === 0 ? s.I : (p.V / p.R1);
      s.I2 = p.mode === 0 ? s.I : (p.V / p.R2);
    },
    draw(g, s, p) {
      g.clear();
      const xL = 130, xR = 590, yT = 100, yB = 310;
      // Outer wire
      g.line(xL, yT, xR, yT, g.C.muted, 4);
      g.line(xL, yB, xR, yB, g.C.muted, 4);
      g.line(xL, yT, xL, yB, g.C.muted, 4);
      g.line(xR, yT, xR, yB, g.C.muted, 4);

      if (p.mode === 0) {
        g.rect(235, yT - 20, 96, 40, g.C.primary, g.C.fg, 2);
        g.text(`R₁ = ${p.R1} Ω`, 283, yT + 6, '#ffffff', 14, 'center');
        g.rect(390, yT - 20, 96, 40, g.C.warning, g.C.fg, 2);
        g.text(`R₂ = ${p.R2} Ω`, 438, yT + 6, '#111111', 14, 'center');
      } else {
        // Parallel rails
        g.rect(250, yT - 55, 220, 110, g.C.bg, g.C.muted, 4);
        g.rect(310, yT - 75, 100, 40, g.C.primary, g.C.fg, 2);
        g.text(`R₁ = ${p.R1} Ω`, 360, yT - 50, '#ffffff', 14, 'center');
        g.rect(310, yT + 35, 100, 40, g.C.warning, g.C.fg, 2);
        g.text(`R₂ = ${p.R2} Ω`, 360, yT + 60, '#111111', 14, 'center');
      }

      // Battery at bottom
      g.rect(305, yB - 22, 110, 44, g.C.success, g.C.fg, 2);
      g.text(`${p.V} V`, 360, yB + 6, '#052e16', 16, 'center');

      // Glowing bulb on right branch
      const glow = Math.min(1, s.P / 120);
      if (glow > 0.08) {
        g.circle(xR, 205, 26 + glow * 22, `rgba(250, 204, 21, ${(glow * 0.35).toFixed(2)})`);
      }
      g.circle(xR, 205, 22, glow > 0.3 ? g.C.coin : g.C.secondary, g.C.fg, 3);
      g.text('💡', xR, 212, g.C.fg, 18, 'center');

      // Flowing electrons on main perimeter
      const W1 = xR - xL, H1 = yB - yT, perim = 2 * (W1 + H1);
      const spd = Math.min(260, 25 + s.I * 35);
      for (let i = 0; i < 14; i++) {
        const d = ((s.t * spd) + (i * perim / 14)) % perim;
        let ex, ey;
        if (d < W1) { ex = xL + d; ey = yT; }
        else if (d < W1 + H1) { ex = xR; ey = yT + (d - W1); }
        else if (d < 2 * W1 + H1) { ex = xR - (d - W1 - H1); ey = yB; }
        else { ex = xL; ey = yB - (d - 2 * W1 - H1); }
        g.circle(ex, ey, 5, g.C.accent);
      }

      g.panel(20, 20, 250, 62);
      g.text(`Rรวม = ${s.Rtot.toFixed(2)} Ω · I = ${s.I.toFixed(2)} A`, 32, 46, g.C.accent, 14);
      g.text(`กำลังไฟ P = ${s.P.toFixed(1)} W`, 32, 68, g.C.coin, 13);
    },
    readout: s => [
      ['ความต้านทานรวม', s.Rtot.toFixed(2) + ' Ω'],
      ['กระแสรวม I', s.I.toFixed(2) + ' A'],
      ['กำลังไฟฟ้า P', s.P.toFixed(1) + ' W']
    ],
    challenges: [
      { t: 'ต่อแบบอนุกรมให้กระแสไหล I = 2.00 A พอดี', c: (s, p) => p.mode === 0 && Math.abs(s.I - 2) < 0.01 },
      { t: 'ต่อแบบขนานให้ Rรวม เหลือน้อยกว่า 2 Ω', c: (s, p) => p.mode === 1 && s.Rtot < 2 },
      { t: 'ทำให้หลอดไฟสว่างถึงกำลังไฟฟ้าอย่างน้อย 100 W', c: s => s.P >= 100 }
    ]
  });

  // ---------- 14. MAGNETISM (CYCLOTRON MOTION F = qvB) ----------
  add({
    id: 'magnetism',
    params: [
      { k: 'v', label: 'ความเร็วประจุ v', min: 2, max: 10, step: 1, val: 6, unit: '×10⁵ m/s' },
      { k: 'B', label: 'สนามแม่เหล็ก B', min: 1, max: 5, step: 0.5, val: 2, unit: 'T' },
      { k: 'm', label: 'มวลอนุภาค m', min: 1, max: 4, step: 1, val: 2, unit: 'u' },
      { k: 'q', label: 'ชนิดประจุ q', options: ['บวก (+) โค้งขึ้น', 'ลบ (−) โค้งลง'], val: 0 }
    ],
    reset(s) { s.t = 0; },
    step(s, p, dt) {
      s.t += dt;
      // r = mv / (qB), scaled cleanly to pixels
      s.r = (p.m * p.v) / p.B;
      s.rPx = Math.min(160, s.r * 11);
      s.Fc = p.v * p.B;
    },
    draw(g, s, p) {
      g.clear();
      // Magnetic field region (x > 200)
      g.rect(200, 30, 490, 340, g.C.card + '88', g.C.border, 2);
      for (let x = 235; x < 680; x += 55) {
        for (let y = 65; y < 355; y += 55) {
          g.text('×', x, y, g.C.muted, 16, 'center');
        }
      }
      g.text('สนามแม่เหล็ก B (พุ่งเข้ากระดาษ)', 445, 52, g.C.primary, 13, 'center');

      const enterY = 200;
      const dir = p.q === 0 ? -1 : 1; // + curves up, - curves down
      const cy = enterY + dir * s.rPx;
      const cx = 200;

      // Entry line
      g.line(40, enterY, 200, enterY, g.C.success, 3, [6, 5]);
      // Circular arc inside B field (right half: angle -PI/2 to PI/2)
      const ctx = g.ctx;
      ctx.strokeStyle = p.q === 0 ? g.C.error : g.C.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (dir === -1) ctx.arc(cx, cy, s.rPx, Math.PI / 2, -Math.PI / 2, true);
      else ctx.arc(cx, cy, s.rPx, -Math.PI / 2, Math.PI / 2, false);
      ctx.stroke();

      // Animated particle along entry + arc
      const cycle = (s.t * (0.45 + p.v * 0.05)) % 2;
      let px0, py0;
      if (cycle < 0.7) {
        px0 = 40 + (cycle / 0.7) * 160;
        py0 = enterY;
      } else {
        const frac = (cycle - 0.7) / 1.3;
        const ang = dir === -1 ? (Math.PI / 2 - frac * Math.PI) : (-Math.PI / 2 + frac * Math.PI);
        px0 = cx + Math.cos(ang) * s.rPx;
        py0 = cy + Math.sin(ang) * s.rPx;
      }
      g.circle(px0, py0, 9, p.q === 0 ? g.C.error : g.C.accent, g.C.fg);
      g.text(p.q === 0 ? '+' : '−', px0, py0 + 5, '#ffffff', 13, 'center');

      g.panel(20, 20, 165, 92);
      g.text(`รัศมี r = ${s.r.toFixed(2)}`, 32, 48, g.C.coin, 15);
      g.text('r = mv / (qB)', 32, 74, g.C.fg, 13);
      g.text(p.q === 0 ? 'ประจุ + โค้งขึ้น' : 'ประจุ − โค้งลง', 32, 98, g.C.muted, 12);
    },
    readout: (s, p) => [
      ['รัศมีความโค้ง r', s.r.toFixed(2) + ' หน่วย'],
      ['ทิศทางโค้ง', p.q === 0 ? 'โค้งขึ้น (ทวนเข็ม)' : 'โค้งลง (ตามเข็ม)'],
      ['แรงแม่เหล็ก qvB', s.Fc.toFixed(1) + ' หน่วย']
    ],
    challenges: [
      { t: 'ทำให้ประจุบวกโค้งวงแคบมาก (รัศมี r ≤ 2.0)', c: (s, p) => p.q === 0 && s.r <= 2 },
      { t: 'เปลี่ยนเป็นประจุลบ (−) แล้วปรับให้รัศมี r = 6.00 พอดี', c: (s, p) => p.q === 1 && Math.abs(s.r - 6) < 0.01 },
      { t: 'เพิ่มมวลและลดสนาม B ให้รัศมีใหญ่เกิน 12', c: s => s.r > 12 }
    ]
  });
})();
