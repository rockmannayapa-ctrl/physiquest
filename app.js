const { chapters, questions, theoryLessons, formulas, badges } = window.PHYSICS_DATA;
const { renderHero, renderSim, renderProblem } = window.PixelSim;
const SFX = window.SFX;

const STORAGE_KEY_V2 = 'physiquest_save_v2';
const STORAGE_KEY_V1 = 'physiquest_save_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V2) || localStorage.getItem(STORAGE_KEY_V1);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const saved = loadSavedState();

const state = {
  activeTab: 'map',
  theme: saved.theme || 'dark',
  soundOn: saved.soundOn !== false,
  xp: saved.xp ?? 35,
  level: saved.level ?? 1,
  streak: saved.streak ?? 4,
  hearts: saved.hearts ?? 3,
  maxHearts: 3,
  coins: saved.coins ?? 120,
  dailyDone: saved.dailyDone ?? 0,
  dailyTarget: 3,
  combo: 1,
  maxCombo: saved.maxCombo ?? 1,
  correctCount: saved.correctCount ?? 0,
  totalAnswered: saved.totalAnswered ?? 0,
  solvedIds: new Set(saved.solvedIds || []),
  unlockedBadges: new Set(saved.unlockedBadges || []),
  gradeFilter: 'all',
  currentQuestionIdx: 0,
  answeredCurrent: false,
  filteredQuestions: [...questions],
  activeTheoryId: 'kinematics',
  theoryDone: new Set(saved.theoryDone || []),
  selectedFormulaId: 'suvat_v',
  solverTargetVar: 'v',
  formulaCatFilter: 'ทั้งหมด',
  favOnly: false,
  favFormulas: new Set(saved.favFormulas || ['suvat_v', 'newton_f', 'energy_k', 'ohm_v', 'atom_e'])
};

SFX.setEnabled(state.soundOn);

const simParams = {
  playing: true,
  u: 4, a: 2.5, manualT: 2.5,
  force: 32, mass: 5, friction: 10,
  angle: 45, speed: 22,
  dropRatio: 0.4,
  length: 1.5,
  freq: 2.5, amp: 46,
  volt: 20, r1: 4, r2: 6, mode: 'series',
  n1: 3, n2: 2
};

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify({
      theme: state.theme,
      soundOn: state.soundOn,
      xp: state.xp,
      level: state.level,
      streak: state.streak,
      hearts: state.hearts,
      coins: state.coins,
      dailyDone: state.dailyDone,
      maxCombo: state.maxCombo,
      correctCount: state.correctCount,
      totalAnswered: state.totalAnswered,
      solvedIds: [...state.solvedIds],
      unlockedBadges: [...state.unlockedBadges],
      theoryDone: [...state.theoryDone],
      favFormulas: [...state.favFormulas]
    }));
  } catch {
    // ignore quota errors
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2500);
}

function checkBadges() {
  const newly = [];
  const rules = [
    ['first_win', state.correctCount >= 1],
    ['sharp_5', state.correctCount >= 5],
    ['combo_4', state.maxCombo >= 4],
    ['scholar_5', state.theoryDone.size >= 5],
    ['lv5', state.level >= 5],
    ['master_15', state.correctCount >= 15]
  ];
  rules.forEach(([id, ok]) => {
    if (ok && !state.unlockedBadges.has(id)) {
      state.unlockedBadges.add(id);
      const b = badges.find(x => x.id === id);
      if (b) newly.push(b);
    }
  });
  if (newly.length > 0) {
    SFX.levelUp();
    showToast(`🏅 ปลดล็อกเหรียญตรา: ${newly[0].icon} ${newly[0].title}!`);
    renderBadges();
  }
}

function addXP(amount, reason) {
  state.xp += amount;
  state.coins += Math.round(amount * 0.6);
  if (state.xp >= 100) {
    state.level += Math.floor(state.xp / 100);
    state.xp = state.xp % 100;
    SFX.levelUp();
    showToast(`🎉 เลเวลอัป! เป็น LV.${state.level} (+${amount} XP)`);
  } else {
    showToast(`+${amount} XP ${reason ? '· ' + reason : ''}`);
  }
  checkBadges();
  saveProgress();
  updateHUD();
}

function applyTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
  const themeBtn = document.getElementById('btn-theme');
  if (themeBtn) themeBtn.textContent = state.theme === 'light' ? '🌙 มืด' : '☀️ สว่าง';
  const soundBtn = document.getElementById('btn-sound');
  if (soundBtn) soundBtn.textContent = state.soundOn ? '🔊 เสียง' : '🔇 ปิด';
  if (state.activeTab === 'arena') renderCurrentDiagram();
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
      ? `ภารกิจรายวันสำเร็จ (${state.dailyDone}/${state.dailyTarget}) 🎉`
      : `ทำแล้ว ${state.dailyDone} / ${state.dailyTarget} ข้อ · +50 XP`;
  document.getElementById('btn-refill-hearts').classList.toggle('hidden', state.hearts > 0);

  const solvedCount = state.solvedIds.size;
  const statsEl = document.getElementById('map-summary-stats');
  if (statsEl) {
    statsEl.textContent = `พิชิตโจทย์ ${solvedCount}/${questions.length} ข้อ · อ่านเข้าใจ ${state.theoryDone.size}/${theoryLessons.length} บท · เหรียญตรา ${state.unlockedBadges.size}/${badges.length}`;
  }
}

function switchTab(tab) {
  state.activeTab = tab;
  ['map', 'arena', 'theory', 'formulas'].forEach(t => {
    document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
    document.querySelectorAll(`[data-tab="${t}"]`).forEach(btn => {
      if (btn.classList.contains('mobile-nav-btn')) {
        btn.classList.toggle('active', t === tab);
      } else {
        btn.classList.toggle('btn-primary', t === tab);
      }
    });
  });
  if (tab === 'map') renderChapters();
  if (tab === 'arena') renderCurrentDiagram();
}

// ===== CHAPTERS & BADGES =====
function getChapterStats(ch) {
  const qs = questions.filter(q => q.topic === ch.topicKey);
  const doneQ = qs.filter(q => state.solvedIds.has(q.id)).length;
  const tDone = state.theoryDone.has(ch.theoryId) ? 1 : 0;
  const total = qs.length + 1;
  const pct = Math.round(((doneQ + tDone) / total) * 100);
  const stars = pct >= 100 ? 3 : pct >= 50 ? 2 : pct > 0 ? 1 : 0;
  return { totalQ: qs.length, doneQ, pct, stars };
}

function renderChapters() {
  const grid = document.getElementById('chapters-grid');
  const list = state.gradeFilter === 'all' ? chapters : chapters.filter(c => c.grade === state.gradeFilter);

  document.querySelectorAll('.grade-pill').forEach(p => {
    p.classList.toggle('btn-primary', p.dataset.grade === state.gradeFilter);
  });

  grid.innerHTML = list.map(c => {
    const st = getChapterStats(c);
    const starStr = '★'.repeat(st.stars) + '☆'.repeat(3 - st.stars);
    const gradePill = c.grade === 'ม.4' ? 'pill-primary' : c.grade === 'ม.5' ? 'pill-purple' : 'pill-warning';
    return `
      <div class="chapter-card">
        <div class="space-y">
          <div class="between">
            <div class="chapter-icon">${c.icon}</div>
            <div class="row">
              <span class="pill ${gradePill}">${c.grade}</span>
              <span class="stars" title="ความเชี่ยวชาญ">${starStr}</span>
            </div>
          </div>
          <div>
            <div class="font-bold">${c.title}</div>
            <div class="text-xs muted mt-1">${c.desc}</div>
          </div>
          <div>
            <div class="between text-xs muted tabular">
              <span>โจทย์ ${st.doneQ}/${st.totalQ}</span>
              <span>${st.pct}%</span>
            </div>
            <div class="xp-track wide mt-1"><div class="xp-fill ${st.pct >= 100 ? 'success' : ''}" style="width:${st.pct}%"></div></div>
          </div>
        </div>
        <div class="row mt-1">
          <button onclick="startChapterQuiz('${c.topicKey}')" class="btn btn-primary btn-sm" style="flex:1;">⚔️ ลุยโจทย์</button>
          <button onclick="openTheory('${c.theoryId}')" class="btn btn-sm">📘 ทฤษฎี</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderBadges() {
  const el = document.getElementById('badges-grid');
  if (!el) return;
  el.innerHTML = badges.map(b => {
    const ok = state.unlockedBadges.has(b.id);
    return `
      <div class="badge-card ${ok ? 'unlocked' : ''}">
        <span style="font-size:24px;">${b.icon}</span>
        <div>
          <div class="font-bold text-xs">${b.title}</div>
          <div class="text-xs muted">${b.desc}</div>
        </div>
      </div>
    `;
  }).join('');
}

function startChapterQuiz(topicKey) {
  SFX.click();
  document.getElementById('arena-topic-filter').value = topicKey;
  document.getElementById('arena-diff-filter').value = 'all';
  applyArenaFilters();
  switchTab('arena');
}

function openTheory(theoryId) {
  SFX.click();
  state.activeTheoryId = theoryId;
  renderTheory();
  switchTab('theory');
}

// ===== PROBLEM ARENA =====
function populateArenaTopics() {
  const sel = document.getElementById('arena-topic-filter');
  const uniqueTopics = [...new Set(questions.map(q => q.topic))];
  sel.innerHTML = `<option value="all">รวมทุกบท (${questions.length} ข้อ)</option>` +
    uniqueTopics.map(t => `<option value="${t}">${t} (${questions.filter(q => q.topic === t).length})</option>`).join('');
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
    showToast('ไม่พบโจทย์ตามตัวกรอง — แสดงทั้งหมดแทน');
  }
  state.currentQuestionIdx = 0;
  renderQuestion();
}

function shuffleQuestions() {
  SFX.click();
  const arr = [...state.filteredQuestions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  state.filteredQuestions = arr;
  state.currentQuestionIdx = 0;
  renderQuestion();
  showToast('🎲 สุ่มลำดับโจทย์เรียบร้อย!');
}

function renderCurrentDiagram() {
  const canvas = document.getElementById('q-diagram-canvas');
  const q = state.filteredQuestions[state.currentQuestionIdx];
  if (canvas && q) renderProblem(canvas, q.diagram);
}

function renderQuestion() {
  const q = state.filteredQuestions[state.currentQuestionIdx];
  state.answeredCurrent = false;

  document.getElementById('q-topic-badge').textContent = q.topic;
  const diffEl = document.getElementById('q-diff-badge');
  diffEl.textContent = `ระดับ${q.diff}`;
  diffEl.className = `pill ${q.diff === 'ง่าย' ? 'pill-success' : q.diff === 'กลาง' ? 'pill-warning' : 'pill-error'}`;
  document.getElementById('q-xp-badge').textContent = `+${q.xp} XP`;
  document.getElementById('q-index').textContent =
    `${state.solvedIds.has(q.id) ? '✅ ' : ''}ข้อที่ ${state.currentQuestionIdx + 1} / ${state.filteredQuestions.length}`;
  document.getElementById('q-text').textContent = q.text;
  document.getElementById('q-given').textContent = `📌 ${q.given}`;

  renderCurrentDiagram();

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
    if (i === q.correct) btn.classList.add('correct');
    else if (i === idx && !isRight) btn.classList.add('wrong');
  });

  const fb = document.getElementById('q-feedback');
  const title = document.getElementById('q-feedback-title');
  fb.classList.remove('hidden');

  if (isRight) {
    SFX.correct();
    state.correctCount++;
    state.solvedIds.add(q.id);
    const mult = Math.min(state.combo, 4);
    const earned = q.xp * mult;
    state.combo = Math.min(4, state.combo + 1);
    state.maxCombo = Math.max(state.maxCombo, mult);
    state.dailyDone = Math.min(state.dailyTarget, state.dailyDone + 1);
    fb.style.borderColor = 'var(--success)';
    title.style.color = 'var(--success)';
    title.textContent = `🎉 ถูกต้อง! รับ +${earned} XP (คอมโบ x${mult})`;
    addXP(earned, 'ตอบถูก');
  } else {
    SFX.wrong();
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

// ===== THEORY LAB & LIVE PIXEL SIMULATIONS =====
function renderTheory() {
  const tabsEl = document.getElementById('theory-tabs');
  tabsEl.innerHTML = theoryLessons.map(l => {
    const active = l.id === state.activeTheoryId;
    const done = state.theoryDone.has(l.id);
    return `<button onclick="openTheory('${l.id}')" class="btn btn-sm ${active ? 'btn-primary' : ''}">
      ${l.icon} ${l.title} ${done ? '✅' : ''}
    </button>`;
  }).join('');

  document.getElementById('theory-done-badge').textContent = `เข้าใจแล้ว ${state.theoryDone.size} / ${theoryLessons.length} บท`;
  const lesson = theoryLessons.find(l => l.id === state.activeTheoryId);
  const gradePill = lesson.grade === 'ม.4' ? 'pill-primary' : lesson.grade === 'ม.5' ? 'pill-purple' : 'pill-warning';

  document.getElementById('theory-article').innerHTML = `
    <div class="between">
      <div class="row">
        <span style="font-size:26px;">${lesson.icon}</span>
        <div>
          <span class="pill ${gradePill}">${lesson.grade}</span>
          <div class="font-bold text-lg mt-1">${lesson.title}</div>
        </div>
      </div>
      <button onclick="switchTab('formulas')" class="btn btn-sm">🧮 คลังสูตร</button>
    </div>
    <p style="margin:0;">${lesson.summary}</p>
    <div class="space-y">
      ${lesson.keyPoints.map(kp => `
        <div class="subcard">
          <div class="font-bold text-sm" style="color:var(--primary);">${kp.label}</div>
          <div class="text-sm mt-1">${kp.text}</div>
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
      if (right) {
        SFX.correct();
        btn.classList.add('correct');
        if (!state.theoryDone.has(lesson.id)) {
          state.theoryDone.add(lesson.id);
          addXP(20, 'เช็กความเข้าใจผ่าน!');
          renderTheory();
        }
      } else {
        SFX.wrong();
        btn.classList.add('wrong');
      }
    });
  });

  renderSimControls(lesson.sim);
}

function renderSimControls(sim) {
  document.getElementById('sim-title').textContent = `👾 ${sim.title}`;
  document.getElementById('sim-desc').textContent = sim.desc;
  const ctrl = document.getElementById('sim-controls');
  const playBtn = document.getElementById('btn-sim-play');
  if (playBtn) playBtn.textContent = simParams.playing ? '⏸ หยุด' : '▶ เล่น';

  if (sim.type === 'kinematics') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>ความเร็วต้น (u)</span><strong id="lbl-u">${simParams.u} m/s</strong></div>
        <input type="range" min="0" max="15" step="1" value="${simParams.u}" oninput="simParams.u=+this.value; document.getElementById('lbl-u').textContent=this.value+' m/s';" /></label>
      <label class="space-y"><div class="between text-xs"><span>ความเร่ง (a)</span><strong id="lbl-a">${simParams.a} m/s²</strong></div>
        <input type="range" min="0" max="6" step="0.5" value="${simParams.a}" oninput="simParams.a=+this.value; document.getElementById('lbl-a').textContent=this.value+' m/s²';" /></label>`;
  } else if (sim.type === 'newton') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>แรงดึง (F)</span><strong id="lbl-force">${simParams.force} N</strong></div>
        <input type="range" min="0" max="60" value="${simParams.force}" oninput="simParams.force=+this.value; document.getElementById('lbl-force').textContent=this.value+' N';" /></label>
      <label class="space-y"><div class="between text-xs"><span>แรงเสียดทาน (f)</span><strong id="lbl-fric">${simParams.friction} N</strong></div>
        <input type="range" min="0" max="35" value="${simParams.friction}" oninput="simParams.friction=+this.value; document.getElementById('lbl-fric').textContent=this.value+' N';" /></label>
      <label class="space-y"><div class="between text-xs"><span>มวลกล่อง (m)</span><strong id="lbl-mass">${simParams.mass} kg</strong></div>
        <input type="range" min="1" max="15" value="${simParams.mass}" oninput="simParams.mass=+this.value; document.getElementById('lbl-mass').textContent=this.value+' kg';" /></label>`;
  } else if (sim.type === 'projectile') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>มุมยิง (θ)</span><strong id="lbl-angle">${simParams.angle}°</strong></div>
        <input type="range" min="15" max="80" value="${simParams.angle}" oninput="simParams.angle=+this.value; document.getElementById('lbl-angle').textContent=this.value+'°';" /></label>
      <label class="space-y"><div class="between text-xs"><span>ความเร็วต้น (u)</span><strong id="lbl-speed">${simParams.speed} m/s</strong></div>
        <input type="range" min="10" max="32" value="${simParams.speed}" oninput="simParams.speed=+this.value; document.getElementById('lbl-speed').textContent=this.value+' m/s';" /></label>`;
  } else if (sim.type === 'energy') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>ตำแหน่งเมื่อหยุดภาพ</span><strong id="lbl-drop">${Math.round(simParams.dropRatio * 100)}%</strong></div>
        <input type="range" min="0" max="100" value="${Math.round(simParams.dropRatio * 100)}" oninput="simParams.playing=false; document.getElementById('btn-sim-play').textContent='▶ เล่น'; simParams.dropRatio=this.value/100; document.getElementById('lbl-drop').textContent=this.value+'%';" /></label>`;
  } else if (sim.type === 'shm') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>ความยาวเชือก (L)</span><strong id="lbl-len">${simParams.length.toFixed(1)} m</strong></div>
        <input type="range" min="0.5" max="3.0" step="0.1" value="${simParams.length}" oninput="simParams.length=+this.value; document.getElementById('lbl-len').textContent=(+this.value).toFixed(1)+' m';" /></label>`;
  } else if (sim.type === 'wave') {
    ctrl.innerHTML = `
      <label class="space-y"><div class="between text-xs"><span>ความถี่ (f)</span><strong id="lbl-freq">${simParams.freq.toFixed(1)} Hz</strong></div>
        <input type="range" min="1" max="5" step="0.2" value="${simParams.freq}" oninput="simParams.freq=+this.value; document.getElementById('lbl-freq').textContent=(+this.value).toFixed(1)+' Hz';" /></label>
      <label class="space-y"><div class="between text-xs"><span>แอมพลิจูด (A)</span><strong id="lbl-amp">${simParams.amp}</strong></div>
        <input type="range" min="16" max="72" value="${simParams.amp}" oninput="simParams.amp=+this.value; document.getElementById('lbl-amp').textContent=this.value;" /></label>`;
  } else if (sim.type === 'circuit') {
    ctrl.innerHTML = `
      <div class="row">
        <button class="btn btn-sm ${simParams.mode === 'series' ? 'btn-primary' : ''}" onclick="simParams.mode='series'; renderSimControls(theoryLessons.find(l=>l.id===state.activeTheoryId).sim); SFX.click();">ต่ออนุกรม</button>
        <button class="btn btn-sm ${simParams.mode === 'parallel' ? 'btn-primary' : ''}" onclick="simParams.mode='parallel'; renderSimControls(theoryLessons.find(l=>l.id===state.activeTheoryId).sim); SFX.click();">ต่อขนาน</button>
      </div>
      <label class="space-y"><div class="between text-xs"><span>แรงดันแหล่งจ่าย (V)</span><strong id="lbl-volt">${simParams.volt} V</strong></div>
        <input type="range" min="4" max="48" value="${simParams.volt}" oninput="simParams.volt=+this.value; document.getElementById('lbl-volt').textContent=this.value+' V';" /></label>
      <div class="grid-2">
        <label class="space-y"><div class="between text-xs"><span>R₁</span><strong id="lbl-r1">${simParams.r1} Ω</strong></div>
          <input type="range" min="1" max="20" value="${simParams.r1}" oninput="simParams.r1=+this.value; document.getElementById('lbl-r1').textContent=this.value+' Ω';" /></label>
        <label class="space-y"><div class="between text-xs"><span>R₂</span><strong id="lbl-r2">${simParams.r2} Ω</strong></div>
          <input type="range" min="1" max="20" value="${simParams.r2}" oninput="simParams.r2=+this.value; document.getElementById('lbl-r2').textContent=this.value+' Ω';" /></label>
      </div>`;
  } else {
    ctrl.innerHTML = `
      <div class="grid-2">
        <label class="space-y"><div class="between text-xs"><span>ชั้นเริ่มต้น (n₁)</span><strong id="lbl-n1">n=${simParams.n1}</strong></div>
          <input type="range" min="1" max="4" step="1" value="${simParams.n1}" oninput="simParams.n1=+this.value; document.getElementById('lbl-n1').textContent='n='+this.value; SFX.photon();" /></label>
        <label class="space-y"><div class="between text-xs"><span>ชั้นปลายทาง (n₂)</span><strong id="lbl-n2">n=${simParams.n2}</strong></div>
          <input type="range" min="1" max="4" step="1" value="${simParams.n2}" oninput="simParams.n2=+this.value; document.getElementById('lbl-n2').textContent='n='+this.value; SFX.photon();" /></label>
      </div>`;
  }
}

function updateSimReadout(type, data) {
  const ro = document.getElementById('sim-readout');
  if (!ro || !data) return;
  if (type === 'kinematics') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">ความเร็วปลาย (v)</div><div class="font-bold tabular">${data.v.toFixed(1)} m/s</div></div>
                    <div class="subcard"><div class="text-xs muted">การกระจัด (s)</div><div class="font-bold tabular">${data.s.toFixed(1)} m</div></div>`;
  } else if (type === 'newton') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">แรงลัพธ์ (ΣF)</div><div class="font-bold tabular">${data.netF.toFixed(1)} N</div></div>
                    <div class="subcard"><div class="text-xs muted">ความเร่ง (a)</div><div class="font-bold tabular">${data.acc.toFixed(2)} m/s²</div></div>`;
  } else if (type === 'projectile') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">สูงที่สุด (H)</div><div class="font-bold tabular">${data.maxH.toFixed(2)} m</div></div>
                    <div class="subcard"><div class="text-xs muted">ไกลที่สุด (R)</div><div class="font-bold tabular">${data.range.toFixed(2)} m</div></div>`;
  } else if (type === 'energy') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">พลังงานศักย์ Eₚ</div><div class="font-bold tabular">${data.ep.toFixed(0)} J</div></div>
                    <div class="subcard"><div class="text-xs muted">พลังงานจลน์ Eₖ</div><div class="font-bold tabular">${data.ek.toFixed(0)} J</div></div>`;
  } else if (type === 'shm') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">คาบ (T)</div><div class="font-bold tabular">${data.T.toFixed(2)} s</div></div>
                    <div class="subcard"><div class="text-xs muted">ความถี่ (f)</div><div class="font-bold tabular">${data.f.toFixed(2)} Hz</div></div>`;
  } else if (type === 'wave') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">อัตราเร็วคลื่น (v)</div><div class="font-bold tabular">${data.vWave} m/s</div></div>
                    <div class="subcard"><div class="text-xs muted">ความยาวคลื่น (λ)</div><div class="font-bold tabular">${data.lam.toFixed(2)} m</div></div>`;
  } else if (type === 'circuit') {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">Rรวม / กระแส I</div><div class="font-bold tabular">${data.rTot.toFixed(2)} Ω · ${data.I.toFixed(2)} A</div></div>
                    <div class="subcard"><div class="text-xs muted">กำลังไฟฟ้า (P)</div><div class="font-bold tabular">${data.P.toFixed(1)} W</div></div>`;
  } else {
    ro.innerHTML = `<div class="subcard"><div class="text-xs muted">พลังงาน ΔE</div><div class="font-bold tabular">${data.dE.toFixed(2)} eV</div></div>
                    <div class="subcard"><div class="text-xs muted">กระบวนการ</div><div class="font-bold">${data.isEmit ? 'คายโฟตอน' : 'ดูดกลืน/คงที่'}</div></div>`;
  }
}

// ===== LIVE ANIMATION LOOP (HERO + THEORY SIM) =====
let animStart = performance.now();
let lastReadoutAt = 0;
function tick(now) {
  const t = (now - animStart) / 1000;
  if (state.activeTab === 'map') {
    renderHero(document.getElementById('hero-pixel-canvas'), t);
  } else if (state.activeTab === 'theory') {
    const lesson = theoryLessons.find(l => l.id === state.activeTheoryId);
    const canvas = document.getElementById('sim-canvas');
    if (lesson && canvas) {
      const data = renderSim(canvas, lesson.sim.type, simParams, t);
      if (now - lastReadoutAt > 120) {
        updateSimReadout(lesson.sim.type, data);
        lastReadoutAt = now;
      }
    }
  }
  requestAnimationFrame(tick);
}

// ===== FORMULA HUB & SOLVER =====
function renderFormulaCatalog() {
  const cats = ['ทั้งหมด', ...new Set(formulas.map(f => f.cat))];
  document.getElementById('formula-cat-pills').innerHTML = cats.map(cat =>
    `<button onclick="state.formulaCatFilter='${cat}'; renderFormulaCatalog();" class="btn btn-sm ${cat === state.formulaCatFilter ? 'btn-primary' : ''}">${cat}</button>`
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
        <div class="between mt-1"><span class="font-bold text-sm">${f.name}</span><span class="formula-box text-sm">${f.eq}</span></div>
      </button>`;
  }).join('');
}

function selectFormula(id) {
  SFX.click();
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
  document.getElementById('solver-fav-btn').textContent = state.favFormulas.has(f.id) ? '⭐ บันทึกแล้ว' : '☆ สูตรโปรด';

  document.getElementById('solver-target-btns').innerHTML = f.vars.map(v =>
    `<button onclick="state.solverTargetVar='${v.sym}'; renderSolver();" class="btn btn-sm ${v.sym === state.solverTargetVar ? 'btn-primary' : ''}">หา ${v.sym}</button>`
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
    <div class="font-bold mt-2" style="color:var(--success);font-size:15px;">คำตอบ: ${state.solverTargetVar} = ${formatted} ${res.unit}</div>
  `;
}

function updateConverter() {
  const type = document.getElementById('conv-type').value;
  const val = parseFloat(document.getElementById('conv-val').value);
  const out = document.getElementById('conv-out');
  if (isNaN(val)) { out.textContent = '-'; return; }
  const map = {
    kmh_ms: () => `${(val / 3.6).toFixed(3).replace(/\.?0+$/, '')} m/s`,
    ms_kmh: () => `${(val * 3.6).toFixed(3).replace(/\.?0+$/, '')} km/h`,
    cm_m: () => `${val / 100} m`,
    g_kg: () => `${val / 1000} kg`,
    c_k: () => `${val + 273} K`,
    ev_j: () => `${(val * 1.6e-19).toExponential(2)} J`,
    atm_pa: () => `${(val * 101325).toLocaleString()} Pa`,
    l_m3: () => `${val / 1000} m³`
  };
  out.textContent = map[type]();
}

// ===== EVENTS =====
document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => { SFX.click(); switchTab(btn.dataset.tab); }));
document.querySelectorAll('.grade-pill').forEach(p => p.addEventListener('click', () => { SFX.click(); state.gradeFilter = p.dataset.grade; renderChapters(); }));
document.getElementById('btn-theme').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; saveProgress(); applyTheme(); SFX.click(); });
document.getElementById('btn-sound').addEventListener('click', () => { state.soundOn = !state.soundOn; SFX.setEnabled(state.soundOn); saveProgress(); applyTheme(); if (state.soundOn) SFX.click(); });
document.getElementById('btn-quick-play').addEventListener('click', () => { SFX.click(); applyArenaFilters(); switchTab('arena'); });
document.getElementById('arena-topic-filter').addEventListener('change', applyArenaFilters);
document.getElementById('arena-diff-filter').addEventListener('change', applyArenaFilters);
document.getElementById('btn-shuffle-q').addEventListener('click', shuffleQuestions);
document.getElementById('btn-hint').addEventListener('click', () => { SFX.click(); document.getElementById('q-hint-box').classList.toggle('hidden'); });
document.getElementById('btn-read-related').addEventListener('click', () => openTheory(state.filteredQuestions[state.currentQuestionIdx].theoryId));
document.getElementById('btn-next-q').addEventListener('click', () => { SFX.click(); state.currentQuestionIdx = (state.currentQuestionIdx + 1) % state.filteredQuestions.length; renderQuestion(); });
document.getElementById('btn-refill-hearts').addEventListener('click', () => { state.hearts = state.maxHearts; saveProgress(); updateHUD(); SFX.levelUp(); showToast('ฟื้นฟูหัวใจเต็มแล้ว ❤️❤️❤️'); });
document.getElementById('btn-sim-play').addEventListener('click', () => {
  simParams.playing = !simParams.playing;
  document.getElementById('btn-sim-play').textContent = simParams.playing ? '⏸ หยุด' : '▶ เล่น';
  SFX.click();
});
document.getElementById('formula-search').addEventListener('input', renderFormulaCatalog);
document.getElementById('btn-fav-toggle').addEventListener('click', () => { SFX.click(); state.favOnly = !state.favOnly; renderFormulaCatalog(); });
document.getElementById('solver-fav-btn').addEventListener('click', () => {
  SFX.click();
  const id = state.selectedFormulaId;
  if (state.favFormulas.has(id)) state.favFormulas.delete(id); else state.favFormulas.add(id);
  saveProgress();
  renderFormulaCatalog();
  renderSolver();
});
document.getElementById('btn-solve').addEventListener('click', () => { SFX.click(); solveFormula(); });
document.getElementById('conv-type').addEventListener('change', updateConverter);
document.getElementById('conv-val').addEventListener('input', updateConverter);
document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!confirm('ต้องการรีเซ็ตความคืบหน้า XP และเหรียญตราทั้งหมดหรือไม่?')) return;
  localStorage.removeItem(STORAGE_KEY_V2);
  localStorage.removeItem(STORAGE_KEY_V1);
  location.reload();
});

// ===== INIT =====
applyTheme();
populateArenaTopics();
updateHUD();
renderChapters();
renderBadges();
renderQuestion();
renderTheory();
renderFormulaCatalog();
renderSolver();
updateConverter();
switchTab('map');
requestAnimationFrame(tick);
