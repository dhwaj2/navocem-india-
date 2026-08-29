/* ============================================================
   Navocem India — investor site behaviour
   No dependencies, no build step.

   The three technical figures are drawn on plain <canvas> with a
   hand-rolled wireframe projector rather than a 3D library:
   _project() rotates a world point by the camera yaw/pitch and
   divides by depth. _sceneTower, _sceneProcess and _sceneCo2 build
   geometry as line segments and hand it to _path(); _figure() draws
   the 1.75 m stick person used for scale.

   Everything else is IntersectionObserver (reveals, counters,
   waterfall) plus requestAnimationFrame.
   ============================================================ */
(function () {
'use strict';

var CONFIG = {
  accent: '#12a150',   // page accent; the full 100-900 ramp is derived from this
  motion: 'full',      // 'reduced' freezes all animation
  showCalculator: true
};

class NavocemSite {
  state = { co2Preset: 0, tonnes: 541, credit: 1600 };
  _id = 'nvc' + Math.random().toString(36).slice(2, 8);

  mount() {
    
    this._boot();
    [60, 300, 900, 2000].forEach(ms => setTimeout(() => { if (!this._dead) { this._boot(); this._resizeAll(); } }, ms));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!this._dead) this._resizeAll(); });
    window.addEventListener('resize', this._onResize = () => this._resizeAll());
  }



  get reduced() { return (this.props.motion || 'full') === 'reduced'; }

  _boot() {
    const root = document.querySelector('[data-nvc-root]');
    if (!root) return;
    this._root = root;
    this._tokens(root);
    this._grid8(root);
    this._reveals(root);
    this._counters(root);
    this._scenes(root);
    this._controls(root);
    this._waterfall(root);
  }

  // ---- emissions waterfall ----
  _waterfall(root) {
    const host = root.querySelector('[data-wf]');
    if (!host || host.dataset.nvcWf === this._id) return;
    host.dataset.nvcWf = this._id;
    host.textContent = '';
    const rows = [
      { label: 'OPC baseline', kg: 900, kind: 'base' },
      { label: 'Clinker calcination removed', kg: -540, kind: 'cut' },
      { label: 'Kiln fuel removed', kg: -117, kind: 'cut' },
      { label: 'Quarrying &amp; haulage removed', kg: -63, kind: 'cut' },
      { label: 'Navolve, delivered', kg: 180, kind: 'final' }
    ];
    let running = 0;
    rows.forEach((r, i) => {
      const name = document.createElement('div');
      name.style.cssText = 'font-family:var(--font-heading);font-size:16px;letter-spacing:.01em;padding:9px 0;color:' + (r.kind === 'cut' ? 'rgba(20,28,24,.72)' : 'var(--color-text)') + ';';
      name.innerHTML = r.label;

      const track = document.createElement('div');
      track.style.cssText = 'position:relative;height:26px;border-left:1px solid var(--color-divider);';
      const bar = document.createElement('div');
      const isCut = r.kind === 'cut';
      const start = isCut ? (running + r.kg) / 900 * 100 : 0;
      const width = Math.abs(r.kg) / 900 * 100;
      bar.style.cssText = 'position:absolute;top:3px;bottom:3px;left:' + start + '%;width:0%;' +
        'transition:width .95s cubic-bezier(.22,.72,.2,1);transition-delay:' + (i * 170) + 'ms;' +
        (r.kind === 'base' ? 'background:rgba(20,28,24,.26);'
         : isCut ? 'background:repeating-linear-gradient(115deg,var(--color-accent-300) 0 5px,var(--color-accent-200) 5px 10px);border:1px solid var(--color-accent-500);'
         : 'background:var(--color-accent-600);');
      track.appendChild(bar);
      if (isCut) running += r.kg; else if (r.kind === 'base') running = r.kg;

      const val = document.createElement('div');
      val.style.cssText = 'font-family:var(--font-heading);font-size:19px;text-align:right;min-width:5.6em;letter-spacing:-.01em;color:' + (isCut ? 'var(--color-accent-700)' : 'var(--color-text)') + ';';
      val.textContent = (isCut ? '−' : '') + Math.abs(r.kg) + ' kg';

      [name, track, val].forEach(el => {
        if (r.kind === 'final') el.style.borderTop = '1px solid var(--color-divider)';
        if (r.kind === 'final') el.style.paddingTop = '12px';
        host.appendChild(el);
      });
      const show = () => { bar.style.width = width + '%'; };
      if (this.reduced) show(); else this._whenSeen(host, show);
    });
  }

  _whenSeen(el, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    if (el.dataset.nvcSeen) return fn();
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      el.dataset.nvcSeen = '1';
      io.disconnect(); fn();
    }), { threshold: .25 });
    io.observe(el);
  }

  // ---- accent override -> regenerate the ramp ----
  _tokens(root) {
    const a = this.props.accent;
    if (!a || a === this._lastAccent) return;
    this._lastAccent = a;
    const hex = (h) => { h = h.replace('#',''); if (h.length===3) h = h.split('').map(c=>c+c).join(''); return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)]; };
    const to = (r) => '#' + r.map(v => Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
    const mix = (c, t, target) => c.map((v,i) => v + (target[i]-v)*t);
    const base = hex(a), W = [255,255,255], K = [8,18,12];
    const steps = { 100:['w',.92], 200:['w',.76], 300:['w',.55], 400:['w',.36], 500:['w',.16], 600:['k',0], 700:['k',.26], 800:['k',.52], 900:['k',.72] };
    root.style.setProperty('--color-accent', a);
    root.style.setProperty('--color-accent-2', a);
    Object.keys(steps).forEach(k => {
      const [dir, t] = steps[k];
      const v = to(mix(base, t, dir === 'w' ? W : K));
      root.style.setProperty('--color-accent-' + k, v);
      root.style.setProperty('--color-accent-2-' + k, v);
    });
  }

  // ---- 8-of-100 grid ----
  _grid8(root) {
    const host = root.querySelector('[data-grid8]');
    if (!host || host.dataset.nvcG8 === this._id) return;
    host.dataset.nvcG8 = this._id;
    host.textContent = '';
    const cells = [];
    for (let i = 0; i < 100; i++) {
      const d = document.createElement('div');
      d.style.cssText = 'aspect-ratio:1;border:1px solid rgba(238,246,241,.22);transition:background .5s ease, border-color .5s ease;';
      host.appendChild(d);
      cells.push(d);
    }
    const hot = [11, 12, 21, 22, 33, 44, 57, 68];
    const fire = () => hot.forEach((idx, n) => setTimeout(() => {
      cells[idx].style.background = 'var(--color-accent-400)';
      cells[idx].style.borderColor = 'var(--color-accent-400)';
    }, this.reduced ? 0 : 220 + n * 130));
    if (this.reduced) return fire();
    this._whenSeen(host, fire);
  }

  // ---- scroll reveals ----
  _reveals(root) {
    const els = root.querySelectorAll('[data-reveal]');
    if (this.reduced || !('IntersectionObserver' in window)) { els.forEach(e => { e.style.opacity = '1'; e.style.transform = 'none'; }); return; }
    if (!this._io) this._io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.style.opacity = '1'; e.target.style.transform = 'none';
      this._io.unobserve(e.target);
    }), { threshold: .06, rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => {
      if (el.dataset.nvcRev === this._id) return;
      el.dataset.nvcRev = this._id;
      el.style.transition = 'opacity .85s cubic-bezier(.22,.72,.2,1), transform .85s cubic-bezier(.22,.72,.2,1)';
      el.style.transitionDelay = (el.dataset.revealDelay || 0) + 'ms';
      if (el.getBoundingClientRect().top < innerHeight * 0.9) { el.style.opacity = '1'; el.style.transform = 'none'; return; }
      const from = el.dataset.revealFrom || 'up';
      el.style.opacity = '0';
      el.style.transform = from === 'left' ? 'translateX(-26px)' : from === 'right' ? 'translateX(26px)' : from === 'scale' ? 'scale(.955)' : 'translateY(24px)';
      this._io.observe(el);
    });
  }

  // ---- number counters ----
  _counters(root) {
    root.querySelectorAll('[data-count]').forEach(el => {
      if (el.dataset.nvcCnt === this._id) return;
      el.dataset.nvcCnt = this._id;
      const target = parseFloat(el.dataset.count);
      const dur = parseFloat(el.dataset.countDur || 1200);
      const fmt = v => Math.round(v).toLocaleString('en-IN');
      if (this.reduced || !target) { el.textContent = fmt(target); return; }
      const run = () => {
        const t0 = performance.now();
        const tick = now => {
          const p = Math.min(1, (now - t0) / dur);
          el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      el.textContent = fmt(0);
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(); io.disconnect(); } }), { threshold: .5 });
      io.observe(el);
    });
  }

  // ============ wireframe 3D engine (canvas 2D, no library) ============
  _fit(c) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = c.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }
  _resizeAll() { (this._sceneList || []).forEach(s => s.resize && s.resize()); }

  _cam(w, h, opts) {
    return Object.assign({ yaw: 0, pitch: -0.24, dist: 30, f: h * 1.05, cx: w / 2, cy: h * 0.58 }, opts || {});
  }
  // rotate a world point by yaw then pitch, then divide by depth
  _project(p, s) {
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const x1 = p[0] * cy - p[2] * sy, z1 = p[0] * sy + p[2] * cy;
    const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
    const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
    const zc = z2 + s.dist;
    if (zc < 0.4) return null;
    const k = s.f / zc;
    return [s.cx + x1 * k, s.cy - y2 * k, zc];
  }
  _drag(c, cam, autoYaw) {
    let down = false, px = 0, py = 0;
    const move = e => {
      if (!down) return;
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      const y = e.touches ? e.touches[0].clientY : e.clientY;
      cam.yaw += (x - px) * 0.008;
      cam.pitch = Math.max(-1.15, Math.min(0.5, cam.pitch + (y - py) * 0.005));
      px = x; py = y;
    };
    const start = e => { down = true; const t = e.touches ? e.touches[0] : e; px = t.clientX; py = t.clientY; c.style.cursor = 'grabbing'; };
    const end = () => { down = false; c.style.cursor = 'grab'; };
    c.addEventListener('mousedown', start); c.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('mousemove', move); c.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('mouseup', end); c.addEventListener('touchend', end);
    cam.auto = autoYaw;
  }
  _grid(ctx, cam, half, step, alpha) {
    ctx.strokeStyle = 'rgba(20,28,24,' + alpha + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -half; i <= half; i += step) {
      const a = this._project([i, 0, -half], cam), b = this._project([i, 0, half], cam);
      if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      const c2 = this._project([-half, 0, i], cam), d = this._project([half, 0, i], cam);
      if (c2 && d) { ctx.moveTo(c2[0], c2[1]); ctx.lineTo(d[0], d[1]); }
    }
    ctx.stroke();
  }
  _seg(ctx, cam, a, b) {
    const p = this._project(a, cam), q = this._project(b, cam);
    if (p && q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
  }
  // a 1.75 m stick person in world space, for scale
  _figure(ctx, cam, ox, oz, scale, color, phase) {
    const s = scale, sw = Math.sin((phase || 0));
    const P = (x, y) => [ox + x * s, y * s, oz];
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    const hc = this._project(P(0, 1.62), cam);
    if (hc) { const r = Math.max(1.4, (cam.f / hc[2]) * 0.13 * s); ctx.moveTo(hc[0] + r, hc[1]); ctx.arc(hc[0], hc[1], r, 0, Math.PI * 2); }
    this._seg(ctx, cam, P(0, 1.48), P(0, 0.92));
    this._seg(ctx, cam, P(0, 1.34), P(-0.34, 1.02 + sw * 0.1));
    this._seg(ctx, cam, P(0, 1.34), P(0.34, 1.02 - sw * 0.1));
    this._seg(ctx, cam, P(0, 0.92), P(-0.2 - sw * 0.12, 0));
    this._seg(ctx, cam, P(0, 0.92), P(0.2 - sw * 0.12, 0));
    ctx.stroke();
  }
  _register(s) { (this._sceneList = this._sceneList || []).push(s); }

  // ---- geometry helpers ----
  _basis(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(d[0], d[1], d[2]) || 1;
    const u = d.map(v => v / L);
    const t = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let e1 = cross(u, t); const n1 = Math.hypot(e1[0], e1[1], e1[2]) || 1; e1 = e1.map(v => v / n1);
    const e2 = cross(u, e1);
    return (s, ang) => {
      const c = Math.cos(ang) * r, si = Math.sin(ang) * r;
      return [a[0] + d[0] * s + c * e1[0] + si * e2[0], a[1] + d[1] * s + c * e1[1] + si * e2[1], a[2] + d[2] * s + c * e1[2] + si * e2[2]];
    };
  }
  _rings(pt, rings, res) {
    const out = [];
    for (let i = 0; i < rings; i++) {
      const s = rings === 1 ? 0 : i / (rings - 1);
      for (let k = 0; k < res; k++) out.push([pt(s, k / res * Math.PI * 2), pt(s, (k + 1) / res * Math.PI * 2)]);
    }
    return out;
  }
  _box(cx, cy, cz, sx, sy, sz) {
    const x = sx / 2, z = sz / 2, out = [];
    const lo = [[cx - x, cy, cz - z], [cx + x, cy, cz - z], [cx + x, cy, cz + z], [cx - x, cy, cz + z]];
    const hi = lo.map(p => [p[0], cy + sy, p[2]]);
    for (let i = 0; i < 4; i++) { out.push([lo[i], lo[(i + 1) % 4]]); out.push([hi[i], hi[(i + 1) % 4]]); out.push([lo[i], hi[i]]); }
    return out;
  }
  _path(ctx, cam, segs, color, lw) {
    ctx.beginPath();
    for (const s of segs) this._seg(ctx, cam, s[0], s[1]);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.stroke();
  }
  _label(ctx, x, y, text, color, size, align) {
    ctx.font = '600 ' + (size || 11) + 'px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillStyle = color; ctx.textAlign = align || 'center';
    ctx.fillText(text, x, y);
  }

  _scenes(root) {
    root.querySelectorAll('canvas[data-scene]').forEach(c => {
      if (c.dataset.nvcInit === this._id) return;
      c.dataset.nvcInit = this._id;
      const kind = c.dataset.scene;
      try {
        if (kind === 'tower') this._sceneTower(c);
        if (kind === 'process') this._sceneProcess(c);
        if (kind === 'co2') this._sceneCo2(c);
      } catch (err) { console.error('[nvc scene ' + kind + ']', err); }
      const list = this._sceneList || [];
      const sc = list[list.length - 1];
      if (sc && sc.resize && window.ResizeObserver) {
        let w0 = 0, h0 = 0;
        const ro = new ResizeObserver(es => {
          const r = es[0].contentRect;
          if (Math.abs(r.width - w0) < 2 && Math.abs(r.height - h0) < 2) return;
          w0 = r.width; h0 = r.height; sc.resize();
        });
        ro.observe(c);
      }
    });
  }

  // ---- Fig 01: slag cloud assembling into a tower ----
  _sceneTower(canvas) {
    let g = this._fit(canvas);
    const cam = this._cam(g.w, g.h, { dist: 26, pitch: -0.2, f: g.h * 1.0, cy: g.h * 0.66 });
    this._drag(canvas, cam, 0.0022);
    const FL = 9, W = 3.0, FH = 1.05;
    const edges = [];
    for (let f = 0; f <= FL; f++) {
      const y = f * FH, w = W * (f > 6 ? 0.62 : 1);
      const c4 = [[-w, y, -w], [w, y, -w], [w, y, w], [-w, y, w]];
      for (let i = 0; i < 4; i++) edges.push([c4[i], c4[(i + 1) % 4]]);
      if (f < FL) {
        const w2 = W * (f + 1 > 6 ? 0.62 : 1);
        for (let i = 0; i < 4; i++) edges.push([c4[i], [c4[i][0] / w * w2 || 0, y + FH, c4[i][2] / w * w2 || 0]]);
      }
      if (f % 3 === 0 && f < FL) edges.push([[-w, y, -w], [w, y + FH * 2, -w]]);
    }
    edges.push([[0, FL * FH, 0], [0, FL * FH + 2.6, 0]]);
    const N = 620, P = [];
    for (let i = 0; i < N; i++) {
      const e = edges[(Math.random() * edges.length) | 0], t = Math.random();
      const home = [e[0][0] + (e[1][0] - e[0][0]) * t + (Math.random() - .5) * .12,
                    e[0][1] + (e[1][1] - e[0][1]) * t + (Math.random() - .5) * .12,
                    e[0][2] + (e[1][2] - e[0][2]) * t + (Math.random() - .5) * .12];
      const a = Math.random() * Math.PI * 2, rr = 9 + Math.random() * 7;
      P.push({ home, chaos: [Math.cos(a) * rr, 0.4 + Math.random() * 9, Math.sin(a) * rr], sp: .6 + Math.random() * .8, off: Math.random() });
    }
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const t0 = performance.now();
    let gen = 0;
    const draw = () => {
      if (this._dead) return;
      const myGen = gen;
      const { ctx, w, h } = g;
      const el = performance.now() - t0, cyc = 15000, ph = (el % cyc) / cyc;
      let a = ph < .34 ? ease(ph / .34) : ph < .68 ? 1 : ph < .88 ? 1 - ease((ph - .68) / .2) : 0;
      if (this.reduced) a = 1;
      cam.yaw += cam.auto;
      ctx.clearRect(0, 0, w, h);
      this._grid(ctx, cam, 12, 1.5, .07);
      ctx.beginPath();
      for (const e of edges) this._seg(ctx, cam, e[0], e[1]);
      ctx.strokeStyle = 'rgba(18,161,80,' + (0.14 + a * 0.7).toFixed(3) + ')';
      ctx.lineWidth = 1; ctx.stroke();
      for (const p of P) {
        const k = Math.min(1, Math.max(0, (a - p.off * .18) / .82));
        const wob = this.reduced ? 0 : Math.sin(el / 900 * p.sp + p.off * 9) * (1 - k) * 0.9;
        const q = this._project([p.chaos[0] + (p.home[0] - p.chaos[0]) * k + wob,
                                 p.chaos[1] + (p.home[1] - p.chaos[1]) * k,
                                 p.chaos[2] + (p.home[2] - p.chaos[2]) * k + wob], cam);
        if (!q) continue;
        const sz = Math.max(1, 130 / q[2]);
        ctx.fillStyle = k > .96 ? 'rgba(20,28,24,.72)' : 'rgba(18,161,80,' + (0.3 + k * 0.45).toFixed(2) + ')';
        ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
      }
      this._figure(ctx, cam, W + 2.4, W + 1.2, 1, 'rgba(20,28,24,.5)', this.reduced ? 0 : el / 420);
      requestAnimationFrame(() => { if (gen === myGen) draw(); });
    };
    this._register({ resize: () => { g = this._fit(canvas); cam.cx = g.w / 2; cam.cy = g.h * 0.66; cam.f = g.h * 1.0; gen++; draw(); } });
    draw();
  }

  // ---- Fig 03: rotary kiln vs. ambient blend ----
  _sceneProcess(canvas) {
    let g = this._fit(canvas);
    const cam = this._cam(g.w, g.h, { dist: 74, pitch: -0.17, f: g.h * 1.5, cy: g.h * 0.72 });
    this._drag(canvas, cam, 0.0014);
    const KX = -17, BX = 19;
    const kilnPt = this._basis([KX - 13, 1.6, 0], [KX + 13, 6.2, 0], 2.3);
    const kilnStatic = this._rings(kilnPt, 11, 16)
      .concat(this._box(KX + 15.5, 0, 0, 5.6, 17, 5.6))
      .concat(this._box(KX + 15.5, 17, 0, 3.4, 3, 3.4))
      .concat([[[KX + 15.5, 20, 0], [KX + 15.5, 26, 0]]])
      .concat(this._box(KX - 15.5, 0, 0, 6, 5, 6));
    const mixPt = this._basis([BX, 0.6, 0], [BX, 8.4, 0], 4.4);
    const mixStatic = this._rings(mixPt, 7, 20)
      .concat([[[BX - 4.4, 8.4, 0], [BX - 2.4, 14.5, 0]], [[BX + 4.4, 8.4, 0], [BX + 2.4, 14.5, 0]],
               [[BX, 8.4, -4.4], [BX, 14.5, -2.4]], [[BX, 8.4, 4.4], [BX, 14.5, 2.4]],
               [[BX - 2.4, 14.5, 0], [BX + 2.4, 14.5, 0]], [[BX, 14.5, -2.4], [BX, 14.5, 2.4]]])
      .concat(this._box(BX + 9, 0, 0, 4, 2.4, 4)).concat(this._box(BX + 9, 2.4, 0, 4, 2.4, 4)).concat(this._box(BX + 9, 4.8, 0, 4, 2.4, 4));
    const smoke = [], feed = [];
    for (let i = 0; i < 110; i++) smoke.push({ t: Math.random(), sp: .3 + Math.random() * .5, a: Math.random() * 6.28, r: Math.random() * 2 });
    for (let i = 0; i < 60; i++) feed.push({ t: Math.random(), sp: .5 + Math.random() * .7, a: Math.random() * 6.28, r: Math.random() * 3 });
    const t0 = performance.now();
    let gen = 0;
    const draw = () => {
      if (this._dead) return;
      const myGen = gen;
      const { ctx, w, h } = g;
      const el = performance.now() - t0;
      if (!this.reduced) cam.yaw += cam.auto;
      ctx.clearRect(0, 0, w, h);
      this._grid(ctx, cam, 30, 4, .055);
      const phase = this.reduced ? 0 : el / 700;
      this._path(ctx, cam, kilnStatic, 'rgba(20,28,24,.42)', 1);
      const longs = [];
      for (let j = 0; j < 5; j++) { const a = phase + j / 5 * Math.PI * 2; longs.push([kilnPt(0, a), kilnPt(1, a)]); }
      this._path(ctx, cam, longs, 'rgba(20,28,24,.62)', 1.3);
      this._path(ctx, cam, mixStatic, 'rgba(18,161,80,.7)', 1.2);
      const mlongs = [];
      for (let j = 0; j < 6; j++) { const a = -phase * 1.6 + j / 6 * Math.PI * 2; mlongs.push([mixPt(0, a), mixPt(1, a)]); }
      this._path(ctx, cam, mlongs, 'rgba(18,161,80,.45)', 1);
      for (const p of smoke) {
        const k = ((p.t + (this.reduced ? .4 : el / 9000 * p.sp)) % 1);
        const q = this._project([KX + 15.5 + Math.sin(p.a + k * 5) * p.r * (1 + k * 4), 26 + k * 26, Math.cos(p.a + k * 4) * p.r * (1 + k * 3)], cam);
        if (!q) continue;
        const sz = Math.max(1.2, 240 / q[2]) * (1 + k * 1.6);
        ctx.fillStyle = 'rgba(20,28,24,' + (0.4 * (1 - k)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(q[0], q[1], sz, 0, 6.2832); ctx.fill();
      }
      for (const p of feed) {
        const k = ((p.t + (this.reduced ? .5 : el / 3400 * p.sp)) % 1);
        const q = this._project([BX + Math.cos(p.a) * p.r * (1 - k * .5), 26 - k * 12, Math.sin(p.a) * p.r * (1 - k * .5)], cam);
        if (!q) continue;
        const sz = Math.max(1, 150 / q[2]);
        ctx.fillStyle = 'rgba(18,161,80,' + (0.85 * Math.min(1, (1 - k) * 2.4)).toFixed(2) + ')';
        ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
      }
      this._figure(ctx, cam, KX - 9, 8, 1, 'rgba(20,28,24,.6)', this.reduced ? 0 : el / 500);
      this._figure(ctx, cam, BX - 8, 8, 1, 'rgba(18,161,80,.85)', this.reduced ? 0 : el / 460);
      this._label(ctx, w * 0.26, h - 16, 'A · ROTARY KILN — 60 M LONG, 1,450 °C', 'rgba(20,28,24,.5)', 12);
      this._label(ctx, w * 0.74, h - 16, 'B · ACTIVATION & BLEND — AMBIENT', 'rgba(12,124,62,.8)', 12);
      requestAnimationFrame(() => { if (gen === myGen) draw(); });
    };
    this._register({ resize: () => { g = this._fit(canvas); cam.cx = g.w / 2; cam.cy = g.h * 0.72; cam.f = g.h * 1.5; gen++; draw(); } });
    draw();
  }

  // ---- Fig 04: a tonne of CO2 at 1:1 ----
  _sceneCo2(canvas) {
    let g = this._fit(canvas);
    const cam = this._cam(g.w, g.h, { dist: 44, pitch: -0.2, f: g.h * 1.25, cy: g.h * 0.78 });
    this._drag(canvas, cam, 0.0016);
    const S = 8.2, GAP = 1.1;
    const presets = [{ n: 1 }, { n: 14 }, { n: 120 }];
    let dist = 44;
    const t0 = performance.now();
    let gen = 0;
    const draw = () => {
      if (this._dead) return;
      const myGen = gen;
      const { ctx, w, h } = g;
      const el = performance.now() - t0;
      const n = presets[this.state.co2Preset].n;
      const cols = Math.min(6, Math.ceil(Math.sqrt(n)));
      const rows = Math.min(6, Math.ceil(n / cols));
      const layers = Math.ceil(n / (cols * rows));
      const spanX = cols * S + (cols - 1) * GAP, spanZ = rows * S + (rows - 1) * GAP;
      const target = Math.max(34, Math.hypot(spanX, spanZ, layers * S) * 1.45 + 16);
      dist += (target - dist) * 0.06;
      cam.dist = dist;
      if (!this.reduced) cam.yaw += cam.auto;
      ctx.clearRect(0, 0, w, h);
      this._grid(ctx, cam, Math.max(24, spanX * 0.9), S / 2, .07);
      const greenN = n === 1 ? 0 : Math.round(n * 0.2);
      const grey = [], green = [];
      let i = 0;
      for (let ly = 0; ly < layers; ly++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (i >= n) break;
        const x = -spanX / 2 + c * (S + GAP), z = -spanZ / 2 + r * (S + GAP), y = ly * (S + GAP * 0.4);
        const grow = this.reduced ? 1 : Math.min(1, Math.max(0, (el / 900) - i * 0.014));
        const box = this._box(x + S / 2, y, z + S / 2, S, S * grow, S);
        (i < greenN ? green : grey).push.apply(i < greenN ? green : grey, box);
        i++;
      }
      this._path(ctx, cam, grey, 'rgba(20,28,24,.34)', 1);
      if (green.length) this._path(ctx, cam, green, 'rgba(18,161,80,.9)', 1.3);
      if (n === 1) {
        const s2 = S * 0.585;
        this._path(ctx, cam, this._box(-spanX / 2 + s2 / 2 + 0.1, 0, -spanZ / 2 + s2 / 2 + 0.1, s2, s2, s2), 'rgba(18,161,80,.95)', 1.4);
        const lp = this._project([-spanX / 2 + S / 2, S + 1.4, -spanZ / 2], cam);
        if (lp) this._label(ctx, lp[0], lp[1], '8.2 M', 'rgba(20,28,24,.5)', 13);
      }
      this._figure(ctx, cam, -spanX / 2 - 3.4, spanZ / 2 + 5, 1, 'rgba(20,28,24,.72)', this.reduced ? 0 : el / 480);
      const fp = this._project([-spanX / 2 - 3.4, -0.5, spanZ / 2 + 5], cam);
      if (fp) this._label(ctx, fp[0], fp[1] + 14, '1.75 M', 'rgba(20,28,24,.4)', 11);
      requestAnimationFrame(() => { if (gen === myGen) draw(); });
    };
    this._register({ resize: () => { g = this._fit(canvas); cam.cx = g.w / 2; cam.cy = g.h * 0.78; cam.f = g.h * 1.25; gen++; draw(); } });
    draw();
  }

  // ---- interactive controls ----
  _controls(root) {
    root.querySelectorAll('[data-co2]').forEach(b => {
      if (b.dataset.nvcBtn !== this._id) { b.dataset.nvcBtn = this._id; b.addEventListener('click', () => { if (!this._dead) this.setState({ co2Preset: parseInt(b.dataset.co2, 10) }); }); }
      const on = parseInt(b.dataset.co2, 10) === this.state.co2Preset;
      b.style.background = on ? 'var(--color-accent-600)' : '#fff';
      b.style.color = on ? '#fff' : 'inherit';
    });
    root.querySelectorAll('[data-credit]').forEach(b => {
      if (b.dataset.nvcBtn !== this._id) { b.dataset.nvcBtn = this._id; b.addEventListener('click', () => { if (!this._dead) this.setState({ credit: parseInt(b.dataset.credit, 10) }); }); }
      const on = parseInt(b.dataset.credit, 10) === this.state.credit;
      b.style.background = on ? 'var(--color-accent-600)' : '#fff';
      b.style.color = on ? '#fff' : 'inherit';
    });
    const cap = root.querySelector('[data-co2-label]');
    if (cap) cap.textContent = ['1 t CO₂ · cube = 8.2 m · person = 1.75 m',
      'A family home · 16 t cement · 14 t CO₂ the old way',
      'An apartment block · 133 t cement · 120 t CO₂ the old way'][this.state.co2Preset];
  }

  // log-ish slider: 50 t at one end, 250,000 t at the other
  _tonnes() {
    const p = this.state.tonnes / 1000;
    const raw = 50 * Math.pow(5000, p);
    const step = raw < 1000 ? 10 : raw < 20000 ? 100 : 1000;
    return Math.round(raw / step) * step;
  }

  renderVals() {
    const t = this._tonnes();
    const co2 = t * 0.72;                       // 0.90 t/t OPC − 0.18 t/t Navocem
    const money = co2 * this.state.credit;
    const inr = v => v >= 1e7 ? [(v / 1e7).toFixed(v / 1e7 < 10 ? 2 : 1), 'crore rupees'] : v >= 1e5 ? [(v / 1e5).toFixed(1), 'lakh rupees'] : [Math.round(v).toLocaleString('en-IN'), 'rupees'];
    const m = inr(money);
    return {
      showCalc: this.props.showCalculator !== false,
      tonnePos: this.state.tonnes,
      tonnesLabel: t.toLocaleString('en-IN'),
      onTonnes: e => this.setState({ tonnes: parseInt(e.target.value, 10) }),
      co2Label: Math.round(co2).toLocaleString('en-IN'),
      moneyLabel: '₹' + m[0],
      moneyUnit: m[1],
      peopleLabel: Math.round(co2 / 1.9).toLocaleString('en-IN')   // 1.9 t/person/yr in India
    };
  }
}

NavocemSite.prototype.setState = function (patch) {
  var next = typeof patch === 'function' ? patch(this.state) : patch;
  for (var k in next) this.state[k] = next[k];
  this._boot();
  this.paint();
};

NavocemSite.prototype.paint = function () {
  var v = this.renderVals();
  var nodes = document.querySelectorAll('[data-bind]');
  for (var i = 0; i < nodes.length; i++) {
    var key = nodes[i].getAttribute('data-bind');
    if (v[key] != null) nodes[i].textContent = v[key];
  }
};

function boot() {
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) CONFIG.motion = 'reduced';

  var app = new NavocemSite();
  app.props = CONFIG;
  window.navocem = app;
  app.mount();
  app.paint();

  var slider = document.querySelector('[data-tonnes]');
  if (slider) {
    slider.value = app.state.tonnes;
    slider.addEventListener('input', function (e) {
      app.setState({ tonnes: parseInt(e.target.value, 10) });
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
