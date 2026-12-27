// Scroll scenes. Everything here is progressive enhancement: with JavaScript off, or with
// "reduce motion" on, the page is a normal readable document (no pinning, no animation).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- nav: transparent over the hero, solid after ----
  const nav = $('.nav');
  const onScrollNav = () => nav && nav.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

  // ---- background: one continuous data centre. Scrolling walks you down its aisle ----
  const cv = $('#aisle'), veil = $('#veil'), hudZone = $('#hud-zone'), hudM = $('#hud-m'), hudFill = $('#hud-fill');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, mx = 0, my = 0, tmx = 0, tmy = 0, cam = 0, signs = [];
    const t0 = performance.now();
    const D = 150;                       // length of the walk, in rack-widths
    const AHEAD = 2.4;                   // how far ahead of you a section's sign hangs
    const END = D + 11;                  // the lit doorway at the far end
    const SEG = 1.0, RACKS = 22, FOCAL = 1.15, HALF_W = 1.7, TOP = -1.25, BOT = 1.0;
    const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const isDark = () => document.documentElement.dataset.theme === 'dark';
    const PAL = {
      light: { base: ['#f5f7fa', '#dbe3ec'], glow: ['255,238,210,.85', '255,244,226,.40', '214,226,238,.25', '244,241,234,0'], door: ['255,249,235,.98', '255,236,204,.90'],
               near: [168, 183, 207], far: [236, 240, 246], line: '70,110,140', seam: '70,90,120', leds: ['96,160,142', '206,146,84', '112,120,196'], pack: ['112,120,196', '86,150,138'],
               plate: '255,253,248', ink: '47,93,106', blur: 3 },
      dark:  { base: ['#1b2232', '#10141c'], glow: ['232,185,133,.38', '232,185,133,.14', '143,201,194,.07', '18,22,31,0'], door: ['245,214,170,.92', '232,185,133,.70'],
               near: [44, 56, 80], far: [24, 30, 44], line: '143,201,194', seam: '150,165,200', leds: ['143,201,194', '232,185,133', '169,176,238'], pack: ['169,176,238', '143,201,194'],
               plate: '26,32,44', ink: '143,201,194', blur: 5 }
    };
    const docMax = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const progress = () => clamp(scrollY / docMax());

    // hang a sign in the aisle just ahead of the spot where each section reaches the top of the screen
    const layout = () => {
      const m = docMax(), toZ = (y) => clamp(y / m) * D + AHEAD, top = (el) => el.getBoundingClientRect().top + scrollY;
      const list = [];
      const stack = $('#stack');
      if (stack) {
        const span = Math.max(0, stack.offsetHeight - innerHeight), names = ['01 · SOURCE', '02 · PIPELINE', '03 · MODEL', '04 · QA GATE', '05 · SERVE'];
        const pinned = stack.classList.contains('pinned');
        names.forEach((n, i) => list.push({ label: n, z: toZ(top(stack) + (pinned ? ((i + 0.5) / names.length) * span : i * 300)) }));
      }
      [['#work', 'SELECTED WORK'], ['#ai', 'WORKING WITH AI'], ['#experience', 'EXPERIENCE'], ['#skills', 'SKILLS'], ['#education', 'EDUCATION'], ['#contact', 'CONTACT']]
        .forEach(([sel, label]) => { const el = $(sel); if (el) list.push({ label, z: toZ(top(el) - 80) }); });
      signs = list.sort((p, q) => p.z - q.z);
    };

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.6);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
    };
    const proj = (x, y, z) => {
      const k = (FOCAL * Math.min(W, H * 1.35)) / z;
      return [W / 2 + (x - mx * 0.35) * k, H * 0.46 + (y - my * 0.2) * k];
    };
    const quad = (a, b, c, d, fill) => {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
    };

    const draw = (now) => {
      const t = (now - t0) / 1000, P = isDark() ? PAL.dark : PAL.light;
      const mix = (f) => P.near.map((n, i) => Math.round(P.far[i] + (n - P.far[i]) * f));
      const p = progress();
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      if (!reduce) cam += (p * D - cam) * 0.09; else cam = 0;
      const off = cam % SEG, idx0 = Math.floor(cam / SEG), reach = RACKS * SEG;

      const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, P.base[0]); bg.addColorStop(1, P.base[1]);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // glow at the far end of the aisle; the doorway when it comes into range
      const relEnd = END - cam, gz = Math.min(Math.max(relEnd, 1.5), 24);
      const [hx, hy] = proj(0, 0, gz);
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(W, H) * 0.75);
      g.addColorStop(0, `rgba(${P.glow[0]})`); g.addColorStop(0.18, `rgba(${P.glow[1]})`); g.addColorStop(0.5, `rgba(${P.glow[2]})`); g.addColorStop(1, `rgba(${P.glow[3]})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (relEnd > 0.4 && relEnd < reach + 2) {
        const a = proj(-HALF_W, TOP, relEnd), b = proj(HALF_W, BOT, relEnd);
        const dg = ctx.createLinearGradient(0, a[1], 0, b[1]); dg.addColorStop(0, `rgba(${P.door[0]})`); dg.addColorStop(1, `rgba(${P.door[1]})`);
        ctx.fillStyle = dg; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      }

      // floor cross-lines and lanes
      for (let i = RACKS; i >= 0; i--) {
        const z = i * SEG + SEG - off;
        if (z <= 0.4 || cam + z > END) continue;
        const fog = clamp(1 - z / reach);
        const l = proj(-HALF_W, BOT, z), r = proj(HALF_W, BOT, z);
        ctx.strokeStyle = `rgba(${P.line},${0.06 + fog * 0.2})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
      }
      const zLane = Math.min(reach, END - cam);
      if (zLane > 0.6) for (const x of [-1.1, 0, 1.1]) {
        const a = proj(x, BOT, 0.5), b = proj(x, BOT, zLane);
        ctx.strokeStyle = `rgba(${P.line},.12)`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      // racks on both walls, far to near
      for (let i = RACKS; i >= 0; i--) {
        const zN = i * SEG + 0.12 - off + SEG, zF = zN + SEG * 0.86;
        if (zF <= 0.35 || cam + zN > END) continue;
        const zi = Math.max(zN, 0.35), fog = clamp(1 - zi / reach), id = idx0 + i;
        for (const side of [-1, 1]) {
          const x = side * HALF_W;
          const p1 = proj(x, TOP, zi), p2 = proj(x, BOT, zi), p3 = proj(x, BOT, zF), p4 = proj(x, TOP, zF);
          { const c = mix(fog); quad(p1, p2, p3, p4, `rgba(${c[0]},${c[1]},${c[2]},${0.7 + fog * 0.3})`); }
          ctx.strokeStyle = `rgba(${P.seam},${0.10 + fog * 0.20})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
          const rows = 14;
          for (let r = 1; r < rows; r++) {
            const y = TOP + ((BOT - TOP) * r) / rows, a = proj(x, y, zi), b = proj(x, y, zF);
            ctx.strokeStyle = `rgba(${P.seam},${0.05 + fog * 0.10})`;
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
          for (let r = 0; r < rows; r++) {
            const seed = id * 31 + r * 7 + (side > 0 ? 3 : 0);
            if (rand(seed) < 0.35) continue;
            const y = TOP + ((BOT - TOP) * (r + 0.5)) / rows;
            const zc = zi + (zF - zi) * (0.2 + rand(seed + 1) * 0.6), pp = proj(x - side * 0.01, y, zc);
            const blink = reduce ? 1 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.5 + rand(seed + 2) * 4) + seed));
            const col = rand(seed + 3) < 0.72 ? P.leds[0] : rand(seed + 4) < 0.5 ? P.leds[1] : P.leds[2];
            const sz = Math.max(1.2, (FOCAL * Math.min(W, H * 1.35) * 0.028) / zc);
            ctx.fillStyle = `rgba(${col},${(0.30 + fog * 0.70) * blink})`;
            ctx.shadowColor = `rgba(${col},.55)`; ctx.shadowBlur = fog > 0.4 ? P.blur : 0;
            ctx.fillRect(pp[0] - sz / 2, pp[1] - sz / 2, sz, sz * 0.6);
            ctx.shadowBlur = 0;
          }
        }
      }

      // data packets running down the floor lanes
      if (!reduce) {
        for (let k = 0; k < 18; k++) {
          const lane = [-1.1, 0, 1.1][k % 3];
          const z = 1 + ((t * (1.4 + (k % 5) * 0.5) + k * 3.7) % (RACKS * SEG - 1));
          if (cam + z > END) continue;
          const pp = proj(lane, BOT - 0.01, z), sz = Math.max(1.5, (FOCAL * Math.min(W, H * 1.35) * 0.02) / z);
          ctx.fillStyle = `rgba(${P.pack[k % 2]},.85)`; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = P.blur;
          ctx.fillRect(pp[0] - sz, pp[1] - sz / 3, sz * 2.2, sz * 0.7);
          ctx.shadowBlur = 0;
        }
      }

      // hanging section signs, far to near
      for (let s = signs.length - 1; s >= 0; s--) {
        const sg = signs[s], rel = sg.z - cam;
        if (rel < 0.7 || rel > reach || W < 700) continue;
        const fog = clamp(1 - rel / reach), k = (FOCAL * Math.min(W, H * 1.35)) / rel;
        const [cx, cy] = proj(0, -1.0, rel), w = 1.5 * k, h = 0.3 * k, topY = proj(0, TOP, rel)[1];
        ctx.strokeStyle = `rgba(${P.seam},${0.25 + fog * 0.5})`; ctx.lineWidth = 1;
        for (const dx of [-0.55, 0.55]) { ctx.beginPath(); ctx.moveTo(cx + dx * k, topY); ctx.lineTo(cx + dx * k, cy); ctx.stroke(); }
        ctx.fillStyle = `rgba(${P.plate},${0.6 + fog * 0.4})`; ctx.fillRect(cx - w / 2, cy, w, h);
        ctx.strokeStyle = `rgba(${P.ink},${0.35 + fog * 0.5})`; ctx.strokeRect(cx - w / 2, cy, w, h);
        ctx.fillStyle = `rgba(${P.ink},${0.55 + fog * 0.45})`;
        ctx.font = `600 ${Math.max(7, h * 0.4)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sg.label, cx, cy + h / 2 + 1);
      }

      // HUD: which zone of the data centre you are in, and how far you have walked
      if (hudZone) {
        let zone = 'ENTRANCE';
        for (const sg of signs) if (cam >= sg.z - AHEAD - 0.9) zone = sg.label; else break;
        if (hudZone.textContent !== zone) hudZone.textContent = zone;
        hudM.textContent = (cam * 0.6).toFixed(1) + ' m';
        hudFill.style.setProperty('width', (clamp(cam / END) * 100).toFixed(1) + '%');
      }

      // let the page content breathe: clear aisle at the top, a soft veil behind text, lighter again at the doorway
      if (veil) {
        let v = reduce ? 0.5 : 0.10 + 0.32 * clamp(scrollY / (innerHeight * 0.75));
        if (!reduce) v += (0.3 - v) * clamp((p - 0.9) / 0.1);
        veil.style.opacity = v.toFixed(3);
      }
    };

    let ticking = true;
    const loop = (now) => { if (!ticking) return; draw(now); if (!reduce) requestAnimationFrame(loop); else ticking = false; };
    resize();
    addEventListener('resize', () => { resize(); if (reduce) draw(performance.now()); });
    addEventListener('load', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(document.body);
    addEventListener('pointermove', (e) => { tmx = (e.clientX / innerWidth - 0.5) * 2; tmy = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce && !ticking) { ticking = true; requestAnimationFrame(loop); } });
    requestAnimationFrame(loop);
  }

  // ---- statement: words fill in as you scroll through ----
  const reveal = $('#reveal');
  if (reveal && !reduce) {
    const words = reveal.textContent.trim().split(/\s+/);
    reveal.textContent = '';
    const spans = words.map((w) => { const s = document.createElement('span'); s.textContent = w + ' '; s.className = 'w'; reveal.append(s); return s; });
    reveal.classList.add('armed');
    const upd = () => {
      const r = reveal.getBoundingClientRect();
      const p = clamp((innerHeight * 0.85 - r.top) / (innerHeight * 0.55 + r.height * 0.6));
      const n = spans.length;
      spans.forEach((s, i) => s.style.setProperty('opacity', String(0.16 + 0.84 * clamp(p * (n + 6) - i, 0, 1))));
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  }

  // ---- stack: the pinned rack. Scroll position picks the active stage ----
  const stack = $('#stack');
  if (stack && !reduce) {
    const units = $$('.unit[data-step]', stack), chapters = $$('.chapter', stack), dots = $$('#dots li', stack);
    const N = chapters.length;
    stack.classList.add('pinned');
    let cur = -1;
    const setStep = (i) => {
      if (i === cur) return; cur = i;
      units.forEach((u) => u.classList.toggle('on', +u.dataset.step === i));
      chapters.forEach((c) => c.classList.toggle('on', +c.dataset.step === i));
      dots.forEach((d, k) => d.classList.toggle('on', k <= i));
      stack.style.setProperty('--step', String(i));
    };
    const upd = () => {
      const r = stack.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = clamp(-r.top / Math.max(1, total));
      setStep(Math.min(N - 1, Math.floor(p * N * 0.999)));
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    units.forEach((u) => u.addEventListener('click', () => {
      const i = +u.dataset.step, r = stack.getBoundingClientRect();
      const total = r.height - innerHeight;
      scrollTo({ top: scrollY + r.top + ((i + 0.5) / N) * total, behavior: 'smooth' });
    }));
  }

  // ---- numbers: count up when they scroll into view ----
  if (!reduce) {
    $$('[data-count]').forEach((el) => {
      const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
      const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const fmt = (v) => pre + v.toFixed(dec) + suf;
      el.textContent = fmt(0);
      new IntersectionObserver((es, ob) => {
        if (!es[0].isIntersecting) return; ob.disconnect();
        const t0 = performance.now(), dur = 1300;
        const tick = (now) => {
          const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = fmt(end * e);
          if (k < 1) requestAnimationFrame(tick); else el.textContent = fmt(end);
        };
        requestAnimationFrame(tick);
      }, { threshold: 0.6 }).observe(el);
    });
  }

  // ---- panels glide in as you reach them (added by JS, so no-JS visitors see everything) ----
  if (!reduce && 'IntersectionObserver' in window) {
    const targets = $$('.profile, .case, .job, .pillar, .skill-card, .edu li, .certs a, .bento li, #contact form, .archive');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('transition-delay', ((i % 4) * 70) + 'ms'); io.observe(el); });
  }
})();
