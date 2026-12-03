// Read-only projections of ledger data for the Home dashboard.
window.trackrOverview = (() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const formatDay = (date, options) => date.toLocaleDateString('en-IN', options);
  const shortDate = { day: 'numeric', month: 'short' };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function vector(tag, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function dailyTotals(entries, today) {
    const days = Array.from({length: 30}, (_, i) => {
      const date = new Date(today);
      date.setDate(date.getDate() - (29 - i));
      return {date, key: toLocalDateStr(date), income: 0, expense: 0, closing: 0};
    });
    const byDate = new Map(days.map(day => [day.key, day]));
    let opening = 0;
    let hasHistory = false;
    for (const entry of entries) {
      if (entry.date > days[29].key) continue;
      const cents = Math.round(Number(entry.amount) * 100);
      if (!Number.isFinite(cents) || !entry.date || !['income','expense'].includes(entry.type)) continue;
      const day = byDate.get(entry.date);
      if (day) day[entry.type] += cents;
      else if (entry.date < days[0].key) opening += entry.type === 'income' ? cents : -cents;
      else continue;
      hasHistory = true;
    }
    for (const day of days) {
      opening += day.income - day.expense;
      day.closing = opening;
    }
    return {days, hasHistory};
  }

  function renderTrend(days, hasHistory, masked, fmt) {
    const plot = byId('balance-plot');
    plot.replaceChildren();
    byId('plot-start').textContent = formatDay(days[0].date, shortDate);
    for (const y of [14, 43, 72]) {
      plot.append(vector('line', {x1: 0, x2: 520, y1: y, y2: y, class: 'plot-guide'}));
    }
    if (!hasHistory || masked) {
      const label = masked ? 'Balance trend hidden' : 'Your first entry starts this chart';
      const note = vector('text', {x: '50%', y: 46, 'text-anchor': 'middle', class: 'plot-note'});
      note.textContent = label;
      plot.append(note);
      plot.setAttribute('aria-label', label);
      return;
    }
    const balances = days.map(day => day.closing);
    const min = Math.min(...balances);
    const span = Math.max(...balances) - min;
    const coords = balances.map((value, index) => [
      4 + index * 510 / (balances.length - 1),
      span ? 74 - (value - min) / span * 62 : 43
    ]);
    const points = coords.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
    plot.append(vector('polygon', {points: '4,85 ' + points + ' 514,85', class: 'plot-fill'}));
    plot.append(vector('polyline', {points, pathLength: 1, class: 'plot-line'}));
    const [x, y] = coords[coords.length - 1];
    plot.append(vector('circle', {cx: x, cy: y, r: 3.8, class: 'plot-end'}));
    plot.setAttribute('aria-label', 'Closing balance over the last 30 days, from ' +
      fmt(balances[0] / 100) + ' to ' + fmt(balances[29] / 100));
  }

  function renderCash(days, masked, fmt) {
    const chart = byId('cash-chart');
    chart.replaceChildren();
    const week = days.slice(-7);
    const maximum = Math.max(1, ...week.flatMap(day => [day.income, day.expense]));
    const labels = [];
    for (const day of week) {
      const column = element('div', 'cash-day');
      const pair = element('div', 'cash-pair');
      const weekday = formatDay(day.date, {weekday: 'short'});
      for (const kind of ['income', 'expense']) {
        const bar = element('i', 'cash-bar ' + kind);
        if (!masked && day[kind] > 0) {
          bar.style.height = day[kind] / maximum * 100 + '%';
          bar.classList.add('has-value');
        }
        pair.append(bar);
      }
      if (!masked) {
        column.title = weekday + ', money in ' + fmt(day.income / 100) + ', money out ' + fmt(day.expense / 100);
        labels.push(column.title);
      }
      column.append(pair, element('span', '', weekday.slice(0, 1)));
      chart.append(column);
    }
    chart.setAttribute('aria-label', masked ? 'Cash flow hidden' : labels.join('. '));
  }

  function balance(entries, masked, fmt) {
    const today = new Date();
    const date = byId('overview-date');
    date.dateTime = toLocalDateStr(today);
    date.textContent = formatDay(today, {weekday: 'long', day: 'numeric', month: 'long'});
    const {days, hasHistory} = dailyTotals(entries, today);
    renderTrend(days, hasHistory, masked, fmt);
    renderCash(days, masked, fmt);
  }

  function focusGoal(goal, saved, remaining, fmt) {
    const percent = goal && goal.target > 0 ? Math.min(100, Math.max(0, 100 * saved / goal.target)) : 0;
    const gauge = byId('goal-gauge');
    gauge.replaceChildren();
    for (let index = 0; index < 40; index++) {
      const angle = Math.PI * (1 + index / 39);
      const end = index % 5 === 0 ? 74 : 78;
      gauge.append(vector('line', {
        x1: 105 + end * Math.cos(angle), y1: 100 + end * Math.sin(angle),
        x2: 105 + 93 * Math.cos(angle), y2: 100 + 93 * Math.sin(angle),
        class: index < Math.round(percent * .4) ? 'gauge-lit' : 'gauge-dim'
      }));
    }
    byId('focus-percent').textContent = Math.round(percent) + '%';
    gauge.parentNode.setAttribute('aria-label', 'Savings goal, ' + Math.round(percent) + ' percent funded');
    byId('focus-name').textContent = goal ? goal.name : 'Your first goal';
    byId('focus-amounts').textContent = goal ? fmt(saved) + ' of ' + fmt(goal.target) : 'Pick a target and start saving.';
    const action = byId('focus-action');
    action.dataset.goal = goal ? goal.id : '';
    action.dataset.mode = !goal ? 'create' : remaining > .004 ? 'contribute' : 'view';
    action.textContent = !goal ? '+ Create a goal' : remaining > .004 ? '+ Add contribution' : 'View goal';
  }

  function spending(segments, total, fmt, onSelect) {
    byId('mix-total').textContent = fmt(total);
    const strip = byId('mix-strip'), list = byId('mix-categories');
    strip.replaceChildren();
    list.replaceChildren();
    if (!segments.length) {
      list.append(element('p', 'empty-note', 'No spending in this period.'));
      return;
    }
    // Allocate the last few percentage points by largest remainder so the legend totals 100%.
    const percentages = segments.map(item => Math.floor(item.pct));
    const order = segments.map((item, index) => ({index, remainder: item.pct - percentages[index]}))
      .sort((a,b) => b.remainder - a.remainder);
    const extra = 100 - percentages.reduce((sum, share) => sum + share, 0);
    for (const {index} of order.slice(0, extra)) percentages[index]++;
    for (const [index, item] of segments.entries()) {
      const bar = element('span');
      bar.style.flexGrow = item.pct;
      bar.style.backgroundColor = item.color;
      strip.append(bar);
      const row = element('button', 'mix-row');
      row.type = 'button';
      const dot = element('i');
      dot.style.backgroundColor = item.color;
      row.append(dot, element('span', '', item.name), element('strong', '', percentages[index] + '%'));
      row.title = item.name + ' · ' + fmt(item.amt);
      row.addEventListener('click', () => onSelect(item));
      list.append(row);
    }
  }

  function upcoming(items, fmt, onOpen) {
    const list = byId('home-upcoming');
    list.replaceChildren();
    if (!items.length) {
      list.append(element('span', 'empty-calendar', '✓'), element('p', 'upcoming-clear', 'Nothing due'),
        element('p', 'empty-note', 'No payments or reminders in the next 30 days.'));
      return;
    }
    for (const item of items.slice(0, 3)) {
      const date = new Date(item.sortDate + 'T12:00:00');
      const row = element('button', 'upcoming-row');
      row.type = 'button';
      const stamp = element('span', 'date-stamp');
      stamp.append(element('small', '', formatDay(date, {month: 'short'})), element('b', '', String(date.getDate())));
      const details = element('span', 'due-details');
      details.append(element('strong', '', item.label),
        element('small', item.overdue ? 'due-overdue' : '', item.overdue ? item.kind + ' · Overdue' : item.kind));
      row.append(stamp, details, element('span', 'due-value mono-num', item.amount ? fmt(item.amount) : '›'));
      row.addEventListener('click', () => onOpen(item));
      list.append(row);
    }
  }
  return {balance, focusGoal, spending, upcoming};
})();
