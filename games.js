// ==================== GOD OF KNOWLEDGE — PLAYABLE MINI-GAMES & ACTIVITIES ====================
window.GOK_GAMES = (() => {
  // ---------- 1. CANNON TARGET RUSH (ARCADE PHYSICS GAME) ----------
  const PLANETS = [
    { name: 'โลก', g: 10, sky: '#0b1830', ground: '#166534' },
    { name: 'ดาวอังคาร', g: 3.7, sky: '#241214', ground: '#9a3412' },
    { name: 'ดวงจันทร์', g: 1.6, sky: '#090d16', ground: '#475569' }
  ];

  const cannon = {
    score: 0,
    highScore: parseInt(localStorage.getItem('gok_cannon_hi') || '0', 10),
    lives: 3,
    round: 1,
    planetIdx: 0,
    targetX: 45, // meters
    targetR: 3.5, // hit tolerance meters
    wind: 0, // m/s^2 horizontal
    angle: 45,
    speed: 21,
    firing: false,
    ball: null,
    trail: [],
    sparks: [],
    msg: 'ลากบนจอเพื่อเล็ง หรือปรับสไลเดอร์ แล้วกด 🔥 ยิงกระสุน!',
    gameOver: false,
    drag: false
  };

  function newCannonRound() {
    cannon.planetIdx = cannon.round <= 2 ? 0 : Math.floor(Math.random() * PLANETS.length);
    const pl = PLANETS[cannon.planetIdx];
    cannon.targetX = 22 + Math.floor(Math.random() * 48); // 22..69 m
    cannon.targetR = Math.max(2.2, 4.0 - cannon.round * 0.15);
    cannon.wind = cannon.round >= 3 ? (Math.floor(Math.random() * 5) - 2) * 0.5 : 0;
    cannon.firing = false;
    cannon.ball = null;
    cannon.trail = [];
    // Suggest reasonable starting speed range for that planet
    if (pl.g < 3) cannon.speed = Math.min(cannon.speed, 14);
    syncCannonUI();
  }

  function resetCannonGame() {
    cannon.score = 0;
    cannon.lives = 3;
    cannon.round = 1;
    cannon.gameOver = false;
    cannon.sparks = [];
    cannon.msg = 'รอบที่ 1: เล็งให้โดนเป้าสีแดง! (ลากบนจอได้)';
    newCannonRound();
  }

  function fireCannon() {
    if (cannon.firing || cannon.gameOver) return;
    const rad = cannon.angle * Math.PI / 180;
    cannon.ball = {
      x: 0, y: 0,
      vx: cannon.speed * Math.cos(rad),
      vy: cannon.speed * Math.sin(rad),
      t: 0
    };
    cannon.trail = [[0, 0]];
    cannon.firing = true;
    cannon.msg = 'กระสุนกำลังพุ่งไป...';
    SFX.pop();
  }

  function syncCannonUI() {
    const sc = document.getElementById('gc-score');
    if (!sc) return;
    const pl = PLANETS[cannon.planetIdx];
    sc.textContent = cannon.score;
    document.getElementById('gc-hi').textContent = cannon.highScore;
    document.getElementById('gc-lives').textContent = '❤️'.repeat(cannon.lives) + '🖤'.repeat(3 - cannon.lives);
    document.getElementById('gc-planet').textContent = `${pl.name} (g=${pl.g})`;
    document.getElementById('gc-wind').textContent = cannon.wind === 0 ? 'ลมสงบ' : `ลม ${cannon.wind > 0 ? '+' : ''}${cannon.wind} m/s²`;
    document.getElementById('gc-msg').textContent = cannon.msg;
    document.getElementById('gc-angle').value = cannon.angle;
    document.getElementById('gc-speed').value = cannon.speed;
    document.getElementById('gc-angle-lbl').textContent = `${cannon.angle}°`;
    document.getElementById('gc-speed-lbl').textContent = `${cannon.speed} m/s`;
  }

  function stepCannon(dt) {
    const pl = PLANETS[cannon.planetIdx];
    // Update explosion sparks
    for (let i = cannon.sparks.length - 1; i >= 0; i--) {
      const sp = cannon.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      sp.life -= dt;
      if (sp.life <= 0) cannon.sparks.splice(i, 1);
    }

    if (!cannon.firing || !cannon.ball) return;
    const b = cannon.ball;
    const sub = 4;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      b.vx += cannon.wind * h;
      b.vy -= pl.g * h;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.t += h;
      if (b.y <= 0 && b.t > 0.05) {
        b.y = 0;
        cannon.firing = false;
        const err = Math.abs(b.x - cannon.targetX);
        if (err <= cannon.targetR) {
          const pts = err < 1.2 ? 150 : 100;
          cannon.score += pts;
          if (cannon.score > cannon.highScore) {
            cannon.highScore = cannon.score;
            try { localStorage.setItem('gok_cannon_hi', String(cannon.highScore)); } catch {}
          }
          cannon.round += 1;
          cannon.msg = `🎯 โดนเป้าเต็มๆ! (ตกที่ ${b.x.toFixed(1)} m, คลาด ${err.toFixed(1)} m) +${pts} แต้ม!`;
          for (let k = 0; k < 22; k++) {
            cannon.sparks.push({ x: 40 + b.x * 8.2, y: 315, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 160, life: 0.7 });
          }
          SFX.win();
          if (typeof window.onMiniGameReward === 'function') window.onMiniGameReward(15, 'ยิงโดนเป้า!');
          setTimeout(() => { if (!cannon.gameOver) newCannonRound(); }, 950);
        } else {
          cannon.lives -= 1;
          const dir = b.x < cannon.targetX ? 'สั้นไป' : 'ไกลเกินไป';
          cannon.msg = `😅 พลาด (${dir}! ตกที่ ${b.x.toFixed(1)} m จากเป้า ${cannon.targetX} m)`;
          SFX.click();
          if (cannon.lives <= 0) {
            cannon.gameOver = true;
            cannon.msg = `💀 จบเกม! คะแนนรวม ${cannon.score} (สถิติสูงสุด ${cannon.highScore}) — กดเริ่มใหม่ได้เลย`;
          }
        }
        syncCannonUI();
        break;
      }
    }
    cannon.trail.push([b.x, b.y]);
    if (cannon.trail.length > 160) cannon.trail.shift();
  }

  function drawCannon(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pl = PLANETS[cannon.planetIdx];
    const gy = 315, x0 = 40, scale = 8.2;

    // Sky & ground
    ctx.fillStyle = pl.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pl.ground;
    ctx.fillRect(0, gy, W, H - gy);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();

    // Distance markers
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    for (let m = 0; m <= 75; m += 10) {
      ctx.fillText(m + 'm', x0 + m * scale, gy + 22);
    }

    // Target bullseye
    const tx = x0 + cannon.targetX * scale;
    const tw = cannon.targetR * scale;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(tx - tw, gy - 6, tw * 2, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx - tw * 0.55, gy - 6, tw * 1.1, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(tx - tw * 0.25, gy - 6, tw * 0.5, 8);
    ctx.fillStyle = '#facc15';
    ctx.font = '700 13px "Noto Sans Thai", sans-serif';
    ctx.fillText(`🎯 เป้า ${cannon.targetX} m`, tx, gy - 16);

    // Cannon barrel & aim preview dots
    const rad = cannon.angle * Math.PI / 180;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + Math.cos(rad) * 34, gy - Math.sin(rad) * 34);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.arc(x0, gy, 13, 0, Math.PI * 2); ctx.fill();

    // Short aim preview (first 0.45s only so player still calculates!)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    for (let i = 1; i <= 5; i++) {
      const t = i * 0.1;
      const ax = cannon.speed * Math.cos(rad) * t;
      const ay = cannon.speed * Math.sin(rad) * t - 0.5 * pl.g * t * t;
      ctx.fillRect(x0 + ax * scale - 2, gy - ay * scale - 2, 4, 4);
    }

    // Flight trail
    if (cannon.trail.length > 1) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      cannon.trail.forEach(([x, y], i) => {
        const px = x0 + x * scale, py = gy - y * scale;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      });
      ctx.stroke();
    }

    // Active cannonball
    if (cannon.ball) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x0 + cannon.ball.x * scale, gy - cannon.ball.y * scale, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hit sparks
    cannon.sparks.forEach(sp => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sp.x, sp.y, 5, 5);
    });

    // HUD inside canvas
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Noto Sans Thai", sans-serif';
    ctx.fillText(`รอบที่ ${cannon.round} · ${pl.name} (g = ${pl.g} m/s²)`, 16, 26);
    if (cannon.wind !== 0) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(`💨 แรงลมแนวราบ: ${cannon.wind > 0 ? 'พัดไปขวา +' : 'พัดต้าน '}${cannon.wind} m/s²`, 16, 48);
    }
  }

  // ---------- 2. FORMULA & ORIGIN BUILDER GAME ----------
  const FORMULA_PUZZLES = [
    { ch: 'kinematics', prompt: 'หาความเร็วปลายกำลังสอง เมื่อโจทย์ไม่ให้เวลา t', answer: ['v²', '=', 'u²', '+', '2as'], distractors: ['½at²', 'mgh'], origin: 'พิสูจน์จาก s = ½(u+v)t แทน t = (v−u)/a แล้วจัดรูป' },
    { ch: 'kinematics', prompt: 'หาการกระจัดจากความเร็วต้น ความเร่ง และเวลา', answer: ['s', '=', 'ut', '+', '½at²'], distractors: ['2as', 'mv²'], origin: 'มาจากพื้นที่คางหมูใต้กราฟ v–t โดยแทน v = u + at' },
    { ch: 'newton', prompt: 'ความเร่งของวัตถุที่ไถลลงพื้นเอียงลื่นทำมุม θ', answer: ['a', '=', 'g', 'sin θ'], distractors: ['cos θ', 'm'], origin: 'แตกน้ำหนักขนานพื้นเอียงได้ mg sin θ = ma แล้วตัดมวล m ออก' },
    { ch: 'energy', prompt: 'พลังงานศักย์ยืดหยุ่นที่สะสมในสปริงเมื่อยืดระยะ x', answer: ['Eₛ', '=', '½', 'k', 'x²'], distractors: ['mgh', 'v²'], origin: 'มาจากพื้นที่รูปสามเหลี่ยมใต้กราฟแรงสปริง F = kx กับระยะยืด x' },
    { ch: 'energy', prompt: 'อัตราเร็วก่อนกระทบพื้นเมื่อปล่อยวัตถุตกอิสระจากสูง h', answer: ['v', '=', '√(', '2gh', ')'], distractors: ['m', '½'], origin: 'จากกฎอนุรักษ์พลังงาน mgh = ½mv² ตัดมวล m แล้วถอดราก' },
    { ch: 'momentum', prompt: 'ความเร็วร่วม v′ หลังวัตถุสองก้อนชนแล้วติดกันไป', answer: ['v′', '=', '(m₁u₁ + m₂u₂)', '/', '(m₁ + m₂)'], distractors: ['½', 'g'], origin: 'มาจากกฎอนุรักษ์โมเมนตัม m₁u₁ + m₂u₂ = (m₁ + m₂)v′' },
    { ch: 'projectile', prompt: 'ระยะตกแนวราบไกลสุด (R) ของโพรเจกไทล์บนพื้นระดับ', answer: ['R', '=', 'u² sin 2θ', '/', 'g'], distractors: ['2g', 'cos θ'], origin: 'มาจาก R = uₓ·T = (u cos θ)(2u sin θ / g) และเอกลักษณ์ 2sinθcosθ = sin2θ' },
    { ch: 'shm', prompt: 'คาบการแกว่งของลูกตุ้มนาฬิกาความยาวเชือก L', answer: ['T', '=', '2π', '√(L/g)'], distractors: ['√(m/k)', 'f'], origin: 'มาจากแรงดึงกลับ F = −mg sin θ ≈ −(mg/L)x เทียบกับ F = −mω²x' },
    { ch: 'wave', prompt: 'สมการความสัมพันธ์ระหว่างอัตราเร็วคลื่น ความถี่ และความยาวคลื่น', answer: ['v', '=', 'f', '·', 'λ'], distractors: ['T', '2π'], origin: 'ในเวลา 1 คาบ (T) คลื่นไปได้ 1 λ จึงได้ v = λ/T = fλ' },
    { ch: 'light', prompt: 'สมการเลนส์บางเชื่อมระยะโฟกัส ระยะวัตถุ และระยะภาพ', answer: ['1/f', '=', '1/s', '+', '1/s′'], distractors: ['−', 'n'], origin: 'พิสูจน์จากสามเหลี่ยมคล้ายของรังสีแสง 2 เส้นผ่านเลนส์' },
    { ch: 'circuit', prompt: 'กำลังไฟฟ้าเมื่อรู้แรงดัน V และความต้านทาน R', answer: ['P', '=', 'V²', '/', 'R'], distractors: ['I²', 't'], origin: 'เริ่มจาก P = IV แล้วแทนกฎของโอห์ม I = V/R' },
    { ch: 'magnetism', prompt: 'รัศมีวงโค้งของประจุ q มวล m ที่วิ่งตัดสนามแม่เหล็ก B', answer: ['r', '=', 'mv', '/', '(qB)'], distractors: ['v²', 'IL'], origin: 'แรงแม่เหล็กเป็นแรงสู่ศูนย์กลาง qvB = mv²/r ตัด v ออกข้างละตัว' },
    { ch: 'fluid', prompt: 'แรงลอยตัวอาร์คิมีดีสของของเหลวที่กระทำต่อวัตถุ', answer: ['FB', '=', 'ρเหลว', 'Vจม', 'g'], distractors: ['ρวัตถุ', '½'], origin: 'มาจากผลต่างความดันน้ำที่ก้นกับด้านบนวัตถุ ΔP·A = ρgΔh·A' },
    { ch: 'atom', prompt: 'สูตรลัดหาพลังงานโฟตอนแสง (หน่วย eV) จากความยาวคลื่น (nm)', answer: ['E', '=', '1240', '/', 'λ(nm)'], distractors: ['13.6', 'n²'], origin: 'นำค่า hc = (6.63×10⁻³⁴)(3×10⁸) แปลงหน่วยเป็น eV·nm ได้ ≈ 1240' }
  ];

  const fGame = { idx: 0, picked: [], pool: [], streak: 0, solved: false };

  function loadFormulaPuzzle(index) {
    fGame.idx = index % FORMULA_PUZZLES.length;
    const pz = FORMULA_PUZZLES[fGame.idx];
    fGame.picked = [];
    fGame.solved = false;
    fGame.pool = [...pz.answer, ...pz.distractors]
      .map((txt, i) => ({ id: i, txt, used: false }))
      .sort(() => Math.random() - 0.5);
    renderFormulaGame();
  }

  function renderFormulaGame() {
    const pz = FORMULA_PUZZLES[fGame.idx];
    const promptEl = document.getElementById('fg-prompt');
    if (!promptEl) return;
    promptEl.textContent = `ข้อที่ ${fGame.idx + 1}/${FORMULA_PUZZLES.length}: ${pz.prompt}`;
    document.getElementById('fg-streak').textContent = `สตรีค: ${fGame.streak} 🔥`;

    const slots = document.getElementById('fg-slots');
    slots.innerHTML = fGame.picked.length === 0
      ? `<span class="muted text-xs">คลิกชิ้นส่วนด้านล่างเพื่อเรียงเป็นสูตรที่ถูกต้อง...</span>`
      : fGame.picked.map((item, pos) => `<button class="btn btn-xs btn-primary formula-box" onclick="GOK_GAMES.unpickTile(${pos})">${item.txt}</button>`).join('');

    const poolEl = document.getElementById('fg-pool');
    poolEl.innerHTML = fGame.pool.map((item, i) =>
      `<button class="btn btn-sm formula-box" ${item.used || fGame.solved ? 'disabled' : ''} onclick="GOK_GAMES.pickTile(${i})">${item.txt}</button>`
    ).join('');

    const fb = document.getElementById('fg-feedback');
    if (fGame.solved) {
      fb.classList.remove('hidden');
      fb.innerHTML = `
        <div class="font-bold" style="color:var(--success);">✅ ถูกต้อง! ${pz.answer.join(' ')}</div>
        <div class="text-sm mt-1"><strong>📐 ที่มาของสูตร:</strong> ${pz.origin}</div>
        <div class="row mt-2">
          <button class="btn btn-xs btn-primary" onclick="GOK_GAMES.nextFormula()">ข้อถัดไป →</button>
          <button class="btn btn-xs" onclick="openTextbook('${pz.ch}')">📖 อ่านที่มาเต็มๆ ในตำรา</button>
        </div>`;
    } else {
      fb.classList.add('hidden');
    }
  }

  function pickTile(poolIdx) {
    if (fGame.solved) return;
    const item = fGame.pool[poolIdx];
    if (!item || item.used) return;
    item.used = true;
    fGame.picked.push(item);
    SFX.click();

    const pz = FORMULA_PUZZLES[fGame.idx];
    if (fGame.picked.length === pz.answer.length) {
      const ok = fGame.picked.every((x, i) => x.txt === pz.answer[i]);
      if (ok) {
        fGame.solved = true;
        fGame.streak += 1;
        SFX.win();
        if (typeof window.onMiniGameReward === 'function') window.onMiniGameReward(15, 'ประกอบสูตรถูกต้อง!');
      } else {
        fGame.streak = 0;
        SFX.click();
        const fb = document.getElementById('fg-feedback');
        fb.classList.remove('hidden');
        fb.innerHTML = `<div style="color:var(--error);">😅 ลำดับยังไม่ตรง ลองคลิกชิ้นส่วนด้านบนออกแล้วเรียงใหม่นะ!</div>`;
        renderFormulaGame();
        fb.classList.remove('hidden');
        return;
      }
    }
    renderFormulaGame();
  }

  function unpickTile(pos) {
    if (fGame.solved) return;
    const [removed] = fGame.picked.splice(pos, 1);
    if (removed) removed.used = false;
    SFX.click();
    renderFormulaGame();
  }

  // ---------- 3. PREDICT-THEN-TEST PARADOX LAB ----------
  const PARADOXES = [
    {
      ch: 'kinematics', title: 'ขับเร็วขึ้น 2 เท่า ต้องใช้ระยะเบรกไกลขึ้นกี่เท่า?',
      choices: ['เท่าเดิม', '2 เท่า', '4 เท่า', '8 เท่า'], correct: 2,
      explain: 'จาก v² = u² + 2as เมื่อหยุดนิ่งจะได้ s = u²/(2|a|) ระยะเบรกแปรผันตรงกับ u² ดังนั้นเร็วขึ้น 2 เท่า ต้องใช้ระยะเบรกไกลขึ้นถึง 2² = 4 เท่า!'
    },
    {
      ch: 'shm', title: 'ถ้าเปลี่ยนลูกตุ้มนาฬิกาให้มวลหนักขึ้น 2 เท่า (เชือกยาว L เท่าเดิม) คาบจะเปลี่ยนไหม?',
      choices: ['แกว่งช้าลง 2 เท่า', 'แกว่งเร็วขึ้น 2 เท่า', 'คาบเท่าเดิมเป๊ะ!', 'หยุดแกว่ง'], correct: 2,
      explain: 'จาก T = 2π√(L/g) มวล m ถูกตัดทิ้งไปตั้งแต่ตอนพิสูจน์สูตร คาบจึงขึ้นกับความยาวเชือก L และแรงโน้มถ่วง g เท่านั้น!'
    },
    {
      ch: 'circuit', title: 'ต่อตัวต้านทานเพิ่มอีก 1 ตัวแบบ "ขนาน" เข้ากับวงจรเดิม กระแสรวมที่ออกจากแบตเตอรี่จะเป็นอย่างไร?',
      choices: ['ลดลง', 'เท่าเดิม', 'เพิ่มขึ้น', 'เป็นศูนย์'], correct: 2,
      explain: 'การต่อขนานเปิดทางไหลเพิ่มทำให้ความต้านทานรวม Rรวม "ลดลง" เมื่อแรงดัน V คงที่ กระแสรวม I = V/Rรวม จึงเพิ่มขึ้น!'
    },
    {
      ch: 'projectile', title: 'ยิงปืนใหญ่ด้วยความเร็วต้นเท่ากัน มุม 30° กับมุม 60° ลูกไหนตกไกลกว่ากัน (บนพื้นราบ)?',
      choices: ['30° ไกลกว่า', '60° ไกลกว่า', 'ตกที่ระยะเท่ากันเป๊ะ!', 'ขึ้นกับมวลลูกกระสุน'], correct: 2,
      explain: 'จาก R = u² sin(2θ)/g จะได้ sin(60°) = sin(120°) = 0.866 มุมคู่ที่บวกกันได้ 90° จึงตกไกลเท่ากันเสมอ!'
    },
    {
      ch: 'magnetism', title: 'ยิงประจุบวกเข้าไปตั้งฉากกับสนามแม่เหล็กสม่ำเสมอ อัตราเร็ว (ขนาดความเร็ว) ของประจุจะเป็นอย่างไร?',
      choices: ['เร็วขึ้นเรื่อยๆ', 'ช้าลงจนหยุด', 'คงที่ เปลี่ยนแค่ทิศทาง!', 'วิ่งเป็นเส้นตรง'], correct: 2,
      explain: 'แรงแม่เหล็ก F = qvB ตั้งฉากกับความเร็ว v ตลอดเวลาจึงไม่ทำงาน (W = 0) อัตราเร็วจึงคงที่ แต่เส้นทางถูกดัดโค้งเป็นวงกลม!'
    },
    {
      ch: 'nuclear', title: 'ธาตุกัมมันตรังสีมีครึ่งชีวิต 2 วัน หากผ่านไป 4 วัน จะเหลือธาตุอยู่กี่เปอร์เซ็นต์?',
      choices: ['0% (สลายหมดพอดี)', '25%', '50%', '12.5%'], correct: 1,
      explain: 'ผ่านไป 2 วันแรกเหลือ 50% ผ่านไปอีก 2 วันจะเหลือครึ่งหนึ่งของ 50% นั่นคือ 25% (N = N₀/2²)'
    },
    {
      ch: 'wave', title: 'คลื่นน้ำเคลื่อนที่จากบริเวณน้ำลึกเข้าน้ำตื้น ปริมาณใดที่ "คงที่เสมอ"?',
      choices: ['อัตราเร็วคลื่น v', 'ความยาวคลื่น λ', 'ความถี่คลื่น f', 'ทิศทางคลื่น'], correct: 2,
      explain: 'ความถี่ f ถูกกำหนดโดยแหล่งกำเนิดเท่านั้น ไม่เปลี่ยนเมื่อคลื่นข้ามตัวกลาง ส่วน v และ λ จะลดลงเมื่อเข้าน้ำตื้น'
    },
    {
      ch: 'fluid', title: 'เรือเหล็กหนักเป็นแสนตันลอยน้ำได้อย่างไร ทั้งที่เหล็กมีความหนาแน่นมากกว่าน้ำเกือบ 8 เท่า?',
      choices: ['น้ำทะเลไม่มีแรงโน้มถ่วง', 'ตัวเรือกลวงทำให้ความหนาแน่นเฉลี่ยทั้งลำน้อยกว่าน้ำ', 'แรงตึงผิวพยุงไว้', 'เครื่องยนต์ดันเรือขึ้น'], correct: 1,
      explain: 'หลักอาร์คิมีดีส: โพรงอากาศในลำเรือทำให้ปริมาตรแทนที่น้ำสูงมาก จนความหนาแน่นเฉลี่ย ρเฉลี่ย = มวลรวม/ปริมาตรทั้งหมด < 1,000 kg/m³'
    }
  ];

  const pState = { idx: 0, picked: null };

  function renderParadox() {
    const px = PARADOXES[pState.idx];
    const el = document.getElementById('paradox-body');
    if (!el) return;
    el.innerHTML = `
      <div class="between">
        <span class="pill pill-purple">ปริศนาที่ ${pState.idx + 1} / ${PARADOXES.length}</span>
        <button class="btn btn-xs" onclick="GOK_GAMES.nextParadox()">ข้ามไปข้อถัดไป →</button>
      </div>
      <div class="font-bold text-lg mt-2">${px.title}</div>
      <div class="grid-2 mt-2">
        ${px.choices.map((c, i) => {
          let cls = 'btn';
          if (pState.picked !== null) {
            if (i === px.correct) cls += ' btn-success';
            else if (i === pState.picked) cls += ' btn-primary';
          }
          return `<button class="${cls}" ${pState.picked !== null ? 'disabled' : ''} onclick="GOK_GAMES.pickParadox(${i})">${c}</button>`;
        }).join('')}
      </div>
      ${pState.picked !== null ? `
        <div class="subcard mt-2" style="border-color:${pState.picked === px.correct ? 'var(--success)' : 'var(--warning)'};">
          <div class="font-bold" style="color:${pState.picked === px.correct ? 'var(--success)' : 'var(--warning)'};">
            ${pState.picked === px.correct ? '🎉 ทายถูกเป๊ะ! (+15 XP)' : '💡 เฉลยคำทำนาย:'}
          </div>
          <div class="text-sm mt-1">${px.explain}</div>
          <div class="row mt-2">
            <button class="btn btn-xs btn-success" onclick="openLab('${px.ch}')">🔬 ไปพิสูจน์ในห้องแล็บจริง!</button>
            <button class="btn btn-xs btn-primary" onclick="GOK_GAMES.nextParadox()">ปริศนาถัดไป →</button>
          </div>
        </div>` : ''}
    `;
  }

  function pickParadox(i) {
    pState.picked = i;
    const px = PARADOXES[pState.idx];
    if (i === px.correct) {
      SFX.win();
      if (typeof window.onMiniGameReward === 'function') window.onMiniGameReward(15, 'ทำนายฟิสิกส์ถูกต้อง!');
    } else {
      SFX.click();
    }
    renderParadox();
  }

  function nextParadox() {
    pState.idx = (pState.idx + 1) % PARADOXES.length;
    pState.picked = null;
    SFX.click();
    renderParadox();
  }

  // Bind cannon canvas pointer drag & buttons once DOM ready
  function initGames() {
    const c = document.getElementById('game-cannon-canvas');
    if (c) {
      const aimAt = e => {
        if (cannon.firing || cannon.gameOver) return;
        const rect = c.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * c.width;
        const my = ((e.clientY - rect.top) / rect.height) * c.height;
        const dx = Math.max(8, mx - 40), dy = Math.max(8, 315 - my);
        cannon.angle = Math.max(10, Math.min(80, Math.round(Math.atan2(dy, dx) * 180 / Math.PI)));
        cannon.speed = Math.max(5, Math.min(32, Math.round(Math.hypot(dx, dy) / 10)));
        syncCannonUI();
      };
      c.addEventListener('pointerdown', e => { cannon.drag = true; c.setPointerCapture(e.pointerId); aimAt(e); });
      c.addEventListener('pointermove', e => { if (cannon.drag) aimAt(e); });
      c.addEventListener('pointerup', () => { cannon.drag = false; });
      c.addEventListener('pointercancel', () => { cannon.drag = false; });
    }
    document.getElementById('gc-angle')?.addEventListener('input', e => { cannon.angle = +e.target.value; syncCannonUI(); });
    document.getElementById('gc-speed')?.addEventListener('input', e => { cannon.speed = +e.target.value; syncCannonUI(); });
    document.getElementById('btn-gc-fire')?.addEventListener('click', fireCannon);
    document.getElementById('btn-gc-reset')?.addEventListener('click', () => { SFX.click(); resetCannonGame(); });

    resetCannonGame();
    loadFormulaPuzzle(0);
    renderParadox();
  }

  return {
    initGames,
    stepCannon,
    drawCannon,
    pickTile,
    unpickTile,
    nextFormula: () => { SFX.click(); loadFormulaPuzzle(fGame.idx + 1); },
    pickParadox,
    nextParadox
  };
})();
