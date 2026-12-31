const { chapters, questions, theoryLessons, formulas } = window.PHYSICS_DATA;

const STORAGE_KEY = 'physiquest_save_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const saved = loadSavedState();

const state = {
  activeTab: 'map',
  theme: saved.theme || 'dark',
  xp: saved.xp ?? 35,
  level: saved.level ?? 1,
  streak: saved.streak ?? 4,
  hearts: saved.hearts ?? 3,
  maxHearts: 3,
  coins: saved.coins ?? 120,
  dailyDone: saved.dailyDone ?? 1,
  dailyTarget: 3,
  combo: 1,
  correctCount: saved.correctCount ?? 0,
  totalAnswered: saved.totalAnswered ?? 0,
  gradeFilter: 'all',
  currentQuestionIdx: 0,
  answeredCurrent: false,
  filteredQuestions: [...questions],
  activeTheoryId: 'motion',
  theoryDone: new Set(saved.theoryDone || []),
  theoryQuizAnswered: {},
  selectedFormulaId: 'suvat_v',
  solverTargetVar: 'v',
  formulaCatFilter: 'ทั้งหมด',
  favOnly: false,
  favFormulas: new Set(saved.favFormulas || ['suvat_v', 'newton_f', 'energy_k'])
};

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      xp: state.xp,
      level: state.level,
      streak: state.streak,
      hearts: state.hearts,
      coins: state.coins,
      dailyDone: state.dailyDone,
      correctCount: state.correctCount,
      totalAnswered: state.totalAnswered,
      theoryDone: [...state.theoryDone],
      favFormulas: [...state.favFormulas]
    }));
  } catch {
    // ignore storage errors
  }
}

const simParams = {
  angle: 45, speed: 20,
  force: 30, mass: 5, friction: 10,
  dropRatio: 0.4,
  freq: 2.0, amp: 42,
  volt: 20, r1: 4, r2: 6
};

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

function applyTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
  document.getElementById('btn-theme').textContent = state.theme === 'light' ? '🌙 โหมดมืด' : '☀️ โหมดสว่าง';
  if (state.activeTab === 'theory') drawSim();
}

function addXP(amount, reason) {
  state.xp += amount;
  state.coins += Math.round(amount * 0.6);
  if (state.xp >= 100) {
    state.level += Math.floor(state.xp / 100);
    state.xp = state.xp % 100;
    showToast(`🎉 เลเวลอัป! เป็น LV.${state.level} (+${amount} XP)`);
  } else {
    showToast(`+${amount} XP ${reason ? '· ' + reason : ''}`);
  }
  saveProgress();
  updateHUD();
}

function updateHUD() {
  document.getElementById('hud-level').textContent = state.level;
  document.getElementById('hud-xp-bar').style.width = `${state.xp}%`;
  document.getElementById('hud-xp-text').textContent = `${state.xp}/100`;
  document.getElementById('hud-streak').textContent = state.streak;
  document.getElementById('hud-coins').textContent = state.coins;
  document.getElementById('hud-hearts').textContent =
    '❤️'.repeat(Math.max(0, state.hearts)) + '🖤'.repeat(Math.max(0, state.maxHearts - state.hearts));
  document.getElementById('daily-progress-text').textContent =
    state.dailyDone >= state.dailyTarget
      ? `ภารกิจรายวันสำเร็จแล้ว (${state.dailyDone}/${state.dailyTarget}) 🎉`
      : `ทำแล้ว ${state.dailyDone} / ${state.dailyTarget} ข้อ · รับ +50 XP`;
  document.getElementById('btn-refill-hearts').classList.toggle('hidden', state.hearts > 0);
}

function switchTab(tab) {
  state.activeTab = tab;
  ['map', 'arena', 'theory', 'formulas'].forEach(t => {
    document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
    const btn = document.querySelector(`[data-tab="${t}"]`);
    btn.classList.toggle('btn-primary', t === tab);
  });
  if (tab === 'theory') requestAnimationFrame(drawSim);
}

function renderChapters() {
  const grid = document.getElementById('chapters-grid');
  const list = state.gradeFilter === 'all' ? chapters : chapters.filter(c => c.grade === state.gradeFilter);

  document.querySelectorAll('.grade-pill').forEach(p => {
    p.classList.toggle('btn-primary', p.dataset.grade === state.gradeFilter);
  });

  grid.innerHTML = list.map(c => `
    <div class="card space-y" style="${c.locked ? 'opacity:0.65;' : ''}">
      <div class="between">
        <div class="subcard" style="padding:8px 12px; font-size:20px;">${c.icon}</div>
        <div class="row">
          <span class="pill">${c.grade}</span>
          <span class="pill">${c.locked ? '🔒 ' : ''}${c.status}</span>
        </div>
      </div>
      <div>
        <div class="font-bold">${c.title}</div>
        <div class="text-xs muted">${c.lessons}</div>
      </div>
      <div>
        <div class="between text-xs muted"><span>ความคืบหน้า</span><span>${c.progress}%</span></div>
        <div class="xp-track w-full mt-2"><div class="xp-fill" style="width:${c.progress}%"></div></div>
      </div>
      <div class="row">
        ${c.locked
          ? `<button disabled class="btn btn-secondary w-full">กำลังพัฒนา (ม.6)</button>`
          : `<button onclick="startChapterQuiz('${c.topicKey}')" class="btn btn-primary" style="flex:1;">⚔️ ลุยโจทย์</button>
             <button onclick="openTheory('${c.theoryId}')" class="btn">📘 ทฤษฎี</button>`
        }
      </div>
    </div>
  `).join('');
}

function startChapterQuiz(topicKey) {
  document.getElementById('arena-topic-filter').value = topicKey;
  document.getElementById('arena-diff-filter').value = 'all';
  applyArenaFilters();
  switchTab('arena');
}

function openTheory(theoryId) {
  state.activeTheoryId = theoryId;
  renderTheory();
  switchTab('theory');
}

function applyArenaFilters() {
  const topic = document.getElementById('arena-topic-filter').value;
  const diff = document.getElementById('arena-diff-filter').value;
  state.filteredQuestions = questions.filter(q =>
    (topic === 'all' || q.topic === topic) &&
    (diff === 'all' || q.diff === diff)
  );
  if (state.filteredQuestions.length === 0) {
    state.filteredQuestions = [...questions];
    showToast('ไม่พบโจทย์ตามตัวกรองนี้ — แสดงโจทย์ทั้งหมดแทน');
  }
  state.currentQuestionIdx = 0;
  renderQuestion();
}

function renderDiagramSVG(type) {
  const css = getComputedStyle(document.body);
  const fg = css.getPropertyValue('--fg').trim();
  const muted = css.getPropertyValue('--muted').trim();
  const primary = css.getPropertyValue('--primary').trim();
  const accent = css.getPropertyValue('--accent').trim();
  const warn = css.getPropertyValue('--warning').trim();
  const success = css.getPropertyValue('--success').trim();

  if (type === 'motion') {
    return `<svg viewBox="0 0 380 105" style="width:100%;max-width:420px;height:auto;">
      <line x1="20" y1="78" x2="360" y2="78" stroke="${muted}" stroke-width="2" stroke-dasharray="5,4"/>
      <rect x="45" y="48" width="54" height="28" rx="6" fill="${primary}"/>
      <line x1="108" y1="62" x2="175" y2="62" stroke="${accent}" stroke-width="3"/>
      <text x="115" y="52" fill="${fg}" font-size="12" font-weight="700">a, u → v</text>
      <rect x="260" y="48" width="54" height="28" rx="6" fill="none" stroke="${success}" stroke-width="2" stroke-dasharray="4,3"/>
      <text x="155" y="98" fill="${muted}" font-size="12">ระยะทาง s (m)</text>
    </svg>`;
  }
  if (type === 'newton' || type === 'newton_friction') {
    const hasFric = type === 'newton_friction';
    return `<svg viewBox="0 0 380 110" style="width:100%;max-width:420px;height:auto;">
      <line x1="20" y1="85" x2="360" y2="85" stroke="${muted}" stroke-width="2"/>
      <rect x="148" y="38" width="76" height="46" rx="6" fill="none" stroke="${primary}" stroke-width="2.5"/>
      <text x="180" y="66" fill="${fg}" font-size="14" font-weight="700">m</text>
      <line x1="224" y1="61" x2="315" y2="61" stroke="${success}" stroke-width="3"/>
      <text x="240" y="51" fill="${success}" font-size="12" font-weight="700">F ดึง →</text>
      ${hasFric ? `<line x1="148" y1="74" x2="80" y2="74" stroke="${warn}" stroke-width="3"/><text x="72" y="64" fill="${warn}" font-size="12" font-weight="700">← f เสียดทาน</text>`
        : `<text x="64" y="74" fill="${muted}" font-size="12">พื้นลื่น (f = 0)</text>`}
    </svg>`;
  }
  if (type === 'energy') {
    return `<svg viewBox="0 0 380 115" style="width:100%;max-width:420px;height:auto;">
      <line x1="30" y1="100" x2="350" y2="100" stroke="${fg}" stroke-width="2"/>
      <circle cx="110" cy="28" r="11" fill="${primary}"/>
      <line x1="110" y1="42" x2="110" y2="84" stroke="${accent}" stroke-width="2" stroke-dasharray="4,3"/>
      <circle cx="110" cy="89" r="11" fill="none" stroke="${success}" stroke-width="2.5"/>
      <text x="140" y="32" fill="${fg}" font-size="12" font-weight="600">Eₚ = mgh (จุดสูงสุด)</text>
      <text x="140" y="93" fill="${fg}" font-size="12" font-weight="600">Eₖ = ½mv² (ล่างสุด)</text>
    </svg>`;
  }
  if (type === 'projectile') {
    return `<svg viewBox="0 0 380 115" style="width:100%;max-width:420px;height:auto;">
      <line x1="25" y1="98" x2="355" y2="98" stroke="${muted}" stroke-width="2"/>
      <path d="M 45 98 Q 190 -5 335 98" fill="none" stroke="${primary}" stroke-width="3" stroke-dasharray="6,4"/>
      <circle cx="190" cy="46" r="6" fill="${warn}"/>
      <text x="198" y="74" fill="${warn}" font-size="12" font-weight="700">H = ?</text>
      <text x="64" y="55" fill="${accent}" font-size="12" font-weight="700">u, θ = 30°</text>
    </svg>`;
  }
  if (type === 'wave') {
    return `<svg viewBox="0 0 380 105" style="width:100%;max-width:420px;height:auto;">
      <line x1="20" y1="52" x2="360" y2="52" stroke="${muted}" stroke-width="1.5" stroke-dasharray="4,4"/>
      <path d="M 20 52 Q 50 14 80 52 T 140 52 T 200 52 T 260 52 T 320 52 T 360 52" fill="none" stroke="${primary}" stroke-width="3"/>
      <text x="98" y="18" fill="${warn}" font-size="12" font-weight="700">λ (m) · v = fλ</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 380 110" style="width:100%;max-width:420px;height:auto;">
    <rect x="65" y="25" width="250" height="62" rx="6" fill="none" stroke="${fg}" stroke-width="2"/>
    <text x="148" y="20" fill="${primary}" font-size="12" font-weight="700">R₁</text>
    <text x="215" y="20" fill="${warn}" font-size="12" font-weight="700">R₂</text>
    <text x="172" y="102" fill="${success}" font-size="12" font-weight="700">V = I·R</text>
  </svg>`;
}

function renderQuestion() {
  const q = state.filteredQuestions[state.currentQuestionIdx];
  state.answeredCurrent = false;

  document.getElementById('q-topic-badge').textContent = q.topic;
  document.getElementById('q-diff-badge').textContent = `ระดับ${q.diff}`;
  document.getElementById('q-xp-badge').textContent = `+${q.xp} XP`;
  document.getElementById('q-index').textContent = `ข้อที่ ${state.currentQuestionIdx + 1} / ${state.filteredQuestions.length}`;
  document.getElementById('q-text').textContent = q.text;
  document.getElementById('q-given').textContent = q.given;
  document.getElementById('q-diagram').innerHTML = renderDiagramSVG(q.diagram);

  document.getElementById('q-hint-box').classList.add('hidden');
  document.getElementById('q-hint-text').textContent = q.hint;
  document.getElementById('q-feedback').classList.add('hidden');

  document.getElementById('sf-expr').textContent = q.formula;
  document.getElementById('sf-note').textContent = q.formulaNote;
  document.getElementById('sf-vars').innerHTML = q.vars.map(v => `<div>• ${v}</div>`).join('');

  const labels = ['ก', 'ข', 'ค', 'ง'];
  const choicesEl = document.getElementById('q-choices');
  choicesEl.innerHTML = q.choices.map((ch, idx) => `
    <button data-choice="${idx}" class="choice-btn">
      <span class="choice-badge">${labels[idx]}</span>
      <span>${ch}</span>
    </button>
  `).join('');

  choicesEl.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => selectAnswer(parseInt(btn.dataset.choice, 10)));
  });

  document.getElementById('arena-combo').textContent = `x${state.combo}`;
  document.getElementById('arena-score-badge').textContent = `ถูก ${state.correctCount} / ${state.totalAnswered}`;
}

function selectAnswer(idx) {
  if (state.answeredCurrent) return;
  state.answeredCurrent = true;
  const q = state.filteredQuestions[state.currentQuestionIdx];
  const isRight = idx === q.correct;
  state.totalAnswered++;

  document.querySelectorAll('.choice-btn').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correct) btn.style.borderColor = 'var(--success)';
    else if (i === idx && !isRight) btn.style.borderColor = 'var(--error)';
  });

  const fb = document.getElementById('q-feedback');
  const title = document.getElementById('q-feedback-title');
  fb.classList.remove('hidden');

  if (isRight) {
    state.correctCount++;
    const earned = q.xp * Math.min(state.combo, 4);
    state.combo = Math.min(4, state.combo + 1);
    state.dailyDone = Math.min(state.dailyTarget, state.dailyDone + 1);
    fb.style.borderColor = 'var(--success)';
    title.style.color = 'var(--success)';
    title.textContent = `🎉 ถูกต้อง! รับ +${earned} XP`;
    addXP(earned, 'ตอบถูก');
  } else {
    state.combo = 1;
    state.hearts = Math.max(0, state.hearts - 1);
    fb.style.borderColor = 'var(--error)';
    title.style.color = 'var(--error)';
    title.textContent = `😅 ยังไม่ถูก — คำตอบที่ถูกคือ ${q.choices[q.correct]}`;
    saveProgress();
    updateHUD();
  }

  document.getElementById('q-solution').innerHTML =
    `<div class="font-bold mt-2">เฉลยละเอียด:</div>` + q.solution.map(s => `<div>${s}</div>`).join('');
  document.getElementById('arena-combo').textContent = `x${state.combo}`;
  document.getElementById('arena-score-badge').textContent = `ถูก ${state.correctCount} / ${state.totalAnswered}`;
}

function renderTheory() {
  const tabsEl = document.getElementById('theory-tabs');
  tabsEl.innerHTML = theoryLessons.map(l => {
    const active = l.id === state.activeTheoryId;
    const done = state.theoryDone.has(l.id);
    return `<button onclick="openTheory('${l.id}')" class="btn ${active ? 'btn-primary' : ''}">
      ${l.icon} ${l.title} ${done ? '✅' : ''}
    </button>`;
  }).join('');

  document.getElementById('theory-done-badge').textContent = `อ่านเข้าใจแล้ว ${state.theoryDone.size} / ${theoryLessons.length} บท`;
  const lesson = theoryLessons.find(l => l.id === state.activeTheoryId);

  document.getElementById('theory-article').innerHTML = `
    <div class="between">
      <div class="row">
        <span style="font-size:24px;">${lesson.icon}</span>
        <div>
          <span class="pill">${lesson.grade}</span>
          <div class="font-bold text-lg mt-2">${lesson.title}</div>
        </div>
      </div>
      <button onclick="switchTab('formulas')" class="btn">🧮 ดูสูตรบทนี้</button>
    </div>
    <p>${lesson.summary}</p>
    <div class="space-y">
      ${lesson.keyPoints.map(kp => `
        <div class="subcard">
          <div class="font-bold" style="color:var(--primary);">${kp.label}</div>
          <div class="text-sm">${kp.text}</div>
        </div>
      `).join('')}
    </div>
    <div class="subcard" style="border-color:var(--warning);">
      <strong style="color:var(--warning);">⚠️ จุดที่คนมักพลาด:</strong> ${lesson.pitfall}
    </div>
  `;

  const mq = lesson.miniQuiz;
  document.getElementById('tq-status').textContent = state.theoryDone.has(lesson.id) ? 'ผ่านแล้ว ✅' : '+20 XP';
  document.getElementById('tq-question').textContent = mq.q;
  const tqChoices = document.getElementById('tq-choices');
  const tqFb = document.getElementById('tq-feedback');
  tqFb.classList.add('hidden');

  tqChoices.innerHTML = mq.choices.map((c, idx) =>
    `<button data-tq="${idx}" class="choice-btn">${c}</button>`
  ).join('');

  tqChoices.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const pick = parseInt(btn.dataset.tq, 10);
      const right = pick === mq.correct;
      tqFb.classList.remove('hidden');
      tqFb.style.borderColor = right ? 'var(--success)' : 'var(--warning)';
      tqFb.innerHTML = `<strong>${right ? '✅ เข้าใจถูกต้อง!' : '💡 ลองดูอีกครั้ง:'}</strong> ${mq.explain}`;
      if (right && !state.theoryDone.has(lesson.id)) {
        state.theoryDone.add(lesson.id);
        addXP(20, 'เช็กความเข้าใจผ่าน!');
        renderTheory();
      }
    });
  });

  renderSimControls(lesson.sim);
  drawSim();
}

function renderSimControls(sim) {
  document.getElementById('sim-title').textContent = `🔬 ${sim.title}`;
  document.getElementById('sim-desc').textContent = sim.desc;
  const ctrl = document.getElementById('sim-controls');

  if (sim.type === 'projectile') {
    ctrl.innerHTML = `
      <label class="space-y">
        <div class="between text-xs"><span>มุมยิง (θ)</span><strong id="lbl-angle">${simParams.angle}°</strong></div>
        <input type="range" min="15" max="80" value="${simParams.angle}" oninput="simParams.angle=+this.value; document.getElementById('lbl-angle').textContent=this.value+'°'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>ความเร็วต้น (u)</span><strong id="lbl-speed">${simParams.speed} m/s</strong></div>
        <input type="range" min="10" max="32" value="${simParams.speed}" oninput="simParams.speed=+this.value; document.getElementById('lbl-speed').textContent=this.value+' m/s'; drawSim();" />
      </label>`;
  } else if (sim.type === 'newton') {
    ctrl.innerHTML = `
      <label class="space-y">
        <div class="between text-xs"><span>แรงดึง (F)</span><strong id="lbl-force">${simParams.force} N</strong></div>
        <input type="range" min="0" max="60" value="${simParams.force}" oninput="simParams.force=+this.value; document.getElementById('lbl-force').textContent=this.value+' N'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>แรงเสียดทาน (f)</span><strong id="lbl-fric">${simParams.friction} N</strong></div>
        <input type="range" min="0" max="30" value="${simParams.friction}" oninput="simParams.friction=+this.value; document.getElementById('lbl-fric').textContent=this.value+' N'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>มวล (m)</span><strong id="lbl-mass">${simParams.mass} kg</strong></div>
        <input type="range" min="1" max="15" value="${simParams.mass}" oninput="simParams.mass=+this.value; document.getElementById('lbl-mass').textContent=this.value+' kg'; drawSim();" />
      </label>`;
  } else if (sim.type === 'energy') {
    ctrl.innerHTML = `
      <label class="space-y">
        <div class="between text-xs"><span>ระยะที่ตกลงมา</span><strong id="lbl-drop">${Math.round(simParams.dropRatio * 100)}%</strong></div>
        <input type="range" min="0" max="100" value="${Math.round(simParams.dropRatio * 100)}" oninput="simParams.dropRatio=this.value/100; document.getElementById('lbl-drop').textContent=this.value+'%'; drawSim();" />
      </label>`;
  } else if (sim.type === 'wave') {
    ctrl.innerHTML = `
      <label class="space-y">
        <div class="between text-xs"><span>ความถี่ (f)</span><strong id="lbl-freq">${simParams.freq.toFixed(1)} Hz</strong></div>
        <input type="range" min="1" max="5" step="0.2" value="${simParams.freq}" oninput="simParams.freq=+this.value; document.getElementById('lbl-freq').textContent=(+this.value).toFixed(1)+' Hz'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>แอมพลิจูด (A)</span><strong id="lbl-amp">${simParams.amp} px</strong></div>
        <input type="range" min="15" max="70" value="${simParams.amp}" oninput="simParams.amp=+this.value; document.getElementById('lbl-amp').textContent=this.value+' px'; drawSim();" />
      </label>`;
  } else {
    ctrl.innerHTML = `
      <label class="space-y">
        <div class="between text-xs"><span>แรงดัน (V)</span><strong id="lbl-volt">${simParams.volt} V</strong></div>
        <input type="range" min="2" max="48" value="${simParams.volt}" oninput="simParams.volt=+this.value; document.getElementById('lbl-volt').textContent=this.value+' V'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>R₁</span><strong id="lbl-r1">${simParams.r1} Ω</strong></div>
        <input type="range" min="1" max="20" value="${simParams.r1}" oninput="simParams.r1=+this.value; document.getElementById('lbl-r1').textContent=this.value+' Ω'; drawSim();" />
      </label>
      <label class="space-y">
        <div class="between text-xs"><span>R₂</span><strong id="lbl-r2">${simParams.r2} Ω</strong></div>
        <input type="range" min="1" max="20" value="${simParams.r2}" oninput="simParams.r2=+this.value; document.getElementById('lbl-r2').textContent=this.value+' Ω'; drawSim();" />
      </label>`;
  }
}

function drawSim() {
  const canvas = document.getElementById('sim-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const css = getComputedStyle(document.body);
  const bg = css.getPropertyValue('--bg').trim();
  const fg = css.getPropertyValue('--fg').trim();
  const muted = css.getPropertyValue('--muted').trim();
  const primary = css.getPropertyValue('--primary').trim();
  const success = css.getPropertyValue('--success').trim();
  const warn = css.getPropertyValue('--warning').trim();

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const lesson = theoryLessons.find(l => l.id === state.activeTheoryId);
  const ro = document.getElementById('sim-readout');

  if (lesson.sim.type === 'projectile') {
    const rad = simParams.angle * Math.PI / 180;
    const u = simParams.speed, g = 10;
    const maxH = (u * u * Math.sin(rad) ** 2) / (2 * g);
    const range = (u * u * Math.sin(2 * rad)) / g;
    const tTotal = (2 * u * Math.sin(rad)) / g;
    const padX = 28, padY = 28;
    const scale = Math.min((W - padX * 2) / 105, (H - padY * 2) / 55);

    ctx.strokeStyle = muted; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padX, H - padY); ctx.lineTo(W - 16, H - padY); ctx.stroke();

    ctx.strokeStyle = primary; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = (tTotal * i) / 60;
      const x = padX + (u * Math.cos(rad) * t) * scale;
      const y = (H - padY) - (u * Math.sin(rad) * t - 0.5 * g * t * t) * scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ro.innerHTML = `
      <div class="subcard"><div class="text-xs muted">สูงที่สุด (H)</div><div class="font-bold">${maxH.toFixed(2)} m</div></div>
      <div class="subcard"><div class="text-xs muted">ไกลที่สุด (R)</div><div class="font-bold">${range.toFixed(2)} m</div></div>`;
  } else if (lesson.sim.type === 'newton') {
    const netF = Math.max(0, simParams.force - simParams.friction);
    const acc = netF / simParams.mass;
    ctx.strokeStyle = muted; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 155); ctx.lineTo(W - 20, 155); ctx.stroke();
    ctx.strokeStyle = primary; ctx.lineWidth = 2.5;
    ctx.strokeRect(155, 92, 88, 62);
    ctx.fillStyle = fg; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${simParams.mass} kg`, 199, 128);
    ctx.textAlign = 'left';
    ctx.fillText(`ΣF = ${netF} N · a = ${acc.toFixed(2)} m/s²`, 24, 34);

    ro.innerHTML = `
      <div class="subcard"><div class="text-xs muted">แรงลัพธ์ (ΣF)</div><div class="font-bold">${netF.toFixed(1)} N</div></div>
      <div class="subcard"><div class="text-xs muted">ความเร่ง (a)</div><div class="font-bold">${acc.toFixed(2)} m/s²</div></div>`;
  } else if (lesson.sim.type === 'energy') {
    const totalE = 200;
    const ek = totalE * simParams.dropRatio;
    const ep = totalE - ek;
    ctx.strokeStyle = muted; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 200); ctx.lineTo(W - 20, 200); ctx.stroke();
    ctx.fillStyle = primary;
    ctx.beginPath(); ctx.arc(110, 42 + simParams.dropRatio * 145, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = primary; ctx.fillRect(230, 185 - (ep / totalE) * 120, 48, (ep / totalE) * 120);
    ctx.fillStyle = success; ctx.fillRect(300, 185 - (ek / totalE) * 120, 48, (ek / totalE) * 120);
    ctx.fillStyle = fg; ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Eₚ', 248, 202); ctx.fillText('Eₖ', 318, 202);

    ro.innerHTML = `
      <div class="subcard"><div class="text-xs muted">พลังงานศักย์ Eₚ</div><div class="font-bold">${ep.toFixed(0)} J</div></div>
      <div class="subcard"><div class="text-xs muted">พลังงานจลน์ Eₖ</div><div class="font-bold">${ek.toFixed(0)} J</div></div>`;
  } else if (lesson.sim.type === 'wave') {
    const vWave = 10;
    const lam = vWave / simParams.freq;
    ctx.strokeStyle = primary; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 20; x <= W - 20; x += 2) {
      const phase = ((x - 20) / (W - 40)) * simParams.freq * Math.PI * 2;
      const y = H / 2 - Math.sin(phase) * simParams.amp;
      if (x === 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ro.innerHTML = `
      <div class="subcard"><div class="text-xs muted">อัตราเร็วคลื่น</div><div class="font-bold">${vWave.toFixed(1)} m/s</div></div>
      <div class="subcard"><div class="text-xs muted">ความยาวคลื่น (λ)</div><div class="font-bold">${lam.toFixed(2)} m</div></div>`;
  } else {
    const rTot = simParams.r1 + simParams.r2;
    const curr = simParams.volt / rTot;
    const power = simParams.volt * curr;
    ctx.strokeStyle = fg; ctx.lineWidth = 2.5;
    ctx.strokeRect(58, 52, W - 116, 132);
    ctx.fillStyle = bg; ctx.strokeStyle = primary;
    ctx.fillRect(112, 38, 82, 28); ctx.strokeRect(112, 38, 82, 28);
    ctx.strokeStyle = warn;
    ctx.fillRect(226, 38, 82, 28); ctx.strokeRect(226, 38, 82, 28);
    ctx.fillStyle = fg; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`R₁=${simParams.r1}Ω`, 153, 56);
    ctx.fillText(`R₂=${simParams.r2}Ω`, 267, 56);
    ctx.fillText(`I = ${curr.toFixed(2)} A`, W / 2, 122);
    ctx.textAlign = 'left';

    ro.innerHTML = `
      <div class="subcard"><div class="text-xs muted">Rรวม / กระแส I</div><div class="font-bold">${rTot} Ω · ${curr.toFixed(2)} A</div></div>
      <div class="subcard"><div class="text-xs muted">กำลังไฟฟ้า P</div><div class="font-bold">${power.toFixed(1)} W</div></div>`;
  }
}

function renderFormulaCatalog() {
  const cats = ['ทั้งหมด', 'การเคลื่อนที่', 'กฎของนิวตัน', 'พลังงาน', 'คลื่น', 'ไฟฟ้า'];
  document.getElementById('formula-cat-pills').innerHTML = cats.map(cat =>
    `<button onclick="state.formulaCatFilter='${cat}'; renderFormulaCatalog();" class="btn ${cat === state.formulaCatFilter ? 'btn-primary' : ''}">${cat}</button>`
  ).join('');

  const q = document.getElementById('formula-search').value.trim().toLowerCase();
  const filtered = formulas.filter(f => {
    if (state.favOnly && !state.favFormulas.has(f.id)) return false;
    if (state.formulaCatFilter !== 'ทั้งหมด' && f.cat !== state.formulaCatFilter) return false;
    if (!q) return true;
    return (f.name + f.eq + f.cat + f.desc).toLowerCase().includes(q);
  });

  const listEl = document.getElementById('formula-list');
  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="text-xs muted">ไม่พบสูตรที่ตรงกับคำค้นหา</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(f => {
    const active = f.id === state.selectedFormulaId;
    const fav = state.favFormulas.has(f.id);
    return `
      <button onclick="selectFormula('${f.id}')" class="subcard w-full" style="text-align:left;cursor:pointer;${active ? 'border-color:var(--primary);' : ''}">
        <div class="between text-xs muted"><span>${f.cat}</span><span>${fav ? '⭐' : ''}</span></div>
        <div class="between mt-2"><span class="font-bold">${f.name}</span><span class="formula-box">${f.eq}</span></div>
      </button>`;
  }).join('');
}

function selectFormula(id) {
  state.selectedFormulaId = id;
  const f = formulas.find(x => x.id === id);
  state.solverTargetVar = f.vars[0].sym;
  renderFormulaCatalog();
  renderSolver();
}

function renderSolver() {
  const f = formulas.find(x => x.id === state.selectedFormulaId);
  document.getElementById('solver-cat').textContent = f.cat;
  document.getElementById('solver-title').textContent = f.name;
  document.getElementById('solver-main-eq').textContent = f.eq;
  document.getElementById('solver-desc').textContent = f.desc;
  document.getElementById('solver-fav-btn').textContent = state.favFormulas.has(f.id) ? '⭐ บันทึกแล้ว' : '☆ บันทึกสูตรโปรด';

  document.getElementById('solver-target-btns').innerHTML = f.vars.map(v =>
    `<button onclick="state.solverTargetVar='${v.sym}'; renderSolver();" class="btn ${v.sym === state.solverTargetVar ? 'btn-primary' : ''}">หา ${v.sym}</button>`
  ).join('');

  const inputsEl = document.getElementById('solver-inputs');
  inputsEl.innerHTML = f.vars.filter(v => v.sym !== state.solverTargetVar).map(v => `
    <label class="space-y">
      <span class="text-xs muted">${v.sym} — ${v.label} (${v.unit})</span>
      <input type="number" step="any" data-var="${v.sym}" value="${v.ex}" class="input solver-input" />
    </label>
  `).join('');

  inputsEl.querySelectorAll('.solver-input').forEach(inp => inp.addEventListener('input', solveFormula));
  solveFormula();
}

function solveFormula() {
  const f = formulas.find(x => x.id === state.selectedFormulaId);
  const vals = {};
  let valid = true;
  document.querySelectorAll('.solver-input').forEach(inp => {
    const num = parseFloat(inp.value);
    if (isNaN(num)) valid = false;
    vals[inp.dataset.var] = num;
  });
  const stepsEl = document.getElementById('solver-steps');
  if (!valid) { stepsEl.innerHTML = `<div style="color:var(--warning);">กรุณากรอกตัวเลขให้ครบทุกช่อง</div>`; return; }
  const res = f.solve(state.solverTargetVar, vals);
  if (!res || res.err) { stepsEl.innerHTML = `<div style="color:var(--error);">⚠️ ${res ? res.err : 'คำนวณไม่ได้'}</div>`; return; }
  const formatted = Number.isInteger(res.ans) ? res.ans : parseFloat(res.ans.toFixed(4));
  stepsEl.innerHTML = `
    <div>1. ย้ายข้างสูตรเพื่อหา <strong>${state.solverTargetVar}</strong>: <span class="formula-box">${res.eq}</span></div>
    <div>2. แทนค่า: <code>${res.sub}</code></div>
    <div class="font-bold mt-2" style="color:var(--success);">คำตอบ: ${state.solverTargetVar} = ${formatted} ${res.unit}</div>
  `;
}

function updateConverter() {
  const type = document.getElementById('conv-type').value;
  const val = parseFloat(document.getElementById('conv-val').value);
  const out = document.getElementById('conv-out');
  if (isNaN(val)) { out.textContent = '-'; return; }
  if (type === 'kmh_ms') out.textContent = `${(val / 3.6).toFixed(3).replace(/\.?0+$/, '')} m/s`;
  else if (type === 'ms_kmh') out.textContent = `${(val * 3.6).toFixed(3).replace(/\.?0+$/, '')} km/h`;
  else if (type === 'cm_m') out.textContent = `${val / 100} m`;
  else if (type === 'g_kg') out.textContent = `${val / 1000} kg`;
  else if (type === 'ev_j') out.textContent = `${(val * 1.6e-19).toExponential(2)} J`;
}

// Event wiring
document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
document.querySelectorAll('.grade-pill').forEach(p => p.addEventListener('click', () => { state.gradeFilter = p.dataset.grade; renderChapters(); }));
document.getElementById('btn-theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveProgress();
  applyTheme();
});
document.getElementById('btn-quick-play').addEventListener('click', () => { applyArenaFilters(); switchTab('arena'); });
document.getElementById('arena-topic-filter').addEventListener('change', applyArenaFilters);
document.getElementById('arena-diff-filter').addEventListener('change', applyArenaFilters);
document.getElementById('btn-hint').addEventListener('click', () => document.getElementById('q-hint-box').classList.toggle('hidden'));
document.getElementById('btn-read-related').addEventListener('click', () => openTheory(state.filteredQuestions[state.currentQuestionIdx].theoryId));
document.getElementById('btn-next-q').addEventListener('click', () => {
  state.currentQuestionIdx = (state.currentQuestionIdx + 1) % state.filteredQuestions.length;
  renderQuestion();
});
document.getElementById('btn-refill-hearts').addEventListener('click', () => {
  state.hearts = state.maxHearts;
  saveProgress();
  updateHUD();
  showToast('ฟื้นฟูหัวใจเต็มแล้ว ❤️❤️❤️');
});
document.getElementById('formula-search').addEventListener('input', renderFormulaCatalog);
document.getElementById('btn-fav-toggle').addEventListener('click', () => { state.favOnly = !state.favOnly; renderFormulaCatalog(); });
document.getElementById('solver-fav-btn').addEventListener('click', () => {
  const id = state.selectedFormulaId;
  if (state.favFormulas.has(id)) state.favFormulas.delete(id); else state.favFormulas.add(id);
  saveProgress();
  renderFormulaCatalog();
  renderSolver();
});
document.getElementById('btn-solve').addEventListener('click', solveFormula);
document.getElementById('conv-type').addEventListener('change', updateConverter);
document.getElementById('conv-val').addEventListener('input', updateConverter);

// Init
applyTheme();
updateHUD();
switchTab('map');
renderChapters();
renderQuestion();
renderTheory();
renderFormulaCatalog();
renderSolver();
updateConverter();
