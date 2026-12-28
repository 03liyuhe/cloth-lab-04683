/* 织物工坊 — 界面与渲染 (app.js)
 * 对外暴露确定性控制接口 window.__cloth，供 Playwright 验收脚本使用。
 */
(function () {
  'use strict';

  const PRESETS = window.CLOTH_PRESETS;
  const ORDER = window.CLOTH_PRESET_ORDER;
  const Engine = window.ClothEngine;
  const WORLD = { w: 1000, h: 760 };
  const DT_MS = 1000 / 60;

  const HEAT_STOPS = ['#2dd4bf', '#38bdf8', '#fbbf24', '#fb7185'];
  const HEAT_PALETTE = (function () {
    const out = [];
    for (let i = 0; i < 24; i++) {
      const t = i / 23 * 3;
      const seg = Math.min(2, Math.floor(t));
      const f = t - seg;
      const c0 = hex(HEAT_STOPS[seg]);
      const c1 = hex(HEAT_STOPS[seg + 1]);
      out.push('rgb(' + Math.round(c0[0] + (c1[0] - c0[0]) * f) + ',' +
        Math.round(c0[1] + (c1[1] - c0[1]) * f) + ',' +
        Math.round(c0[2] + (c1[2] - c0[2]) * f) + ')');
    }
    return out;
  })();

  function hex(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }

  // ---------- DOM ----------
  const el = {};
  const ids = [
    'stage', 'sceneName', 'sceneSub', 'sceneDesc',
    'fpsTop', 'statusText', 'chipParticles', 'chipConstraints', 'chipBroken',
    'statFps', 'statSteps', 'statParticles', 'statConstraints', 'statAlive', 'statBroken',
    'statStrain', 'statStepMs', 'stressFill', 'stressValue',
    'btn-pause', 'btn-step', 'btn-reset', 'btn-pause-label',
    'ctrl-gravity', 'ctrl-wind', 'ctrl-friction', 'ctrl-iterations', 'ctrl-tear', 'ctrl-timescale',
    'val-gravity', 'val-wind', 'val-friction', 'val-iterations', 'val-tear', 'val-timescale',
    'tgl-constraints', 'tgl-particles', 'tgl-heatmap', 'tgl-wind',
    'stageStatus', 'stressBar', 'dragHint'
  ];
  ids.forEach(function (id) { el[id] = document.getElementById(id); });

  const canvas = el.stage;
  const ctx = canvas.getContext('2d');
  const view = { dpr: 1, cw: 1, ch: 1, scale: 1, offX: 0, offY: 0 };

  // ---------- State ----------
  const state = {
    presetId: 'flag',
    preset: PRESETS.flag,
    params: {
      gravity: 240, wind: 330, windFreq: 0.55, friction: 0.996,
      iterations: 4, tearRatio: 1.8, tearing: false, timeScale: 1
    },
    toggles: { constraints: true, particles: true, heatmap: true, windField: true },
    auto: true,
    running: true,
    fps: 60,
    frameMs: 16.7,
    lastStepMs: 0,
    acc: 0,
    dragIndex: -1,
    hoverIndex: -1,
    dragging: false,
    lastDomUpdate: 0
  };

  function engineParams() {
    return {
      gravity: Number(state.params.gravity),
      wind: Number(state.params.wind),
      windFreq: Number(state.params.windFreq),
      friction: Number(state.params.friction),
      iterations: Number(state.params.iterations),
      tearRatio: Number(state.params.tearRatio),
      tearing: !!state.params.tearing
    };
  }

  let engine = new Engine(state.preset, engineParams());

  // ---------- Canvas sizing ----------
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.floor(rect.width));
    const ch = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    view.cw = cw;
    view.ch = ch;
    view.dpr = dpr;
    view.scale = Math.min(cw / WORLD.w, ch / WORLD.h);
    view.offX = (cw - WORLD.w * view.scale) / 2;
    view.offY = (ch - WORLD.h * view.scale) / 2;
  }

  // ---------- Rendering ----------
  const windPath = new Path2D();
  let lastWindRender = -1;

  function render() {
    resizeCanvas();
    const dpr = view.dpr, cw = view.cw, ch = view.ch;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.offX, dpr * view.offY);

    // world backdrop
    const bg = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
    bg.addColorStop(0, '#0b1119');
    bg.addColorStop(0.55, '#0c141d');
    bg.addColorStop(1, '#0a1017');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);

    // grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
    ctx.beginPath();
    for (let gx = 0; gx <= WORLD.w; gx += 50) { ctx.moveTo(gx, 0); ctx.lineTo(gx, WORLD.h); }
    for (let gy = 0; gy <= WORLD.h; gy += 50) { ctx.moveTo(0, gy); ctx.lineTo(WORLD.w, gy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.10)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, WORLD.w - 2, WORLD.h - 2);

    // wind field arrows
    if (state.toggles.windField) {
      const wNow = engine.windNow || 0;
      const len = Math.max(-60, Math.min(60, wNow * 0.16));
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.14)';
      ctx.fillStyle = 'rgba(94, 234, 212, 0.14)';
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
          const cx = 140 + col * 180;
          const cy = 110 + row * 130;
          ctx.beginPath();
          ctx.moveTo(cx - len * 0.5, cy);
          ctx.lineTo(cx + len * 0.5, cy);
          ctx.stroke();
          if (Math.abs(len) > 3) {
            const dir = len > 0 ? 1 : -1;
            ctx.beginPath();
            ctx.moveTo(cx + len * 0.5, cy);
            ctx.lineTo(cx + len * 0.5 - dir * 7, cy - 4);
            ctx.lineTo(cx + len * 0.5 - dir * 7, cy + 4);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    }

    const x = engine.x, y = engine.y, pinned = engine.pinned;
    const cA = engine.cA, cB = engine.cB, cRest = engine.cRest, cAlive = engine.cAlive;
    const cCount = engine.cCount;

    // constraints (plain or stress heat)
    if (state.toggles.heatmap) {
      const buckets = [];
      for (let b = 0; b < 24; b++) buckets.push(new Path2D());
      for (let c = 0; c < cCount; c++) {
        if (!cAlive[c]) continue;
        const a = cA[c], b = cB[c];
        const dx = x[b] - x[a], dy = y[b] - y[a];
        const d = Math.sqrt(dx * dx + dy * dy);
        const strain = d / cRest[c] - 1;
        let idx = Math.floor(strain / window.CLOTH_MAX_STRAIN_REF * 23);
        if (idx < 0) idx = 0; else if (idx > 23) idx = 23;
        const p = buckets[idx];
        p.moveTo(x[a], y[a]);
        p.lineTo(x[b], y[b]);
      }
      ctx.lineWidth = 1.15;
      for (let b = 0; b < 24; b++) {
        ctx.strokeStyle = HEAT_PALETTE[b];
        ctx.globalAlpha = 0.78;
        ctx.stroke(buckets[b]);
      }
      ctx.globalAlpha = 1;
    } else if (state.toggles.constraints) {
      const path = new Path2D();
      for (let c = 0; c < cCount; c++) {
        if (!cAlive[c]) continue;
        const a = cA[c], b = cB[c];
        path.moveTo(x[a], y[a]);
        path.lineTo(x[b], y[b]);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.stroke(path);
    }

    // particles
    if (state.toggles.particles) {
      const dots = new Path2D();
      for (let i = 0; i < engine.n; i++) {
        if (pinned[i]) continue;
        dots.rect(x[i] - 1.25, y[i] - 1.25, 2.5, 2.5);
      }
      ctx.fillStyle = 'rgba(186, 230, 253, 0.62)';
      ctx.fill(dots);
    }

    // pinned markers
    ctx.lineWidth = 1.6;
    for (let i = 0; i < engine.n; i++) {
      if (!pinned[i]) continue;
      ctx.beginPath();
      ctx.arc(x[i], y[i], 3.6, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();
    }

    // hover / drag ring
    const hi = state.dragIndex >= 0 ? state.dragIndex : state.hoverIndex;
    if (hi >= 0 && hi < engine.n) {
      ctx.beginPath();
      ctx.arc(x[hi], y[hi], 10, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = state.dragIndex >= 0 ? '#fb7185' : 'rgba(94, 234, 212, 0.9)';
      ctx.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- Telemetry / DOM ----------
  function fmt(v, digits) {
    return Number(v).toFixed(digits == null ? 0 : digits);
  }

  function updateDom(now) {
    if (now - state.lastDomUpdate < 120) return;
    state.lastDomUpdate = now;
    const counts = engine.getCounts();
    const fps = state.running ? Math.round(state.fps) : 0;
    el.fpsTop.textContent = String(fps);
    el.statFps.textContent = String(fps);
    el.statSteps.textContent = String(engine.steps);
    el.statParticles.textContent = String(counts.particles);
    el.statConstraints.textContent = String(counts.constraints);
    el.statAlive.textContent = String(counts.aliveConstraints);
    el.statBroken.textContent = String(counts.broken);
    el.chipParticles.textContent = String(counts.particles);
    el.chipConstraints.textContent = String(counts.constraints);
    el.chipBroken.textContent = String(counts.broken);
    el.statStrain.textContent = (engine.maxStrain * 100).toFixed(2) + '%';
    el.statStepMs.textContent = state.lastStepMs.toFixed(2) + ' ms';
    const pct = Math.min(100, Math.round(engine.maxStrain / window.CLOTH_MAX_STRAIN_REF * 100));
    el.stressFill.style.width = pct + '%';
    el.stressValue.textContent = pct + '%';
    el.stressFill.style.background = pct > 75 ? 'var(--danger)' : pct > 40 ? 'var(--amber)' : 'var(--accent)';
    el.statusText.textContent = state.running ? (state.auto ? '运行中' : '手动') : '已暂停';
    el.stageStatus.textContent = state.running ? (state.auto ? 'S IMULATING' : 'MANUAL STEP') : 'PAUSED';
  }

  function syncControls() {
    const p = state.params;
    const set = function (id, val, text) {
      const c = el[id];
      if (c) c.value = String(val);
      const t = el['val-' + id.replace('ctrl-', '')];
      if (t) t.textContent = text != null ? text : String(val);
    };
    set('ctrl-gravity', p.gravity, String(Math.round(p.gravity)));
    set('ctrl-wind', p.wind, String(Math.round(p.wind)));
    set('ctrl-friction', p.friction, Number(p.friction).toFixed(3));
    set('ctrl-iterations', p.iterations, String(Math.round(p.iterations)));
    set('ctrl-tear', p.tearRatio, Number(p.tearRatio).toFixed(2));
    set('ctrl-timescale', p.timeScale, Number(p.timeScale).toFixed(2) + '×');
    el['tgl-constraints'].checked = state.toggles.constraints;
    el['tgl-particles'].checked = state.toggles.particles;
    el['tgl-heatmap'].checked = state.toggles.heatmap;
    el['tgl-wind'].checked = state.toggles.windField;
  }

  function applyPreset(id) {
    if (!PRESETS[id]) return;
    state.presetId = id;
    state.preset = PRESETS[id];
    const d = window.ClothPresetUtil.defaults(state.preset);
    state.params = Object.assign({
      windFreq: state.preset.windFreq, timeScale: 1
    }, d);
    engine.setPreset(state.preset, engineParams());
    el.sceneName.textContent = state.preset.name;
    el.sceneSub.textContent = state.preset.subtitle;
    el.sceneDesc.textContent = state.preset.description;
    document.querySelectorAll('.preset').forEach(function (b) {
      const on = b.dataset.preset === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    document.body.dataset.preset = id;
    syncControls();
    state.lastDomUpdate = -1e9; updateDom(performance.now());
    render();
  }

  function toggleRun(force) {
    state.running = typeof force === 'boolean' ? force : !state.running;
    if (state.running) state.acc = 0;
    el['btn-pause-label'].textContent = state.running ? '暂停' : '继续';
    el['btn-pause'].setAttribute('aria-pressed', state.running ? 'false' : 'true');
    state.lastDomUpdate = -1e9; updateDom(performance.now());
  }

  function resetScene() {
    engine.reset();
    state.acc = 0;
    state.dragIndex = -1;
    state.dragging = false;
    state.lastDomUpdate = -1e9; updateDom(performance.now());
    render();
  }

  // ---------- Pointer interaction ----------
  function toWorld(ev) {
    const rect = canvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    return {
      x: (sx - view.offX) / view.scale,
      y: (sy - view.offY) / view.scale
    };
  }

  function nearest(ev, maxDist) {
    const w = toWorld(ev);
    const x = engine.x, y = engine.y;
    let best = -1, bd = (maxDist || 22) * (maxDist || 22);
    for (let i = 0; i < engine.n; i++) {
      const dx = x[i] - w.x, dy = y[i] - w.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = i; }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', function (ev) {
    const idx = nearest(ev);
    if (idx < 0) return;
    canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId);
    if (ev.shiftKey) {
      engine.unpin(idx);
      state.hoverIndex = idx;
      render();
      return;
    }
    state.dragging = true;
    state.dragIndex = idx;
    const w = toWorld(ev);
    engine.dragPin(idx, w.x, w.y);
    el.dragHint.textContent = '已钉住质点 #' + idx + '，拖动中…';
    render();
  });

  canvas.addEventListener('pointermove', function (ev) {
    if (state.dragging && state.dragIndex >= 0) {
      const w = toWorld(ev);
      engine.dragPin(state.dragIndex, w.x, w.y);
      render();
      return;
    }
    const idx = nearest(ev, 18);
    if (idx !== state.hoverIndex) {
      state.hoverIndex = idx;
      canvas.style.cursor = idx >= 0 ? 'grab' : 'default';
      render();
    }
  });

  function endDrag(ev) {
    if (!state.dragging) return;
    state.dragging = false;
    const idx = state.dragIndex;
    state.dragIndex = -1;
    if (idx >= 0) {
      el.dragHint.textContent = '质点 #' + idx + ' 已钉住（Shift+点击可解除）';
    }
    if (ev && canvas.releasePointerCapture) {
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    render();
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', function () {
    if (!state.dragging) { state.hoverIndex = -1; canvas.style.cursor = 'default'; }
  });
  canvas.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    const idx = nearest(ev);
    if (idx >= 0) { engine.unpin(idx); render(); }
  });

  // ---------- Control wiring ----------
  document.querySelectorAll('.preset').forEach(function (btn) {
    btn.addEventListener('click', function () { applyPreset(btn.dataset.preset); });
  });

  function bindRange(id, key, digits, formatter) {
    const input = el[id];
    input.addEventListener('input', function () {
      const v = parseFloat(input.value);
      state.params[key] = v;
      const span = el['val-' + key];
      if (span) span.textContent = formatter ? formatter(v) : (digits != null ? v.toFixed(digits) : String(v));
      engine.setParams(engineParams());
    });
  }
  bindRange('ctrl-gravity', 'gravity', 0, function (v) { return String(Math.round(v)); });
  bindRange('ctrl-wind', 'wind', 0, function (v) { return String(Math.round(v)); });
  bindRange('ctrl-friction', 'friction', 3, function (v) { return v.toFixed(3); });
  bindRange('ctrl-iterations', 'iterations', 0, function (v) { return String(Math.round(v)); });
  bindRange('ctrl-tear', 'tearRatio', 2, function (v) { return v.toFixed(2); });
  bindRange('ctrl-timescale', 'timeScale', 2, function (v) { return v.toFixed(2) + '×'; });

  el['btn-pause'].addEventListener('click', function () { toggleRun(); });
  el['btn-step'].addEventListener('click', function () { api.step(1); });
  el['btn-reset'].addEventListener('click', function () { resetScene(); });

  [['tgl-constraints', 'constraints'], ['tgl-particles', 'particles'], ['tgl-heatmap', 'heatmap'], ['tgl-wind', 'windField']].forEach(function (pair) {
    el[pair[0]].addEventListener('change', function () {
      state.toggles[pair[1]] = el[pair[0]].checked;
      render();
    });
  });

  window.addEventListener('keydown', function (ev) {
    const t = ev.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (ev.code === 'Space') {
      if (t && t.tagName === 'BUTTON') return;
      ev.preventDefault();
      toggleRun();
    } else if (ev.key === 'r' || ev.key === 'R') {
      resetScene();
    } else if (ev.key === 's' || ev.key === 'S') {
      api.step(1);
    } else if (ev.key >= '1' && ev.key <= '4') {
      applyPreset(ORDER[Number(ev.key) - 1]);
    }
  });

  window.addEventListener('resize', render);

  // ---------- Deterministic control API ----------
  const api = {
    version: '1.0.0',
    setAuto: function (flag) { state.auto = !!flag; state.acc = 0; state.lastDomUpdate = -1e9; updateDom(performance.now()); return state.auto; },
    isAuto: function () { return state.auto; },
    pause: function () { toggleRun(false); return state.running; },
    resume: function () { toggleRun(true); return state.running; },
    isRunning: function () { return state.running; },
    setPreset: function (id) { applyPreset(id); return state.presetId; },
    reset: function () { resetScene(); return true; },
    setParams: function (obj) {
      if (!obj) return api.getParams();
      Object.keys(obj).forEach(function (k) { state.params[k] = obj[k]; });
      if (typeof obj.timeScale === 'number') state.params.timeScale = obj.timeScale;
      engine.setParams(engineParams());
      syncControls();
      return api.getParams();
    },
    getParams: function () { return JSON.parse(JSON.stringify(state.params)); },
    setToggles: function (obj) {
      if (!obj) return JSON.parse(JSON.stringify(state.toggles));
      Object.assign(state.toggles, obj);
      syncControls();
      render();
      return JSON.parse(JSON.stringify(state.toggles));
    },
    getToggles: function () { return JSON.parse(JSON.stringify(state.toggles)); },
    step: function (n) {
      const count = Math.max(0, Math.floor(n == null ? 1 : n));
      const t0 = performance.now();
      for (let i = 0; i < count; i++) engine.step();
      state.lastStepMs = count > 0 ? (performance.now() - t0) / count : 0;
      state.time = engine.time;
      render();
      state.lastDomUpdate = -1e9;
      updateDom(performance.now());
      return api.getStats();
    },
    perf: function (n) {
      const count = Math.max(1, Math.floor(n || 600));
      const t0 = performance.now();
      for (let i = 0; i < count; i++) engine.step();
      const ms = performance.now() - t0;
      return { steps: count, ms: ms, fps: count / (ms / 1000) };
    },
    getStats: function () {
      const counts = engine.getCounts();
      let pinnedCount = 0;
      for (let i = 0; i < engine.n; i++) if (engine.pinned[i]) pinnedCount++;
      return {
        preset: state.presetId,
        particles: counts.particles,
        pinned: pinnedCount,
        constraints: counts.constraints,
        aliveConstraints: counts.aliveConstraints,
        broken: counts.broken,
        steps: engine.steps,
        simTime: engine.time,
        maxStrain: engine.maxStrain,
        avgStrain: engine.avgStrain,
        fps: Math.round(state.fps * 10) / 10,
        lastStepMs: state.lastStepMs,
        running: state.running,
        auto: state.auto,
        windNow: engine.windNow,
        toggles: JSON.parse(JSON.stringify(state.toggles)),
        params: api.getParams()
      };
    },
    getPositions: function () { return engine.getPositions(); },
    dragPin: function (index, x, y) { engine.dragPin(index, x, y); render(); return index; },
    pin: function (index) { engine.pin(index); render(); return index; },
    unpin: function (index) { engine.unpin(index); render(); return index; },
    unpinAll: function () { engine.unpinAll(); return true; },
    pinAt: function (index) { engine.pin(index); return index; },
    world: { w: WORLD.w, h: WORLD.h },
    presetList: ORDER.slice()
  };
  window.__cloth = api;

  // ---------- Boot ----------
  applyPreset('flag');
  toggleRun(true);

  let lastFrame = performance.now();
  let lastFpsAt = lastFrame;
  function frame(now) {
    const elapsed = Math.min(100, Math.max(0, now - lastFrame));
    lastFrame = now;
    state.frameMs = state.frameMs * 0.9 + elapsed * 0.1;
    const instFps = 1000 / Math.max(1, elapsed);
    state.fps = state.fps * 0.9 + instFps * 0.1;

    if (state.auto && state.running) {
      state.acc += elapsed * Number(state.params.timeScale || 1);
      let guard = 0;
      while (state.acc >= DT_MS && guard < 4) {
        engine.step();
        state.acc -= DT_MS;
        guard++;
      }
      if (state.acc > 120) state.acc = 0;
    }
    render();
    updateDom(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

