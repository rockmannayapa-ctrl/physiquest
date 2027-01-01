// ==================== EXTRA PLAYABLE MINI-GAMES: CIRCUIT MASTER + SPEED MATCH ====================
window.GOK_GAMES_EXTRA = (() => {
  // ---------- GAME 4: CIRCUIT MASTER ----------
  const MISSIONS = [
    { desc: 'ต่อวงจรให้กระแสไฟไหล I = 2.00 A พอดี (±0.05 A)', check: s => Math.abs(s.I - 2) <= 0.05 },
    { desc: 'ต่อวงจรให้ได้กำลังไฟหลอด P = 36 W (±1.5 W)', check: s => Math.abs(s.P - 36) <= 1.5 },
    { desc: 'ต่อวงจรแบบ "ขนาน" ให้ความต้านทานรวม Rรวม = 2.00 Ω พอดี', check: (s, c) => c.mode === 1 && Math.abs(s.Rtot - 2) <= 0.02 },
    { desc: 'ต่อวงจรให้กระแสไหลสูง I = 6.00 A พอดี (±0.1 A)', check: s => Math.abs(s.I - 6) <= 0.1 },
    { desc: 'ต่อวงจรแบบ "อนุกรม" ให้กระแสไหล I = 1.50 A พอดี', check: (s, c) => c.mode === 0 && Math.abs(s.I - 1.5) <= 0.03 },
    { desc: 'ทำให้หลอดไฟสว่างกำลังแรงสูง P = 96 W (±3 W)', check: s => Math.abs(s.P - 96) <= 3 },
    { desc: 'ต่อวงจรแบบ "ขนาน" ให้กระแสไหล I = 4.00 A พอดี', check: (s, c) => c.mode === 1 && Math.abs(s.I - 4) <= 0.06 },
    { desc: 'ต่อวงจรให้ได้กำลังไฟประหยัด P = 12 W (±0.8 W)', check: s => Math.abs(s.P - 12) <= 0.8 }
  ];

  const cm = {
    score: 0,
    hi: parseInt(localStorage.getItem('gok_circuit_hi') || '0', 10),
    streak: 0,
    mIdx: 0,
    mode: 0, // 0 series, 1 parallel
    V: 12,
    R1: 4,
    R2: 4,
    t: 0,
    msg: 'ปรับวงจรให้ตรงโจทย์ แล้วกด ⚡ ปล่อยไฟตรวจสอบ!'
  };

  function calcCM() {
    const Rtot = cm.mode === 0 ? (cm.R1 + cm.R2) : ((cm.R1 * cm.R2) / (cm.R1 + cm.R2));
    const I = cm.V / Rtot;
    const P = cm.V * I;
    return { Rtot, I, P };
  }

  function syncCMUI() {
    const el = document.getElementById('cm-mission');
    if (!el) return;
    const s = calcCM();
    el.textContent = `โจทย์ที่ ${cm.mIdx + 1}: ${MISSIONS[cm.mIdx].desc}`;
    document.getElementById('cm-score').textContent = cm.score;
    document.getElementById('cm-hi').textContent = cm.hi;
    document.getElementById('cm-streak').textContent = `สตรีค ${cm.streak} 🔥`;
    document.getElementById('cm-readout').textContent = `Rรวม = ${s.Rtot.toFixed(2)} Ω  ·  I = ${s.I.toFixed(2)} A  ·  P = ${s.P.toFixed(1)} W`;
    document.getElementById('cm-msg').textContent = cm.msg;
    document.getElementById('cm-v-lbl').textContent = `${cm.V} V`;
    document.getElementById('cm-r1-lbl').textContent = `${cm.R1} Ω`;
    document.getElementById('cm-r2-lbl').textContent = `${cm.R2} Ω`;
    document.getElementById('cm-mode').value = String(cm.mode);
  }

  function checkCM() {
    const s = calcCM();
    const ok = MISSIONS[cm.mIdx].check(s, cm);
    if (ok) {
      cm.streak += 1;
      const pts = 100 + cm.streak * 20;
      cm.score += pts;
      if (cm.score > cm.hi) {
        cm.hi = cm.score;
        try { localStorage.setItem('gok_circuit_hi', String(cm.hi)); } catch {}
      }
      cm.msg = `✅ ยอดเยี่ยม! ต่อวงจรตรงสเปก รับ +${pts} แต้ม!`;
      cm.mIdx = (cm.mIdx + 1) % MISSIONS.length;
      SFX.win();
      if (typeof window.onMiniGameReward === 'function') window.onMiniGameReward(15, 'ต่อวงจรสำเร็จ!');
    } else {
      cm.streak = 0;
      cm.msg = `😅 ยังไม่ตรงเป๊ะ (ตอนนี้ได้ Rรวม=${s.Rtot.toFixed(2)} Ω, I=${s.I.toFixed(2)} A, P=${s.P.toFixed(1)} W) — ลองปรับอีกนิด!`;
      SFX.click();
    }
    syncCMUI();
  }

  function stepAndDrawCM(dt, canvas) {
    if (!canvas) return;
    cm.t += dt;
    const s = calcCM();
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#0b1222';
    ctx.fillRect(0, 0, W, H);

    const xL = 110, xR = 610, yT = 75, yB = 215;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(xL, yT, xR - xL, yB - yT);

    // Resistors
    ctx.font = '700 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    if (cm.mode === 0) {
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(230, yT - 18, 92, 36);
      ctx.fillStyle = '#061321'; ctx.fillText(`R₁ = ${cm.R1} Ω`, 276, yT + 5);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(390, yT - 18, 92, 36);
      ctx.fillStyle = '#1c1002'; ctx.fillText(`R₂ = ${cm.R2} Ω`, 436, yT + 5);
    } else {
      ctx.fillStyle = '#0b1222'; ctx.fillRect(250, yT - 42, 220, 84);
      ctx.strokeStyle = '#64748b'; ctx.strokeRect(250, yT - 42, 220, 84);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(310, yT - 58, 100, 32);
      ctx.fillStyle = '#061321'; ctx.fillText(`R₁ = ${cm.R1} Ω`, 360, yT - 37);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(310, yT + 26, 100, 32);
      ctx.fillStyle = '#1c1002'; ctx.fillText(`R₂ = ${cm.R2} Ω`, 360, yT + 47);
    }

    // Battery
    ctx.fillStyle = '#4ade80'; ctx.fillRect(310, yB - 18, 100, 36);
    ctx.fillStyle = '#052e16'; ctx.fillText(`${cm.V} V`, 360, yB + 5);

    // Glowing bulb
    const glow = Math.min(1, s.P / 100);
    if (glow > 0.05) {
      ctx.fillStyle = `rgba(250, 204, 21, ${(glow * 0.4).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(xR, 145, 24 + glow * 22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = glow > 0.25 ? '#facc15' : '#334155';
    ctx.beginPath(); ctx.arc(xR, 145, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillText('💡', xR, 151);

    // Electrons flowing
    const perim = 2 * ((xR - xL) + (yB - yT));
    const spd = Math.min(300, 25 + s.I * 40);
    ctx.fillStyle = '#22d3ee';
    for (let i = 0; i < 14; i++) {
      const d = (cm.t * spd + (i * perim / 14)) % perim;
      let ex, ey;
      const w1 = xR - xL, h1 = yB - yT;
      if (d < w1) { ex = xL + d; ey = yT; }
      else if (d < w1 + h1) { ex = xR; ey = yT + (d - w1); }
      else if (d < 2 * w1 + h1) { ex = xR - (d - w1 - h1); ey = yB; }
      else { ex = xL; ey = yB - (d - 2 * w1 - h1); }
      ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---------- GAME 5: 60-SECOND PHYSICS SPEED MATCH ----------
  const SPEED_CARDS = [
    { q: 'รถเบรกกะทันหันแล้วตัวผู้โดยสารพุ่งไปข้างหน้า', a: 'กฎข้อ 1 นิวตัน (ความเฉื่อย)', opts: ['กฎข้อ 1 นิวตัน (ความเฉื่อย)', 'กฎของโอห์ม', 'กฎของสเนลล์', 'หลักแบร์นูลลี'] },
    { q: 'ถุงลมนิรภัยช่วยยืดเวลาชน Δt เพื่อลดแรงกระแทก F', a: 'การดล I = FΔt = Δp', opts: ['การดล I = FΔt = Δp', 'สมการเลนส์บาง', 'กฎคูลอมบ์', 'ครึ่งชีวิต'] },
    { q: 'ประแจด้ามยาวขันนอตที่แน่นมากให้ออกได้ง่ายขึ้น', a: 'โมเมนต์ของแรง M = F·d', opts: ['โมเมนต์ของแรง M = F·d', 'กฎของบอยล์', 'E = hf', 'v = fλ'] },
    { q: 'รถไฟเหาะลงจากยอดสูงแล้ววิ่งเร็วขึ้นเรื่อยๆ', a: 'อนุรักษ์พลังงาน Eₚ → Eₖ', opts: ['อนุรักษ์พลังงาน Eₚ → Eₖ', 'แรงลอเรนตซ์', 'ดอปเพลอร์', 'กฎปาสคาล'] },
    { q: 'เสียงไซเรนรถพยาบาลแหลมตอนวิ่งเข้าหา และทุ้มลงตอนวิ่งผ่านไป', a: 'ปรากฏการณ์ดอปเพลอร์', opts: ['ปรากฏการณ์ดอปเพลอร์', 'โฟโตอิเล็กทริก', 'กฎอาร์คิมีดีส', 'กฎข้อ 3 นิวตัน'] },
    { q: 'สายไฟเบอร์ออปติกส่งสัญญาณแสงเลเซอร์ไปไกลโดยไม่ทะลุออกข้างท่อ', a: 'การสะท้อนกลับหมด (สเนลล์)', opts: ['การสะท้อนกลับหมด (สเนลล์)', 'การสลายตัวแอลฟา', 'กฎแก๊สอุดมคติ', 'กฎความเฉื่อย'] },
    { q: 'คลื่นสึนามิเข้าสู่น้ำตื้นแล้วความยาวคลื่นสั้นลงแต่ความถี่เท่าเดิม', a: 'สมการคลื่น v = fλ', opts: ['สมการคลื่น v = fλ', 'F = qvB', 'Q = CV', 'P = I²R'] },
    { q: 'ปลั๊กไฟในบ้านทุกจุดได้แรงดัน 220 V เท่ากันและเปิด-ปิดแยกกันได้', a: 'วงจรไฟฟ้าแบบขนาน', opts: ['วงจรไฟฟ้าแบบขนาน', 'วงจรอนุกรม', 'การชนยืดหยุ่น', 'สมดุลการหมุน'] },
    { q: 'แสงเหนือ (Aurora) เกิดจากลมสุริยะถูกดัดโค้งลงขั้วโลก', a: 'แรงแม่เหล็ก F = qvB', opts: ['แรงแม่เหล็ก F = qvB', 'แรงเสียดทาน f = μN', 'กฎของบอยล์', 'T = 2π√(L/g)'] },
    { q: 'หม้ออัดแรงดันทำให้อาหารเปื่อยเร็วเพราะจุดเดือดน้ำสูงกว่า 100°C', a: 'ความดันและแก๊ส PV = nRT', opts: ['ความดันและแก๊ส PV = nRT', 'กฎคูลอมบ์', 'โมเมนตัม p = mv', 'กฎการสะท้อน'] },
    { q: 'เรือเหล็กหนักแสนตันลอยน้ำได้เพราะโพรงอากาศทำให้ความหนาแน่นเฉลี่ยต่ำกว่าน้ำ', a: 'หลักอาร์คิมีดีส FB = ρVg', opts: ['หลักอาร์คิมีดีส FB = ρVg', 'กฎฟาราเดย์', 'สมการ SUVAT', 'กฎของฮุก'] },
    { q: 'แม่แรงไฮดรอลิกใช้แรงกดเล็กน้อยยกรถยนต์ทั้งคันได้', a: 'กฎปาสคาล F₁/A₁ = F₂/A₂', opts: ['กฎปาสคาล F₁/A₁ = F₂/A₂', 'E = Δmc²', 'v = fλ', 'R = u²sin2θ/g'] },
    { q: 'ปีกเครื่องบินสร้างแรงยกเพราะอากาศด้านบนไหลเร็วกว่าด้านล่าง', a: 'หลักการแบร์นูลลี', opts: ['หลักการแบร์นูลลี', 'กฎของโอห์ม', 'ครึ่งชีวิต T½', 'กฎคูลอมบ์'] },
    { q: 'แผงโซลาร์เซลล์เปลี่ยนโฟตอนแสงอาทิตย์เป็นกระแสไฟฟ้า', a: 'โฟโตอิเล็กทริก Ek = hf − W', opts: ['โฟโตอิเล็กทริก Ek = hf − W', 'กฎข้อ 2 นิวตัน', 'การแทรกสอดเสียง', 'กฎบอยล์'] },
    { q: 'การหาอายุฟอสซิลและโบราณวัตถุด้วยคาร์บอน-14', a: 'ครึ่งชีวิต N = N₀ / 2ⁿ', opts: ['ครึ่งชีวิต N = N₀ / 2ⁿ', 'โมเมนต์ M = Fd', 'V = IR', 'Fc = mv²/r'] },
    { q: 'ลูกตุ้มนาฬิกายาว 1 m แกว่งครบ 1 รอบใช้เวลา 2 วินาทีไม่ขึ้นกับมวล', a: 'SHM ลูกตุ้ม T = 2π√(L/g)', opts: ['SHM ลูกตุ้ม T = 2π√(L/g)', 'กฎสเนลล์', 'กฎคูลอมบ์', 'P = IV'] }
  ];

  const sm = {
    running: false,
    timeLeft: 60,
    score: 0,
    hi: parseInt(localStorage.getItem('gok_speed_hi') || '0', 10),
    combo: 1,
    card: null,
    timer: null
  };

  function nextSpeedCard() {
    const raw = SPEED_CARDS[Math.floor(Math.random() * SPEED_CARDS.length)];
    sm.card = { ...raw, shuffled: [...raw.opts].sort(() => Math.random() - 0.5) };
    renderSpeedUI();
  }

  function startSpeedMatch() {
    clearInterval(sm.timer);
    sm.running = true;
    sm.timeLeft = 60;
    sm.score = 0;
    sm.combo = 1;
    SFX.click();
    nextSpeedCard();
    sm.timer = setInterval(() => {
      sm.timeLeft -= 1;
      if (sm.timeLeft <= 0) {
        sm.timeLeft = 0;
        sm.running = false;
        clearInterval(sm.timer);
        if (sm.score > sm.hi) {
          sm.hi = sm.score;
          try { localStorage.setItem('gok_speed_hi', String(sm.hi)); } catch {}
        }
        SFX.win();
        const xpEarned = Math.min(60, Math.max(10, Math.floor(sm.score / 25)));
        if (typeof window.onMiniGameReward === 'function') window.onMiniGameReward(xpEarned, `จบ Speed Match! (${sm.score} แต้ม)`);
      }
      renderSpeedUI();
    }, 1000);
  }

  function pickSpeedAnswer(idx) {
    if (!sm.running || !sm.card) return;
    const picked = sm.card.shuffled[idx];
    if (picked === sm.card.a) {
      sm.score += 10 * sm.combo;
      sm.combo = Math.min(4, sm.combo + 1);
      SFX.pop();
    } else {
      sm.combo = 1;
      sm.timeLeft = Math.max(0, sm.timeLeft - 3);
      SFX.click();
    }
    nextSpeedCard();
  }

  function renderSpeedUI() {
    const box = document.getElementById('sm-body');
    if (!box) return;
    document.getElementById('sm-time').textContent = `${sm.timeLeft} s`;
    document.getElementById('sm-score').textContent = sm.score;
    document.getElementById('sm-hi').textContent = sm.hi;
    document.getElementById('sm-combo').textContent = `x${sm.combo}`;

    if (!sm.running) {
      box.innerHTML = `
        <div class="subcard space-y" style="text-align:center;padding:22px;">
          <div class="font-bold text-lg">${sm.timeLeft === 0 ? `🏁 หมดเวลา! คุณทำได้ ${sm.score} แต้ม` : '⚡ จับคู่ "ปรากฏการณ์จริง ↔ กฎ/สูตรฟิสิกส์" ภายใน 60 วินาที!'}</div>
          <div class="text-xs muted">ตอบถูกต่อเนื่องได้ Combo x4 · ตอบผิดโดนหักเวลา 3 วินาที</div>
          <button class="btn btn-primary" onclick="GOK_GAMES_EXTRA.startSpeed()">▶ ${sm.timeLeft === 0 ? 'เล่นอีกรอบ' : 'เริ่มจับเวลา 60 วินาที!'}</button>
        </div>`;
      return;
    }

    box.innerHTML = `
      <div class="subcard">
        <div class="text-xs muted">ปรากฏการณ์นี้ตรงกับกฎหรือสูตรใด?</div>
        <div class="font-bold text-lg mt-1">${sm.card.q}</div>
      </div>
      <div class="grid-2 mt-2">
        ${sm.card.shuffled.map((opt, i) => `<button class="btn" onclick="GOK_GAMES_EXTRA.pickSpeed(${i})">${opt}</button>`).join('')}
      </div>`;
  }

  function initExtraGames() {
    document.getElementById('cm-mode')?.addEventListener('change', e => { cm.mode = +e.target.value; SFX.click(); syncCMUI(); });
    document.getElementById('cm-v')?.addEventListener('input', e => { cm.V = +e.target.value; syncCMUI(); });
    document.getElementById('cm-r1')?.addEventListener('input', e => { cm.R1 = +e.target.value; syncCMUI(); });
    document.getElementById('cm-r2')?.addEventListener('input', e => { cm.R2 = +e.target.value; syncCMUI(); });
    document.getElementById('btn-cm-check')?.addEventListener('click', checkCM);
    document.getElementById('btn-cm-skip')?.addEventListener('click', () => { cm.mIdx = (cm.mIdx + 1) % MISSIONS.length; cm.msg = 'ข้ามมาโจทย์ถัดไปแล้ว!'; SFX.click(); syncCMUI(); });

    syncCMUI();
    renderSpeedUI();
  }

  return {
    initExtraGames,
    stepAndDrawCM,
    startSpeed: startSpeedMatch,
    pickSpeed: pickSpeedAnswer
  };
})();
