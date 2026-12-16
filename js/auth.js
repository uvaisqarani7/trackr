(function() {
  'use strict';

  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (from, to, progress) => from + (to - from) * progress;
  const spring = progress => progress >= 1 ? 1 : 1 - Math.exp(-7 * progress) * Math.cos(12 * progress);
  const dropDuration = 780;
  const waveDuration = 515;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const milliseconds = time => parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  const isAutofilled = input => input.matches(':is(:autofill, :-webkit-autofill)');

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

  function makeAuthField(input, reducedMotion, forcedColors, icon) {
    const field = input.parentElement;
    const view = field.closest('.auth-view');
    const overlay = field.closest('.auth-screen');
    const eye = field.querySelector('button');
    const hint = field.nextElementSibling;
    const check = field.querySelector('.auth-password-check');
    const outline = field.querySelector('.auth-password-outline').getContext('2d');
    const dots = field.querySelector('.auth-password-dots').getContext('2d');
    let feedback = false;
    let strength = 'empty';
    let count = 0;
    let width = 0;
    let height = 0;
    let stride = 0;
    let textLeft = 0;
    let textRight = 0;
    let colors;
    let frame = 0;
    let bendFrom = 0;
    let bendTo = 0;
    let bendStart = -360;
    let arrival = -280;
    let arrivalIndex = 0;
    let phase;
    let phaseStart;
    let masked = false;
    let previewing = false;
    let composing = false;

    function bendAt(time) {
      return mix(bendFrom, bendTo, spring(clamp((time - bendStart) / 360)));
    }

    function schedule() {
      if ((eye || phase) && outline && dots && width && !frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!outline || !dots) return;
      ({width, height} = field.getBoundingClientRect());
      if (!width) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const style = getComputedStyle(field);
      for (const context of [outline, dots]) {
        const {canvas} = context;
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round((height + 31) * scale);
        context.setTransform(canvas.width / width, 0, 0, canvas.height / (height + 31), 0, 0);
      }
      const nativeStyle = getComputedStyle(input);
      textLeft = parseFloat(nativeStyle.paddingLeft) + parseFloat(nativeStyle.borderLeftWidth);
      textRight = width - parseFloat(nativeStyle.paddingRight) - parseFloat(nativeStyle.borderRightWidth);
      dots.font = `${nativeStyle.fontWeight} ${nativeStyle.fontSize} ui-monospace, monospace`;
      stride = dots.measureText('•').width + 1;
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
      // Masked drawing uses only the password length and strength rating.
      const length = input.value.length;
      const autofilled = Boolean(eye && isAutofilled(input));
      const wasPreviewing = previewing;
      previewing = autofilled && !length;
      const rating = feedback ? passwordStrength(input.value) : 'empty';
      if (feedback && (rating !== strength || !hint.textContent)) {
        hint.dataset.strength = rating;
        hint.textContent = strengthHint[rating];
      }
      strength = rating;

      // Scale the load to the span so a phone and a wide field have the same silhouette.
      const loaded = strength === 'weak' || strength === 'fair';
      const target = loaded ? width * Math.min(.045, .007 + length * .003) : 0;
      if (target !== bendTo) {
        bendFrom = bendAt(now);
        bendTo = target;
        bendStart = now;
      }
      if (autofilled || wasPreviewing) {
        arrival = -280;
      } else if (length > count) {
        arrival = now;
        arrivalIndex = count;
      }
      // Chromium can show a saved credential before exposing its value to the page.
      // Use a fixed decorative preview until the native input receives the value.
      count = previewing ? 8 : length;
      masked = Boolean(outline && dots && count && input.type === 'password' && width);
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

    function textY(x, bend, radius) {
      const progress = clamp((x - 1 - radius) / (width - 2 - 2 * radius));
      return height / 2 + .72 * 4 * progress * (1 - progress) * bend;
    }

    function clearCurvedText() {
      if (!field.hasAttribute('data-curved-text')) return;
      field.removeAttribute('data-curved-text');
      dots.save();
      dots.setTransform(1, 0, 0, 1, 0, 0);
      dots.clearRect(0, 0, dots.canvas.width, dots.canvas.height);
      dots.restore();
    }

    function drawRevealedText(bend, radius) {
      // Use the native renderer when it needs to shape text or paint a selection or IME.
      const eligible = eye && input.type === 'text' && !phase && !composing && !forcedColors.matches &&
        !isAutofilled(input) && input.selectionStart === input.selectionEnd && 'fontKerning' in dots;
      const value = eligible ? input.value : '';
      if (!/^[ -~]{1,64}$/.test(value)) {
        field.removeAttribute('data-curved-text');
        return;
      }

      const style = getComputedStyle(input);
      dots.save();
      dots.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      dots.fontKerning = 'none';
      dots.textBaseline = 'middle';
      dots.fillStyle = colors.ink;
      dots.beginPath();
      dots.rect(textLeft, 0, textRight - textLeft, height);
      dots.clip();
      let left = textLeft - input.scrollLeft;
      for (const character of value) {
        const advance = dots.measureText(character).width;
        if (left >= textRight) break;
        if (left + advance > textLeft) {
          dots.fillText(character, left, textY(left + advance / 2, bend, radius));
        }
        left += advance;
      }
      dots.restore();
      field.setAttribute('data-curved-text', '');
    }

    function draw(time) {
      frame = 0;
      if (!width || view.hidden || overlay.hidden) return;
      const still = reducedMotion.matches;
      phaseStart ??= time;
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
      // The lower corners tighten as the edge takes weight, keeping its ends anchored.
      const radius = mix(12, 1, clamp((Math.abs(bend) + tilt) / 5));
      drawOutline(bottom, tilt, bend, radius, focused, showRail, rail);

      dots.clearRect(0, 0, width, height + 31);
      drawRevealedText(bend, radius);
      if (masked && previewing) {
        dots.fillStyle = colors.fill;
        dots.fillRect(textLeft - 2, 5, textRight - textLeft + 4, height - 11);
      }
      const scroll = previewing ? 0 : input.scrollLeft;
      const first = Math.max(0, Math.floor(scroll / stride));
      const size = Math.min(count - first, 48, Math.ceil((textRight - textLeft) / stride) + 1);
      if ((masked || falling || success) && (!success || (!still && elapsed < waveDuration))) {
        const clipToText = !falling && !success;
        if (clipToText) {
          dots.save();
          dots.beginPath();
          dots.rect(textLeft, 0, textRight - textLeft, height);
          dots.clip();
        }
        for (let index = 0; index < size; index++) {
          const x = textLeft + (first + index + .5) * stride - scroll;
          const y = textY(x, bend, radius);
          if (success) {
            const wave = Math.exp(-Math.pow((index / Math.max(1, size - 1) - (elapsed / 280 - .12)) / .24, 2));
            const gather = clamp((elapsed - 210) / (waveDuration - 210));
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
        if (clipToText) dots.restore();
      }
      if (!still && (time - bendStart < 360 || time - arrival < 280 ||
          falling || success && elapsed < waveDuration)) schedule();
    }

    function drawOutline(bottom, tilt, bend, radius, focused, showRail, rail) {
      const left = 1;
      const right = width - 1;
      const topRadius = 12;
      const arcLeft = left + radius;
      const arcRight = right - radius;
      const span = arcRight - arcLeft;
      const lowRight = bottom + tilt;
      const controlY = bottom + tilt / 2 + 2 * bend;
      // Extend the arc's endpoint tangents to the walls for seamless corner joins.
      const leftJoin = bottom - radius * (tilt + 4 * bend) / span;
      const rightJoin = lowRight + radius * (tilt - 4 * bend) / span;

      outline.clearRect(0, 0, width, height + 31);
      outline.beginPath();
      outline.moveTo(left, leftJoin - radius);
      outline.lineTo(left, 1 + topRadius);
      outline.quadraticCurveTo(left, 1, left + topRadius, 1);
      outline.lineTo(right - topRadius, 1);
      outline.quadraticCurveTo(right, 1, right, 1 + topRadius);
      outline.lineTo(right, rightJoin - radius);
      outline.quadraticCurveTo(right, rightJoin, arcRight, lowRight);
      outline.quadraticCurveTo(width / 2, controlY, arcLeft, bottom);
      outline.quadraticCurveTo(left, leftJoin, left, leftJoin - radius);
      outline.closePath();
      outline.fillStyle = colors.fill;
      outline.fill();

      const edge = focused ? colors.focus : colors.edge;
      outline.strokeStyle = edge;
      if (showRail) {
        const stroke = outline.createLinearGradient(0, 0, 0, bottom);
        stroke.addColorStop(0, edge);
        stroke.addColorStop(.65, edge);
        stroke.addColorStop(1, rail);
        outline.strokeStyle = stroke;
      }
      outline.lineWidth = focused || showRail ? 1.7 : 1;
      outline.stroke();
    }

    function drawDot(x, y, radius, opacity, color) {
      dots.beginPath();
      dots.arc(x, y, radius, 0, Math.PI * 2);
      dots.fillStyle = color;
      dots.globalAlpha = opacity;
      dots.fill();
      dots.globalAlpha = 1;
    }

    function setVisibility(show) {
      const type = show ? 'text' : 'password';
      if (input.type !== type) {
        clearCurvedText();
        const {selectionStart, selectionEnd, selectionDirection, scrollLeft} = input;
        input.type = type;
        if (selectionStart !== null) input.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
        input.scrollLeft = scrollLeft;
      }
      eye.innerHTML = icon(show ? 'eyeOff' : 'eye', 18);
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      refresh();
    }

    function clear() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      phase = undefined;
      composing = false;
      clearCurvedText();
      delete field.dataset.motion;
      input.value = '';
      if (eye) setVisibility(false);
    }

    function drop() {
      refresh();
      if (strength !== 'weak' || !count || reducedMotion.matches || input.type !== 'password') return;
      phase = 'drop';
      phaseStart = performance.now();
      field.dataset.motion = phase;
      schedule();
    }

    async function celebrate(holdCheck) {
      refresh();
      phase = 'success';
      phaseStart = undefined;
      field.dataset.motion = phase;
      schedule();
      const animations = check.getAnimations?.({subtree: true}) || [];
      const playback = animations.map(animation => animation.finished);
      // Some engines omit pseudo-element animations from getAnimations().
      if (!animations.some(animation => animation.animationName === 'auth-check-ring')) {
        const ring = getComputedStyle(check, '::after');
        if (ring.animationName === 'auth-check-ring') {
          playback.push(delay(milliseconds(ring.animationDelay) + milliseconds(ring.animationDuration)));
        }
      }
      await Promise.allSettled(playback);
      if (holdCheck && !reducedMotion.matches && document.visibilityState !== 'hidden') await delay(160);
    }

    input.addEventListener('input', () => {
      clearCurvedText();
      refresh();
    });
    input.addEventListener('compositionstart', () => {
      composing = true;
      clearCurvedText();
    });
    input.addEventListener('compositionend', () => {
      composing = false;
      refresh();
    });
    for (const event of ['change', 'select', 'selectionchange', 'keyup', 'click', 'scroll']) {
      input.addEventListener(event, refresh);
    }
    input.addEventListener('animationstart', event => {
      if (event.animationName === 'auth-autofill-detected') refresh();
    });
    for (const event of ['focusin', 'focusout', 'pointerenter', 'pointerleave']) field.addEventListener(event, refresh);
    eye?.addEventListener('pointerdown', event => {
      if (document.activeElement === input) event.preventDefault();
    });
    eye?.addEventListener('click', () => setVisibility(input.type === 'password'));
    if (window.ResizeObserver) new ResizeObserver(resize).observe(field);

    return {
      clear,
      resize,
      refresh,
      clearCurvedText,
      element: field,
      drop,
      celebrate,
      conceal() { if (eye && input.type === 'text') setVisibility(false); },
      forgetValue() { clearCurvedText(); input.value = ''; },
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
    const forcedColors = window.matchMedia('(forced-colors: active)');
    const emails = overlay.querySelectorAll('.auth-email-field input');
    const fields = new Map(Array.from(overlay.querySelectorAll(':is(.auth-password-field, .auth-verification-field) input'),
      input => [input.id, makeAuthField(input, reducedMotion, forcedColors, icon)]));
    let activeView;
    let operation;
    let cardMotion;
    let viewMotion;
    let errorMotion;
    let returnFocus;
    const background = [];
    const reduceNow = () => reducedMotion.matches || document.visibilityState === 'hidden';

    function syncEmailPreview(input) {
      input.toggleAttribute('data-autofill-preview', isAutofilled(input) && !input.value);
    }

    function syncSavedFields() {
      if (overlay.hidden) return;
      for (const input of emails) syncEmailPreview(input);
      for (const field of fields.values()) field.refresh();
    }

    function keepFocusVisible() {
      const feedback = operation?.feedbackField;
      const focused = feedback && activeView.contains(feedback) ? feedback : document.activeElement;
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
      syncSavedFields();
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
      field?.drop();
      return true;
    }

    async function complete(message, fieldId, {holdCheck = false} = {}) {
      if (!operation) return;
      const {button, label} = operation;
      const field = fields.get(fieldId);
      if (field && document.activeElement === document.getElementById(fieldId)) title.focus({preventScroll: true});
      button.dataset.state = 'success';
      label.textContent = message;
      status.textContent = message;
      if (field) {
        operation.feedbackField = field.element;
        keepFocusVisible();
        if (!reduceNow()) await field.celebrate(holdCheck);
        field.forgetValue();
      } else if (!reduceNow()) {
        await delay(235);
      }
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
    for (const input of emails) {
      for (const event of ['input', 'change', 'focus', 'blur']) {
        input.addEventListener(event, () => syncEmailPreview(input));
      }
      input.addEventListener('animationstart', event => {
        if (event.animationName === 'auth-autofill-detected') syncEmailPreview(input);
      });
    }
    window.addEventListener('pagehide', () => {
      for (const field of fields.values()) field.conceal();
    });
    forcedColors.addEventListener('change', () => {
      for (const field of fields.values()) field.clearCurvedText();
      syncSavedFields();
    });
    window.addEventListener('pageshow', syncSavedFields);
    window.addEventListener('focus', syncSavedFields);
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
