// ==================== THERMAL, FLUIDS & MODERN PHYSICS SIMS (ม.6) ====================
(() => {
  const { add } = SIM;

  // ---------- 15. HEAT & IDEAL GAS (PV = nRT) ----------
  const gasParts = Array.from({ length: 28 }, (_, i) => ({
    x: 0.1 + ((i * 37) % 80) / 100,
    y: 0.1 + ((i * 53) % 80) / 100,
    a: (i * 2.39996) % (Math.PI * 2)
  }));

  add({
    id: 'heat',
    params: [
      { k: 'T', label: 'อุณหภูมิ T (เคลวิน)', min: 150, max: 600, step: 25, val: 300, unit: 'K' },
      { k: 'V', label: 'ปริมาตรกระบอกสูบ V', min: 1, max: 4, step: 0.5, val: 2, unit: 'L' },
      { k: 'n', label: 'จำนวนโมลแก๊ส n', min: 1, max: 3, step: 1, val: 1, unit: 'mol' }
    ],
    reset(s) {
      s.pts = gasParts.map(p => ({ x: p.x, y: p.y, vx: Math.cos(p.a), vy: Math.sin(p.a) }));
    },
    step(s, p, dt) {
      const spd = Math.sqrt(p.T / 300) * 0.7;
      s.P = (p.n * 0.0821 * p.T) / p.V; // atm
      if (!dt) return;
      const count = p.n * 9;
      for (let i = 0; i < count; i++) {
        const pt = s.pts[i];
        pt.x += pt.vx * spd * dt;
        pt.y += pt.vy * spd * dt;
        if (pt.x < 0.03) { pt.x = 0.03; pt.vx = Math.abs(pt.vx); }
        if (pt.x > 0.97) { pt.x = 0.97; pt.vx = -Math.abs(pt.vx); }
        if (pt.y < 0.03) { pt.y = 0.03; pt.vy = Math.abs(pt.vy); }
        if (pt.y > 0.97) { pt.y = 0.97; pt.vy = -Math.abs(pt.vy); }
      }
    },
    draw(g, s, p) {
      g.clear();
      const boxX = 80, boxY = 70, maxW = 360, boxH = 260;
      const curW = (p.V / 4) * maxW;
      // Chamber
      g.rect(boxX, boxY, curW, boxH, g.C.card, g.C.fg, 3);
      // Piston wall on right
      g.rect(boxX + curW, boxY - 6, 18, boxH + 12, g.C.muted, g.C.fg, 2);
      g.rect(boxX + curW + 18, boxY + boxH / 2 - 10, 60, 20, g.C.border);

      // Gas molecules colored by temperature
      const mCol = p.T >= 450 ? g.C.error : (p.T >= 275 ? g.C.warning : g.C.accent);
      const count = p.n * 9;
      for (let i = 0; i < count; i++) {
        const pt = s.pts[i];
        g.circle(boxX + pt.x * curW, boxY + pt.y * boxH, 6, mCol, g.C.fg, 1.5);
      }

      // Pressure gauge panel
      g.panel(475, 70, 220, 200);
      g.text('มาตรวัดความดัน', 585, 102, g.C.muted, 13, 'center');
      g.text(`${s.P.toFixed(2)} atm`, 585, 145, s.P > 20 ? g.C.error : g.C.coin, 22, 'center');
      g.text(`T = ${p.T} K (${p.T - 273} °C)`, 585, 185, mCol, 14, 'center');
      g.text('PV = nRT', 585, 222, g.C.primary, 15, 'center');
      g.text('T สูง → โมเลกุลวิ่งเร็วชนถี่', 585, 250, g.C.muted, 12, 'center');
    },
    readout: (s, p) => [
      ['ความดัน P', s.P.toFixed(2) + ' atm'],
      ['อุณหภูมิ (°C)', (p.T - 273) + ' °C'],
      ['โมเลกุลในถัง', (p.n * 9) + ' อนุภาค']
    ],
    challenges: [
      { t: 'อัดปริมาตรลดลงครึ่งหนึ่ง (1 L) ที่ T = 300 K, n = 1 แล้วดู P เพิ่ม 2 เท่า', c: (s, p) => p.n === 1 && p.T === 300 && p.V === 1 },
      { t: 'ทำให้ความดันพุ่งเกิน 30 atm', c: s => s.P > 30 },
      { t: 'ทำให้แก๊สเย็นจัด (< 0 °C) และความดันต่ำกว่า 5 atm', c: (s, p) => p.T < 273 && s.P < 5 }
    ]
  });

  // ---------- 16. FLUIDS (ARCHIMEDES BUOYANCY) ----------
  add({
    id: 'fluid',
    params: [
      { k: 'rhoObj', label: 'ความหนาแน่นวัตถุ', min: 200, max: 2000, step: 100, val: 600, unit: 'kg/m³' },
      { k: 'rhoLiq', label: 'ความหนาแน่นของเหลว', min: 600, max: 1600, step: 100, val: 1000, unit: 'kg/m³' }
    ],
    reset(s) { s.depth = 0.5; s.vy = 0; },
    step(s, p, dt) {
      // Box volume = 1 m^3, size 1x1x1 => submerged fraction = min(1, max(0, rhoObj / rhoLiq))
      const targetSub = Math.min(1, p.rhoObj / p.rhoLiq);
      s.floats = p.rhoObj <= p.rhoLiq;
      s.subFrac = s.floats ? targetSub : 1;
      s.W = p.rhoObj * 10; // N (for 1 m^3)
      s.FB = p.rhoLiq * s.subFrac * 10;
      const targetDepth = s.floats ? targetSub : 1.8;
      if (dt) s.depth += (targetDepth - s.depth) * Math.min(1, dt * 4);
    },
    draw(g, s, p) {
      g.clear();
      const tx = 140, ty = 95, tw = 260, th = 270;
      const waterY = 145;
      // Tank & liquid
      const liqCol = p.rhoLiq >= 1300 ? g.C.purple + '55' : (p.rhoLiq >= 1000 ? g.C.primary + '55' : g.C.warning + '44');
      g.rect(tx, waterY, tw, ty + th - waterY, liqCol);
      g.line(tx, waterY, tx + tw, waterY, g.C.accent, 3);
      g.line(tx, ty, tx, ty + th, g.C.fg, 4);
      g.line(tx + tw, ty, tx + tw, ty + th, g.C.fg, 4);
      g.line(tx, ty + th, tx + tw, ty + th, g.C.fg, 4);

      const boxSz = 90;
      const bx = tx + tw / 2 - boxSz / 2;
      const maxTop = ty + th - boxSz;
      const by = Math.min(maxTop, waterY - boxSz + s.depth * boxSz);
      g.rect(bx, by, boxSz, boxSz, g.C.warning, g.C.fg, 3);
      g.text(`${p.rhoObj}`, bx + boxSz / 2, by + boxSz / 2 + 5, '#111', 15, 'center');

      // Forces
      g.arrow(bx + boxSz / 2 - 14, by + boxSz / 2, bx + boxSz / 2 - 14, by + boxSz / 2 + 55, g.C.error, 4, 'mg');
      const fbLen = Math.min(75, (s.FB / Math.max(1, s.W)) * 55);
      g.arrow(bx + boxSz / 2 + 14, by + boxSz / 2, bx + boxSz / 2 + 14, by + boxSz / 2 - fbLen, g.C.success, 4, 'FB');

      g.panel(440, 95, 255, 165);
      g.text(s.floats ? (p.rhoObj === p.rhoLiq ? 'ลอยปริ่มน้ำ (ρวัตถุ = ρเหลว)' : `ลอย! จม ${(s.subFrac * 100).toFixed(0)}%`) : 'จมลงก้นถัง! (mg > FB)', 455, 128, s.floats ? g.C.success : g.C.error, 15);
      g.text(`น้ำหนักวัตถุ mg = ${(s.W / 1000).toFixed(1)} kN`, 455, 160, g.C.error, 13);
      g.text(`แรงลอยตัว FB = ${(s.FB / 1000).toFixed(1)} kN`, 455, 186, g.C.success, 13);
      g.text('FB = ρเหลว · Vจม · g', 455, 222, g.C.accent, 14);
      g.text('ρวัตถุ ≤ ρเหลว → ลอยได้', 455, 246, g.C.muted, 12);
    },
    readout: (s, p) => [
      ['สัดส่วนที่จมน้ำ', (s.subFrac * 100).toFixed(0) + ' %'],
      ['แรงลอยตัว FB', (s.FB / 1000).toFixed(2) + ' kN'],
      ['สถานะ', s.floats ? 'ลอย' : 'จมก้นถัง']
    ],
    challenges: [
      { t: 'ทำให้วัตถุจมอยู่ใต้น้ำเพียง 50% พอดี', c: s => s.floats && Math.abs(s.subFrac - 0.5) < 0.01 },
      { t: 'ทำให้วัตถุลอยปริ่มน้ำพอดี (จม 100% แต่ไม่จมก้น)', c: (s, p) => p.rhoObj === p.rhoLiq },
      { t: 'ทำให้วัตถุความหนาแน่น 1200 kg/m³ ลอยขึ้นได้โดยเปลี่ยนของเหลว', c: (s, p) => p.rhoObj === 1200 && s.floats }
    ]
  });

  // ---------- 17. ATOMIC PHYSICS (BOHR MODEL) ----------
  add({
    id: 'atom',
    params: [
      { k: 'n1', label: 'ชั้นเริ่มต้น (n₁)', min: 1, max: 4, step: 1, val: 3, unit: '' },
      { k: 'n2', label: 'ชั้นปลายทาง (n₂)', min: 1, max: 4, step: 1, val: 2, unit: '' }
    ],
    reset(s) { s.t = 0; },
    step(s, p, dt) {
      s.t += dt;
      s.E1 = -13.6 / (p.n1 * p.n1);
      s.E2 = -13.6 / (p.n2 * p.n2);
      s.dE = Math.abs(s.E1 - s.E2);
      s.lamNm = s.dE > 0.001 ? 1240 / s.dE : Infinity;
      s.emit = p.n1 > p.n2;
      s.absorb = p.n1 < p.n2;
    },
    draw(g, s, p) {
      g.clear();
      const cx = 240, cy = 200;
      const radii = [0, 38, 72, 108, 144];
      for (let n = 1; n <= 4; n++) {
        const hi = n === p.n1 || n === p.n2;
        g.circle(cx, cy, radii[n], null, hi ? g.C.primary : g.C.border, hi ? 2.5 : 1.5);
        g.text(`n=${n}`, cx + radii[n] + 4, cy + 4, g.C.muted, 11);
      }
      // Nucleus
      g.circle(cx, cy, 12, g.C.error, g.C.fg);
      g.text('p⁺', cx, cy + 4, '#ffffff', 11, 'center');

      // Electron jumping between n1 and n2
      const cyc = (s.t * 0.55) % 1;
      const curN = cyc < 0.5 ? p.n1 : p.n2;
      const r = radii[curN];
      const ang = s.t * (3.6 - curN * 0.5);
      const ex = cx + Math.cos(ang) * r, ey = cy + Math.sin(ang) * r;
      g.circle(ex, ey, 8, g.C.success, g.C.fg);
      g.text('e⁻', ex, ey - 12, g.C.success, 12, 'center');

      // Photon wave visualization
      const pCol = s.dE > 2.5 ? g.C.purple : (s.dE > 1.8 ? g.C.primary : (s.dE > 1.0 ? g.C.success : g.C.error));
      if (s.dE > 0.01) {
        const startX = 415 + ((s.t * 95) % 90);
        const ctx = g.ctx;
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= 36; i++) {
          const x = startX + i * 2;
          const y = cy + Math.sin(i * 0.7 + s.t * 10) * 10;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        g.arrow(startX + 70, cy, startX + 86, cy, pCol, 3);
      }

      g.panel(440, 20, 260, 125);
      g.text(`ΔE = ${s.dE.toFixed(2)} eV`, 455, 50, pCol, 18);
      g.text(`λ = ${isFinite(s.lamNm) ? s.lamNm.toFixed(0) + ' nm' : '—'}`, 455, 78, g.C.fg, 14);
      const msg = p.n1 === p.n2 ? 'อยู่ชั้นเดิม (ไม่เปลี่ยนพลังงาน)' : (s.emit ? 'ลดระดับ → คายโฟตอนแสง ✦' : 'ขึ้นระดับสูง → ต้องดูดกลืนโฟตอน');
      g.text(msg, 455, 108, s.emit ? g.C.coin : g.C.success, 13);
      g.text('Eₙ = −13.6 / n² eV', 455, 132, g.C.muted, 12);
    },
    readout: s => [
      ['พลังงานเปลี่ยน ΔE', s.dE.toFixed(2) + ' eV'],
      ['ความยาวคลื่น λ', isFinite(s.lamNm) ? s.lamNm.toFixed(0) + ' nm' : '—'],
      ['กระบวนการ', s.emit ? 'คายโฟตอน' : (s.absorb ? 'ดูดกลืนโฟตอน' : 'คงที่')]
    ],
    challenges: [
      { t: 'ทำให้อนุกรมบัลเมอร์คายแสงสีแดง (n=3 → n=2, λ ≈ 656 nm)', c: (s, p) => p.n1 === 3 && p.n2 === 2 },
      { t: 'คายโฟตอนพลังงานสูงที่สุด (> 12 eV)', c: s => s.emit && s.dE > 12 },
      { t: 'ตั้งค่าให้เป็นการดูดกลืนโฟตอน (n₁ < n₂)', c: s => s.absorb }
    ]
  });

  // ---------- 18. NUCLEAR HALF-LIFE ----------
  const N0 = 64;
  add({
    id: 'nuclear',
    params: [
      { k: 'hl', label: 'ครึ่งชีวิต T½', min: 1, max: 6, step: 1, val: 2, unit: 's' }
    ],
    reset(s) {
      s.t = 0;
      s.nuclei = Array.from({ length: N0 }, () => ({ alive: true, decayAt: Infinity }));
      // Pre-assign stochastic decay times ~ Exp(ln2 / hl) using deterministic-friendly seed per reset
      s.nuclei.forEach(n => { n.u = Math.random(); });
      s.hist = [[0, N0]];
    },
    step(s, p, dt) {
      if (dt) s.t += dt;
      let alive = 0;
      s.nuclei.forEach(n => {
        const thresh = Math.pow(0.5, s.t / p.hl);
        if (n.u > thresh) n.alive = false;
        else { n.alive = true; alive++; }
      });
      s.alive = alive;
      s.theoryN = N0 * Math.pow(0.5, s.t / p.hl);
      if (dt && s.t <= 16 && (s.t - s.hist[s.hist.length - 1][0] > 0.15)) {
        s.hist.push([s.t, alive]);
      }
    },
    draw(g, s, p) {
      g.clear();
      // 8x8 grid of nuclei on left
      for (let i = 0; i < N0; i++) {
        const r = Math.floor(i / 8), c = i % 8;
        const x = 60 + c * 32, y = 75 + r * 32;
        const al = s.nuclei[i].alive;
        g.circle(x, y, 10, al ? g.C.error : g.C.success, g.C.fg, 1.5);
      }
      g.text('🔴 ยังไม่สลาย  🟢 สลายแล้ว', 172, 358, g.C.muted, 13, 'center');

      // Decay curve graph on right
      const px = 350, py = 40, pw = 340, ph = 290;
      g.panel(px, py, pw, ph);
      g.text(`เหลือ ${s.alive} / ${N0} อะตอม (t = ${s.t.toFixed(1)} s)`, px + 14, py + 26, g.C.fg, 14);
      const bx = px + 36, by = py + ph - 32, gw = pw - 56, gh = ph - 80;
      g.line(bx, by, bx + gw, by, g.C.muted, 2);
      g.line(bx, by, bx, by - gh, g.C.muted, 2);

      // Theoretical dashed curve
      const ctx = g.ctx;
      ctx.save();
      ctx.strokeStyle = g.C.muted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * 16;
        const n = N0 * Math.pow(0.5, t / p.hl);
        const X = bx + (t / 16) * gw, Y = by - (n / N0) * gh;
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      }
      ctx.stroke();
      ctx.restore();

      // Actual observed curve
      ctx.strokeStyle = g.C.error;
      ctx.lineWidth = 3;
      ctx.beginPath();
      s.hist.forEach(([t, n], i) => {
        const X = bx + (Math.min(16, t) / 16) * gw, Y = by - (n / N0) * gh;
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.stroke();
    },
    readout: (s, p) => [
      ['นิวเคลียสที่เหลือ', `${s.alive} / ${N0}`],
      ['ค่าทฤษฎี N₀/2ⁿ', s.theoryN.toFixed(1)],
      ['จำนวนรอบ (t/T½)', (s.t / p.hl).toFixed(2) + ' รอบ']
    ],
    challenges: [
      { t: 'รอให้ผ่านไป 1 ครึ่งชีวิต (t ≥ T½) ดูว่าเหลือใกล้เคียง 32 ตัว', c: (s, p) => s.t >= p.hl && s.alive <= 38 },
      { t: 'ตั้งครึ่งชีวิตให้เร็วสุด (1 s) แล้วรอให้ผ่านไป 3 ครึ่งชีวิต', c: (s, p) => p.hl === 1 && s.t >= 3 },
      { t: 'รอจนสลายเหลือ ≤ 8 ตัว (3 ครึ่งชีวิตขึ้นไป)', c: s => s.alive <= 8 }
    ]
  });
})();
