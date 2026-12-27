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
               plate: '255,253,248', ink: '47,93,106', blur: 3,
               fp: '214,221,233', vent: '70,84,110', bay: '112,126,152', post: '96,110,138', lamp: '255,251,238', cables: ['90,148,190', '206,146,84', '104,150,122', '146,118,188'] },
      dark:  { base: ['#1b2232', '#10141c'], glow: ['232,185,133,.38', '232,185,133,.14', '143,201,194,.07', '18,22,31,0'], door: ['245,214,170,.92', '232,185,133,.70'],
               near: [44, 56, 80], far: [24, 30, 44], line: '143,201,194', seam: '150,165,200', leds: ['143,201,194', '232,185,133', '169,176,238'], pack: ['169,176,238', '143,201,194'],
               plate: '26,32,44', ink: '143,201,194', blur: 5,
               fp: '52,63,88', vent: '10,14,24', bay: '84,98,128', post: '70,82,112', lamp: '205,222,255', cables: ['120,170,210', '226,172,112', '124,176,146', '168,142,208'] }
    };
    const docMax = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const progress = () => clamp(scrollY / docMax());

    // hang a sign in the aisle just ahead of the spot where each section reaches the top of the screen
    const layout = () => {
      const m = docMax(), toZ = (y) => clamp(y / m) * D + AHEAD, top = (el) => el.getBoundingClientRect().top + scrollY;
      const list = [];
      [['#architecture', 'ARCHITECTURE'], ['#pnl', 'P&L'], ['#work', 'SELECTED WORK'], ['#ai', 'WORKING WITH AI'], ['#experience', 'EXPERIENCE'], ['#skills', 'SKILLS'], ['#education', 'EDUCATION'], ['#contact', 'CONTACT']]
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

      // ceiling light strips, a cable tray with coloured cables, and their glow on the floor
      for (let k = Math.floor(cam / 3) - 1; k < Math.floor((cam + reach) / 3) + 1; k++) {
        const wz = k * 3 + 1.2, rel = wz - cam;
        if (rel < 0.6 || rel + 0.8 > reach || wz > END - 1) continue;
        const fog = clamp(1 - rel / reach);
        const a = proj(-0.5, TOP + 0.02, rel), b = proj(0.5, TOP + 0.02, rel), c = proj(0.5, TOP + 0.02, rel + 0.8), d = proj(-0.5, TOP + 0.02, rel + 0.8);
        quad(a, b, c, d, `rgba(${P.lamp},${0.35 + fog * 0.6})`);
        const fa = proj(-0.5, BOT, rel), fb = proj(0.5, BOT, rel), fc = proj(0.5, BOT, rel + 0.8), fd = proj(-0.5, BOT, rel + 0.8);
        quad(fa, fb, fc, fd, `rgba(${P.lamp},${0.05 + fog * 0.12})`);
      }
      { const zEndTray = Math.min(reach, END - cam - 0.5);
        if (zEndTray > 1) {
          const a = proj(-0.3, TOP + 0.07, 0.6), b = proj(0.3, TOP + 0.07, 0.6), c = proj(0.3, TOP + 0.07, zEndTray), d = proj(-0.3, TOP + 0.07, zEndTray);
          quad(a, b, c, d, `rgba(${P.post},.20)`);
          P.cables.forEach((col, ci) => {
            const cxo = -0.2 + ci * 0.133, p0 = proj(cxo, TOP + 0.075, 0.6), p1 = proj(cxo, TOP + 0.075, zEndTray);
            ctx.strokeStyle = `rgba(${col},.55)`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
          });
          for (let i = RACKS; i >= 0; i--) {
            const z = i * SEG + SEG - off; if (z <= 0.6 || z > zEndTray) continue;
            const l = proj(-0.3, TOP + 0.075, z), r = proj(0.3, TOP + 0.075, z);
            ctx.strokeStyle = `rgba(${P.post},${0.10 + clamp(1 - z / reach) * 0.25})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
          }
        } }

      // racks on both walls, each one filled with individual servers, far to near
      const F = FOCAL * Math.min(W, H * 1.35), cx0 = W / 2, cy0 = H * 0.46, mxo = mx * 0.35, myo = my * 0.2;
      const ROWS = 22, UH = (BOT - TOP) / ROWS, small = W < 700;
      for (let i = RACKS; i >= 0; i--) {
        const zN = i * SEG + 0.12 - off + SEG, zF = zN + SEG * 0.86;
        if (zF <= 0.35 || cam + zN > END) continue;
        const zi = Math.max(zN, 0.35), fog = clamp(1 - zi / reach), id = idx0 + i;
        let lod = zi < 6 ? 2 : zi < 13 ? 1 : 0; if (small) lod = Math.min(lod, 1);
        for (const side of [-1, 1]) {
          const x = side * HALF_W, sd = side > 0 ? 7 : 0;
          const rect = (t0, t1, ya, yb) => {
            const za = zi + (zF - zi) * t0, zb = zi + (zF - zi) * t1, ka = F / za, kb = F / zb;
            const xa = cx0 + (x - mxo) * ka, xb = cx0 + (x - mxo) * kb;
            ctx.moveTo(xa, cy0 + (ya - myo) * ka); ctx.lineTo(xb, cy0 + (ya - myo) * kb);
            ctx.lineTo(xb, cy0 + (yb - myo) * kb); ctx.lineTo(xa, cy0 + (yb - myo) * ka); ctx.closePath();
          };
          // cabinet body, fading to the haze with distance
          { const c = mix(fog), p1 = proj(x, TOP, zi), p2 = proj(x, BOT, zi), p3 = proj(x, BOT, zF), p4 = proj(x, TOP, zF);
            quad(p1, p2, p3, p4, `rgba(${c[0]},${c[1]},${c[2]},${0.7 + fog * 0.3})`); }
          ctx.fillStyle = `rgba(${P.post},${0.25 + fog * 0.5})`; ctx.beginPath(); rect(0, 0.06, TOP, BOT); rect(0.94, 1, TOP, BOT); ctx.fill();

          // lay out the units: 1U and 2U servers, switches and blank panels
          const plates = []; let r = 0;
          while (r < ROWS) {
            const s = rand(id * 53 + sd + r * 13); let h = 1, ty = 0;
            if (r === 0 || r === ROWS - 1 || s < 0.10) ty = 3; else if (s < 0.24) ty = 2; else if (s < 0.62) ty = 0; else { ty = 1; h = 2; }
            if (r + h > ROWS) h = 1;
            plates.push([r, h, ty]); r += h;
          }
          const ya = (p) => TOP + p[0] * UH + 0.008, yb = (p) => TOP + (p[0] + p[1]) * UH - 0.008;
          ctx.beginPath(); plates.forEach((p) => { if (p[2] !== 3) rect(0.08, 0.92, ya(p), yb(p)); });
          ctx.fillStyle = `rgba(${P.fp},${0.22 + fog * 0.68})`; ctx.fill();
          ctx.beginPath(); plates.forEach((p) => { if (p[2] === 3) rect(0.08, 0.92, ya(p), yb(p)); });
          ctx.fillStyle = `rgba(${P.vent},${0.10 + fog * 0.22})`; ctx.fill();

          if (lod >= 1) {
            // ventilation grille on every server, a single band when mid-distance and a real mesh up close
            ctx.beginPath();
            plates.forEach((p) => {
              if (p[2] === 3 || p[2] === 2) return;
              const y0 = ya(p) + 0.012, y1 = yb(p) - 0.012;
              if (lod === 1) rect(0.5, 0.9, y0, y1);
              else if (p[2] === 0) { for (let c = 0; c < 10; c++) rect(0.5 + c * 0.04, 0.5 + c * 0.04 + 0.018, y0, y1); }
            });
            ctx.fillStyle = `rgba(${P.vent},${0.22 + fog * 0.38})`; ctx.fill();
          }
          if (lod >= 2) {
            // 2U servers: a grid of hot-swap drive bays; switches: two rows of network ports
            ctx.beginPath();
            plates.forEach((p) => {
              if (p[2] === 1) { for (let rr = 0; rr < 2; rr++) for (let c = 0; c < 6; c++) rect(0.30 + c * 0.108, 0.30 + c * 0.108 + 0.086, ya(p) + 0.018 + rr * (yb(p) - ya(p)) * 0.5, ya(p) + (rr + 1) * (yb(p) - ya(p)) * 0.5 - 0.012); }
              if (p[2] === 2) { for (let rr = 0; rr < 2; rr++) for (let c = 0; c < 12; c++) rect(0.22 + c * 0.056, 0.22 + c * 0.056 + 0.036, ya(p) + 0.016 + rr * 0.044, ya(p) + 0.016 + rr * 0.044 + 0.03); }
            });
            ctx.fillStyle = `rgba(${P.bay},${0.55 + fog * 0.4})`; ctx.fill();
            // patch cables hanging from a few switch ports
            plates.forEach((p, pi) => {
              if (p[2] !== 2) return;
              for (let c = 0; c < 4; c++) {
                const sd2 = id * 29 + pi * 5 + c + sd, tt = 0.24 + Math.floor(rand(sd2) * 12) * 0.056 + 0.018;
                const za = zi + (zF - zi) * tt, ka = F / za, px = cx0 + (x - mxo) * ka, py = cy0 + (yb(p) - myo) * ka;
                ctx.strokeStyle = `rgba(${P.cables[(c + pi) % P.cables.length]},${0.5 + fog * 0.4})`; ctx.lineWidth = Math.max(1, ka * 0.012);
                ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + side * ka * 0.05, py + ka * 0.22, px - side * ka * 0.02, py + ka * 0.34); ctx.stroke();
              }
            });
          }
          // status lights: green activity, an occasional amber, blinking out of step
          const g = new Path2D(), am = new Path2D();
          let gOn = false, aOn = false;
          plates.forEach((p, pi) => {
            if (p[2] === 3) return;
            const seed = id * 31 + pi * 7 + sd, y0 = ya(p) + 0.03, y1 = y0 + 0.022;
            const on = reduce ? 1 : Math.sin(t * (2 + rand(seed) * 5) + seed) > -0.35;
            const warn = rand(seed + 2) > 0.93;
            const target = warn ? am : g;
            if (on || warn) {
              const za = zi + (zF - zi) * 0.11, zb = zi + (zF - zi) * 0.145, ka = F / za, kb = F / zb, xa = cx0 + (x - mxo) * ka, xb = cx0 + (x - mxo) * kb;
              target.moveTo(xa, cy0 + (y0 - myo) * ka); target.lineTo(xb, cy0 + (y0 - myo) * kb); target.lineTo(xb, cy0 + (y1 - myo) * kb); target.lineTo(xa, cy0 + (y1 - myo) * ka); target.closePath();
              if (warn) aOn = true; else gOn = true;
            }
          });
          if (gOn) { ctx.fillStyle = `rgba(${P.leds[0]},${0.4 + fog * 0.6})`; ctx.shadowColor = `rgba(${P.leds[0]},.6)`; ctx.shadowBlur = lod >= 2 ? P.blur : 0; ctx.fill(g); ctx.shadowBlur = 0; }
          if (aOn) { ctx.fillStyle = `rgba(${P.leds[1]},${0.45 + fog * 0.55})`; ctx.fill(am); }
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
        ctx.font = `600 ${Math.max(7, h * 0.4)}px "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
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
        const dk = isDark();
        let v = reduce ? (dk ? 0.65 : 0.5) : (dk ? 0.24 + 0.44 * clamp(scrollY / (innerHeight * 0.75)) : 0.10 + 0.32 * clamp(scrollY / (innerHeight * 0.75)));
        if (!reduce) v += ((dk ? 0.45 : 0.3) - v) * clamp((p - 0.9) / 0.1);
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
    const targets = $$('.profile, .case, .job, .pillar, .pnl-card, .pnl-points, .pnl-steps li, .skill-card, .edu li, .certs a, .bento li, #contact form, .archive');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('transition-delay', ((i % 4) * 70) + 'ms'); io.observe(el); });
  }
})();
