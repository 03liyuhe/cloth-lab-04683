/* 织物工坊 — Verlet 布料物理引擎 (window.ClothEngine)
 * 确定性：固定时间步 DT = 1/60s；不使用随机数；仅依赖输入参数与步数。
 * 坐标：世界坐标 1000 x 760（px），y 轴向下为正。
 */
(function (global) {
  'use strict';

  const DT = 1 / 60;
  const MAX_STRAIN_REF = 0.12; // 应力色带参考上限（12% 伸长）

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  class ClothEngine {
    /**
     * @param {object} preset 见 window.CLOTH_PRESETS
     * @param {object} params {gravity, wind, windFreq, friction, iterations, tearRatio, tearing}
     */
    constructor(preset, params) {
      this.preset = preset;
      this.params = Object.assign({}, params);
      this.reset();
    }

    reset() {
      const p = this.preset;
      const n = p.cols * p.rows;
      this.n = n;
      this.x = new Float64Array(n);
      this.y = new Float64Array(n);
      this.px = new Float64Array(n);
      this.py = new Float64Array(n);
      this.pinned = new Uint8Array(n);

      let i = 0;
      for (let row = 0; row < p.rows; row++) {
        for (let col = 0; col < p.cols; col++) {
          let x = p.originX + col * p.spacing;
          let y = p.originY + row * p.spacing;
          if (p.arch) {
            y -= p.arch * Math.sin(Math.PI * col / (p.cols - 1));
          }
          this.x[i] = x;
          this.y[i] = y;
          this.px[i] = x;
          this.py[i] = y;
          this.pinned[i] = global.ClothPresetUtil.isPinned(p, col, row) ? 1 : 0;
          i++;
        }
      }

      // 约束：水平 + 垂直结构弹簧（不含剪切，Verlet 布料的标准做法）
      const maxC = (p.cols - 1) * p.rows + p.cols * (p.rows - 1);
      this.cA = new Int32Array(maxC);
      this.cB = new Int32Array(maxC);
      this.cRest = new Float64Array(maxC);
      this.cAlive = new Uint8Array(maxC);
      let c = 0;
      const add = (a, b) => {
        this.cA[c] = a;
        this.cB[c] = b;
        const dx = this.x[b] - this.x[a];
        const dy = this.y[b] - this.y[a];
        this.cRest[c] = Math.sqrt(dx * dx + dy * dy);
        this.cAlive[c] = 1;
        c++;
      };
      for (let row = 0; row < p.rows; row++) {
        for (let col = 0; col < p.cols - 1; col++) add(row * p.cols + col, row * p.cols + col + 1);
      }
      for (let row = 0; row < p.rows - 1; row++) {
        for (let col = 0; col < p.cols; col++) add(row * p.cols + col, (row + 1) * p.cols + col);
      }
      this.cCount = c;
      this.initialConstraints = c;

      this.time = 0;
      this.steps = 0;
      this.broken = 0;
      this.maxStrain = 0;
      this.avgStrain = 0;
      this.windNow = 0;
      this.strainReady = false;
    }

    setParams(obj) {
      if (!obj) return;
      Object.assign(this.params, obj);
    }

    setPreset(preset, params) {
      this.preset = preset;
      this.params = Object.assign({}, params);
      this.reset();
    }

    /** 当前风加速度（确定性函数：基础风 + 两个正弦脉动） */
    computeWind() {
      const q = this.params;
      if (!q.wind) { this.windNow = 0; return 0; }
      const w = q.wind * (0.62 + 0.28 * Math.sin(this.time * (q.windFreq || 0.4) * Math.PI * 2)
        + 0.10 * Math.sin(this.time * 5.3 + 1.7));
      this.windNow = w;
      return w;
    }

    /** 推进一个固定时间步。 */
    step() {
      const q = this.params;
      const x = this.x, y = this.y, px = this.px, py = this.py, pin = this.pinned;
      const cA = this.cA, cB = this.cB, cRest = this.cRest, cAlive = this.cAlive;
      const n = this.n, cCount = this.cCount;
      const g = q.gravity || 0;
      const wind = this.computeWind();
      const fric = q.friction == null ? 0.995 : q.friction;
      const iterations = Math.max(1, Math.round(q.iterations || 4));
      const dt = DT;
      const gdt2 = g * dt * dt;
      const wdt2 = wind * dt * dt;

      // 1) Verlet 积分：x' = x + (x - px) * friction + a * dt^2
      for (let i = 0; i < n; i++) {
        if (pin[i]) continue;
        const ox = x[i] - px[i];
        const oy = y[i] - py[i];
        px[i] = x[i];
        py[i] = y[i];
        x[i] += ox * fric + wdt2;
        y[i] += oy * fric + gdt2;
      }

      // 2) 撕裂检查（在投影前基于当前伸长率判定）
      if (q.tearing) {
        const limit = q.tearRatio || 1.5;
        for (let c = 0; c < cCount; c++) {
          if (!cAlive[c]) continue;
          const a = cA[c], b = cB[c];
          const dx = x[b] - x[a];
          const dy = y[b] - y[a];
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > cRest[c] * limit) {
            cAlive[c] = 0;
            this.broken++;
          }
        }
      }

      // 3) Gauss-Seidel 约束投影
      for (let k = 0; k < iterations; k++) {
        for (let c = 0; c < cCount; c++) {
          if (!cAlive[c]) continue;
          const a = cA[c], b = cB[c];
          const dx = x[b] - x[a];
          const dy = y[b] - y[a];
          const d2 = dx * dx + dy * dy;
          if (d2 < 1e-12) continue;
          const d = Math.sqrt(d2);
          const diff = (d - cRest[c]) / d;
          const pa = pin[a], pb = pin[b];
          if (pa && pb) continue;
          if (!pa && !pb) {
            const hx = dx * diff * 0.5;
            const hy = dy * diff * 0.5;
            x[a] += hx; y[a] += hy;
            x[b] -= hx; y[b] -= hy;
          } else if (!pa) {
            x[a] += dx * diff; y[a] += dy * diff;
          } else {
            x[b] -= dx * diff; y[b] -= dy * diff;
          }
        }
      }

      // 4) 统计：最大/平均应变（只统计存活约束）
      let maxS = 0, sumS = 0, alive = 0;
      for (let c = 0; c < cCount; c++) {
        if (!cAlive[c]) continue;
        const a = cA[c], b = cB[c];
        const dx = x[b] - x[a];
        const dy = y[b] - y[a];
        const s = Math.abs(Math.sqrt(dx * dx + dy * dy) / cRest[c] - 1);
        if (s > maxS) maxS = s;
        sumS += s;
        alive++;
      }
      this.maxStrain = maxS;
      this.avgStrain = alive ? sumS / alive : 0;
      this.aliveConstraints = alive;

      this.steps++;
      this.time += dt;
    }

    // ---- 交互 ----
    dragPin(index, wx, wy) {
      if (index < 0 || index >= this.n) return;
      this.pinned[index] = 1;
      this.x[index] = wx;
      this.y[index] = wy;
      this.px[index] = wx;
      this.py[index] = wy;
    }

    pin(index) {
      if (index < 0 || index >= this.n) return;
      this.pinned[index] = 1;
      this.px[index] = this.x[index];
      this.py[index] = this.y[index];
    }

    unpin(index) {
      if (index < 0 || index >= this.n) return;
      this.pinned[index] = 0;
      this.px[index] = this.x[index];
      this.py[index] = this.y[index];
    }

    unpinAll() {
      for (let i = 0; i < this.n; i++) {
        this.pinned[i] = 0;
        this.px[i] = this.x[i];
        this.py[i] = this.y[i];
      }
    }

    pinAll() {
      for (let i = 0; i < this.n; i++) {
        this.pinned[i] = 1;
        this.px[i] = this.x[i];
        this.py[i] = this.y[i];
      }
    }

    getPositions() {
      return {
        x: Array.from(this.x),
        y: Array.from(this.y),
        pinned: Array.from(this.pinned)
      };
    }

    getCounts() {
      return {
        particles: this.n,
        constraints: this.cCount,
        aliveConstraints: this.aliveConstraints == null ? this.cCount : this.aliveConstraints,
        broken: this.broken
      };
    }
  }

  global.ClothEngine = ClothEngine;
  global.CLOTH_DT = DT;
  global.CLOTH_MAX_STRAIN_REF = MAX_STRAIN_REF;
  global.clamp01 = clamp01;
})(window);

