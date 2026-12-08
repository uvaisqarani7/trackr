(() => {
  'use strict';

  const selector = 'select:not([multiple]):not([size]), input[type="date"]';
  const enhanced = new WeakMap();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 780px)');
  const dateFormat = options => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...options });
  const shortDate = dateFormat({ day: '2-digit', month: 'short', year: 'numeric' });
  const fullDate = dateFormat({ dateStyle: 'full' });
  const monthDate = dateFormat({ month: 'long', year: 'numeric' });
  const weekday = dateFormat({ weekday: 'long' });
  let serial = 0;
  let opened;

  function date(year, month, day) {
    const result = new Date(0);
    result.setUTCFullYear(year, month, day);
    return result;
  }

  function parse(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  function iso(value) {
    return value.toISOString().slice(0, 10);
  }

  function today() {
    const now = new Date();
    return date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function dayOffset(value, days) {
    return date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate() + days);
  }

  function monthOffset(value, months) {
    const year = value.getUTCFullYear();
    const month = value.getUTCMonth() + months;
    const lastDay = date(year, month + 1, 0).getUTCDate();
    return date(year, month, Math.min(value.getUTCDate(), lastDay));
  }

  function fieldName(source) {
    const named = source.getAttribute('aria-labelledby')?.split(/\s+/)
      .map(id => document.getElementById(id)?.textContent).join(' ').trim();
    if (named) return named;
    if (source.getAttribute('aria-label')) return source.getAttribute('aria-label');
    for (const label of source.labels || []) {
      const copy = label.cloneNode(true);
      copy.querySelectorAll('input, select, button, [aria-hidden="true"]').forEach(el => el.remove());
      if (copy.textContent.trim()) return copy.textContent.trim();
    }
    return source.tagName === 'SELECT' ? 'Choose an option' : 'Choose a date';
  }

  function sync(field) {
    const { source, wrapper, trigger, value, error, name, isDate } = field;
    const selected = isDate ? parse(source.value) : source.selectedOptions[0];
    value.textContent = selected
      ? (isDate ? shortDate.format(selected) : selected.label)
      : (isDate ? 'Select date' : 'Select option');
    trigger.setAttribute('aria-label', name + ': ' + value.textContent + (isDate && source.required ? ', required' : ''));
    trigger.setAttribute('aria-disabled', String(source.matches(':disabled') || source.readOnly === true));
    trigger.tabIndex = trigger.getAttribute('aria-disabled') === 'true' ? -1 : 0;
    wrapper.hidden = source.style.display === 'none';
    if (source.validity.valid && !error.hidden) {
      error.hidden = true;
      trigger.removeAttribute('aria-invalid');
    }
  }

  // The existing app also writes values programmatically without firing change events.
  function observeProperty(field, property) {
    const { source } = field;
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(source), property);
    Object.defineProperty(source, property, {
      configurable: true,
      get() { return descriptor.get.call(this); },
      set(value) {
        descriptor.set.call(this, value);
        sync(field);
      }
    });
  }

  function enhance(source) {
    if (enhanced.has(source)) return;
    const isDate = source.tagName === 'INPUT';
    const name = fieldName(source);
    const id = 'form-picker-' + ++serial;
    const wrapper = document.createElement('span');
    wrapper.className = 'picker-field ' + (isDate ? 'picker-field-date' : 'picker-field-select');
    wrapper.innerHTML = `
      <span class="picker-trigger" role="${isDate ? 'button' : 'combobox'}" tabindex="0" aria-expanded="false"
        aria-haspopup="${isDate ? 'dialog' : 'listbox'}">
        <span class="picker-value"></span><span class="picker-icon" aria-hidden="true"></span>
      </span>
      <span class="picker-error" id="${id}-error" hidden></span>`;
    const trigger = wrapper.querySelector('.picker-trigger');
    const error = wrapper.querySelector('.picker-error');
    const field = { source, id, name, isDate, wrapper, trigger, error, value: wrapper.querySelector('.picker-value') };
    enhanced.set(source, field);
    source.before(wrapper);
    wrapper.prepend(source);
    source.classList.add('picker-source');
    source.tabIndex = -1;
    source.setAttribute('aria-hidden', 'true');
    trigger.setAttribute('aria-describedby', [source.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
    if (!isDate) trigger.setAttribute('aria-required', String(source.required));

    observeProperty(field, 'value');
    if (!isDate) observeProperty(field, 'selectedIndex');
    new MutationObserver(() => {
      sync(field);
      if (opened?.field === field) opened.refreshCalendar?.();
    }).observe(source, {
      attributes: true, childList: !isDate, subtree: !isDate, characterData: !isDate
    });
    source.addEventListener('input', () => sync(field));
    source.addEventListener('change', () => sync(field));
    source.addEventListener('focus', () => trigger.focus({ preventScroll: true }));
    source.addEventListener('click', event => {
      event.preventDefault();
      if (opened?.field !== field) open(field);
    });
    source.addEventListener('invalid', event => {
      event.preventDefault();
      error.textContent = source.validationMessage;
      error.hidden = false;
      trigger.setAttribute('aria-invalid', 'true');
      const firstInvalid = source.form && Array.from(source.form.elements)
        .find(control => control.willValidate && !control.validity.valid);
      if (!firstInvalid || firstInvalid === source) trigger.focus();
    });
    trigger.addEventListener('click', event => {
      event.preventDefault();
      if (opened?.field === field) close(true);
      else open(field);
    });
    trigger.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (opened?.field === field && !isDate) {
        opened.onKey(event);
      } else if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        open(field);
      } else if (!isDate && event.key.length === 1 && /\S/.test(event.key)) {
        event.preventDefault();
        open(field);
        if (opened?.field === field) opened.onKey(event);
      }
    });
    sync(field);
  }

  function position(popup) {
    const { panel, field } = popup;
    if (!field.trigger.getClientRects().length) {
      close();
      return;
    }
    const anchor = field.trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const centered = field.isDate && mobile.matches;
    const gutter = centered ? 14 : 8;
    const left = (viewport?.offsetLeft || 0) + gutter;
    const top = (viewport?.offsetTop || 0) + 8;
    const right = left + (viewport?.width || innerWidth) - 2 * gutter;
    const bottom = top + (viewport?.height || innerHeight) - 16;
    const roomBelow = bottom - anchor.bottom - 7;
    const roomAbove = anchor.top - top - 7;
    const preferredWidth = field.isDate ? (centered ? 308 : 328) : Math.max(anchor.width, 216);
    const width = Math.min(right - left, preferredWidth);
    panel.style.width = width + 'px';
    const preferredHeight = Math.min(field.isDate ? Infinity : 320, panel.scrollHeight + 2);
    const above = roomBelow < preferredHeight && roomAbove > roomBelow;
    // On short screens, let the calendar overlap its anchor so its grid and actions stay reachable.
    const available = field.isDate ? bottom - top : Math.max(roomBelow, above ? roomAbove : 0);
    panel.style.maxHeight = Math.min(preferredHeight, available) + 'px';
    const panelLeft = centered ? (left + right - width) / 2 : Math.max(left, Math.min(anchor.left, right - width));
    panel.style.left = panelLeft + 'px';
    const anchoredTop = above ? anchor.top - 7 - panel.offsetHeight : anchor.bottom + 7;
    panel.style.top = Math.max(top, Math.min(anchoredTop, bottom - panel.offsetHeight)) + 'px';
    panel.classList.toggle('picker-above', above);
  }

  function open(field) {
    if (field.source.matches(':disabled') || field.source.readOnly) return;
    close();
    if (field.isDate) field.source.dispatchEvent(new Event('picker:prepare'));
    const panel = document.createElement('div');
    panel.className = 'picker-panel ' + (field.isDate ? 'picker-calendar' : 'picker-list');
    panel.id = field.id + '-popup-' + ++serial;
    panel.setAttribute('aria-label', field.name);
    if (typeof panel.showPopover === 'function') panel.setAttribute('popover', 'manual');
    const popup = { field, panel };
    opened = popup;
    if (field.isDate) calendar(popup);
    else listbox(popup);
    document.body.append(panel);
    if (panel.hasAttribute('popover')) panel.showPopover();
    field.trigger.setAttribute('aria-expanded', 'true');
    field.trigger.setAttribute('aria-controls', panel.id);
    position(popup);
    if (opened !== popup) return;
    panel.classList.add('picker-open');
    popup.focus();
    popup.visibility = new IntersectionObserver(([entry]) => {
      if (opened === popup && !entry.isIntersecting) close();
    });
    popup.visibility.observe(field.trigger);
  }

  function close(restoreFocus = false) {
    if (!opened) return;
    const { field, panel, visibility } = opened;
    opened = null;
    visibility?.disconnect();
    panel.inert = true;
    panel.classList.remove('picker-open');
    panel.classList.add('picker-closing');
    panel.removeAttribute('id');
    field.trigger.setAttribute('aria-expanded', 'false');
    field.trigger.removeAttribute('aria-controls');
    field.trigger.removeAttribute('aria-activedescendant');
    if (restoreFocus && field.trigger.isConnected) field.trigger.focus({ preventScroll: true });
    if (reducedMotion.matches) panel.remove();
    else setTimeout(() => panel.remove(), 140);
  }

  function choose(field, value, property = 'value') {
    const { source } = field;
    const previous = source[property];
    close(true);
    source[property] = value;
    if (source[property] === previous) return;
    source.dispatchEvent(new Event('input', { bubbles: true }));
    source.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function keepInView(panel, element) {
    const item = element.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    if (item.top < bounds.top + 6) panel.scrollTop -= bounds.top + 6 - item.top;
    else if (item.bottom > bounds.bottom - 6) panel.scrollTop += item.bottom - bounds.bottom + 6;
  }

  function listbox(popup) {
    const { field, panel } = popup;
    const { source, trigger } = field;
    panel.setAttribute('role', 'listbox');
    const options = Array.from(source.options);
    const enabled = options.map((option, index) => ({ option, index }))
      .filter(({ option }) => !option.matches(':disabled')).map(({ index }) => index);
    let active = enabled.includes(source.selectedIndex) ? source.selectedIndex : enabled[0];
    let typed = '';
    let lastKeyAt = 0;
    const rows = options.map((option, index) => {
      const row = document.createElement('div');
      row.className = 'picker-option';
      row.id = panel.id + '-' + index;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(option.selected));
      row.textContent = option.label;
      if (!enabled.includes(index)) row.setAttribute('aria-disabled', 'true');
      row.addEventListener('click', () => {
        if (enabled.includes(index)) choose(field, index, 'selectedIndex');
      });
      panel.append(row);
      return row;
    });
    if (!options.length) {
      const empty = document.createElement('div');
      empty.className = 'picker-option picker-empty';
      empty.textContent = 'No options available';
      panel.append(empty);
    }

    function highlight(index) {
      if (index == null) return;
      rows[active]?.classList.remove('picker-active');
      active = index;
      const row = rows[index];
      row.classList.add('picker-active');
      trigger.setAttribute('aria-activedescendant', row.id);
      keepInView(panel, row);
    }

    popup.focus = () => {
      trigger.focus({ preventScroll: true });
      highlight(active);
    };

    popup.onKey = event => {
      const { key } = event;
      const current = enabled.indexOf(active);
      if (key === 'Tab') {
        close();
        return;
      }
      if (key === 'Enter' || key === ' ') {
        if (active != null) choose(field, active, 'selectedIndex');
      } else if (key === 'ArrowDown' || key === 'ArrowUp') {
        highlight(enabled[Math.max(0, Math.min(enabled.length - 1, current + (key === 'ArrowDown' ? 1 : -1)))]);
      } else if (key === 'Home' || key === 'End') {
        highlight(key === 'Home' ? enabled[0] : enabled.at(-1));
      } else if (key.length === 1) {
        const letter = key.toLocaleLowerCase();
        typed = Date.now() - lastKeyAt > 650 ? letter : typed + letter;
        lastKeyAt = Date.now();
        const repeated = [...typed].every(char => char === letter);
        const query = repeated ? letter : typed;
        const start = repeated ? current + 1 : Math.max(current, 0);
        const order = enabled.slice(start).concat(enabled.slice(0, start));
        highlight(order.find(index => options[index].label.trim().toLocaleLowerCase().startsWith(query)));
      } else {
        return;
      }
      event.preventDefault();
    };
  }

  function calendar(popup) {
    const { field, panel } = popup;
    const { source } = field;
    const validator = source.cloneNode();
    validator.required = false;
    const first = parse(source.min) || date(1, 0, 1);
    let last = parse(source.max) || date(9999, 11, 31);
    let currentDay = today();
    const bound = value => new Date(Math.max(+first, Math.min(+last, +value)));
    let cursor = bound(parse(source.value) || currentDay);
    panel.setAttribute('role', 'dialog');
    panel.innerHTML = `
      <div class="picker-calendar-header">
        <strong aria-live="polite"></strong>
        <button type="button" class="picker-month-prev" aria-label="Previous month"><span aria-hidden="true">‹</span></button>
        <button type="button" class="picker-month-next" aria-label="Next month"><span aria-hidden="true">›</span></button>
      </div>
      <div class="picker-grid" role="grid" aria-labelledby="${panel.id}-month"></div>
      <div class="picker-date-entry">
        <input type="text" aria-label="Date, year-month-day" placeholder="YYYY-MM-DD" autocomplete="off" spellcheck="false">
        <button type="button">Apply</button>
      </div>
      <p class="picker-error" role="status" hidden></p>
      <div class="picker-calendar-footer">
        <button type="button" class="picker-clear">Clear</button>
        <button type="button" class="picker-today">Today</button>
      </div>`;
    const heading = panel.querySelector('strong');
    heading.id = panel.id + '-month';
    const grid = panel.querySelector('.picker-grid');
    const prev = panel.querySelector('.picker-month-prev');
    const next = panel.querySelector('.picker-month-next');
    const input = panel.querySelector('.picker-date-entry input');
    const error = panel.querySelector('.picker-error');
    input.value = source.value;
    input.setAttribute('aria-describedby', error.id = panel.id + '-error');

    function allowed(value) {
      if (!value) return false;
      validator.value = value;
      return validator.value === value && validator.validity.valid;
    }

    function focusDay() {
      const day = grid.querySelector('button[tabindex="0"]');
      if (!day) return;
      day.focus({ preventScroll: true });
      keepInView(panel, day);
    }

    function render() {
      const start = date(cursor.getUTCFullYear(), cursor.getUTCMonth(), 1);
      heading.textContent = monthDate.format(start);
      prev.disabled = dayOffset(start, -1) < first;
      next.disabled = monthOffset(start, 1) > last;
      todayButton.disabled = !allowed(iso(currentDay));
      grid.replaceChildren();

      const week = document.createElement('div');
      week.className = 'picker-week picker-weekdays';
      week.setAttribute('role', 'row');
      for (let index = 0; index < 7; index++) {
        const name = weekday.format(date(2024, 0, 7 + index));
        const cell = document.createElement('span');
        cell.setAttribute('role', 'columnheader');
        cell.setAttribute('aria-label', name);
        cell.textContent = name.slice(0, 2);
        week.append(cell);
      }
      grid.append(week);

      const visibleStart = dayOffset(start, -start.getUTCDay());
      for (let row = 0; row < 6; row++) {
        const week = document.createElement('div');
        week.className = 'picker-week';
        week.setAttribute('role', 'row');
        for (let column = 0; column < 7; column++) {
          const day = dayOffset(visibleStart, row * 7 + column);
          const value = iso(day);
          const cell = document.createElement('div');
          const button = document.createElement('button');
          cell.setAttribute('role', 'gridcell');
          cell.setAttribute('aria-selected', String(source.value === value));
          button.type = 'button';
          button.tabIndex = +day === +cursor ? 0 : -1;
          button.textContent = day.getUTCDate();
          button.setAttribute('aria-label', fullDate.format(day));
          if (+day === +currentDay) button.setAttribute('aria-current', 'date');
          if (day.getUTCMonth() !== start.getUTCMonth()) button.classList.add('picker-outside-month');
          const available = day >= first && day <= last && allowed(value);
          if (!available) button.setAttribute('aria-disabled', 'true');
          button.addEventListener('click', () => {
            prepareDate();
            if (allowed(value)) choose(field, value);
          });
          cell.append(button);
          week.append(cell);
        }
        grid.append(week);
      }
    }

    function move(value, focus) {
      cursor = bound(value);
      render();
      if (focus) focusDay();
    }

    function refreshCalendar() {
      const day = today();
      if (validator.max === source.max && +currentDay === +day) return;
      validator.max = source.max;
      last = parse(source.max) || date(9999, 11, 31);
      currentDay = day;
      move(cursor, grid.contains(document.activeElement));
    }

    function prepareDate() {
      source.dispatchEvent(new Event('picker:prepare'));
      refreshCalendar();
    }

    function applyDate() {
      prepareDate();
      const value = input.value.trim();
      const formatted = /^\d{4}-\d{2}-\d{2}$/.test(value);
      if (!formatted || !allowed(value)) {
        error.textContent = formatted && validator.value && validator.validationMessage
          ? validator.validationMessage : 'Enter a valid date as YYYY-MM-DD.';
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      choose(field, value);
    }

    prev.addEventListener('click', () => {
      move(monthOffset(cursor, -1));
      if (prev.disabled) focusDay();
    });
    next.addEventListener('click', () => {
      move(monthOffset(cursor, 1));
      if (next.disabled) focusDay();
    });
    panel.querySelector('.picker-date-entry button').addEventListener('click', applyDate);
    input.addEventListener('input', () => {
      error.hidden = true;
      input.removeAttribute('aria-invalid');
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        applyDate();
      }
    });
    panel.querySelector('.picker-clear').addEventListener('click', () => choose(field, ''));
    const todayButton = panel.querySelector('.picker-today');
    todayButton.addEventListener('click', () => {
      prepareDate();
      const value = iso(currentDay);
      if (allowed(value)) choose(field, value);
    });
    grid.addEventListener('keydown', event => {
      const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
        Home: -cursor.getUTCDay(), End: 6 - cursor.getUTCDay() };
      if (event.key in offsets) move(dayOffset(cursor, offsets[event.key]), true);
      else if (event.key === 'PageUp' || event.key === 'PageDown') {
        move(monthOffset(cursor, (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1)), true);
      } else return;
      event.preventDefault();
    });
    panel.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(panel.querySelectorAll('button:not(:disabled):not([tabindex="-1"]), input'));
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    });
    render();
    popup.focus = focusDay;
    popup.refreshCalendar = refreshCalendar;
  }

  function outside(target) {
    return opened && !opened.panel.contains(target) && !opened.field.wrapper.contains(target);
  }

  document.addEventListener('pointerdown', event => { if (outside(event.target)) close(); }, true);
  document.addEventListener('focusin', event => { if (outside(event.target)) close(); });
  document.addEventListener('keydown', event => {
    if (opened && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }, true);
  document.addEventListener('reset', event => queueMicrotask(() => {
    event.target.querySelectorAll(selector).forEach(source => {
      const field = enhanced.get(source);
      if (field) sync(field);
    });
  }));

  let frame = 0;
  function reposition(event) {
    if (!opened || frame || opened.panel.contains(event.target instanceof Node ? event.target : null)) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (opened) position(opened);
    });
  }

  window.addEventListener('scroll', reposition, { capture: true, passive: true });
  window.addEventListener('resize', reposition);
  window.visualViewport?.addEventListener('resize', reposition);
  window.visualViewport?.addEventListener('scroll', reposition);
  document.querySelectorAll(selector).forEach(enhance);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(selector)) enhance(node);
        else node.querySelectorAll(selector).forEach(enhance);
      }
    }
    if (opened && !opened.field.trigger.isConnected) close();
  }).observe(document.body, { childList: true, subtree: true });
})();
