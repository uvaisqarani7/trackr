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
    const caption = byId('cash-caption');
    const week = days.slice(-7);
    const maximum = Math.max(1, ...week.flatMap(day => [day.income, day.expense]));
    chart.replaceChildren();
    chart.setAttribute('aria-label', masked ? 'Cash flow hidden' : 'Money in and money out by day');
    caption.textContent = masked ? 'Cash flow hidden' : 'Select a day to see amounts';
    const selectDay = button => {
      for (const other of chart.children) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      caption.textContent = button.getAttribute('aria-label');
    };
    for (const day of week) {
      const button = element('button', 'cash-day');
      button.type = 'button';
      button.disabled = masked;
      const pair = element('span', 'cash-pair');
      for (const kind of ['income', 'expense']) {
        const bar = element('i', 'cash-bar ' + kind);
        if (!masked && day[kind] > 0) {
          bar.style.height = (day[kind] / maximum * 100) + '%';
          bar.classList.add('has-value');
        }
        pair.append(bar);
      }
      button.append(pair, element('span', 'cash-day-label', formatDay(day.date, {weekday: 'short'})));
      if (!masked) {
        button.setAttribute('aria-label', formatDay(day.date, shortDate) + ' · In ' + fmt(day.income / 100) + ' · Out ' + fmt(day.expense / 100));
        button.addEventListener('click', () => selectDay(button));
        button.addEventListener('focus', () => selectDay(button));
        button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') selectDay(button); });
      }
      chart.append(button);
    }
    if (!masked) {
      const peak = week.reduce((previous, day) => day.income + day.expense >= previous.income + previous.expense ? day : previous);
      selectDay(chart.children[week.indexOf(peak)]);
    }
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
    const arc = {d: 'M 16 99 A 89 89 0 0 1 194 99', fill: 'none', 'stroke-width': 17, 'stroke-linecap': 'round', pathLength: 100};
    gauge.append(vector('path', {...arc, class: 'gauge-dim'}));
    if (percent > 0) {
      gauge.append(vector('path', {...arc, class: 'gauge-lit', 'stroke-dasharray': percent + ' 100'}));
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
    const label = byId('mix-label');
    const amount = byId('mix-total');
    const plot = byId('mix-chart');
    const list = byId('mix-categories');
    list.replaceChildren();
    plot.replaceChildren(vector('circle', {cx: 72, cy: 72, r: 61, fill: 'none', stroke: 'var(--surface-muted)', 'stroke-width': 11}));
    const show = segment => {
      label.textContent = segment ? segment.name : 'Total spent';
      amount.textContent = fmt(segment ? segment.amt : total);
      for (const item of plot.querySelectorAll('[data-category]')) {
        item.classList.toggle('muted', Boolean(segment && item.dataset.category !== segment.name));
      }
    };
    show(null);
    if (!segments.length) {
      list.append(element('p', 'empty-note', 'No spending in this period.'));
      return;
    }
    let startPercent = 0;
    for (const item of segments) {
      const gap = Math.min(item.pct * .3, 2.2);
      const length = item.pct - gap;
      const arc = vector('circle', {cx: 72, cy: 72, r: 61, fill: 'none', stroke: item.color,
        'stroke-width': 11, pathLength: 100, 'stroke-dasharray': length + ' ' + (100 - length),
        'stroke-dashoffset': -startPercent, transform: 'rotate(-90 72 72)', 'data-category': item.name});
      startPercent += item.pct;
      arc.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(item); });
      arc.addEventListener('click', () => show(item));
      plot.append(arc);
    }
    plot.onpointerleave = event => { if (event.pointerType === 'mouse') show(null); };
    // Allocate the last few percentage points by largest remainder so the legend totals 100%.
    const percentages = segments.map(item => Math.floor(item.pct));
    const order = segments.map((item, index) => ({index, remainder: item.pct - percentages[index]}))
      .sort((a,b) => b.remainder - a.remainder);
    const extra = 100 - percentages.reduce((sum, share) => sum + share, 0);
    for (const {index} of order.slice(0, extra)) percentages[index]++;
    for (const [index, item] of segments.entries()) {
      const row = element('button', 'mix-row');
      row.type = 'button';
      const dot = element('i');
      dot.style.backgroundColor = item.color;
      row.append(dot, element('span', '', item.name), element('strong', '', percentages[index] + '%'));
      row.setAttribute('aria-label', item.name + ', ' + fmt(item.amt) + ', ' + percentages[index] + '%. View entries');
      row.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(item); });
      row.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') show(null); });
      row.addEventListener('focus', () => show(item));
      row.addEventListener('blur', () => show(null));
      row.addEventListener('click', () => onSelect(item));
      list.append(row);
    }
  }

  let agendaDate = '';
  function upcoming(items, fmt, onOpen) {
    const week = byId('agenda-days');
    const reset = byId('agenda-reset');
    const today = new Date();
    const buttons = [];
    week.replaceChildren();
    const choose = key => {
      agendaDate = key;
      reset.setAttribute('aria-pressed', String(!key));
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.date === key));
      }
      renderUpcomingRows(key ? items.filter(item => item.sortDate === key) : items, fmt, onOpen, Boolean(key));
    };
    for (let index = 0; index < 7; index++) {
      const date = new Date(today);
      date.setDate(date.getDate() + index);
      const key = toLocalDateStr(date);
      const count = items.filter(item => item.sortDate === key).length;
      const button = element('button', 'agenda-day');
      button.type = 'button';
      button.dataset.date = key;
      if (index === 0) button.setAttribute('aria-current', 'date');
      button.setAttribute('aria-label', formatDay(date, {weekday: 'long', ...shortDate}) + ', ' + count + (count === 1 ? ' item' : ' items'));
      button.append(element('small', '', formatDay(date, {weekday: 'short'})), element('b', '', String(date.getDate())));
      if (count) button.append(element('i', 'due-dot'));
      button.addEventListener('click', () => choose(agendaDate === key ? '' : key));
      buttons.push(button);
      week.append(button);
    }
    reset.onclick = () => choose('');
    choose(buttons.some(button => button.dataset.date === agendaDate) ? agendaDate : '');
  }

  function renderUpcomingRows(items, fmt, onOpen, filtered) {
    const list = byId('home-upcoming');
    list.replaceChildren();
    if (!items.length) {
      list.append(element('p', 'upcoming-clear', filtered ? 'Nothing due on this day' : 'Nothing due'),
        element('p', 'empty-note', filtered ? 'Select another date or view all 30 days.' : 'No payments or reminders in the next 30 days.'));
      return;
    }
    for (const item of items.slice(0, 5)) {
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
