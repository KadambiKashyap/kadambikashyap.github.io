// P&L view: switch the sample P&L between regions or verticals; and the hourly ETL clock.
// The figures are illustrative. Without JavaScript the table shows the company-level sample.
(() => {
  const table = document.getElementById('pnl-table');
  const itemsBox = document.getElementById('pnl-items');
  if (!table || !itemsBox) return;
  const bars = [...table.querySelectorAll('.pbar')];
  const vals = [...table.querySelectorAll('.pv')];
  const splits = [...document.querySelectorAll('[data-split]')];
  const SETS = {
    region: [
      ['All regions', [100, 62, 48, 36, 24]],
      ['Region A', [100, 67, 53, 41, 29]],
      ['Region B', [100, 60, 45, 33, 21]],
      ['Region C', [100, 56, 40, 27, 15]]
    ],
    vertical: [
      ['All verticals', [100, 62, 48, 36, 24]],
      ['Vertical 1', [100, 68, 55, 43, 31]],
      ['Vertical 2', [100, 61, 46, 34, 22]],
      ['Vertical 3', [100, 55, 39, 26, 14]]
    ]
  };
  let split = 'region', idx = 0;

  const show = () => {
    const data = SETS[split][idx][1];
    bars.forEach((b, i) => {
      b.className = 'pbar';
      b.style.setProperty('width', data[i] + '%');
      vals[i].textContent = data[i] + '%';
    });
    [...itemsBox.children].forEach((c, i) => { c.classList.toggle('on', i === idx); c.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
  };
  const buildItems = () => {
    itemsBox.textContent = '';
    SETS[split].forEach(([name], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.textContent = name;
      b.addEventListener('click', () => { idx = i; show(); });
      itemsBox.append(b);
    });
  };
  splits.forEach((s) => s.addEventListener('click', () => {
    split = s.dataset.split; idx = 0;
    splits.forEach((o) => { o.classList.toggle('on', o === s); o.setAttribute('aria-pressed', o === s ? 'true' : 'false'); });
    buildItems(); show();
  }));
  buildItems(); show();

  // hourly clock: one tick lights up per second, like a run every hour
  const hours = document.getElementById('hours');
  if (hours) {
    for (let i = 0; i < 24; i++) { const t = document.createElement('i'); hours.append(t); }
    const ticks = [...hours.children];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let n = 0;
      setInterval(() => { ticks.forEach((t, i) => t.classList.toggle('run', i === n)); n = (n + 1) % 24; }, 700);
    } else { ticks.forEach((t) => t.classList.add('run')); }
  }
})();
