const { chapters, glossary, constants, prefixes, badges } = window.GOK_DATA;
const TB = window.GOK_TEXTBOOK;
const SIM = window.SIM;
const SFX = window.SFX;

const STORAGE_KEY_V4 = 'god_of_knowledge_v4';
const STORAGE_KEY_V3 = 'god_of_knowledge_v3';
const STORAGE_KEY_V2 = 'physiquest_sandbox_v2';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V4)
      || localStorage.getItem(STORAGE_KEY_V3)
      || localStorage.getItem(STORAGE_KEY_V2);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const saved = loadSaved();

const state = {
  tab: 'hub',
  gameTab: 'cannon',
  toolTab: 'cmap',
  theoryTab: 'quick',
  theme: saved.theme || 'dark',
  soundOn: saved.soundOn !== false,
  xp: saved.xp ?? 0,
  level: saved.level ?? 1,
  streak: saved.streak ?? 0,
  lastDailyDoneDate: saved.lastDailyDoneDate || '',
  gradeFilter: 'all',
  activeChapterId: saved.activeChapterId || 'vectors',
  activeTextbookId: saved.activeTextbookId || 'vectors',
  tbFontSize: saved.tbFontSize || 15,
  visitedIds: new Set(saved.visitedIds || ['vectors']),
  readIds: new Set(saved.readIds || []),
  bookmarkedIds: new Set(saved.bookmarkedIds || []),
  notes: saved.notes || {},
  doneChallenges: saved.doneChallenges || {},
  unlockedBadges: new Set(saved.unlockedBadges || []),
  playing: true,
  speed: 1
};

SFX.set(state.soundOn);

let simState = {};
let simParams = {};
let simGhosts = [];
let dragging = false;
let lastFrame = performance.now();
let lastReadoutMs = 0;

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDailyQuest() {
  const key = todayKey();
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const ch = chapters[hash % chapters.length];
  const def = SIM.defs[ch.id];
  const chalIdx = (hash >> 3) % def.challenges.length;
  return { dateKey: key, ch, chalIdx, chal: def.challenges[chalIdx] };
}

function getRankTitle(lv) {
  if (lv >= 12) return '👑 God of Knowledge';
  if (lv >= 8) return '🌌 ปราชญ์แห่งจักรวาล';
  if (lv >= 5) return '⚛️ นักฟิสิกส์ทฤษฎี';
  if (lv >= 3) return '🔭 ผู้ช่วยนักฟิสิกส์';
  return '🧪 นักเรียนห้องแล็บ';
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY_V4, JSON.stringify({
      theme: state.theme,
      soundOn: state.soundOn,
      xp: state.xp,
      level: state.level,
      streak: state.streak,
      lastDailyDoneDate: state.lastDailyDoneDate,
      activeChapterId: state.activeChapterId,
      activeTextbookId: state.activeTextbookId,
      tbFontSize: state.tbFontSize,
      visitedIds: [...state.visitedIds],
      readIds: [...state.readIds],
      bookmarkedIds: [...state.bookmarkedIds],
      notes: state.notes,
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
  el._t = setTimeout(() => el.classList.remove('show'), 2700);
}

// ==================== PIXEL CONFETTI EFFECT ====================
const confetti = [];
function burstConfetti(count = 45) {
  const c = document.getElementById('confetti-canvas');
  if (!c) return;
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  const cols = ['#38bdf8', '#4ade80', '#facc15', '#fb7185', '#c084fc', '#22d3ee'];
  for (let i = 0; i < count; i++) {
    confetti.push({
      x: c.width * (0.25 + Math.random() * 0.5),
      y: c.height * 0.28,
      vx: (Math.random() - 0.5) * 420,
      vy: -140 - Math.random() * 280,
      size: 6 + Math.random() * 5,
      col: cols[i % cols.length],
      life: 1.4 + Math.random() * 0.7
    });
  }
}

function stepConfetti(dt) {
  if (confetti.length === 0) return;
  const c = document.getElementById('confetti-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += 680 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) { confetti.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.col;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ==================== SAFE KATEX RENDERER ====================
function typesetMath(el) {
  if (!el || typeof window.renderMathInElement !== 'function') return;
  try {
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  } catch {
    // fallback to plain text
  }
}

// ==================== XP, RANK & BADGES ====================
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
    burstConfetti(70);
    showToast(`🎉 เลเวลอัป! LV.${state.level} — ${getRankTitle(state.level)}`);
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
    burstConfetti(55);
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
  document.getElementById('hud-rank').textContent = getRankTitle(state.level);
  document.getElementById('hud-xp-bar').style.width = `${state.xp}%`;
  document.getElementById('hud-xp-text').textContent = `${state.xp}/100`;
  document.getElementById('hud-streak').textContent = state.streak;
  document.getElementById('hud-chal').textContent = `${doneTot}/${maxTot}`;
  document.getElementById('hud-read').textContent = `${state.readIds.size}/${chapters.length}`;

  const line = document.getElementById('hub-progress-line');
  if (line) {
    line.textContent = `สำรวจแล้ว ${state.visitedIds.size}/${chapters.length} บท · อ่านเข้าใจ ${state.readIds.size}/${chapters.length} บท · ผ่านภารกิจ ${doneTot}/${maxTot} ข้อ`;
  }
  renderDailyQuestCard();
}

function renderDailyQuestCard() {
  const dq = getDailyQuest();
  const doneToday = state.lastDailyDoneDate === dq.dateKey;
  const card = document.getElementById('daily-quest-card');
  if (!card) return;
  card.classList.toggle('done', doneToday);
  document.getElementById('daily-date-label').textContent = `วันที่ ${dq.dateKey}`;
  document.getElementById('daily-done-pill').classList.toggle('hidden', !doneToday);
  document.getElementById('daily-quest-title').textContent = `${dq.ch.icon} บท ${dq.ch.title}: ${dq.chal.t}`;
  document.getElementById('daily-quest-desc').textContent = doneToday
    ? `เยี่ยมมาก! คุณสะสมสตรีคต่อเนื่องแล้ว ${state.streak} วัน`
    : 'กดปุ่มด้านขวาเพื่อเปิดห้องแล็บและทดลองให้ผ่านเงื่อนไขนี้เพื่อรับ +50 XP โบนัส';
  const btn = document.getElementById('btn-go-daily');
  btn.textContent = doneToday ? '🔬 เข้าแล็บซ้ำ' : '🚀 ไปทำภารกิจวันนี้';
}

function getChapterProgressPct(chId) {
  const def = SIM.defs[chId];
  const totalC = def ? def.challenges.length : 3;
  const doneC = (state.doneChallenges[chId] || []).length;
  const readOk = state.readIds.has(chId) ? 1 : 0;
  return Math.round(((doneC + readOk) / (totalC + 1)) * 100);
}

function switchTab(tab) {
  state.tab = tab;
  ['hub', 'games', 'textbook', 'lab', 'tools', 'library', 'formulas'].forEach(t => {
    document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
    document.querySelectorAll(`[data-tab="${t}"]`).forEach(btn => {
      if (btn.classList.contains('mobile-nav-btn')) btn.classList.toggle('active', t === tab);
      else btn.classList.toggle('btn-primary', t === tab);
    });
  });
  if (tab === 'hub') renderHub();
  if (tab === 'textbook') renderTextbook(state.activeTextbookId);
  if (tab === 'lab') SIM.readColors();
  if (tab === 'tools' && window.GOK_TOOLS) window.GOK_TOOLS.refresh();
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
    const hasFullTb = !!TB.fullChapters[ch.id];
    const stars = '★'.repeat(doneC) + '☆'.repeat(Math.max(0, totalC - doneC));
    const gradeClass = ch.grade === 'ม.4' ? 'pill-primary' : (ch.grade === 'ม.5' ? 'pill-purple' : 'pill-warning');
    const pct = Math.round(((doneC + (readOk ? 1 : 0)) / (totalC + 1)) * 100);

    return `
      <div class="chapter-card">
        <div class="space-y" onclick="openLab('${ch.id}')">
          <div class="between">
            <div class="chapter-icon">${ch.icon}</div>
            <div class="row">
              ${hasFullTb ? '<span class="pill pill-gold">📖 ตำราเต็ม</span>' : ''}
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
        <div class="row">
          <button onclick="openLab('${ch.id}')" class="btn btn-primary btn-xs" style="flex:1;">🔬 เข้าแล็บ</button>
          <button onclick="openTextbook('${ch.id}')" class="btn btn-xs">📖 อ่านตำรา</button>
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

// ==================== TEXTBOOK READER MODE ====================
window.openTextbook = function(chapterId, scrollSecId) {
  SFX.click();
  state.activeTextbookId = chapterId;
  saveState();
  switchTab('textbook');
  if (scrollSecId) {
    setTimeout(() => {
      const target = document.getElementById(scrollSecId);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

function renderTextbook(chapterId) {
  const ch = chapters.find(c => c.id === chapterId) || chapters[0];
  const full = TB.fullChapters[ch.id];
  const volInfo = TB.volumes.find(v => v.chapterIds.includes(ch.id)) || TB.volumes[0];

  // Render 6-volume sidebar TOC
  const toc = document.getElementById('tb-toc-list');
  toc.innerHTML = TB.volumes.map(v => `
    <div class="tb-vol-title">${v.title} (${v.grade})</div>
    ${v.chapterIds.map(id => {
      const item = chapters.find(x => x.id === id);
      const isFull = !!TB.fullChapters[id];
      const isRead = state.readIds.has(id);
      const isBm = state.bookmarkedIds.has(id);
      return `
        <button class="tb-ch-btn ${id === ch.id ? 'active' : ''}" onclick="openTextbook('${id}')">
          <span>${item.icon} ${item.title}</span>
          <span class="text-xs">${isBm ? '🔖' : ''}${isRead ? '✅' : (isFull ? '📖' : '')}</span>
        </button>`;
    }).join('')}
  `).join('');

  // Header & controls
  document.getElementById('tb-vol-pill').textContent = `${volInfo.grade} · เล่ม ${volInfo.vol}`;
  const edPill = document.getElementById('tb-edition-pill');
  edPill.textContent = full ? '📖 ตำราฉบับเต็ม (Full Edition)' : '📘 ตำราฉบับสรุปโครงสร้าง';
  edPill.className = `pill ${full ? 'pill-gold' : 'pill-primary'}`;
  document.getElementById('tb-title').textContent = `${ch.icon} ${full ? full.chapterNo + ': ' : ''}${ch.title}`;

  const bmBtn = document.getElementById('btn-tb-bookmark');
  bmBtn.textContent = state.bookmarkedIds.has(ch.id) ? '🔖 คั่นหน้าไว้แล้ว' : '🔖 คั่นหน้า';
  bmBtn.className = `btn btn-xs ${state.bookmarkedIds.has(ch.id) ? 'btn-primary' : ''}`;

  const readBtn = document.getElementById('btn-tb-mark-read');
  const readOk = state.readIds.has(ch.id);
  readBtn.textContent = readOk ? '✅ อ่านจบบทนี้แล้ว' : '✓ อ่านจบบทนี้แล้ว (+20 XP)';
  readBtn.className = `btn btn-sm ${readOk ? 'btn-success' : 'btn-primary'}`;

  const noteArea = document.getElementById('tb-note-input');
  noteArea.value = state.notes[ch.id] || '';

  const article = document.getElementById('tb-article-body');
  article.style.setProperty('--tb-font-size', `${state.tbFontSize}px`);
  const pillsEl = document.getElementById('tb-section-pills');

  if (full) {
    pillsEl.innerHTML = full.sections.map(sec =>
      `<a class="tb-toc-pill" href="#${sec.id}">${sec.code} ${sec.title}</a>`
    ).join('');

    article.innerHTML = `
      <p style="font-size:1.05em;">${full.lead}</p>
      ${full.sections.map(sec => `
        <section id="${sec.id}" class="tb-section">
          <h2 class="tb-sec-heading">${sec.code} ${sec.title}</h2>
          ${(sec.paragraphs || []).map(p => `<p>${p}</p>`).join('')}
          ${sec.math ? `<div class="tb-math-block">${sec.math}</div>` : ''}
          ${(sec.paragraphsAfter || []).map(p => `<p>${p}</p>`).join('')}
          ${sec.table ? `
            <div style="overflow-x:auto;margin:12px 0;">
              <table class="data-table">
                <thead><tr>${sec.table.headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                <tbody>${sec.table.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </div>` : ''}
          ${sec.callout ? `
            <div class="tb-callout ${sec.callout.kind === 'warn' ? 'warn' : ''}">
              <div class="font-bold">${sec.callout.kind === 'warn' ? '⚠️ ' : '💡 '}${sec.callout.title}</div>
              <div class="mt-1">${sec.callout.body}</div>
            </div>` : ''}
          ${sec.example ? `
            <div class="tb-example space-y">
              <div class="font-bold" style="color:var(--success);">✏️ ${sec.example.title}</div>
              <div><strong>โจทย์:</strong> ${sec.example.problem}</div>
              <div><strong>วิธีทำ:</strong>
                <ol style="margin:6px 0 0;padding-left:20px;" class="space-y">
                  ${sec.example.steps.map(st => `<li>${st}</li>`).join('')}
                </ol>
              </div>
              <div class="font-bold" style="color:var(--coin);">คำตอบ: ${sec.example.answer}</div>
            </div>` : ''}
          ${sec.labCta ? `
            <div class="mt-2">
              <button class="btn btn-success btn-sm" onclick="openLab('${sec.labCta.chapterId}')">${sec.labCta.label}</button>
            </div>` : ''}
        </section>
      `).join('')}
    `;
  } else {
    // Auto-structured comprehensive textbook view for Chapters 3–18
    pillsEl.innerHTML = `
      <a class="tb-toc-pill" href="#tb-auto-1">1. หลักการสำคัญ</a>
      <a class="tb-toc-pill" href="#tb-auto-2">2. การพิสูจน์และเงื่อนไข</a>
      <a class="tb-toc-pill" href="#tb-auto-3">3. ประยุกต์ในชีวิตจริง</a>
      <a class="tb-toc-pill" href="#tb-auto-4">4. ศัพท์และสูตรประจำบท</a>
    `;

    article.innerHTML = `
      <p style="font-size:1.05em;">${ch.summary}</p>
      <div class="mt-2"><button class="btn btn-success btn-sm" onclick="openLab('${ch.id}')">🔬 เปิดห้องจำลอง ${ch.title} ควบคู่กับการอ่าน</button></div>

      <section id="tb-auto-1" class="tb-section">
        <h2 class="tb-sec-heading">1. หลักการและทฤษฎีสำคัญ</h2>
        ${ch.theory.map(t => `
          <div class="theory-block mt-2">
            <div class="font-bold" style="color:var(--primary);">${t.heading}</div>
            <p style="margin:4px 0;">${t.body}</p>
            ${t.eq ? `<div class="formula-box">${t.eq}</div>` : ''}
          </div>
        `).join('')}
      </section>

      <section id="tb-auto-2" class="tb-section">
        <h2 class="tb-sec-heading">2. ที่มา การพิสูจน์สูตร และขอบเขตการใช้งาน</h2>
        ${(ch.derivation || []).map(d => `
          <div class="theory-block mt-2">
            <div class="step-badge">${d.step}</div>
            <div>${d.detail}</div>
          </div>
        `).join('')}
        <div class="tb-callout mt-2">
          <div class="font-bold">📌 ขอบเขตและเงื่อนไข</div>
          <div class="mt-1">${ch.conditions || ''}</div>
        </div>
        <div class="tb-callout warn">
          <div class="font-bold">⚠️ จุดที่คนมักเข้าใจผิด</div>
          <div class="mt-1">${ch.pitfall}</div>
        </div>
      </section>

      <section id="tb-auto-3" class="tb-section">
        <h2 class="tb-sec-heading">3. การประยุกต์ในชีวิตจริงและเทคโนโลยี</h2>
        <div class="space-y">
          ${(ch.realWorld || []).map(rw => `
            <div class="real-card">
              <span style="font-size:26px;">${rw.icon}</span>
              <div><div class="font-bold" style="color:var(--primary);">${rw.title}</div><div>${rw.detail}</div></div>
            </div>
          `).join('')}
        </div>
      </section>

      <section id="tb-auto-4" class="tb-section">
        <h2 class="tb-sec-heading">4. คำศัพท์และสูตรสรุปประจำบท</h2>
        <div class="grid-2">
          ${(ch.terms || []).map(tm => `
            <div class="theory-block"><div class="font-bold" style="color:var(--coin);">${tm.word}</div><div class="text-sm mt-1">${tm.def}</div></div>
          `).join('')}
        </div>
        <div class="subcard space-y mt-2">
          ${ch.formulas.map(f => `<div class="between"><span class="muted">${f.label}</span><span class="formula-box">${f.eq}</span></div>`).join('')}
        </div>
      </section>
    `;
  }

  typesetMath(article);
}

// ==================== LAB + DIRECT DRAG + GHOST TRAIL ====================
function initSimParams(def, overrideVals, preserveGhosts = false) {
  simParams = {};
  def.params.forEach(pm => {
    simParams[pm.k] = (overrideVals && overrideVals[pm.k] !== undefined) ? overrideVals[pm.k] : pm.val;
  });
  if (!preserveGhosts) simGhosts = [];
  simState = { ghosts: simGhosts };
  def.reset(simState, simParams);
  simState.ghosts = simGhosts;
  def.step(simState, simParams, 0);
}

window.openLab = function(chapterId, initialTheoryTab = 'quick') {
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

  initSimParams(def, null, false);
  renderLabHeader(ch, def);
  renderPresets(ch);
  renderLabControls(def);
  renderLabChallenges(ch, def);
  renderTheoryPanel(ch);
  switchTab('lab');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function renderLabHeader(ch, def) {
  const gradePill = document.getElementById('lab-grade-pill');
  gradePill.textContent = ch.grade;
  gradePill.className = `pill ${ch.grade === 'ม.4' ? 'pill-primary' : (ch.grade === 'ม.5' ? 'pill-purple' : 'pill-warning')}`;
  document.getElementById('lab-title').textContent = `${ch.icon} ${ch.title}`;

  // Show drag & ghost badges/buttons if supported by this sim
  const hasDrag = typeof def.drag === 'function';
  document.getElementById('lab-drag-pill').classList.toggle('hidden', !hasDrag);
  document.getElementById('sim-canvas').classList.toggle('draggable', hasDrag);

  const hasGhost = typeof def.captureGhost === 'function';
  document.getElementById('btn-sim-ghost').classList.toggle('hidden', !hasGhost);
  document.getElementById('btn-sim-clear-ghost').classList.toggle('hidden', !hasGhost);

  document.getElementById('lab-chapter-strip').innerHTML = chapters.map(item => `
    <button onclick="openLab('${item.id}')" class="btn btn-xs ${item.id === ch.id ? 'btn-primary' : ''}">
      ${item.icon} ${item.title}
    </button>
  `).join('');
}

function renderPresets(ch) {
  const wrap = document.getElementById('sim-presets');
  wrap.innerHTML = (ch.presets || []).map((pr, idx) =>
    `<button class="btn btn-xs" onclick="applyPreset(${idx})">⚡ ${pr.name}</button>`
  ).join('');
}

window.applyPreset = function(idx) {
  const ch = chapters.find(c => c.id === state.activeChapterId);
  const def = SIM.defs[state.activeChapterId];
  if (!ch || !def || !ch.presets[idx]) return;
  SFX.click();
  initSimParams(def, ch.presets[idx].vals, true);
  renderLabControls(def);
  showToast(`โหลดตัวอย่าง: ${ch.presets[idx].name}`);
};

function syncControlUI(def, keys) {
  keys.forEach(k => {
    const pm = def.params.find(x => x.k === k);
    const inp = document.querySelector(`.sim-range[data-k="${k}"]`);
    const lbl = document.getElementById(`lbl-${k}`);
    if (inp) inp.value = simParams[k];
    if (lbl && pm) lbl.textContent = `${simParams[k]} ${pm.unit}`;
  });
}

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
        </label>`;
    }
    return `
      <label class="space-y">
        <div class="between text-xs">
          <span>${pm.label}</span>
          <strong class="tabular" id="lbl-${pm.k}">${simParams[pm.k]} ${pm.unit}</strong>
        </div>
        <input type="range" class="sim-range" data-k="${pm.k}" min="${pm.min}" max="${pm.max}" step="${pm.step}" value="${simParams[pm.k]}" />
      </label>`;
  }).join('');

  ctrl.querySelectorAll('.sim-range').forEach(inp => {
    inp.addEventListener('input', () => {
      const k = inp.dataset.k;
      const pm = def.params.find(x => x.k === k);
      simParams[k] = parseFloat(inp.value);
      document.getElementById(`lbl-${k}`).textContent = `${simParams[k]} ${pm.unit}`;
      def.reset(simState, simParams);
      simState.ghosts = simGhosts;
      def.step(simState, simParams, 0);
    });
  });

  ctrl.querySelectorAll('.sim-opt').forEach(sel => {
    sel.addEventListener('change', () => {
      const k = sel.dataset.k;
      simParams[k] = parseInt(sel.value, 10);
      SFX.click();
      def.reset(simState, simParams);
      simState.ghosts = simGhosts;
      def.step(simState, simParams, 0);
    });
  });
}

// Canvas Direct Drag (Pointer Events -> Mouse + Touch!)
function handleCanvasDrag(e) {
  const def = SIM.defs[state.activeChapterId];
  if (!def || typeof def.drag !== 'function') return;
  const canvas = document.getElementById('sim-canvas');
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
  const changedKeys = def.drag(mx, my, simState, simParams) || [];
  if (changedKeys.length > 0) {
    syncControlUI(def, changedKeys);
    def.reset(simState, simParams);
    simState.ghosts = simGhosts;
    def.step(simState, simParams, 0);
  }
}

const simCanvasEl = document.getElementById('sim-canvas');
simCanvasEl.addEventListener('pointerdown', e => {
  const def = SIM.defs[state.activeChapterId];
  if (!def || typeof def.drag !== 'function') return;
  dragging = true;
  simCanvasEl.setPointerCapture(e.pointerId);
  handleCanvasDrag(e);
});
simCanvasEl.addEventListener('pointermove', e => {
  if (dragging) handleCanvasDrag(e);
});
simCanvasEl.addEventListener('pointerup', () => { dragging = false; });
simCanvasEl.addEventListener('pointercancel', () => { dragging = false; });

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
  if (el) { el.classList.toggle('hidden'); SFX.click(); }
};

function evaluateChallenges() {
  const chId = state.activeChapterId;
  const def = SIM.defs[chId];
  if (!def) return;
  const doneArr = state.doneChallenges[chId] || [];
  let changed = false;
  const dq = getDailyQuest();

  def.challenges.forEach((chal, i) => {
    const met = chal.c(simState, simParams);
    if (met && !doneArr.includes(i)) {
      doneArr.push(i);
      state.doneChallenges[chId] = doneArr;
      changed = true;
      SFX.win();
      burstConfetti(42);
      addXP(25, `ผ่านภารกิจที่ ${i + 1}!`);
    }
    // Check Daily Lab Quest completion (even if user previously finished this challenge on another day!)
    if (met && dq.ch.id === chId && dq.chalIdx === i && state.lastDailyDoneDate !== dq.dateKey) {
      state.lastDailyDoneDate = dq.dateKey;
      state.streak += 1;
      SFX.win();
      burstConfetti(75);
      addXP(50, `🔥 ภารกิจประจำวันสำเร็จ! (Streak ${state.streak} วัน)`);
    }
  });

  if (changed) {
    const ch = chapters.find(c => c.id === chId);
    renderLabChallenges(ch, def);
  }
}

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
        <ul style="margin:4px 0 0;padding-left:18px;" class="text-sm space-y">${ch.tryList.map(t => `<li>${t}</li>`).join('')}</ul>
      </div>
      <div class="subcard" style="border-color:var(--warning);">
        <strong style="color:var(--warning);">⚠️ จุดที่คนมักเข้าใจผิด:</strong>
        <span class="text-sm"> ${ch.pitfall}</span>
      </div>`;
  } else if (state.theoryTab === 'deep') {
    const related = (ch.relatedIds || []).map(id => chapters.find(x => x.id === id)).filter(Boolean);
    body.innerHTML = `
      <div class="text-xs font-bold muted">📐 ที่มาและการพิสูจน์สูตรทีละขั้น:</div>
      <div class="space-y">
        ${(ch.derivation || []).map(d => `<div class="theory-block"><div class="step-badge">${d.step}</div><div class="text-sm">${d.detail}</div></div>`).join('')}
      </div>
      <div class="subcard" style="border-color:var(--purple);">
        <div class="font-bold text-xs" style="color:var(--purple);">📌 ขอบเขตและเงื่อนไขการใช้งาน:</div>
        <div class="text-sm mt-1">${ch.conditions || ''}</div>
      </div>
      ${related.length ? `
        <div class="subcard space-y">
          <div class="font-bold text-xs muted">🔗 เชื่อมโยงกับบทเรียนอื่น (Concept Map):</div>
          <div class="row">${related.map(r => `<button class="btn btn-xs" onclick="openLab('${r.id}')">${r.icon} ${r.title}</button>`).join('')}</div>
        </div>` : ''}`;
  } else if (state.theoryTab === 'real') {
    body.innerHTML = `
      <div class="text-xs font-bold muted">🌍 ฟิสิกส์บทนี้ในชีวิตจริงและเทคโนโลยี:</div>
      <div class="space-y">
        ${(ch.realWorld || []).map(rw => `
          <div class="real-card">
            <span style="font-size:26px;line-height:1;">${rw.icon}</span>
            <div><div class="font-bold text-sm" style="color:var(--primary);">${rw.title}</div><div class="text-sm mt-1">${rw.detail}</div></div>
          </div>`).join('')}
      </div>`;
  } else {
    body.innerHTML = `
      <div class="text-xs font-bold muted">📖 คำศัพท์สำคัญประจำบท:</div>
      <div class="space-y">
        ${(ch.terms || []).map(tm => `<div class="theory-block"><div class="font-bold text-sm" style="color:var(--coin);">${tm.word}</div><div class="text-sm mt-1">${tm.def}</div></div>`).join('')}
      </div>
      <div class="subcard space-y">
        <div class="between">
          <span class="font-bold text-xs muted">📐 สูตรสำคัญประจำบท:</span>
          <button class="btn btn-xs" onclick="openTextbook('${ch.id}')">📖 เปิดตำราบทนี้</button>
        </div>
        ${ch.formulas.map(f => `<div class="between text-sm" style="border-top:1px dashed var(--border);padding-top:6px;"><span class="muted">${f.label}</span><span class="formula-box">${f.eq}</span></div>`).join('')}
      </div>`;
  }
}

function renderReadout(ch, def) {
  const el = document.getElementById('sim-readout');
  el.innerHTML = def.readout(simState, simParams).map(([label, val]) => `
    <div class="subcard"><div class="text-xs muted">${label}</div><div class="font-bold tabular">${val}</div></div>
  `).join('');
  const lf = document.getElementById('live-formula-text');
  if (lf && ch.liveFormula) lf.textContent = ch.liveFormula(simState, simParams);
}

// ==================== ANIMATION LOOP ====================
function tick(now) {
  const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  stepConfetti(rawDt);

  if (state.tab === 'games') {
    if (state.gameTab === 'cannon' && window.GOK_GAMES) {
      window.GOK_GAMES.stepCannon(rawDt);
      window.GOK_GAMES.drawCannon(document.getElementById('game-cannon-canvas'));
    } else if (state.gameTab === 'circuit' && window.GOK_GAMES_EXTRA) {
      window.GOK_GAMES_EXTRA.stepAndDrawCM(rawDt, document.getElementById('game-circuit-canvas'));
    }
  }

  if (state.tab === 'lab') {
    const ch = chapters.find(c => c.id === state.activeChapterId);
    const def = SIM.defs[state.activeChapterId];
    if (ch && def && simCanvasEl) {
      def.step(simState, simParams, (state.playing && !dragging) ? rawDt * state.speed : 0);
      const g = SIM.G(simCanvasEl.getContext('2d'), simCanvasEl.width, simCanvasEl.height);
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

// ==================== GLOBAL SEARCH & LIBRARY ====================
function renderGlobalSearch() {
  const q = document.getElementById('global-search-input').value.trim().toLowerCase();
  const out = document.getElementById('global-search-results');
  if (!q) { out.innerHTML = ''; return; }

  const hits = [];
  const push = (fn, ch, badge, snippet) => { if (hits.length < 14) hits.push({ fn, ch, badge, snippet }); };

  // Search full textbook sections first
  Object.entries(TB.fullChapters).forEach(([chId, full]) => {
    const ch = chapters.find(x => x.id === chId);
    full.sections.forEach(sec => {
      const text = (sec.title + ' ' + (sec.paragraphs || []).join(' ') + ' ' + (sec.example?.problem || '')).toLowerCase();
      if (text.includes(q)) push(`openTextbook('${chId}', '${sec.id}')`, ch, `📖 ตำรา ${sec.code}`, `${sec.code} ${sec.title}`);
    });
  });

  chapters.forEach(ch => {
    if ((ch.title + ch.subtitle + ch.summary).toLowerCase().includes(q)) push(`openLab('${ch.id}', 'quick')`, ch, '📌 บทเรียน', ch.summary.slice(0, 105) + '...');
    (ch.derivation || []).forEach(d => {
      if ((d.step + d.detail).toLowerCase().includes(q)) push(`openLab('${ch.id}', 'deep')`, ch, '🧠 พิสูจน์สูตร', `${d.step}: ${d.detail.slice(0, 90)}...`);
    });
    (ch.realWorld || []).forEach(rw => {
      if ((rw.title + rw.detail).toLowerCase().includes(q)) push(`openLab('${ch.id}', 'real')`, ch, '🌍 ชีวิตจริง', `${rw.title} — ${rw.detail.slice(0, 88)}...`);
    });
    (ch.terms || []).forEach(tm => {
      if ((tm.word + tm.def).toLowerCase().includes(q)) push(`openLab('${ch.id}', 'terms')`, ch, '📖 คำศัพท์', `${tm.word}: ${tm.def}`);
    });
    (ch.formulas || []).forEach(f => {
      if ((f.eq + f.label).toLowerCase().includes(q)) push(`openLab('${ch.id}', 'terms')`, ch, '📐 สูตร', `${f.eq} (${f.label})`);
    });
  });

  if (hits.length === 0) {
    out.innerHTML = `<div class="text-sm muted">ไม่พบคำว่า "${q}" ในคลังความรู้</div>`;
    return;
  }

  out.innerHTML = hits.map(h => `
    <button class="search-hit" onclick="${h.fn}">
      <div class="between"><span class="font-bold text-sm">${h.ch.icon} ${h.ch.title}</span><span class="pill">${h.badge}</span></div>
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
      <div class="between"><span class="font-bold text-sm" style="color:var(--coin);">${g.word}</span><span class="pill">${g.grade}</span></div>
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
  const list = chapters.filter(ch => !q || (ch.title + ch.grade + ch.formulas.map(f => f.eq + f.label).join(' ')).toLowerCase().includes(q));
  const grid = document.getElementById('all-formulas-grid');
  if (list.length === 0) { grid.innerHTML = `<div class="muted text-sm">ไม่พบสูตรที่ตรงกับคำค้นหา</div>`; return; }

  grid.innerHTML = list.map(ch => `
    <div class="subcard space-y">
      <div class="between"><span class="font-bold text-sm">${ch.icon} ${ch.title}</span><span class="pill">${ch.grade}</span></div>
      <div class="space-y">
        ${ch.formulas.map(f => `<div style="border-top:1px dashed var(--border);padding-top:6px;"><div class="formula-box text-sm">${f.eq}</div><div class="text-xs muted">${f.label}</div></div>`).join('')}
      </div>
      <div id="forigin-${ch.id}" class="hint-box hidden space-y">
        <div class="font-bold" style="color:var(--primary);">📐 ที่มาของสูตรบทนี้:</div>
        ${(ch.derivation || []).map(d => `<div><strong>${d.step}</strong>: ${d.detail}</div>`).join('')}
      </div>
      <div class="row">
        <button onclick="document.getElementById('forigin-${ch.id}').classList.toggle('hidden'); SFX.click();" class="btn btn-xs" style="flex:1;">📐 ดูที่มาสูตร</button>
        <button onclick="openLab('${ch.id}')" class="btn btn-xs">🔬 แล็บ</button>
        <button onclick="openTextbook('${ch.id}')" class="btn btn-xs">📖 ตำรา</button>
      </div>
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
document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => { SFX.click(); switchTab(btn.dataset.tab); }));
document.querySelectorAll('#game-subtabs [data-gtab]').forEach(btn => btn.addEventListener('click', () => {
  SFX.click();
  state.gameTab = btn.dataset.gtab;
  ['cannon', 'circuit', 'speed', 'formula', 'paradox'].forEach(g => {
    document.getElementById(`gpanel-${g}`)?.classList.toggle('hidden', g !== state.gameTab);
  });
  document.querySelectorAll('#game-subtabs [data-gtab]').forEach(b => b.classList.toggle('btn-primary', b.dataset.gtab === state.gameTab));
}));

document.querySelectorAll('#tool-subtabs [data-stool]').forEach(btn => btn.addEventListener('click', () => {
  SFX.click();
  state.toolTab = btn.dataset.stool;
  ['cmap', 'flash', 'solver', 'timeline', 'radar'].forEach(s => {
    document.getElementById(`spanel-${s}`)?.classList.toggle('hidden', s !== state.toolTab);
  });
  document.querySelectorAll('#tool-subtabs [data-stool]').forEach(b => b.classList.toggle('btn-primary', b.dataset.stool === state.toolTab));
  if ((state.toolTab === 'radar' || state.toolTab === 'cmap') && window.GOK_TOOLS) window.GOK_TOOLS.refresh();
}));
document.querySelectorAll('#theory-subtabs [data-ttab]').forEach(btn => btn.addEventListener('click', () => {
  SFX.click();
  state.theoryTab = btn.dataset.ttab;
  const ch = chapters.find(c => c.id === state.activeChapterId);
  if (ch) renderTheoryPanel(ch);
}));
document.querySelectorAll('.grade-pill').forEach(p => p.addEventListener('click', () => { SFX.click(); state.gradeFilter = p.dataset.grade; renderHub(); }));

document.getElementById('btn-theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  applyTheme();
  if (state.tab === 'tools' && window.GOK_TOOLS) window.GOK_TOOLS.refresh();
  SFX.click();
});
document.getElementById('btn-sound').addEventListener('click', () => { state.soundOn = !state.soundOn; SFX.set(state.soundOn); saveState(); applyTheme(); if (state.soundOn) SFX.click(); });

document.getElementById('btn-enter-last').addEventListener('click', () => openLab(state.activeChapterId));
document.getElementById('btn-go-daily').addEventListener('click', () => { const dq = getDailyQuest(); openLab(dq.ch.id); });
document.getElementById('btn-back-hub').addEventListener('click', () => { SFX.click(); switchTab('hub'); });
document.getElementById('btn-lab-to-tb').addEventListener('click', () => openTextbook(state.activeChapterId));
document.getElementById('btn-prev-ch').addEventListener('click', () => { const i = chapters.findIndex(c => c.id === state.activeChapterId); openLab(chapters[(i - 1 + chapters.length) % chapters.length].id); });
document.getElementById('btn-next-ch').addEventListener('click', () => { const i = chapters.findIndex(c => c.id === state.activeChapterId); openLab(chapters[(i + 1) % chapters.length].id); });

document.getElementById('btn-sim-play').addEventListener('click', () => {
  state.playing = !state.playing;
  document.getElementById('btn-sim-play').textContent = state.playing ? '⏸ หยุด' : '▶ เล่น';
  SFX.click();
});
document.getElementById('btn-sim-step').addEventListener('click', () => {
  const def = SIM.defs[state.activeChapterId], ch = chapters.find(c => c.id === state.activeChapterId);
  if (!def || !ch) return;
  state.playing = false;
  document.getElementById('btn-sim-play').textContent = '▶ เล่น';
  def.step(simState, simParams, 0.05 * state.speed);
  renderReadout(ch, def);
  SFX.click();
});
document.getElementById('sim-speed').addEventListener('change', e => { state.speed = parseFloat(e.target.value); SFX.click(); });

document.getElementById('btn-sim-ghost').addEventListener('click', () => {
  const def = SIM.defs[state.activeChapterId];
  if (!def || typeof def.captureGhost !== 'function') return;
  simGhosts.push(def.captureGhost(simState));
  if (simGhosts.length > 3) simGhosts.shift();
  simState.ghosts = simGhosts;
  SFX.pop();
  showToast(`👻 เก็บเส้นเทียบแล้ว (${simGhosts.length}/3 เส้น) — ลองปรับค่าใหม่ยิงทับดูเลย!`);
});
document.getElementById('btn-sim-clear-ghost').addEventListener('click', () => {
  simGhosts = [];
  simState.ghosts = simGhosts;
  SFX.click();
  showToast('🧹 ล้างเส้นเทียบเรียบร้อย');
});
document.getElementById('btn-sim-reset').addEventListener('click', () => {
  const def = SIM.defs[state.activeChapterId];
  if (def) { def.reset(simState, simParams); simState.ghosts = simGhosts; def.step(simState, simParams, 0); SFX.click(); }
});
document.getElementById('btn-sim-snap').addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `god-of-knowledge-${state.activeChapterId}.png`;
  link.href = simCanvasEl.toDataURL('image/png');
  link.click();
  SFX.pop();
  showToast('📸 บันทึกภาพการทดลองเรียบร้อย!');
});

function markChapterRead(chId) {
  if (!state.readIds.has(chId)) {
    state.readIds.add(chId);
    SFX.win();
    burstConfetti(35);
    addXP(20, 'อ่านเข้าใจทฤษฎีแล้ว!');
  } else {
    SFX.click();
  }
}

document.getElementById('btn-mark-read').addEventListener('click', () => {
  const ch = chapters.find(c => c.id === state.activeChapterId);
  if (ch) { markChapterRead(ch.id); renderTheoryPanel(ch); }
});
document.getElementById('btn-tb-mark-read').addEventListener('click', () => {
  markChapterRead(state.activeTextbookId);
  renderTextbook(state.activeTextbookId);
});
document.getElementById('btn-tb-open-lab').addEventListener('click', () => openLab(state.activeTextbookId));
document.getElementById('btn-tb-bookmark').addEventListener('click', () => {
  const id = state.activeTextbookId;
  if (state.bookmarkedIds.has(id)) state.bookmarkedIds.delete(id); else state.bookmarkedIds.add(id);
  SFX.click();
  saveState();
  renderTextbook(id);
});
document.getElementById('btn-tb-font-up').addEventListener('click', () => {
  state.tbFontSize = Math.min(22, state.tbFontSize + 1);
  saveState();
  document.getElementById('tb-article-body').style.setProperty('--tb-font-size', `${state.tbFontSize}px`);
});
document.getElementById('btn-tb-font-down').addEventListener('click', () => {
  state.tbFontSize = Math.max(12, state.tbFontSize - 1);
  saveState();
  document.getElementById('tb-article-body').style.setProperty('--tb-font-size', `${state.tbFontSize}px`);
});
document.getElementById('tb-note-input').addEventListener('input', e => {
  state.notes[state.activeTextbookId] = e.target.value;
  saveState();
});

document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!confirm('ต้องการรีเซ็ตความคืบหน้า สตรีค โน้ต และเหรียญตราทั้งหมดหรือไม่?')) return;
  localStorage.removeItem(STORAGE_KEY_V4);
  localStorage.removeItem(STORAGE_KEY_V3);
  localStorage.removeItem(STORAGE_KEY_V2);
  location.reload();
});

document.getElementById('global-search-input').addEventListener('input', renderGlobalSearch);
document.getElementById('glossary-filter').addEventListener('input', renderGlossary);
document.getElementById('formula-search').addEventListener('input', renderAllFormulas);
document.getElementById('conv-type').addEventListener('change', updateConverter);
document.getElementById('conv-val').addEventListener('input', updateConverter);

window.addEventListener('load', () => {
  if (state.tab === 'textbook') typesetMath(document.getElementById('tb-article-body'));
});

// Mini-game reward callback
window.onMiniGameReward = function(xp, reason) {
  burstConfetti(36);
  addXP(xp, reason);
};

// ==================== INIT ====================
applyTheme();
updateHUD();
renderHub();
renderBadges();
renderReferenceTables();
renderGlossary();
updateConverter();
renderAllFormulas();
if (window.GOK_GAMES) window.GOK_GAMES.initGames();
if (window.GOK_GAMES_EXTRA) window.GOK_GAMES_EXTRA.initExtraGames();
if (window.GOK_SOLVER) window.GOK_SOLVER.init();
if (window.GOK_TOOLS) window.GOK_TOOLS.init(getChapterProgressPct);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
switchTab('hub');
requestAnimationFrame(tick);
