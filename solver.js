// ==================== SMART FORMULA SOLVER (แก้สูตรทีละขั้น) ====================
window.GOK_SOLVER = (() => {
  const v = (k, l, u, d) => ({ k, l, u, d });
  const R = (d) => d * Math.PI / 180;

  const FORMULAS = [
    {
      id: 'suvat1', ch: 'kinematics', name: 'ความเร็วปลาย (ไม่มี s)', eq: 'v = u + at',
      vars: [v('v', 'ความเร็วปลาย', 'm/s', 12), v('u', 'ความเร็วต้น', 'm/s', 0), v('a', 'ความเร่ง', 'm/s²', 3), v('t', 'เวลา', 's', 4)],
      solve: {
        v: { r: 'v = u + at', s: x => `${x.u} + (${x.a})(${x.t})`, f: x => x.u + x.a * x.t },
        u: { r: 'u = v − at', s: x => `${x.v} − (${x.a})(${x.t})`, f: x => x.v - x.a * x.t },
        a: { r: 'a = (v − u) / t', s: x => `(${x.v} − ${x.u}) / ${x.t}`, f: x => (x.v - x.u) / x.t },
        t: { r: 't = (v − u) / a', s: x => `(${x.v} − ${x.u}) / ${x.a}`, f: x => (x.v - x.u) / x.a }
      }
    },
    {
      id: 'suvat5', ch: 'kinematics', name: 'ความเร็วกำลังสอง (ไม่มี t)', eq: 'v² = u² + 2as',
      vars: [v('v', 'ความเร็วปลาย', 'm/s', 0), v('u', 'ความเร็วต้น', 'm/s', 20), v('a', 'ความเร่ง', 'm/s²', -5), v('s', 'การกระจัด', 'm', 40)],
      solve: {
        v: { r: 'v = √(u² + 2as)', s: x => `√(${x.u}² + 2(${x.a})(${x.s}))`, f: x => Math.sqrt(x.u * x.u + 2 * x.a * x.s) },
        u: { r: 'u = √(v² − 2as)', s: x => `√(${x.v}² − 2(${x.a})(${x.s}))`, f: x => Math.sqrt(x.v * x.v - 2 * x.a * x.s) },
        a: { r: 'a = (v² − u²) / 2s', s: x => `(${x.v}² − ${x.u}²) / (2 × ${x.s})`, f: x => (x.v * x.v - x.u * x.u) / (2 * x.s) },
        s: { r: 's = (v² − u²) / 2a', s: x => `(${x.v}² − ${x.u}²) / (2 × ${x.a})`, f: x => (x.v * x.v - x.u * x.u) / (2 * x.a) }
      }
    },
    {
      id: 'newton2', ch: 'newton', name: 'กฎข้อ 2 ของนิวตัน (มีแรงเสียดทาน)', eq: 'F − f = ma',
      vars: [v('F', 'แรงดึง', 'N', 30), v('f', 'แรงเสียดทาน', 'N', 10), v('m', 'มวล', 'kg', 5), v('a', 'ความเร่ง', 'm/s²', 4)],
      solve: {
        F: { r: 'F = ma + f', s: x => `(${x.m})(${x.a}) + ${x.f}`, f: x => x.m * x.a + x.f },
        f: { r: 'f = F − ma', s: x => `${x.F} − (${x.m})(${x.a})`, f: x => x.F - x.m * x.a },
        m: { r: 'm = (F − f) / a', s: x => `(${x.F} − ${x.f}) / ${x.a}`, f: x => (x.F - x.f) / x.a },
        a: { r: 'a = (F − f) / m', s: x => `(${x.F} − ${x.f}) / ${x.m}`, f: x => (x.F - x.f) / x.m }
      }
    },
    {
      id: 'incline', ch: 'newton', name: 'ความเร่งบนพื้นเอียงฝืด', eq: 'a = g(sin θ − μ cos θ)',
      vars: [v('a', 'ความเร่ง', 'm/s²', 0), v('g', 'ความเร่งโน้มถ่วง', 'm/s²', 10), v('th', 'มุมเอียง θ', '°', 37), v('mu', 'สัมประสิทธิ์ความเสียดทาน μ', '', 0.25)],
      solve: {
        a: { r: 'a = g(sin θ − μ cos θ)', s: x => `${x.g}(sin ${x.th}° − ${x.mu} cos ${x.th}°)`, f: x => x.g * (Math.sin(R(x.th)) - x.mu * Math.cos(R(x.th))) },
        mu: { r: 'μ = (g sin θ − a) / (g cos θ)', s: x => `(${x.g} sin ${x.th}° − ${x.a}) / (${x.g} cos ${x.th}°)`, f: x => (x.g * Math.sin(R(x.th)) - x.a) / (x.g * Math.cos(R(x.th))) }
      }
    },
    {
      id: 'ek', ch: 'energy', name: 'พลังงานจลน์', eq: 'Eₖ = ½mv²',
      vars: [v('Ek', 'พลังงานจลน์', 'J', 50), v('m', 'มวล', 'kg', 4), v('v', 'อัตราเร็ว', 'm/s', 5)],
      solve: {
        Ek: { r: 'Eₖ = ½mv²', s: x => `0.5 × ${x.m} × ${x.v}²`, f: x => 0.5 * x.m * x.v * x.v },
        m: { r: 'm = 2Eₖ / v²', s: x => `2(${x.Ek}) / ${x.v}²`, f: x => 2 * x.Ek / (x.v * x.v) },
        v: { r: 'v = √(2Eₖ / m)', s: x => `√(2 × ${x.Ek} / ${x.m})`, f: x => Math.sqrt(2 * x.Ek / x.m) }
      }
    },
    {
      id: 'fall', ch: 'energy', name: 'อัตราเร็วตกจากที่สูง (อนุรักษ์พลังงาน)', eq: 'v = √(2gh)',
      vars: [v('v', 'อัตราเร็วก่อนกระทบพื้น', 'm/s', 10), v('g', 'ความเร่งโน้มถ่วง', 'm/s²', 10), v('h', 'ความสูง', 'm', 5)],
      solve: {
        v: { r: 'v = √(2gh)', s: x => `√(2 × ${x.g} × ${x.h})`, f: x => Math.sqrt(2 * x.g * x.h) },
        h: { r: 'h = v² / 2g', s: x => `${x.v}² / (2 × ${x.g})`, f: x => x.v * x.v / (2 * x.g) }
      }
    },
    {
      id: 'stick', ch: 'momentum', name: 'ชนแล้วติดกันไป', eq: "m₁u₁ + m₂u₂ = (m₁+m₂)v'",
      vars: [v('vp', "ความเร็วร่วม v'", 'm/s', 2), v('m1', 'มวล m₁', 'kg', 2), v('u1', 'ความเร็ว u₁', 'm/s', 6), v('m2', 'มวล m₂', 'kg', 4), v('u2', 'ความเร็ว u₂', 'm/s', 0)],
      solve: {
        vp: { r: "v' = (m₁u₁ + m₂u₂) / (m₁ + m₂)", s: x => `((${x.m1})(${x.u1}) + (${x.m2})(${x.u2})) / (${x.m1} + ${x.m2})`, f: x => (x.m1 * x.u1 + x.m2 * x.u2) / (x.m1 + x.m2) },
        u1: { r: "u₁ = ((m₁+m₂)v' − m₂u₂) / m₁", s: x => `((${x.m1} + ${x.m2})(${x.vp}) − (${x.m2})(${x.u2})) / ${x.m1}`, f: x => ((x.m1 + x.m2) * x.vp - x.m2 * x.u2) / x.m1 }
      }
    },
    {
      id: 'range', ch: 'projectile', name: 'ระยะตกโพรเจกไทล์', eq: 'R = u² sin 2θ / g',
      vars: [v('Rg', 'ระยะตก R', 'm', 40), v('u', 'ความเร็วต้น', 'm/s', 20), v('th', 'มุมยิง θ', '°', 45), v('g', 'ความเร่งโน้มถ่วง', 'm/s²', 10)],
      solve: {
        Rg: { r: 'R = u² sin 2θ / g', s: x => `${x.u}² × sin(${2 * x.th}°) / ${x.g}`, f: x => x.u * x.u * Math.sin(R(2 * x.th)) / x.g },
        u: { r: 'u = √(Rg / sin 2θ)', s: x => `√(${x.Rg} × ${x.g} / sin(${2 * x.th}°))`, f: x => Math.sqrt(x.Rg * x.g / Math.sin(R(2 * x.th))) }
      }
    },
    {
      id: 'pend', ch: 'shm', name: 'คาบลูกตุ้มนาฬิกา', eq: 'T = 2π√(L/g)',
      vars: [v('T', 'คาบ', 's', 2), v('L', 'ความยาวเชือก', 'm', 1), v('g', 'ความเร่งโน้มถ่วง', 'm/s²', 9.8)],
      solve: {
        T: { r: 'T = 2π√(L/g)', s: x => `2π√(${x.L} / ${x.g})`, f: x => 2 * Math.PI * Math.sqrt(x.L / x.g) },
        L: { r: 'L = g(T/2π)²', s: x => `${x.g} × (${x.T} / 2π)²`, f: x => x.g * Math.pow(x.T / (2 * Math.PI), 2) },
        g: { r: 'g = L(2π/T)²', s: x => `${x.L} × (2π / ${x.T})²`, f: x => x.L * Math.pow(2 * Math.PI / x.T, 2) }
      }
    },
    {
      id: 'wave', ch: 'wave', name: 'สมการคลื่น', eq: 'v = fλ',
      vars: [v('v', 'อัตราเร็วคลื่น', 'm/s', 340), v('f', 'ความถี่', 'Hz', 680), v('lam', 'ความยาวคลื่น λ', 'm', 0.5)],
      solve: {
        v: { r: 'v = fλ', s: x => `${x.f} × ${x.lam}`, f: x => x.f * x.lam },
        f: { r: 'f = v / λ', s: x => `${x.v} / ${x.lam}`, f: x => x.v / x.lam },
        lam: { r: 'λ = v / f', s: x => `${x.v} / ${x.f}`, f: x => x.v / x.f }
      }
    },
    {
      id: 'lens', ch: 'light', name: 'สมการเลนส์บาง', eq: "1/f = 1/s + 1/s'",
      vars: [v('f', 'ความยาวโฟกัส', 'cm', 12), v('s', 'ระยะวัตถุ', 'cm', 18), v('sp', "ระยะภาพ s'", 'cm', 36)],
      solve: {
        sp: { r: "s' = sf / (s − f)", s: x => `(${x.s} × ${x.f}) / (${x.s} − ${x.f})`, f: x => x.s * x.f / (x.s - x.f) },
        s: { r: "s = s'f / (s' − f)", s: x => `(${x.sp} × ${x.f}) / (${x.sp} − ${x.f})`, f: x => x.sp * x.f / (x.sp - x.f) },
        f: { r: "f = ss' / (s + s')", s: x => `(${x.s} × ${x.sp}) / (${x.s} + ${x.sp})`, f: x => x.s * x.sp / (x.s + x.sp) }
      }
    },
    {
      id: 'doppler', ch: 'sound', name: 'ดอปเพลอร์ (แหล่งกำเนิดวิ่งเข้าหา)', eq: "f' = f₀ · v / (v − vs)",
      vars: [v('fp', "ความถี่ที่ได้ยิน f'", 'Hz', 1000), v('f0', 'ความถี่ต้นกำเนิด', 'Hz', 500), v('vw', 'อัตราเร็วเสียง', 'm/s', 340), v('vs', 'ความเร็วแหล่งกำเนิด', 'm/s', 170)],
      solve: {
        fp: { r: "f' = f₀ · v / (v − vs)", s: x => `${x.f0} × ${x.vw} / (${x.vw} − ${x.vs})`, f: x => x.f0 * x.vw / (x.vw - x.vs) },
        vs: { r: "vs = v(1 − f₀/f')", s: x => `${x.vw} × (1 − ${x.f0} / ${x.fp})`, f: x => x.vw * (1 - x.f0 / x.fp) }
      }
    },
    {
      id: 'coulomb', ch: 'electrostatics', name: 'กฎคูลอมบ์ (q เป็น μC)', eq: 'F = kq₁q₂ / r²',
      vars: [v('F', 'แรงไฟฟ้า', 'N', 0.1), v('q1', 'ประจุ q₁', 'μC', 10), v('q2', 'ประจุ q₂', 'μC', 10), v('r', 'ระยะห่าง', 'm', 3)],
      solve: {
        F: { r: 'F = (9×10⁹)(q₁×10⁻⁶)(q₂×10⁻⁶) / r²', s: x => `(9×10⁹)(${x.q1}×10⁻⁶)(${x.q2}×10⁻⁶) / ${x.r}²`, f: x => 9e9 * x.q1 * 1e-6 * x.q2 * 1e-6 / (x.r * x.r) },
        r: { r: 'r = √(kq₁q₂ / F)', s: x => `√((9×10⁹)(${x.q1}×10⁻⁶)(${x.q2}×10⁻⁶) / ${x.F})`, f: x => Math.sqrt(9e9 * x.q1 * 1e-6 * x.q2 * 1e-6 / x.F) }
      }
    },
    {
      id: 'ohm', ch: 'circuit', name: 'กฎของโอห์ม', eq: 'V = IR',
      vars: [v('V', 'ความต่างศักย์', 'V', 12), v('I', 'กระแสไฟฟ้า', 'A', 2), v('Rr', 'ความต้านทาน R', 'Ω', 6)],
      solve: {
        V: { r: 'V = IR', s: x => `${x.I} × ${x.Rr}`, f: x => x.I * x.Rr },
        I: { r: 'I = V / R', s: x => `${x.V} / ${x.Rr}`, f: x => x.V / x.Rr },
        Rr: { r: 'R = V / I', s: x => `${x.V} / ${x.I}`, f: x => x.V / x.I }
      }
    },
    {
      id: 'power', ch: 'circuit', name: 'กำลังไฟฟ้า', eq: 'P = V² / R',
      vars: [v('P', 'กำลังไฟฟ้า', 'W', 24), v('V', 'ความต่างศักย์', 'V', 12), v('Rr', 'ความต้านทาน R', 'Ω', 6)],
      solve: {
        P: { r: 'P = V² / R', s: x => `${x.V}² / ${x.Rr}`, f: x => x.V * x.V / x.Rr },
        V: { r: 'V = √(PR)', s: x => `√(${x.P} × ${x.Rr})`, f: x => Math.sqrt(x.P * x.Rr) },
        Rr: { r: 'R = V² / P', s: x => `${x.V}² / ${x.P}`, f: x => x.V * x.V / x.P }
      }
    },
    {
      id: 'cyclo', ch: 'magnetism', name: 'รัศมีประจุในสนามแม่เหล็ก', eq: 'r = mv / (qB)',
      vars: [v('r', 'รัศมี', 'm', 0), v('m', 'มวล', 'kg', 9.1e-31), v('vv', 'ความเร็ว', 'm/s', 2e6), v('q', 'ประจุ', 'C', 1.6e-19), v('B', 'สนามแม่เหล็ก', 'T', 0.01)],
      solve: {
        r: { r: 'r = mv / (qB)', s: x => `(${x.m})(${x.vv}) / ((${x.q})(${x.B}))`, f: x => x.m * x.vv / (x.q * x.B) },
        B: { r: 'B = mv / (qr)', s: x => `(${x.m})(${x.vv}) / ((${x.q})(${x.r}))`, f: x => x.m * x.vv / (x.q * x.r) }
      }
    },
    {
      id: 'gas', ch: 'heat', name: 'กฎแก๊สอุดมคติ (atm, L, K)', eq: 'PV = nRT',
      vars: [v('P', 'ความดัน', 'atm', 1), v('Vv', 'ปริมาตร', 'L', 22.4), v('n', 'จำนวนโมล', 'mol', 1), v('T', 'อุณหภูมิ', 'K', 273)],
      solve: {
        P: { r: 'P = nRT / V', s: x => `(${x.n})(0.0821)(${x.T}) / ${x.Vv}`, f: x => x.n * 0.0821 * x.T / x.Vv },
        Vv: { r: 'V = nRT / P', s: x => `(${x.n})(0.0821)(${x.T}) / ${x.P}`, f: x => x.n * 0.0821 * x.T / x.P },
        T: { r: 'T = PV / nR', s: x => `(${x.P})(${x.Vv}) / ((${x.n})(0.0821))`, f: x => x.P * x.Vv / (x.n * 0.0821) },
        n: { r: 'n = PV / RT', s: x => `(${x.P})(${x.Vv}) / ((0.0821)(${x.T}))`, f: x => x.P * x.Vv / (0.0821 * x.T) }
      }
    },
    {
      id: 'buoy', ch: 'fluid', name: 'แรงลอยตัวอาร์คิมีดีส', eq: 'F_B = ρVg',
      vars: [v('FB', 'แรงลอยตัว', 'N', 200), v('rho', 'ความหนาแน่นของเหลว ρ', 'kg/m³', 1000), v('Vj', 'ปริมาตรส่วนที่จม', 'm³', 0.02), v('g', 'ความเร่งโน้มถ่วง', 'm/s²', 10)],
      solve: {
        FB: { r: 'F_B = ρVg', s: x => `${x.rho} × ${x.Vj} × ${x.g}`, f: x => x.rho * x.Vj * x.g },
        Vj: { r: 'V = F_B / ρg', s: x => `${x.FB} / (${x.rho} × ${x.g})`, f: x => x.FB / (x.rho * x.g) },
        rho: { r: 'ρ = F_B / Vg', s: x => `${x.FB} / (${x.Vj} × ${x.g})`, f: x => x.FB / (x.Vj * x.g) }
      }
    },
    {
      id: 'photon', ch: 'atom', name: 'พลังงานโฟตอน (สูตรลัด)', eq: 'E(eV) = 1240 / λ(nm)',
      vars: [v('E', 'พลังงานโฟตอน', 'eV', 1.89), v('lam', 'ความยาวคลื่น λ', 'nm', 656)],
      solve: {
        E: { r: 'E = 1240 / λ', s: x => `1240 / ${x.lam}`, f: x => 1240 / x.lam },
        lam: { r: 'λ = 1240 / E', s: x => `1240 / ${x.E}`, f: x => 1240 / x.E }
      }
    },
    {
      id: 'halflife', ch: 'nuclear', name: 'ครึ่งชีวิต', eq: 'N = N₀ / 2^(t/T½)',
      vars: [v('N', 'ปริมาณที่เหลือ', 'g', 8), v('N0', 'ปริมาณเริ่มต้น', 'g', 64), v('t', 'เวลาที่ผ่านไป', 'วัน', 30), v('T', 'ครึ่งชีวิต T½', 'วัน', 10)],
      solve: {
        N: { r: 'N = N₀ / 2^(t/T½)', s: x => `${x.N0} / 2^(${x.t}/${x.T})`, f: x => x.N0 / Math.pow(2, x.t / x.T) },
        t: { r: 't = T½ · log₂(N₀/N)', s: x => `${x.T} × log₂(${x.N0} / ${x.N})`, f: x => x.T * Math.log2(x.N0 / x.N) },
        T: { r: 'T½ = t / log₂(N₀/N)', s: x => `${x.t} / log₂(${x.N0} / ${x.N})`, f: x => x.t / Math.log2(x.N0 / x.N) }
      }
    }
  ];

  const st = { fId: 'suvat1', target: 'v', vals: {} };

  function fmt(n) {
    if (!isFinite(n)) return '—';
    const a = Math.abs(n);
    if (a !== 0 && (a < 1e-3 || a >= 1e6)) return n.toExponential(3);
    return parseFloat(n.toFixed(4)).toString();
  }

  function current() { return FORMULAS.find(f => f.id === st.fId); }

  function loadDefaults() {
    st.vals = {};
    current().vars.forEach(x => { st.vals[x.k] = x.d; });
  }

  function render() {
    const root = document.getElementById('solver-root');
    if (!root) return;
    const F = current();
    const targets = Object.keys(F.solve);
    if (!targets.includes(st.target)) st.target = targets[0];

    root.innerHTML = `
      <div class="grid-2">
        <label class="space-y">
          <div class="text-xs font-bold muted">1) เลือกสูตร (${FORMULAS.length} สูตรครอบคลุม 18 บท)</div>
          <select id="sv-formula" class="select">
            ${FORMULAS.map(f => `<option value="${f.id}" ${f.id === st.fId ? 'selected' : ''}>${f.name} — ${f.eq}</option>`).join('')}
          </select>
        </label>
        <div class="space-y">
          <div class="text-xs font-bold muted">2) เลือกตัวแปรที่ต้องการหา</div>
          <div class="row">
            ${targets.map(k => {
              const vv = F.vars.find(x => x.k === k);
              return `<button class="btn btn-xs ${k === st.target ? 'btn-primary' : ''}" data-svt="${k}">หา ${vv.l}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="subcard" style="text-align:center;"><span class="formula-box text-xl">${F.eq}</span></div>
      <div class="text-xs font-bold muted">3) กรอกค่าที่โจทย์กำหนด</div>
      <div class="grid-3">
        ${F.vars.filter(x => x.k !== st.target).map(x => `
          <label class="space-y">
            <span class="text-xs muted">${x.l} ${x.u ? `(${x.u})` : ''}</span>
            <input type="number" step="any" class="input" data-svk="${x.k}" value="${st.vals[x.k]}" />
          </label>`).join('')}
      </div>
      <div id="sv-steps" class="subcard space-y"></div>
      <div class="row">
        <button class="btn btn-xs" onclick="openTextbook('${F.ch}')">📖 อ่านที่มาของสูตรนี้ในตำรา</button>
        <button class="btn btn-xs" onclick="openLab('${F.ch}')">🔬 ทดลองในห้องแล็บ</button>
      </div>
    `;

    root.querySelector('#sv-formula').addEventListener('change', e => {
      st.fId = e.target.value;
      st.target = Object.keys(current().solve)[0];
      loadDefaults();
      SFX.click();
      render();
    });
    root.querySelectorAll('[data-svt]').forEach(b => b.addEventListener('click', () => { st.target = b.dataset.svt; SFX.click(); render(); }));
    root.querySelectorAll('[data-svk]').forEach(inp => inp.addEventListener('input', () => {
      const n = parseFloat(inp.value);
      st.vals[inp.dataset.svk] = isNaN(n) ? NaN : n;
      compute();
    }));
    compute();
  }

  function compute() {
    const F = current();
    const out = document.getElementById('sv-steps');
    if (!out) return;
    const need = F.vars.filter(x => x.k !== st.target);
    if (need.some(x => isNaN(st.vals[x.k]))) {
      out.innerHTML = `<div class="text-sm" style="color:var(--warning);">กรอกตัวเลขให้ครบทุกช่องก่อนนะ</div>`;
      return;
    }
    const sol = F.solve[st.target];
    const ans = sol.f(st.vals);
    const tv = F.vars.find(x => x.k === st.target);
    if (!isFinite(ans) || isNaN(ans)) {
      out.innerHTML = `<div class="text-sm" style="color:var(--error);">⚠️ คำนวณไม่ได้ (อาจหารด้วยศูนย์ หรือถอดรากของจำนวนลบ) — ลองตรวจค่าที่กรอกอีกครั้ง</div>`;
      return;
    }
    out.innerHTML = `
      <div class="text-xs font-bold" style="color:var(--primary);">วิธีทำทีละขั้น</div>
      <div class="text-sm"><strong>ขั้นที่ 1</strong> สูตรตั้งต้น: <span class="formula-box">${F.eq}</span></div>
      <div class="text-sm"><strong>ขั้นที่ 2</strong> ย้ายข้างหา ${tv.l}: <span class="formula-box">${sol.r}</span></div>
      <div class="text-sm"><strong>ขั้นที่ 3</strong> แทนค่า: <code>${sol.s(st.vals)}</code></div>
      <div class="font-bold" style="color:var(--success);font-size:16px;">คำตอบ: ${tv.l} = ${fmt(ans)} ${tv.u}</div>
    `;
  }

  function init() { loadDefaults(); render(); }

  return { init, render, FORMULAS };
})();
