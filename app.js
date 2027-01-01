const { chapters, glossary, constants, prefixes, badges } = window.GOK_DATA;
const SIM = window.SIM;
const SFX = window.SFX;

const STORAGE_KEY_V3 = 'god_of_knowledge_v3';
const STORAGE_KEY_V2 = 'physiquest_sandbox_v2';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V3) || localStorage.getItem(STORAGE_KEY_V2);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const saved = loadSaved();

const state = {
  tab: 'hub',
  theoryTab: 'quick',
  theme: saved.theme || 'dark',
  soundOn: saved.soundOn !== false,
  xp: saved.xp ?? 0,
  level: saved.level ?? 1,
  gradeFilter: 'all',
  activeChapterId: saved.activeChapterId || 'vectors',
  visitedIds: new Set(saved.visitedIds || ['vectors']),
  readIds: new Set(saved.readIds || []),
  doneChallenges: saved.doneChallenges || {},
  unlockedBadges: new Set(saved.unlockedBadges || []),
  playing: true,
  speed: 1
};

SFX.set(state.soundOn);

let simState = {};
let simParams = {};
let lastFrame = performance.now();
let lastReadoutMs = 0;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY_V3, JSON.stringify({
      theme: state.theme,
      soundOn: state.soundOn,
      xp: state.xp,
      level: state.level,
      activeChapterId: state.activeChapterId,
      visitedIds: [...state.visitedIds],
      readIds: [...state.readIds],
      doneChallenges: state.doneChallenges,
      unlockedBadges: [...state.unlockedBadges]
    }));
  } catch {
    // ignore storage errors
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function totalChallengesDone() {
  return Object.values(state.doneChallenges).reduce((sum, arr) => sum + arr.length, 0);
}

function totalChallengesPossible() {
  return chapters.reduce((sum, ch) => sum + (SIM.defs[ch.id]?.challenges.length || 0), 0);
}

function addXP(amount, reason) {
  state.xp += amount;
  if (state.xp >= 100) {
    state.level += Math.floor(state.xp / 100);
    state.xp = state.xp % 100;
    SFX.win();
    showToast(`🎉 เลเวลอัป! LV.${state.level} (+${amount} XP)`);
  } else {
    showToast(`+${amount} XP ${reason ? '· ' + reason : ''}`);
  }
  checkBadges();
  saveState();
  updateHUD();
}

function checkBadges() {
  const doneTot = totalChallengesDone();
  const hasFullChapter = chapters.some(ch => {
    const req = SIM.defs[ch.id]?.challenges.length || 3;
    return (state.doneChallenges[ch.id]?.length || 0) >= req;
  });
  const rules = [
    ['first_sim', doneTot >= 1],
    ['chal_10', doneTot >= 10],
    ['chal_25', doneTot >= 25],
    ['reader_5', state.readIds.size >= 5],
    ['master_ch', hasFullChapter],
    ['explorer_all', state.visitedIds.size >= chapters.length]
  ];
  let newly = null;
  rules.forEach(([id, ok]) => {
    if (ok && !state.unlockedBadges.has(id)) {
      state.unlockedBadges.add(id);
      newly = badges.find(b => b.id === id);
    }
  });
  if (newly) {
    SFX.win();
    showToast(`🏅 ปลดล็อกเหรียญตรา: ${newly.icon} ${newly.title}!`);
    renderBadges();
  }
}

function applyTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
  document.getElementById('btn-theme').textContent = state.theme === 'light' ? '🌙 มืด' : '☀️ สว่าง';
  document.getElementById('btn-sound').textContent = state.soundOn ? '🔊 เสียง' : '🔇 ปิด';
  SIM.readColors();
}

function updateHUD() {
  const doneTot = totalChallengesDone();
  const maxTot = totalChallengesPossible();
  document.getElementById('hud-level').textContent = state.level;
  document.getElementById('hud-xp-bar').style.width = `${state.xp}%`;
  document.getElementById('hud-xp-text').textContent = `${state.xp}/100`;
  document.getElementById('hud-chal').textContent = `${doneTot}/${maxTot}`;
  document.getElementById('hud-read').textContent = `${state.readIds.size}/${chapters.length}`;

  const line = document.getElementById('hub-progress-line');
  if (line) {
    line.textContent = `สำรวจแล้ว ${state.visitedIds.size}/${chapters.length} บท · อ่านเข้าใจ ${state.readIds.size}/${chapters.length} บท · ผ่านภารกิจ ${doneTot}/${maxTot} ข้อ`;
  }
}

function switchTab(tab) {
  state.tab = tab;
  ['hub', 'lab', 'library', 'formulas'].forEach(t => {
    document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
    document.querySelectorAll(`[data-tab="${t}"]`).forEach(btn => {
      if (btn.classList.contains('mobile-nav-btn')) btn.classList.toggle('active', t === tab);
      else btn.classList.toggle('btn-primary', t === tab);
    });
  });
  if (tab === 'hub') renderHub();
  if (tab === 'lab') SIM.readColors();
  if (tab === 'library') renderGlossary();
  if (tab === 'formulas') renderAllFormulas();
}

// ==================== HUB VIEW ====================
function renderHub() {
  const grid = document.getElementById('chapters-grid');
  const list = state.gradeFilter === 'all' ? chapters : chapters.filter(c => c.grade === state.gradeFilter);

  document.querySelectorAll('.grade-pill').forEach(p => {
    p.classList.toggle('btn-primary', p.dataset.grade === state.gradeFilter);
  });

  grid.innerHTML = list.map(ch => {
    const def = SIM.defs[ch.id];
    const totalC = def ? def.challenges.length : 3;
    const doneC = (state.doneChallenges[ch.id] || []).length;
    const readOk = state.readIds.has(ch.id);
    const stars = '★'.repeat(doneC) + '☆'.repeat(Math.max(0, totalC - doneC));
    const gradeClass = ch.grade === 'ม.4' ? 'pill-primary' : (ch.grade === 'ม.5' ? 'pill-purple' : 'pill-warning');
    const pct = Math.round(((doneC + (readOk ? 1 : 0)) / (totalC + 1)) * 100);

    return `
      <div class="chapter-card" onclick="openLab('${ch.id}')">
        <div class="space-y">
          <div class="between">
            <div class="chapter-icon">${ch.icon}</div>
            <div class="row">
              <span class="pill ${gradeClass}">${ch.grade}</span>
              <span class="stars" title="ภารกิจจำลอง">${stars}</span>
            </div>
          </div>
          <div>
            <div class="font-bold">${ch.title}</div>
            <div class="text-xs muted mt-1">${ch.subtitle}</div>
          </div>
          <div>
            <div class="between text-xs muted tabular">
              <span>ภารกิจ ${doneC}/${totalC} ${readOk ? '· อ่านแล้ว ✅' : ''}</span>
              <span>${pct}%</span>
            </div>
            <div class="xp-track wide mt-1"><div class="xp-fill ${pct >= 100 ? 'success' : ''}" style="width:${pct}%"></div></div>
          </div>
        </div>
        <button class="btn btn-primary btn-sm w-full">🔬 เปิดแล็บ & คลังความรู้</button>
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

// ==================== LAB + 4-LAYER KNOWLEDGE VIEW ====================
function initSimParams(def, overrideVals) {
  simParams = {};
  def.params.forEach(pm => {
    simParams[pm.k] = (overrideVals && overrideVals[pm.k] !== undefined) ? overrideVals[pm.k] : pm.val;
  });
  simState = {};
  def.reset(simState, simParams);
  def.step(simState, simParams, 0);
}

function openLab(chapterId, initialTheoryTab = 'quick') {
  SFX.click();
  state.activeChapterId = chapterId;
  state.theoryTab = initialTheoryTab;
  state.visitedIds.add(chapterId);
  saveState();
  checkBadges();
  updateHUD();

  const ch = chapters.find(c => c.id === chapterId);
  const def = SIM.defs[chapterId];
  state.playing = true;
  document.getElementById('btn-sim-play').textContent = '⏸ หยุด';

  initSimParams(def);
  renderLabHeader(ch);
  renderPresets(ch, def);
  renderLabControls(def);
  renderLabChallenges(ch, def);
  renderTheoryPanel(ch);
  switchTab('lab');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLabHeader(ch) {
  const gradePill = document.getElementById('lab-grade-pill');
  gradePill.textContent = ch.grade;
  gradePill.className = `pill ${ch.grade === 'ม.4' ? 'pill-primary' : (ch.grade === 'ม.5' ? 'pill-purple' : 'pill-warning')}`;
  document.getElementById('lab-title').textContent = `${ch.icon} ${ch.title}`;

  document.getElementById('lab-chapter-strip').innerHTML = chapters.map(item => `
    <button onclick="openLab('${item.id}')" class="btn btn-xs ${item.id === ch.id ? 'btn-primary' : ''}">
      ${item.icon} ${item.title}
    </button>
  `).join('');
}

function renderPresets(ch, def) {
  const wrap = document.getElementById('sim-presets');
  const presets = ch.presets || [];
  wrap.innerHTML = presets.map((pr, idx) =>
    `<button class="btn btn-xs" onclick="applyPreset(${idx})">⚡ ${pr.name}</button>`
  ).join('');
}

window.applyPreset = function(idx) {
  const ch = chapters.find(c => c.id === state.activeChapterId);
  const def = SIM.defs[state.activeChapterId];
  if (!ch || !def || !ch.presets[idx]) return;
  SFX.click();
  initSimParams(def, ch.presets[idx].vals);
  renderLabControls(def);
  showToast(`โหลดตัวอย่าง: ${ch.presets[idx].name}`);
};

function renderLabControls(def) {
  const ctrl = document.getElementById('sim-controls');
  ctrl.innerHTML = def.params.map(pm => {
    if (pm.options) {
      return `
        <label class="space-y">
          <div class="text-xs font-bold">${pm.label}</div>
          <select class="select sim-opt" data-k="${pm.k}">
            ${pm.options.map((opt, idx) => `<option value="${idx}" ${simParams[pm.k] === idx ? 'selected' : ''}>${opt}</option>`).join('')}
          </select>
        </label>
      `;
    }
    return `
      <label class="space-y">
        <div class="between text-xs">
          <span>${pm.label}</span>
          <strong class="tabular" id="lbl-${pm.k}">${simParams[pm.k]} ${pm.unit}</strong>
        </div>
        <input type="range" class="sim-range" data-k="${pm.k}" min="${pm.min}" max="${pm.max}" step="${pm.step}" value="${simParams[pm.k]}" />
      </label>
    `;
  }).join('');

  ctrl.querySelectorAll('.sim-range').forEach(inp => {
    inp.addEventListener('input', () => {
      const k = inp.dataset.k;
      const pm = def.params.find(x => x.k === k);
      simParams[k] = parseFloat(inp.value);
      document.getElementById(`lbl-${k}`).textContent = `${simParams[k]} ${pm.unit}`;
      def.reset(simState, simParams);
      def.step(simState, simParams, 0);
    });
  });

  ctrl.querySelectorAll('.sim-opt').forEach(sel => {
    sel.addEventListener('change', () => {
      const k = sel.dataset.k;
      simParams[k] = parseInt(sel.value, 10);
      SFX.click();
      def.reset(simState, simParams);
      def.step(simState, simParams, 0);
    });
  });
}

function renderLabChallenges(ch, def) {
  const doneArr = state.doneChallenges[ch.id] || [];
  const total = def.challenges.length;
  document.getElementById('lab-stars').textContent = '★'.repeat(doneArr.length) + '☆'.repeat(Math.max(0, total - doneArr.length));

  document.getElementById('lab-challenges').innerHTML = def.challenges.map((chal, i) => {
    const done = doneArr.includes(i);
    const hintText = ch.hints && ch.hints[i] ? ch.hints[i] : '';
    return `
      <div class="challenge-item ${done ? 'done' : ''}">
        <div class="between" style="align-items:flex-start;">
          <div class="row" style="align-items:flex-start;flex:1;">
            <span style="font-size:15px;">${done ? '✅' : '⬜'}</span>
            <div>
              <div class="font-bold text-xs muted">ภารกิจที่ ${i + 1} (+25 XP)</div>
              <div>${chal.t}</div>
            </div>
          </div>
          ${hintText && !done ? `<button class="btn btn-xs" onclick="toggleHint(${i})">💡 ใบ้</button>` : ''}
        </div>
        ${hintText ? `<div class="hint-box hidden" id="chal-hint-${i}">💡 ${hintText}</div>` : ''}
      </div>
    `;
  }).join('');
}

window.toggleHint = function(i) {
  const el = document.getElementById(`chal-hint-${i}`);
  if (el) {
    el.classList.toggle('hidden');
    SFX.click();
  }
};

function evaluateChallenges() {
  const chId = state.activeChapterId;
  const def = SIM.defs[chId];
  if (!def) return;
  const doneArr = state.doneChallenges[chId] || [];
  let changed = false;

  def.challenges.forEach((chal, i) => {
    if (!doneArr.includes(i) && chal.c(simState, simParams)) {
      doneArr.push(i);
      state.doneChallenges[chId] = doneArr;
      changed = true;
      SFX.win();
      addXP(25, `ผ่านภารกิจที่ ${i + 1}!`);
    }
  });

  if (changed) {
    const ch = chapters.find(c => c.id === chId);
    renderLabChallenges(ch, def);
  }
}

// ===== 4-TAB DEEP KNOWLEDGE RENDERER =====
function renderTheoryPanel(ch) {
  const readOk = state.readIds.has(ch.id);
  const readBtn = document.getElementById('btn-mark-read');
  readBtn.textContent = readOk ? '✅ อ่านเข้าใจแล้ว' : '✓ อ่านเข้าใจแล้ว (+20 XP)';
  readBtn.className = `btn btn-sm ${readOk ? 'btn-success' : 'btn-primary'}`;

  document.querySelectorAll('#theory-subtabs [data-ttab]').forEach(btn => {
    btn.classList.toggle('btn-primary', btn.dataset.ttab === state.theoryTab);
  });

  const body = document.getElementById('theory-body');

  if (state.theoryTab === 'quick') {
    body.innerHTML = `
      <p style="margin:0;">${ch.summary}</p>
      <div class="space-y">
        ${ch.theory.map(item => `
          <div class="theory-block space-y">
            <div class="font-bold text-sm" style="color:var(--primary);">${item.heading}</div>
            <div class="text-sm">${item.body}</div>
            ${item.eq ? `<div class="formula-box text-sm">${item.eq}</div>` : ''}
          </div>
        `).join('')}
      </div>
      <div class="subcard space-y" style="border-color:var(--primary);">
        <div class="font-bold text-xs" style="color:var(--primary);">👀 ลองสังเกตในห้องจำลองด้านซ้าย:</div>
        <ul style="margin:4px 0 0;padding-left:18px;" class="text-sm space-y">
          ${ch.tryList.map(t => `<li>${t}</li>`).join('')}
        </ul>
      </div>
      <div class="subcard" style="border-color:var(--warning);">
        <strong style="color:var(--warning);">⚠️ จุดที่คนมักเข้าใจผิด:</strong>
        <span class="text-sm"> ${ch.pitfall}</span>
      </div>
    `;
  } else if (state.theoryTab === 'deep') {
    const related = (ch.relatedIds || []).map(id => chapters.find(x => x.id === id)).filter(Boolean);
    body.innerHTML = `
      <div class="text-xs font-bold muted">📐 ที่มาและการพิสูจน์สูตรทีละขั้น:</div>
      <div class="space-y">
        ${(ch.derivation || []).map(d => `
          <div class="theory-block">
            <div class="step-badge">${d.step}</div>
            <div class="text-sm">${d.detail}</div>
          </div>
        `).join('')}
      </div>
      <div class="subcard" style="border-color:var(--purple);">
        <div class="font-bold text-xs" style="color:var(--purple);">📌 ขอบเขตและเงื่อนไขการใช้งาน:</div>
        <div class="text-sm mt-1">${ch.conditions || ''}</div>
      </div>
      ${related.length ? `
        <div class="subcard space-y">
          <div class="font-bold text-xs muted">🔗 เชื่อมโยงกับบทเรียนอื่น (Concept Map):</div>
          <div class="row">
            ${related.map(r => `<button class="btn btn-xs" onclick="openLab('${r.id}')">${r.icon} ${r.title}</button>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  } else if (state.theoryTab === 'real') {
    body.innerHTML = `
      <div class="text-xs font-bold muted">🌍 ฟิสิกส์บทนี้ในชีวิตจริงและเทคโนโลยี:</div>
      <div class="space-y">
        ${(ch.realWorld || []).map(rw => `
          <div class="real-card">
            <span style="font-size:26px;line-height:1;">${rw.icon}</span>
            <div>
              <div class="font-bold text-sm" style="color:var(--primary);">${rw.title}</div>
              <div class="text-sm mt-1">${rw.detail}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    body.innerHTML = `
      <div class="text-xs font-bold muted">📖 คำศัพท์สำคัญประจำบท:</div>
      <div class="space-y">
        ${(ch.terms || []).map(tm => `
          <div class="theory-block">
            <div class="font-bold text-sm" style="color:var(--coin);">${tm.word}</div>
            <div class="text-sm mt-1">${tm.def}</div>
          </div>
        `).join('')}
      </div>
      <div class="subcard space-y">
        <div class="between">
          <span class="font-bold text-xs muted">📐 สูตรสำคัญประจำบท:</span>
          <button class="btn btn-xs" onclick="switchTab('library')">📚 เปิดพจนานุกรมทั้งหมด</button>
        </div>
        ${ch.formulas.map(f => `
          <div class="between text-sm" style="border-top:1px dashed var(--border);padding-top:6px;">
            <span class="muted">${f.label}</span>
            <span class="formula-box">${f.eq}</span>
          </div>
        `).join('')}
      </div>
    `;
  }
}

function renderReadout(ch, def) {
  const el = document.getElementById('sim-readout');
  const items = def.readout(simState, simParams);
  el.innerHTML = items.map(([label, val]) => `
    <div class="subcard">
      <div class="text-xs muted">${label}</div>
      <div class="font-bold tabular">${val}</div>
    </div>
  `).join('');

  const lf = document.getElementById('live-formula-text');
  if (lf && ch.liveFormula) lf.textContent = ch.liveFormula(simState, simParams);
}

// ==================== ANIMATION LOOP ====================
function tick(now) {
  const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (state.tab === 'lab') {
    const ch = chapters.find(c => c.id === state.activeChapterId);
    const def = SIM.defs[state.activeChapterId];
    const canvas = document.getElementById('sim-canvas');
    if (ch && def && canvas) {
      def.step(simState, simParams, state.playing ? rawDt * state.speed : 0);
      const g = SIM.G(canvas.getContext('2d'), canvas.width, canvas.height);
      def.draw(g, simState, simParams);
      evaluateChallenges();
      if (now - lastReadoutMs > 90) {
        renderReadout(ch, def);
        lastReadoutMs = now;
      }
    }
  }
  requestAnimationFrame(tick);
}

// ==================== GLOBAL KNOWLEDGE LIBRARY ====================
function renderGlobalSearch() {
  const q = document.getElementById('global-search-input').value.trim().toLowerCase();
  const out = document.getElementById('global-search-results');
  if (!q) {
    out.innerHTML = '';
    return;
  }

  const hits = [];
  chapters.forEach(ch => {
    const addHit = (ttab, badge, snippet) => {
      if (hits.length < 12) hits.push({ ch, ttab, badge, snippet });
    };
    if ((ch.title + ch.subtitle + ch.summary).toLowerCase().includes(q)) {
      addHit('quick', '📌 บทเรียน', ch.summary.slice(0, 110) + '...');
    }
    (ch.derivation || []).forEach(d => {
      if ((d.step + d.detail).toLowerCase().includes(q)) addHit('deep', '🧠 พิสูจน์สูตร', `${d.step}: ${d.detail.slice(0, 95)}...`);
    });
    (ch.realWorld || []).forEach(rw => {
      if ((rw.title + rw.detail).toLowerCase().includes(q)) addHit('real', '🌍 ชีวิตจริง', `${rw.title} — ${rw.detail.slice(0, 90)}...`);
    });
    (ch.terms || []).forEach(tm => {
      if ((tm.word + tm.def).toLowerCase().includes(q)) addHit('terms', '📖 คำศัพท์', `${tm.word}: ${tm.def}`);
    });
    (ch.formulas || []).forEach(f => {
      if ((f.eq + f.label).toLowerCase().includes(q)) addHit('terms', '📐 สูตร', `${f.eq} (${f.label})`);
    });
  });

  if (hits.length === 0) {
    out.innerHTML = `<div class="text-sm muted">ไม่พบคำว่า "${q}" ในคลังความรู้</div>`;
    return;
  }

  out.innerHTML = hits.map(h => `
    <button class="search-hit" onclick="openLab('${h.ch.id}', '${h.ttab}')">
      <div class="between">
        <span class="font-bold text-sm">${h.ch.icon} ${h.ch.title}</span>
        <span class="pill">${h.badge}</span>
      </div>
      <div class="text-xs muted mt-1">${h.snippet}</div>
    </button>
  `).join('');
}

function renderGlossary() {
  const q = document.getElementById('glossary-filter').value.trim().toLowerCase();
  const filtered = glossary.filter(g => !q || (g.word + g.def + g.chapterTitle).toLowerCase().includes(q));
  document.getElementById('glossary-count').textContent = filtered.length;
  document.getElementById('glossary-grid').innerHTML = filtered.map(g => `
    <div class="subcard space-y">
      <div class="between">
        <span class="font-bold text-sm" style="color:var(--coin);">${g.word}</span>
        <span class="pill">${g.grade}</span>
      </div>
      <div class="text-xs">${g.def}</div>
      <button class="btn btn-xs w-full" onclick="openLab('${g.chapterId}', 'terms')">${g.icon} เปิดบท ${g.chapterTitle}</button>
    </div>
  `).join('');
}

function renderReferenceTables() {
  document.getElementById('constants-tbody').innerHTML = constants.map(c =>
    `<tr><td class="formula-box">${c.sym}</td><td>${c.name}</td><td class="tabular font-bold">${c.val}</td></tr>`
  ).join('');
  document.getElementById('prefixes-tbody').innerHTML = prefixes.map(p =>
    `<tr><td class="formula-box">${p.sym}</td><td>${p.name}</td><td class="tabular font-bold">${p.pow}</td></tr>`
  ).join('');
}

// ==================== FORMULA & CONVERTER VIEW ====================
function renderAllFormulas() {
  const q = document.getElementById('formula-search').value.trim().toLowerCase();
  const list = chapters.filter(ch => {
    if (!q) return true;
    const text = ch.title + ch.grade + ch.formulas.map(f => f.eq + f.label).join(' ');
    return text.toLowerCase().includes(q);
  });

  const grid = document.getElementById('all-formulas-grid');
  if (list.length === 0) {
    grid.innerHTML = `<div class="muted text-sm">ไม่พบสูตรที่ตรงกับคำค้นหา</div>`;
    return;
  }

  grid.innerHTML = list.map(ch => `
    <div class="subcard space-y">
      <div class="between">
        <span class="font-bold text-sm">${ch.icon} ${ch.title}</span>
        <span class="pill">${ch.grade}</span>
      </div>
      <div class="space-y">
        ${ch.formulas.map(f => `
          <div style="border-top:1px dashed var(--border);padding-top:6px;">
            <div class="formula-box text-sm">${f.eq}</div>
            <div class="text-xs muted">${f.label}</div>
          </div>
        `).join('')}
      </div>
      <button onclick="openLab('${ch.id}')" class="btn btn-xs w-full">🔬 เปิดแล็บจำลอง</button>
    </div>
  `).join('');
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

// ==================== EVENT WIRING ====================
document.querySelectorAll('[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => { SFX.click(); switchTab(btn.dataset.tab); });
});

document.querySelectorAll('#theory-subtabs [data-ttab]').forEach(btn => {
  btn.addEventListener('click', () => {
    SFX.click();
    state.theoryTab = btn.dataset.ttab;
    const ch = chapters.find(c => c.id === state.activeChapterId);
    if (ch) renderTheoryPanel(ch);
  });
});

document.querySelectorAll('.grade-pill').forEach(p => {
  p.addEventListener('click', () => { SFX.click(); state.gradeFilter = p.dataset.grade; renderHub(); });
});

document.getElementById('btn-theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  applyTheme();
  SFX.click();
});

document.getElementById('btn-sound').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  SFX.set(state.soundOn);
  saveState();
  applyTheme();
  if (state.soundOn) SFX.click();
});

document.getElementById('btn-enter-last').addEventListener('click', () => openLab(state.activeChapterId));
document.getElementById('btn-back-hub').addEventListener('click', () => { SFX.click(); switchTab('hub'); });

document.getElementById('btn-prev-ch').addEventListener('click', () => {
  const i = chapters.findIndex(c => c.id === state.activeChapterId);
  openLab(chapters[(i - 1 + chapters.length) % chapters.length].id);
});

document.getElementById('btn-next-ch').addEventListener('click', () => {
  const i = chapters.findIndex(c => c.id === state.activeChapterId);
  openLab(chapters[(i + 1) % chapters.length].id);
});

document.getElementById('btn-sim-play').addEventListener('click', () => {
  state.playing = !state.playing;
  document.getElementById('btn-sim-play').textContent = state.playing ? '⏸ หยุด' : '▶ เล่น';
  SFX.click();
});

document.getElementById('btn-sim-step').addEventListener('click', () => {
  const def = SIM.defs[state.activeChapterId];
  const ch = chapters.find(c => c.id === state.activeChapterId);
  if (!def || !ch) return;
  state.playing = false;
  document.getElementById('btn-sim-play').textContent = '▶ เล่น';
  def.step(simState, simParams, 0.05 * state.speed);
  renderReadout(ch, def);
  SFX.click();
});

document.getElementById('sim-speed').addEventListener('change', e => {
  state.speed = parseFloat(e.target.value);
  SFX.click();
});

document.getElementById('btn-sim-reset').addEventListener('click', () => {
  const def = SIM.defs[state.activeChapterId];
  if (def) {
    def.reset(simState, simParams);
    def.step(simState, simParams, 0);
    SFX.click();
  }
});

document.getElementById('btn-sim-snap').addEventListener('click', () => {
  const canvas = document.getElementById('sim-canvas');
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = `god-of-knowledge-${state.activeChapterId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  SFX.pop();
  showToast('📸 บันทึกภาพการทดลองเรียบร้อย!');
});

document.getElementById('btn-mark-read').addEventListener('click', () => {
  const ch = chapters.find(c => c.id === state.activeChapterId);
  if (!ch) return;
  if (!state.readIds.has(ch.id)) {
    state.readIds.add(ch.id);
    SFX.win();
    addXP(20, 'อ่านเข้าใจทฤษฎีแล้ว!');
  } else {
    SFX.click();
  }
  renderTheoryPanel(ch);
});

document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!confirm('ต้องการรีเซ็ตความคืบหน้าและเหรียญตราทั้งหมดหรือไม่?')) return;
  localStorage.removeItem(STORAGE_KEY_V3);
  localStorage.removeItem(STORAGE_KEY_V2);
  location.reload();
});

document.getElementById('global-search-input').addEventListener('input', renderGlobalSearch);
document.getElementById('glossary-filter').addEventListener('input', renderGlossary);
document.getElementById('formula-search').addEventListener('input', renderAllFormulas);
document.getElementById('conv-type').addEventListener('change', updateConverter);
document.getElementById('conv-val').addEventListener('input', updateConverter);

// ==================== INIT ====================
applyTheme();
updateHUD();
renderHub();
renderBadges();
renderReferenceTables();
renderGlossary();
updateConverter();
renderAllFormulas();
switchTab('hub');
requestAnimationFrame(tick);
