// ==================== GOD OF KNOWLEDGE — STUDY TOOLS (CONCEPT MAP, FLASHCARDS, TIMELINE, RADAR) ====================
window.GOK_TOOLS = (() => {
  const FLASH_KEY = 'gok_flash_known_v1';
  let knownCards = new Set();
  try {
    knownCards = new Set(JSON.parse(localStorage.getItem(FLASH_KEY) || '[]'));
  } catch { knownCards = new Set(); }

  function saveKnown() {
    try { localStorage.setItem(FLASH_KEY, JSON.stringify([...knownCards])); } catch {}
  }

  // ---------- 1. INTERACTIVE CONCEPT MAP (18-NODE KNOWLEDGE GRAPH) ----------
  const MAP_POS = {
    // Tier 1: ม.4 (Left / Top-Left)
    vectors: [95, 70], kinematics: [225, 60], newton: [355, 65],
    equilibrium: [120, 165], energy: [255, 165], momentum: [390, 160], projectile: [520, 95],
    // Tier 2: ม.5 (Middle)
    shm: [105, 270], wave: [240, 270], light: [375, 265], sound: [510, 235],
    electrostatics: [640, 110], circuit: [640, 210],
    // Tier 3: ม.6 (Bottom / Right)
    magnetism: [640, 315], heat: [170, 365], fluid: [315, 365],
    atom: [470, 355], nuclear: [615, 395]
  };

  let selectedMapId = 'newton';

  function renderConceptMap(getProgressFn) {
    const wrap = document.getElementById('cmap-svg-wrap');
    const detail = document.getElementById('cmap-detail');
    if (!wrap || !detail) return;
    const { chapters } = window.GOK_DATA;
    const byId = Object.fromEntries(chapters.map(c => [c.id, c]));
    const selCh = byId[selectedMapId] || chapters[0];
    const connected = new Set([selCh.id, ...(selCh.relatedIds || [])]);
    chapters.forEach(c => { if ((c.relatedIds || []).includes(selCh.id)) connected.add(c.id); });

    // Deduplicated edges
    const edges = [];
    const seen = new Set();
    chapters.forEach(c => {
      (c.relatedIds || []).forEach(tid => {
        const key = [c.id, tid].sort().join('--');
        if (!seen.has(key) && MAP_POS[c.id] && MAP_POS[tid]) {
          seen.add(key);
          edges.push([c.id, tid]);
        }
      });
    });

    const gradeColor = g => g === 'ม.4' ? 'var(--primary)' : (g === 'ม.5' ? 'var(--purple)' : 'var(--warning)');

    const svg = `
      <svg viewBox="0 0 740 440" style="width:100%;height:auto;display:block;background:var(--bg);border-radius:8px;border:2px solid var(--border);">
        ${edges.map(([a, b]) => {
          const [x1, y1] = MAP_POS[a], [x2, y2] = MAP_POS[b];
          const hi = (a === selCh.id || b === selCh.id);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="${hi ? 'var(--coin)' : 'var(--border)'}"
            stroke-width="${hi ? 3 : 1.5}"
            stroke-opacity="${hi ? 1 : 0.45}" />`;
        }).join('')}
        ${chapters.map(c => {
          const [x, y] = MAP_POS[c.id] || [80, 80];
          const isSel = c.id === selCh.id;
          const isRel = connected.has(c.id);
          const prog = getProgressFn ? getProgressFn(c.id) : 0;
          const col = gradeColor(c.grade);
          return `
            <g style="cursor:pointer;" onclick="GOK_TOOLS.selectMapNode('${c.id}')">
              ${isSel ? `<circle cx="${x}" cy="${y}" r="28" fill="none" stroke="var(--coin)" stroke-width="3" stroke-dasharray="5,3" />` : ''}
              <circle cx="${x}" cy="${y}" r="22"
                fill="${isSel ? col : 'var(--card)'}"
                stroke="${prog >= 100 ? 'var(--success)' : col}"
                stroke-width="${isSel ? 3 : (isRel ? 2.5 : 1.5)}"
                opacity="${isRel ? 1 : 0.45}" />
              <text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17">${c.icon}</text>
              <text x="${x}" y="${y + 35}" text-anchor="middle" font-size="10.5" font-weight="700"
                fill="${isRel ? 'var(--fg)' : 'var(--muted)'}">${c.title.slice(0, 14)}</text>
            </g>`;
        }).join('')}
      </svg>`;
    wrap.innerHTML = svg;

    const relChapters = [...connected].filter(id => id !== selCh.id).map(id => byId[id]).filter(Boolean);
    detail.innerHTML = `
      <div class="between">
        <div class="row">
          <span style="font-size:24px;">${selCh.icon}</span>
          <div>
            <span class="pill">${selCh.grade}</span>
            <span class="font-bold text-lg" style="margin-left:6px;">${selCh.title}</span>
          </div>
        </div>
        <div class="row">
          <button class="btn btn-xs btn-primary" onclick="openLab('${selCh.id}')">🔬 เปิดแล็บ</button>
          <button class="btn btn-xs btn-success" onclick="openTextbook('${selCh.id}')">📖 เปิดตำรา</button>
        </div>
      </div>
      <div class="text-sm muted mt-1">${selCh.summary}</div>
      <div class="mt-2">
        <span class="text-xs font-bold muted">🔗 บทที่เชื่อมโยงโดยตรง (${relChapters.length} บท): </span>
        <div class="row mt-1">
          ${relChapters.map(r => `<button class="btn btn-xs" onclick="GOK_TOOLS.selectMapNode('${r.id}')">${r.icon} ${r.title}</button>`).join('')}
        </div>
      </div>`;
  }

  // ---------- 2. SMART SPACED-REPETITION FLASHCARDS ----------
  let allCards = [];
  let flashFilter = 'all';
  let flashDeck = [];
  let flashIdx = 0;
  let flashFlipped = false;

  function buildFlashDeck() {
    const { chapters } = window.GOK_DATA;
    if (allCards.length === 0) {
      chapters.forEach(ch => {
        (ch.terms || []).forEach((tm, i) => {
          allCards.push({
            id: `${ch.id}_t_${i}`, grade: ch.grade, chId: ch.id, chTitle: ch.title, icon: ch.icon,
            type: '📖 คำศัพท์', front: tm.word, back: tm.def
          });
        });
        if (ch.formulas && ch.formulas[0]) {
          allCards.push({
            id: `${ch.id}_f_0`, grade: ch.grade, chId: ch.id, chTitle: ch.title, icon: ch.icon,
            type: '📐 สูตรหลัก', front: `สูตร "${ch.formulas[0].label}" (${ch.title}) คืออะไร?`, back: ch.formulas[0].eq
          });
        }
      });
    }
    flashDeck = allCards.filter(c => {
      if (flashFilter === 'unknown') return !knownCards.has(c.id);
      if (flashFilter === 'all') return true;
      return c.grade === flashFilter;
    });
    if (flashDeck.length === 0) flashDeck = [...allCards];
    flashIdx = flashIdx % flashDeck.length;
    flashFlipped = false;
    renderFlashcards();
  }

  function renderFlashcards() {
    const root = document.getElementById('flash-root');
    if (!root) return;
    const card = flashDeck[flashIdx];
    const knownCount = allCards.filter(c => knownCards.has(c.id)).length;
    const isKnown = knownCards.has(card.id);

    root.innerHTML = `
      <div class="between">
        <div class="row">
          ${[['all', 'ทั้งหมด'], ['unknown', 'ยังไม่จำ'], ['ม.4', 'ม.4'], ['ม.5', 'ม.5'], ['ม.6', 'ม.6']].map(([k, lbl]) =>
            `<button class="btn btn-xs ${flashFilter === k ? 'btn-primary' : ''}" onclick="GOK_TOOLS.setFlashFilter('${k}')">${lbl}</button>`
          ).join('')}
        </div>
        <span class="pill pill-success tabular">จำได้แล้ว ${knownCount} / ${allCards.length} ใบ</span>
      </div>

      <div class="flash-card ${flashFlipped ? 'flipped' : ''}" onclick="GOK_TOOLS.flipFlash()">
        <div class="between">
          <span class="pill">${card.icon} ${card.chTitle} (${card.grade})</span>
          <span class="pill ${isKnown ? 'pill-success' : 'pill-warning'}">${isKnown ? 'จำได้แล้ว ✅' : card.type}</span>
        </div>
        <div class="flash-face">
          ${!flashFlipped
            ? `<div class="text-xs muted">คำถาม / คำศัพท์ (${flashIdx + 1}/${flashDeck.length})</div>
               <div class="font-bold text-xl mt-2">${card.front}</div>
               <div class="text-xs muted mt-2">👆 คลิกการ์ดเพื่อพลิกดูเฉลย</div>`
            : `<div class="text-xs" style="color:var(--success);font-weight:700;">เฉลย / นิยาม</div>
               <div class="font-bold text-lg mt-2">${card.back}</div>`
          }
        </div>
      </div>

      <div class="between">
        <div class="row">
          <button class="btn btn-sm" onclick="GOK_TOOLS.rateFlash(false)">😅 ยังไม่แม่น (วนถามใหม่)</button>
          <button class="btn btn-sm btn-success" onclick="GOK_TOOLS.rateFlash(true)">✅ จำได้แล้ว! (+5 XP)</button>
        </div>
        <div class="row">
          <button class="btn btn-xs" onclick="GOK_TOOLS.shuffleFlash()">🎲 สุ่มการ์ด</button>
          <button class="btn btn-xs" onclick="openTextbook('${card.chId}')">📖 อ่านบทนี้</button>
        </div>
      </div>`;
  }

  // ---------- 3. PHYSICIST TIMELINE ----------
  let eraFilter = 'ทั้งหมด';
  function renderTimeline() {
    const root = document.getElementById('timeline-root');
    if (!root || !window.GOK_HISTORY) return;
    const eras = ['ทั้งหมด', ...new Set(window.GOK_HISTORY.map(x => x.era))];
    const list = eraFilter === 'ทั้งหมด' ? window.GOK_HISTORY : window.GOK_HISTORY.filter(x => x.era === eraFilter);

    root.innerHTML = `
      <div class="nowrap-scroll">
        ${eras.map(e => `<button class="btn btn-xs ${e === eraFilter ? 'btn-primary' : ''}" onclick="GOK_TOOLS.setEra('${e}')">${e}</button>`).join('')}
      </div>
      <div class="timeline-list space-y mt-2">
        ${list.map(h => `
          <div class="real-card">
            <div class="tl-year px-font">${h.year < 0 ? `${Math.abs(h.year)} BC` : h.year}</div>
            <div style="flex:1;">
              <div class="between">
                <div class="font-bold">${h.icon} ${h.name} — <span style="color:var(--primary);">${h.discovery}</span></div>
                <span class="pill">${h.era}</span>
              </div>
              <div class="text-sm muted mt-1">${h.story}</div>
              <div class="row mt-2">
                <button class="btn btn-xs btn-primary" onclick="openLab('${h.chId}')">🔬 ทดลองเรื่องนี้</button>
                <button class="btn btn-xs" onclick="openTextbook('${h.chId}')">📖 อ่านตำรา</button>
              </div>
            </div>
          </div>`).join('')}
      </div>`;
  }

  // ---------- 4. MASTERY RADAR & ANALYTICS DASHBOARD ----------
  const PILLARS = [
    { name: 'กลศาสตร์พื้นฐาน', ids: ['vectors', 'kinematics', 'newton'] },
    { name: 'พลังงาน & การชน', ids: ['equilibrium', 'energy', 'momentum', 'projectile'] },
    { name: 'คลื่น แสง เสียง', ids: ['shm', 'wave', 'light', 'sound'] },
    { name: 'ไฟฟ้า & แม่เหล็ก', ids: ['electrostatics', 'circuit', 'magnetism'] },
    { name: 'ความร้อน & ของไหล', ids: ['heat', 'fluid'] },
    { name: 'อะตอม & นิวเคลียร์', ids: ['atom', 'nuclear'] }
  ];

  function renderDashboard(getProgressFn) {
    const canvas = document.getElementById('radar-canvas');
    const summary = document.getElementById('radar-summary');
    if (!canvas || !summary) return;
    const { chapters } = window.GOK_DATA;

    const scores = PILLARS.map(pl => {
      const avg = pl.ids.reduce((acc, id) => acc + (getProgressFn ? getProgressFn(id) : 0), 0) / pl.ids.length;
      return { ...pl, pct: Math.round(avg) };
    });

    // Draw hexagonal radar chart
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.34;
    const st = getComputedStyle(document.body);
    const bg = st.getPropertyValue('--bg').trim();
    const border = st.getPropertyValue('--border').trim();
    const fg = st.getPropertyValue('--fg').trim();
    const primary = st.getPropertyValue('--primary').trim();
    const coin = st.getPropertyValue('--coin').trim();

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const pt = (i, frac) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return [cx + Math.cos(a) * R * frac, cy + Math.sin(a) * R * frac];
    };

    // Grid rings
    [0.25, 0.5, 0.75, 1].forEach(f => {
      ctx.strokeStyle = border;
      ctx.lineWidth = f === 1 ? 2 : 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const [x, y] = pt(i, f);
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    });

    // Spokes + labels
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    scores.forEach((sc, i) => {
      const [x, y] = pt(i, 1);
      ctx.strokeStyle = border;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      const [lx, ly] = pt(i, 1.24);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.fillText(`${sc.name}`, lx, ly);
      ctx.fillStyle = coin;
      ctx.fillText(`${sc.pct}%`, lx, ly + 15);
    });

    // Data polygon
    ctx.fillStyle = primary + '44';
    ctx.strokeStyle = primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    scores.forEach((sc, i) => {
      const [x, y] = pt(i, Math.max(0.08, sc.pct / 100));
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Find weakest chapter to recommend next
    let weakestCh = chapters[0], minP = 101;
    chapters.forEach(c => {
      const p = getProgressFn ? getProgressFn(c.id) : 0;
      if (p < minP) { minP = p; weakestCh = c; }
    });
    const overall = Math.round(scores.reduce((a, b) => a + b.pct, 0) / scores.length);

    summary.innerHTML = `
      <div class="subcard">
        <div class="text-xs muted">ความเชี่ยวชาญรวม ม.4–ม.6</div>
        <div class="font-bold text-xl" style="color:var(--primary);">${overall}%</div>
      </div>
      <div class="space-y">
        ${scores.map(sc => `
          <div>
            <div class="between text-xs"><span>${sc.name}</span><strong class="tabular">${sc.pct}%</strong></div>
            <div class="xp-track wide mt-1"><div class="xp-fill ${sc.pct >= 100 ? 'success' : ''}" style="width:${sc.pct}%"></div></div>
          </div>`).join('')}
      </div>
      <div class="subcard space-y" style="border-color:var(--coin);">
        <div class="text-xs font-bold" style="color:var(--coin);">🎯 บทแนะนำถัดไป (ความคืบหน้าน้อยสุด)</div>
        <div class="font-bold">${weakestCh.icon} ${weakestCh.title} (${minP}%)</div>
        <div class="row">
          <button class="btn btn-xs btn-primary" onclick="openLab('${weakestCh.id}')">🔬 ลุยแล็บบทนี้</button>
          <button class="btn btn-xs btn-success" onclick="openTextbook('${weakestCh.id}')">📖 อ่านตำรา</button>
        </div>
      </div>`;
  }

  let progressCb = null;

  return {
    init(getProgressFn) {
      progressCb = getProgressFn;
      renderConceptMap(progressCb);
      buildFlashDeck();
      renderTimeline();
      renderDashboard(progressCb);
    },
    refresh() {
      renderConceptMap(progressCb);
      renderDashboard(progressCb);
    },
    selectMapNode(id) {
      selectedMapId = id;
      SFX.click();
      renderConceptMap(progressCb);
    },
    setFlashFilter(f) {
      flashFilter = f;
      flashIdx = 0;
      SFX.click();
      buildFlashDeck();
    },
    flipFlash() {
      flashFlipped = !flashFlipped;
      SFX.click();
      renderFlashcards();
    },
    rateFlash(known) {
      const card = flashDeck[flashIdx];
      if (known) {
        const wasNew = !knownCards.has(card.id);
        knownCards.add(card.id);
        saveKnown();
        if (wasNew && typeof window.onMiniGameReward === 'function') window.onMiniGameReward(5, 'จำแฟลชการ์ดได้!');
        else SFX.pop();
      } else {
        knownCards.delete(card.id);
        saveKnown();
        SFX.click();
      }
      flashIdx = (flashIdx + 1) % flashDeck.length;
      flashFlipped = false;
      renderFlashcards();
    },
    shuffleFlash() {
      flashDeck.sort(() => Math.random() - 0.5);
      flashIdx = 0;
      flashFlipped = false;
      SFX.click();
      renderFlashcards();
    },
    setEra(e) {
      eraFilter = e;
      SFX.click();
      renderTimeline();
    }
  };
})();
