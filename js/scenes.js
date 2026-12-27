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

  // ---- hero: endless flight down a server-rack aisle ----
  const cv = $('#aisle');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, running = true, t0 = performance.now(), mx = 0, my = 0, tmx = 0, tmy = 0;
    const SEG = 1.0, RACKS = 22, FOCAL = 1.15, HALF_W = 1.7, TOP = -1.25, BOT = 1.0;
    const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const proj = (x, y, z) => {
      const k = (FOCAL * Math.min(W, H * 1.35)) / z;
      return [W / 2 + (x - mx * 0.35) * k, H * 0.46 + (y - my * 0.2) * k];
    };
    const quad = (a, b, c, d, fill) => {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
    };
    const frame = (now) => {
      if (!running) return;
      const t = (now - t0) / 1000;
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      const scrollBoost = clamp(scrollY / Math.max(1, innerHeight)) * 2.0;
      const travel = reduce ? 0 : t * 0.85 + scrollBoost;
      const off = travel % SEG, idx0 = Math.floor(travel / SEG);
      ctx.clearRect(0, 0, W, H);

      // far horizon glow (amber over teal-black), like a lit end of the room
      const [hx, hy] = proj(0, 0, 24);
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(W, H) * 0.75);
      g.addColorStop(0, 'rgba(245,176,65,.55)'); g.addColorStop(0.18, 'rgba(245,176,65,.20)');
      g.addColorStop(0.5, 'rgba(20,184,166,.10)'); g.addColorStop(1, 'rgba(7,11,20,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // floor lines + ceiling
      for (let i = RACKS; i >= 0; i--) {
        const z = i * SEG + SEG - off;
        if (z <= 0.4) continue;
        const fog = clamp(1 - z / (RACKS * SEG));
        const l = proj(-HALF_W, BOT, z), r = proj(HALF_W, BOT, z);
        ctx.strokeStyle = `rgba(94,234,212,${0.05 + fog * 0.22})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
      }
      for (const x of [-1.1, 0, 1.1]) {
        const a = proj(x, BOT, 0.5), b = proj(x, BOT, RACKS * SEG);
        ctx.strokeStyle = 'rgba(94,234,212,.10)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      // racks, far to near, both walls
      for (let i = RACKS; i >= 0; i--) {
        const zN = i * SEG + 0.12 - off + SEG, zF = zN + SEG * 0.86;
        if (zF <= 0.35) continue;
        const zi = Math.max(zN, 0.35);
        const fog = clamp(1 - zi / (RACKS * SEG));
        const id = idx0 + i;
        for (const side of [-1, 1]) {
          const x = side * HALF_W;
          const p1 = proj(x, TOP, zi), p2 = proj(x, BOT, zi), p3 = proj(x, BOT, zF), p4 = proj(x, TOP, zF);
          quad(p1, p2, p3, p4, `rgba(${14 + fog * 16},${22 + fog * 22},${38 + fog * 30},${0.55 + fog * 0.45})`);
          // rack door seam + shelf lines
          ctx.strokeStyle = `rgba(120,140,200,${0.08 + fog * 0.16})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
          const rows = 14;
          for (let r = 1; r < rows; r++) {
            const y = TOP + ((BOT - TOP) * r) / rows;
            const a = proj(x, y, zi), b = proj(x, y, zF);
            ctx.strokeStyle = `rgba(120,140,200,${0.04 + fog * 0.08})`;
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
          // blinking LEDs
          for (let r = 0; r < rows; r++) {
            const seed = id * 31 + r * 7 + (side > 0 ? 3 : 0);
            if (rand(seed) < 0.35) continue;
            const y = TOP + ((BOT - TOP) * (r + 0.5)) / rows;
            const zc = zi + (zF - zi) * (0.2 + rand(seed + 1) * 0.6);
            const p = proj(x - side * 0.01, y, zc);
            const blink = reduce ? 1 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.5 + rand(seed + 2) * 4) + seed));
            const col = rand(seed + 3) < 0.72 ? '94,234,212' : rand(seed + 4) < 0.5 ? '245,176,65' : '129,140,248';
            const sz = Math.max(1.2, (FOCAL * Math.min(W, H * 1.35) * 0.028) / zc);
            ctx.fillStyle = `rgba(${col},${(0.25 + fog * 0.75) * blink})`;
            ctx.shadowColor = `rgba(${col},.9)`; ctx.shadowBlur = fog > 0.4 ? 8 : 0;
            ctx.fillRect(p[0] - sz / 2, p[1] - sz / 2, sz, sz * 0.6);
            ctx.shadowBlur = 0;
          }
        }
      }

      // data packets racing down the floor lanes
      if (!reduce) {
        for (let k = 0; k < 18; k++) {
          const lane = [-1.1, 0, 1.1][k % 3];
          const z = 1 + ((t * (1.4 + (k % 5) * 0.5) + k * 3.7) % (RACKS * SEG - 1));
          const p = proj(lane, BOT - 0.01, z);
          const sz = Math.max(1.5, (FOCAL * Math.min(W, H * 1.35) * 0.02) / z);
          ctx.fillStyle = k % 2 ? 'rgba(129,140,248,.95)' : 'rgba(94,234,212,.95)';
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
          ctx.fillRect(p[0] - sz, p[1] - sz / 3, sz * 2.2, sz * 0.7);
          ctx.shadowBlur = 0;
        }
      }
      if (reduce) { running = false; return; }
      requestAnimationFrame(frame);
    };
    resize(); addEventListener('resize', () => { resize(); if (reduce) { running = true; requestAnimationFrame(frame); } });
    addEventListener('pointermove', (e) => { tmx = (e.clientX / innerWidth - 0.5) * 2; tmy = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    new IntersectionObserver((es) => {
      const vis = es[0].isIntersecting;
      if (vis && !running && !reduce) { running = true; requestAnimationFrame(frame); }
      if (!vis) running = false;
    }).observe(cv);
    requestAnimationFrame(frame);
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
})();
