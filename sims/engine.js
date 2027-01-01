// ==================== 8-BIT SOUND FX ====================
window.SFX = (() => {
  let ctx = null;
  let on = true;
  function tone(f, d, type = 'square', vol = 0.05, delay = 0) {
    if (!on) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      const t0 = ctx.currentTime + delay;
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(gn);
      gn.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + d + 0.02);
    } catch (e) { /* audio not available */ }
  }
  return {
    set(v) { on = !!v; },
    isOn() { return on; },
    click() { tone(520, 0.05, 'square', 0.03); },
    pop() { tone(880, 0.08, 'triangle', 0.05); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.05, i * 0.08)); }
  };
})();

// ==================== SIMULATION ENGINE ====================
// Each sim: { id, params[], reset(s,p), step(s,p,dt), draw(g,s,p), readout(s,p), challenges[] }
// step() is called every frame; dt = 0 while paused so derived values stay fresh.
window.SIM = (() => {
  const defs = {};
  const C = {};

  function readColors() {
    const st = getComputedStyle(document.body);
    ['bg', 'card', 'secondary', 'border', 'fg', 'muted', 'primary', 'success', 'warning', 'error', 'purple', 'accent', 'coin']
      .forEach(k => { C[k] = st.getPropertyValue('--' + k).trim(); });
  }

  function G(ctx, W, H) {
    const g = {
      ctx, W, H, C,
      clear(grid = true) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);
        if (!grid) return;
        ctx.strokeStyle = C.border + '40';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < W; x += 40) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
        for (let y = 0; y < H; y += 40) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
        ctx.stroke();
      },
      rect(x, y, w, h, fill, stroke, lw = 2) {
        if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
      },
      circle(x, y, r, fill, stroke, lw = 2) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      },
      line(x1, y1, x2, y2, col, lw = 2, dash) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      },
      arrow(x1, y1, x2, y2, col, lw = 3, label) {
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 3) return;
        const a = Math.atan2(y2 - y1, x2 - x1);
        const hs = Math.min(13, len * 0.6);
        g.line(x1, y1, x2 - Math.cos(a) * hs * 0.6, y2 - Math.sin(a) * hs * 0.6, col, lw);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - hs * Math.cos(a - 0.45), y2 - hs * Math.sin(a - 0.45));
        ctx.lineTo(x2 - hs * Math.cos(a + 0.45), y2 - hs * Math.sin(a + 0.45));
        ctx.closePath();
        ctx.fill();
        if (label) g.text(label, x2 + Math.cos(a) * 16, y2 + Math.sin(a) * 16 + 5, col, 14, 'center');
      },
      text(t, x, y, col = C.fg, size = 14, align = 'left') {
        ctx.font = `700 ${size}px "Noto Sans Thai", "Segoe UI", sans-serif`;
        ctx.textAlign = align;
        ctx.fillStyle = col;
        ctx.fillText(t, x, y);
        ctx.textAlign = 'left';
      },
      ground(y) {
        ctx.fillStyle = C.secondary;
        ctx.fillRect(0, y, W, H - y);
        g.line(0, y, W, y, C.border, 3);
      },
      panel(x, y, w, h) {
        ctx.fillStyle = C.card + 'e6';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = C.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
      }
    };
    return g;
  }

  return { defs, C, readColors, G, add(d) { defs[d.id] = d; } };
})();
