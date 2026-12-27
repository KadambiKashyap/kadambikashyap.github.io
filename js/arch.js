// Interactive architecture map. Without JavaScript the boxes and the per-box
// descriptions are plain HTML, so the page still reads in full.
(() => {
  const board = document.getElementById('board');
  const svg = document.getElementById('lines');
  if (!board || !svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nodes = {};
  $$('.node', board).forEach((n) => { nodes[n.dataset.id] = n; });
  const details = $$('.detail');
  const tabs = $$('.arch-tabs .tab[data-flow]');
  const tourBtn = document.getElementById('tour');
  const caption = document.getElementById('caption');
  const mobile = matchMedia('(max-width: 820px)');

  const EDGES = [
    { f: 'landing', t: 'db', fl: 'book', l: 'bookings' },
    { f: 'gateway', t: 'db', fl: 'book', l: 'transactions' },
    { f: 'db', t: 'crm', fl: 'crm', l: 'two-way sync', bi: true },
    { f: 'crm', t: 'zoho', fl: 'crm dash' },
    { f: 'db', t: 'replica', fl: 'dash', l: 'replication' },
    { f: 'replica', t: 'metabase', fl: 'dash' },
    { f: 'db', t: 'quicksight', fl: 'dash' },
    { f: 'db', t: 'reports', fl: 'dash' },
    { f: 'db', t: 'sheets', fl: 'inc', l: 'payments' },
    { f: 'sheets', t: 'portal', fl: 'inc', l: 'verified' }
  ];
  const CAPTIONS = {
    all: 'Pick a flow above, or click any box to see what it holds.',
    book: 'Landing pages and payment gateways feed bookings and transactions into the internal database.',
    crm: 'Leads, calls and tasks sync both ways between the database and Zoho CRM. Zoho dashboards read from the CRM.',
    dash: 'QuickSight reads the database, Metabase reads a read replica, and scheduled jobs post daily reports.',
    inc: 'Incentives are calculated on sheets from the policy, then published through a separate portal.'
  };
  const TOUR = [
    { flow: 'book', sel: 'db' }, { flow: 'crm', sel: 'crm' },
    { flow: 'dash', sel: 'metabase' }, { flow: 'inc', sel: 'portal' }
  ];
  let flow = 'all', sel = 'db', timer = null, step = 0;

  // ---- build the line layer ----
  svg.innerHTML = '<defs>' +
    '<marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" class="arr"/></marker>' +
    '<marker id="arr-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" class="arr on"/></marker></defs>';
  EDGES.forEach((e) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'edge' + (e.bi ? ' bi' : ''));
    const base = document.createElementNS(NS, 'path'); base.setAttribute('class', 'e-base');
    const run = document.createElementNS(NS, 'path'); run.setAttribute('class', 'e-flow');
    g.append(base, run);
    if (e.l) { const t = document.createElementNS(NS, 'text'); t.setAttribute('class', 'e-label'); t.textContent = e.l; g.append(t); e.label = t; }
    svg.append(g); e.g = g; e.base = base; e.run = run;
  });

  const box = (id) => {
    const br = board.getBoundingClientRect(), r = nodes[id].getBoundingClientRect();
    const l = r.left - br.left, t = r.top - br.top;
    return { l, t, r: l + r.width, b: t + r.height, cx: l + r.width / 2, cy: t + r.height / 2 };
  };
  const draw = () => {
    if (mobile.matches) return;
    const br = board.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
    EDGES.forEach((e) => {
      const a = box(e.f), b = box(e.t);
      let d, lx, ly, anchor = 'middle';
      if (Math.abs(a.cx - b.cx) < 6) {
        const down = b.cy > a.cy, y1 = down ? a.b : a.t, y2 = down ? b.t : b.b;
        d = 'M' + a.cx + ',' + y1 + ' L' + a.cx + ',' + y2;
        lx = a.cx + 10; ly = (y1 + y2) / 2 + 4; anchor = 'start';
      } else {
        const x1 = a.r, y1 = a.cy, x2 = b.l, y2 = b.cy, dx = (x2 - x1) * 0.5;
        d = 'M' + x1 + ',' + y1 + ' C' + (x1 + dx) + ',' + y1 + ' ' + (x2 - dx) + ',' + y2 + ' ' + x2 + ',' + y2;
        lx = (x1 + x2) / 2; ly = (y1 + y2) / 2 - 8;
      }
      e.base.setAttribute('d', d); e.run.setAttribute('d', d);
      if (e.label) { e.label.setAttribute('x', lx); e.label.setAttribute('y', ly); e.label.setAttribute('text-anchor', anchor); }
    });
  };

  // ---- state -> classes ----
  const apply = () => {
    board.dataset.flow = flow;
    Object.entries(nodes).forEach(([id, n]) => {
      const inFlow = flow === 'all' || n.dataset.flows.split(' ').includes(flow);
      n.classList.toggle('dim', !inFlow);
      n.classList.toggle('sel', id === sel);
      n.setAttribute('aria-pressed', id === sel ? 'true' : 'false');
    });
    EDGES.forEach((e) => {
      const inFlow = flow === 'all' || e.fl.split(' ').includes(flow);
      const hot = e.f === sel || e.t === sel;
      e.g.classList.toggle('dim', !inFlow);
      e.g.classList.toggle('hot', hot && inFlow);
      e.g.classList.toggle('flow', inFlow && (flow !== 'all' || hot));
    });
    details.forEach((d) => d.classList.toggle('on', d.dataset.for === sel));
    tabs.forEach((t) => { const on = t.dataset.flow === flow; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (caption) caption.textContent = CAPTIONS[flow];
    // "connected to" chips on the open detail
    const open = details.find((d) => d.dataset.for === sel);
    if (open) {
      let c = open.querySelector('.conn');
      if (!c) { c = document.createElement('p'); c.className = 'conn'; open.append(c); }
      c.textContent = '';
      const rel = EDGES.filter((e) => e.f === sel || e.t === sel);
      if (rel.length) {
        const lab = document.createElement('b'); lab.textContent = 'Connected to'; c.append(lab);
        rel.forEach((e) => {
          const other = e.f === sel ? e.t : e.f;
          const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'conn-chip';
          bt.textContent = nodes[other].querySelector('b').textContent;
          bt.addEventListener('click', () => { stopTour(); sel = other; apply(); });
          c.append(bt);
        });
      }
    }
  };

  // ---- interaction ----
  const stopTour = () => {
    if (timer) { clearInterval(timer); timer = null; }
    if (tourBtn) { tourBtn.classList.remove('on'); tourBtn.setAttribute('aria-pressed', 'false'); tourBtn.innerHTML = '&#9654; Play walkthrough'; }
  };
  const runStep = () => { const s = TOUR[step % TOUR.length]; flow = s.flow; sel = s.sel; step++; apply(); };
  Object.entries(nodes).forEach(([id, n]) => {
    n.addEventListener('click', () => { stopTour(); sel = id; apply(); });
    n.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches && !timer && sel !== id) { sel = id; apply(); } });
  });
  tabs.forEach((t) => t.addEventListener('click', () => {
    stopTour(); flow = t.dataset.flow;
    if (flow !== 'all') { const first = TOUR.find((s) => s.flow === flow); if (first) sel = first.sel; }
    apply();
  }));
  if (tourBtn) tourBtn.addEventListener('click', () => {
    if (timer) { stopTour(); return; }
    step = 0; runStep();
    tourBtn.classList.add('on'); tourBtn.setAttribute('aria-pressed', 'true'); tourBtn.innerHTML = '&#10074;&#10074; Pause';
    timer = setInterval(runStep, 4200);
  });

  draw(); apply();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(board);
  addEventListener('load', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  mobile.addEventListener && mobile.addEventListener('change', draw);
})();
