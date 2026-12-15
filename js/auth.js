(function() {
  'use strict';

  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (from, to, progress) => from + (to - from) * progress;
  const spring = progress => progress >= 1 ? 1 : 1 - Math.exp(-7 * progress) * Math.cos(12 * progress);
  const successDuration = 740;
  const dropDuration = 780;

  const strengthHint = {
    empty: 'Use a long, unique password or passphrase.',
    weak: 'Weak. Try a longer passphrase.',
    fair: 'Fair. Add another word or a few characters.',
    strong: 'Strong. Keep it unique to Trackr.'
  };

  function passwordStrength(value) {
    if (!value) return 'empty';
    if (value.trim().length < 10 || /^(?:(.)\1+|(?:password|qwerty|12345|letmein)[\d!?.]*)$/i.test(value)) return 'weak';
    if (value.length >= 18 || (value.length >= 14 && (/\S\s+\S/.test(value) || /[\d\W]/.test(value)))) return 'strong';
    return 'fair';
  }

  function makePasswordField(input, reducedMotion, icon) {
    const field = input.parentElement;
    const view = field.closest('.auth-view');
    const overlay = field.closest('.auth-screen');
    const eye = field.querySelector('button');
    const hint = field.nextElementSibling;
    const canvas = field.querySelector('canvas');
    const context = canvas.getContext('2d');
    let feedback = false;
    let strength = 'empty';
    let count = 0;
    let width = 0;
    let height = 0;
    let stride = 0;
    let colors;
    let frame = 0;
    let bendFrom = 0;
    let bendTo = 0;
    let bendStart = -360;
    let arrival = -280;
    let arrivalIndex = 0;
    let phase;
    let phaseStart = 0;
    let masked = false;

    function bendAt(time) {
      return mix(bendFrom, bendTo, spring(clamp((time - bendStart) / 360)));
    }

    function schedule() {
      if (context && width && !frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!context) return;
      width = field.clientWidth;
      height = field.clientHeight;
      if (!width) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round((height + 31) * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const style = getComputedStyle(field);
      context.font = '16px ui-monospace, monospace';
      stride = context.measureText('0').width + 1;
      colors = {
        fill: style.getPropertyValue('--auth-field'),
        edge: style.getPropertyValue('--auth-field-edge'),
        focus: style.getPropertyValue('--auth-focus'),
        weak: style.getPropertyValue('--auth-weak'),
        fair: style.getPropertyValue('--auth-fair'),
        strong: style.getPropertyValue('--auth-strong'),
        ink: style.getPropertyValue('--auth-ink')
      };
      field.dataset.elastic = '';
      refresh();
    }

    function refresh() {
      const now = performance.now();
      // The native input owns the password. The canvas receives only its length and a rating.
      const length = input.value.length;
      const rating = feedback ? passwordStrength(input.value) : 'empty';
      if (feedback && (rating !== strength || !hint.textContent)) {
        hint.dataset.strength = rating;
        hint.textContent = strengthHint[rating];
      }
      strength = rating;

      const target = strength === 'weak' ? 10 : strength === 'fair' ? 4 : 0;
      if (target !== bendTo) {
        bendFrom = bendAt(now);
        bendTo = target;
        bendStart = now;
      }
      if (length > count) {
        arrival = now;
        arrivalIndex = count;
      }
      count = length;

      // Keep the native mask for autofill, text selection and caret navigation.
      // The browser can then scroll or highlight the actual field normally.
      const caretAtEnd = document.activeElement !== input ||
        (input.selectionStart === length && input.selectionEnd === length);
      masked = Boolean(context && length && input.type === 'password' && caretAtEnd &&
        !input.matches(':is(:autofill, :-webkit-autofill)') && width);
      field.toggleAttribute('data-mask', masked);
      if (reducedMotion.matches) {
        if (phase === 'drop') {
          phase = undefined;
          delete field.dataset.motion;
        }
        bendFrom = target;
      }
      schedule();
    }

    function draw(time) {
      frame = 0;
      if (!width || view.hidden || overlay.hidden) return;
      const still = reducedMotion.matches;
      const elapsed = Math.max(0, time - phaseStart);
      const success = phase === 'success';
      const falling = phase === 'drop' && elapsed < dropDuration && !still;
      if (phase === 'drop' && !falling) {
        phase = undefined;
        delete field.dataset.motion;
      }
      const drop = clamp(elapsed / dropDuration);
      const tilt = falling ? 17 * clamp(drop / .17) * clamp((1 - drop) / .2) : 0;
      const bend = (success ? mix(bendAt(phaseStart), 0, spring(clamp(elapsed / 360))) : bendAt(time)) *
        (1 - tilt / 17);
      const bottom = height - 1;
      const rail = success || strength === 'strong' ? colors.strong :
        strength === 'weak' ? colors.weak : strength === 'fair' ? colors.fair : colors.focus;
      const focused = input.matches(':focus-visible');
      const engaged = field.matches(':focus-within, :hover');
      const showRail = engaged || feedback && strength !== 'empty' || success;
      const corner = showRail ? 2 : 12;

      context.clearRect(0, 0, width, height + 31);
      context.beginPath();
      context.moveTo(1, bottom - corner);
      context.lineTo(1, 13);
      context.quadraticCurveTo(1, 1, 13, 1);
      context.lineTo(width - 13, 1);
      context.quadraticCurveTo(width - 1, 1, width - 1, 13);
      context.lineTo(width - 1, bottom + tilt - corner);
      context.quadraticCurveTo(width - 1, bottom + tilt, width - 1 - corner, bottom + tilt);
      context.quadraticCurveTo(width / 2, bottom + tilt / 2 + 2 * bend, 1 + corner, bottom);
      context.quadraticCurveTo(1, bottom, 1, bottom - corner);
      context.fillStyle = colors.fill;
      context.fill();
      context.strokeStyle = focused ? colors.focus : engaged ? rail : colors.edge;
      context.lineWidth = focused ? 2 : 1;
      context.stroke();

      if (showRail) {
        context.beginPath();
        context.moveTo(1 + corner, bottom);
        context.quadraticCurveTo(width / 2, bottom + tilt / 2 + 2 * bend, width - 1 - corner, bottom + tilt);
        context.strokeStyle = rail;
        context.lineWidth = 1.7;
        context.stroke();
      }

      const size = Math.min(count, 48, Math.floor((width - 66) / stride));
      const first = count - size;
      if ((masked || falling || success) && (!success || (!still && elapsed < 515))) {
        for (let index = 0; index < size; index++) {
          const x = 15 + (index + .5) * stride;
          const progress = x / width;
          const y = height / 2 + 4 * progress * (1 - progress) * bend;
          if (success) {
            const wave = Math.exp(-Math.pow((index / Math.max(1, size - 1) - (elapsed / 280 - .12)) / .24, 2));
            const gather = clamp((elapsed - 210) / 305);
            drawDot(mix(x, width / 2, gather * gather), mix(y - 8 * wave, height / 2, gather),
              mix(3.2 + wave * .8, 1.6, gather), 1 - gather, gather > .37 ? colors.strong : colors.ink);
          } else if (falling) {
            const offset = Math.min(index * .009, .12);
            const travel = clamp((drop - offset) / .75);
            const slide = mix(x, width + 14, travel * travel);
            const floor = bottom - 4 + tilt * slide / width;
            const bounce = Math.abs(Math.sin(travel * Math.PI * 3.5)) * 11 * (1 - travel);
            const roll = mix(y, floor - bounce, clamp(travel / .24)) + Math.max(0, slide - width + 8) * .75;
            drawDot(slide, roll, 3.2, 1 - clamp((drop - .72) / .12), colors.ink);
            if (masked && drop > .79) drawDot(x, y + 5 * (1 - drop), 3.2, clamp((drop - .79) / .21), colors.ink);
          } else {
            const entry = still || first + index < arrivalIndex ? 1 : clamp((time - arrival) / 280);
            drawDot(x, y - 8 * (1 - spring(entry)), 3.2 * mix(.55, 1, spring(entry)),
              clamp(entry * 4), colors.ink);
          }
        }
      }
      if (!still && (time - bendStart < 360 || time - arrival < 280 ||
          falling || success && elapsed < successDuration)) schedule();
    }

    function drawDot(x, y, radius, opacity, color) {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.globalAlpha = opacity;
      context.fill();
      context.globalAlpha = 1;
    }

    function setVisibility(show) {
      input.type = show ? 'text' : 'password';
      eye.innerHTML = icon(show ? 'eyeOff' : 'eye', 18);
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      refresh();
    }

    function clear() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      phase = undefined;
      delete field.dataset.motion;
      input.value = '';
      setVisibility(false);
    }

    function play(next) {
      refresh();
      if (next === 'drop' && (strength !== 'weak' || !count || reducedMotion.matches || input.type !== 'password')) return;
      phase = next;
      phaseStart = performance.now();
      field.dataset.motion = next;
      schedule();
    }

    for (const event of ['input', 'change', 'select', 'selectionchange', 'keyup', 'click', 'scroll']) {
      input.addEventListener(event, refresh);
    }
    input.addEventListener('animationstart', event => {
      if (event.animationName === 'auth-autofill-detected') refresh();
    });
    for (const event of ['focusin', 'focusout', 'pointerenter', 'pointerleave']) field.addEventListener(event, refresh);
    eye.addEventListener('click', () => setVisibility(input.type === 'password'));
    if (window.ResizeObserver) new ResizeObserver(resize).observe(field);

    return {
      clear,
      resize,
      refresh,
      play,
      conceal() { if (input.type === 'text') setVisibility(false); },
      forgetValue() { input.value = ''; },
      setFeedback(enabled) {
        feedback = enabled;
        hint.hidden = !enabled;
        refresh();
      }
    };
  }

  window.createTrackrAuthUI = function({reducedMotion, icon}) {
    const overlay = document.getElementById('auth-overlay');
    const title = document.getElementById('auth-title');
    const status = document.getElementById('auth-status');
    const card = overlay.querySelector('.auth-card');
    const viewport = window.visualViewport;
    const fields = new Map(Array.from(overlay.querySelectorAll('.auth-password-field input'),
      input => [input.id, makePasswordField(input, reducedMotion, icon)]));
    let activeView;
    let operation;
    let cardMotion;
    let viewMotion;
    let errorMotion;
    let returnFocus;
    const background = [];
    const reduceNow = () => reducedMotion.matches || document.visibilityState === 'hidden';

    function keepFocusVisible() {
      const focused = document.activeElement;
      if (focused === title || !overlay.contains(focused)) return;
      const bounds = overlay.getBoundingClientRect();
      const target = focused.getBoundingClientRect();
      if (target.bottom > bounds.bottom - 16) overlay.scrollTop += target.bottom - bounds.bottom + 16;
      if (target.top < bounds.top + 16) overlay.scrollTop -= bounds.top - target.top + 16;
    }

    function updateViewport() {
      if (viewport?.scale === 1) {
        overlay.style.setProperty('--auth-view-height', viewport.height + 'px');
        overlay.style.setProperty('--auth-view-top', viewport.offsetTop + 'px');
      } else {
        overlay.style.removeProperty('--auth-view-height');
        overlay.style.removeProperty('--auth-view-top');
      }
      keepFocusVisible();
    }

    function setViewportListener(add) {
      if (!viewport) return;
      const method = add ? 'addEventListener' : 'removeEventListener';
      viewport[method]('resize', updateViewport);
      viewport[method]('scroll', updateViewport);
    }

    function stopTransitions() {
      cardMotion?.cancel();
      viewMotion?.cancel();
      errorMotion?.cancel();
      cardMotion = viewMotion = errorMotion = undefined;
      delete card.dataset.switching;
    }

    function animateView(fromHeight, view) {
      if (reduceNow() || !view.animate) return;
      const nextHeight = card.getBoundingClientRect().height;
      if (fromHeight && Math.abs(nextHeight - fromHeight) > 1) {
        card.dataset.switching = '';
        const motion = card.animate([{height: fromHeight + 'px'}, {height: nextHeight + 'px'}],
          {duration: 300, easing: 'cubic-bezier(.2,.8,.28,1)'});
        cardMotion = motion;
        motion.finished.then(() => {
          if (cardMotion !== motion) return;
          delete card.dataset.switching;
          cardMotion = undefined;
        }, () => {});
      }
      viewMotion = view.animate([{transform: 'translateY(7px)', opacity: .58}, {transform: 'translateY(0)', opacity: 1}],
        {duration: 260, easing: 'cubic-bezier(.16,1,.3,1)'});
      const motion = viewMotion;
      motion.finished.then(() => { if (viewMotion === motion) viewMotion = undefined; }, () => {});
    }

    function show(id, heading, configure) {
      const opening = overlay.hidden;
      const fromHeight = opening ? 0 : card.getBoundingClientRect().height;
      stopTransitions();
      for (const [inputId, field] of fields) {
        if (activeView?.contains(document.getElementById(inputId))) field.clear();
      }
      if (activeView) activeView.hidden = true;
      configure?.();
      activeView = document.getElementById(id);
      activeView.hidden = false;
      title.textContent = heading;
      if (opening) {
        returnFocus = document.activeElement;
        for (const item of document.body.children) {
          if (item === overlay || item.id === 'diaglog-overlay' || item.tagName === 'SCRIPT' || item.inert) continue;
          item.inert = true;
          background.push(item);
        }
        overlay.hidden = false;
        window.trackrAppearance.setAuthTheme(true);
        setViewportListener(true);
      }
      updateViewport();
      overlay.scrollTop = 0;
      title.focus({preventScroll: true});
      for (const field of fields.values()) field.resize();
      animateView(fromHeight, activeView);
    }

    function hide() {
      if (overlay.hidden) return false;
      setViewportListener(false);
      stopTransitions();
      overlay.hidden = true;
      for (const field of fields.values()) field.clear();
      document.getElementById('auth-reset-username').value = '';
      for (const item of background.splice(0)) item.inert = false;
      window.trackrAppearance.setAuthTheme(false);
      if (overlay.contains(document.activeElement) || document.activeElement === document.body) {
        const focus = returnFocus?.getClientRects().length && returnFocus !== document.body
          ? returnFocus : document.getElementById('page-title');
        if (focus.id === 'page-title') focus.tabIndex = -1;
        focus.focus({preventScroll: true});
      }
      returnFocus = undefined;
      return true;
    }

    function error(id, message, input) {
      const element = document.getElementById(id);
      element.textContent = message;
      if (input) input.setAttribute('aria-invalid', 'true');
      if (reduceNow() || !element.parentElement.animate) return;
      errorMotion?.cancel();
      errorMotion = element.parentElement.animate([
        {transform: 'translateX(0)'}, {transform: 'translateX(-4px)'},
        {transform: 'translateX(3px)'}, {transform: 'translateX(-1px)'}, {transform: 'translateX(0)'}
      ], {duration: 270, easing: 'ease-out'});
      const motion = errorMotion;
      motion.finished.then(() => { if (errorMotion === motion) errorMotion = undefined; }, () => {});
    }

    function clearError(id) {
      const element = document.getElementById(id);
      element.textContent = '';
      for (const input of element.parentElement.querySelectorAll('[aria-invalid]')) {
        input.removeAttribute('aria-invalid');
      }
    }

    function begin(buttonId, message, passwordId) {
      if (operation) return false;
      const button = document.getElementById(buttonId);
      const label = button.querySelector('[data-auth-label]');
      const others = Array.from(activeView.querySelectorAll('button:not(:disabled)')).filter(item => item !== button);
      const inputs = activeView.querySelectorAll('input:not([type="hidden"])');
      operation = {button, label, text: label.textContent, others, inputs};
      for (const other of others) other.setAttribute('aria-disabled', 'true');
      for (const input of inputs) input.readOnly = true;
      button.disabled = true;
      button.dataset.state = 'busy';
      label.textContent = message;
      status.textContent = message;
      const field = fields.get(passwordId);
      field?.conceal();
      field?.play('drop');
      return true;
    }

    async function complete(message, passwordId) {
      if (!operation) return;
      const {button, label} = operation;
      const field = fields.get(passwordId);
      if (field && document.activeElement === document.getElementById(passwordId)) title.focus({preventScroll: true});
      button.dataset.state = 'success';
      label.textContent = message;
      status.textContent = message;
      field?.play('success');
      if (!reduceNow()) await new Promise(resolve => setTimeout(resolve, field ? successDuration : 235));
      field?.forgetValue();
    }

    function end() {
      if (!operation) return;
      const {button, label, text, others, inputs} = operation;
      for (const other of others) other.removeAttribute('aria-disabled');
      for (const input of inputs) input.readOnly = false;
      button.disabled = false;
      delete button.dataset.state;
      label.textContent = text;
      status.textContent = '';
      operation = undefined;
    }

    overlay.addEventListener('click', event => {
      if (event.target.closest('button[aria-disabled="true"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    overlay.addEventListener('focusin', keepFocusVisible);
    overlay.addEventListener('input', event => event.target.removeAttribute('aria-invalid'));
    overlay.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const targets = [...activeView.querySelectorAll('button:not(:disabled), input:not([type="hidden"])')]
        .filter(item => item.getClientRects().length);
      if (!targets.length) {
        event.preventDefault();
        return;
      }
      const target = event.shiftKey ? targets.at(-1) : targets[0];
      const edge = event.shiftKey ? targets[0] : targets.at(-1);
      if (document.activeElement === edge || document.activeElement === title) {
        event.preventDefault();
        target.focus();
      }
    });
    reducedMotion.addEventListener('change', () => {
      stopTransitions();
      for (const field of fields.values()) field.refresh();
    });

    return {
      show, hide, begin, complete, end, error, clearError,
      password: id => fields.get(id),
      get busy() { return Boolean(operation); }
    };
  };
})();
