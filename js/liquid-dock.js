(() => {
  const palette = {
    home: [85, 242, 204],
    insights: [240, 68, 150],
    add: [99, 138, 255],
    reports: [179, 92, 246],
    more: [245, 196, 92]
  };
  const radiusX = 22;
  const radiusY = 22;
  const duration = 426;
  const settleTime = 66;
  const directions = Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return { angle, x: Math.cos(angle), y: Math.sin(angle) };
  });

  const mix = (a, b, weight) => a + (b - a) * weight;
  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }
  const blend = (a, b, weight) => weight === 1 ? b : a.map((channel, index) => mix(channel, b[index], weight));
  const rgb = color => `rgb(${color.map(Math.round).join(' ')})`;

  function contour({ rx, ry, flow }, phase) {
    const points = directions.map(({ angle, x, y }) => {
      const ripple = .115 * Math.sin(3 * angle + phase) + .055 * Math.cos(2 * angle - .7 * phase);
      const radius = 1 + ripple * (1 - .8 * Math.abs(flow));
      // Keep a fuller leading shoulder and a thinner tail as the liquid travels.
      return [rx * (x * radius + .18 * flow * y * y), ry * y * radius * (1 + .34 * flow * x)];
    });
    const pair = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    let path = `M${pair(...points[0])}`;
    for (let index = 0; index < points.length; index++) {
      const [px, py] = points[(index + 7) % 8];
      const [ax, ay] = points[index];
      const [bx, by] = points[(index + 1) % 8];
      const [nx, ny] = points[(index + 2) % 8];
      // A closed Catmull–Rom spline gives every shoulder a continuous tangent.
      path += `C${pair(ax + (bx - px) / 6, ay + (by - py) / 6)} ${pair(bx - (nx - ax) / 6, by - (ny - ay) / 6)} ${pair(bx, by)}`;
    }
    return path + 'Z';
  }

  function resting(target) {
    return { x: target.x, y: target.y, rx: radiusX, ry: radiusY, flow: 0, fill: target.color, glow: target.color };
  }

  function travelPose(flight, elapsed) {
    const { from, to, distance, travelTime, overshoot, velocity } = flight;
    const progress = Math.min(1, elapsed / travelTime);
    const after = Math.max(0, elapsed - travelTime);
    const damping = Math.exp(-after / 68) * (1 - ease((elapsed - duration + settleTime) / settleTime));
    const spring = damping * (Math.cos(after / 36) + 36 / 68 * Math.sin(after / 36));
    const carry = velocity * travelTime * progress * (1 - progress) ** 3;
    const stretch = Math.sin(Math.PI * progress) ** 1.2;
    const impact = ease((progress - .76) / .24) * damping * Math.cos(after / 25);
    const release = ease(elapsed / 48);
    const extension = Math.min(49, 10 + .16 * Math.abs(distance));
    const compression = Math.min(.70, .44 + Math.abs(distance) / 960);
    const travelRadiusY = 16.5 * (1 - compression);
    return {
      x: mix(from.x, to.x, ease(progress)) + overshoot * ease(progress) * spring + carry,
      y: mix(from.y, to.y, release) + 1.3 * impact,
      rx: mix(from.rx, radiusX + stretch * extension - 3.8 * impact, release),
      ry: mix(from.ry, mix(radiusY, travelRadiusY, stretch) + 2.25 * impact, release),
      flow: mix(from.flow, Math.sign(distance) * (.91 * stretch + .27 * impact), release),
      fill: blend(from.fill, to.color, ease(elapsed / (travelTime * .56))),
      glow: blend(from.glow, to.color, ease(elapsed / (travelTime * .94)))
    };
  }

  window.createTrackrLiquidDock = (rail, desktop) => {
    const layer = rail.querySelector('.dock-liquid-layer');
    const svg = layer.querySelector('.dock-liquid');
    const halo = svg.querySelector('.dock-liquid-halo');
    const drop = svg.querySelector('.dock-liquid-drop');
    const buttons = [...rail.querySelectorAll('.tab-btn:not([data-sub])')];
    const staticMotion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
    let stops, selected, target, flight, lastPose, inkButton;
    let frame = 0, paintedAt = 0, velocity = 0;

    function canAnimate() {
      return !desktop.matches && !staticMotion.matches && !document.hidden && !rail.inert;
    }

    function paint(pose, time) {
      if (pose.x !== lastPose?.x || pose.y !== lastPose?.y) {
        svg.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, 0)`;
      }
      if (pose.rx !== lastPose?.rx || pose.ry !== lastPose?.ry || pose.flow !== lastPose?.flow) {
        halo.setAttribute('rx', pose.rx + 19);
        halo.setAttribute('ry', pose.ry + 17);
        halo.setAttribute('cx', -pose.flow * 8);
      }
      if (pose.fill !== lastPose?.fill) svg.style.color = rgb(pose.fill);
      if (pose.glow !== lastPose?.glow) svg.style.setProperty('--dock-halo', rgb(pose.glow));
      drop.setAttribute('d', contour(pose, staticMotion.matches ? .8 : time / 750));
      // Use dark icon ink only when there is enough luminous fill behind the glyph.
      const covered = pose.ry > 12
        ? stops.find(stop => Math.abs(stop.x - pose.x) < pose.rx - 9)?.button : undefined;
      if (covered !== inkButton) {
        inkButton?.removeAttribute('data-dock-ink');
        covered?.setAttribute('data-dock-ink', '');
        inkButton = covered;
      }
      velocity = lastPose && time > paintedAt ? (pose.x - lastPose.x) / (time - paintedAt) : 0;
      lastPose = pose;
      paintedAt = time;
    }

    function schedule() {
      if (!frame && target && canAnimate()) frame = requestAnimationFrame(tick);
    }

    function tick(time) {
      frame = 0;
      if (!canAnimate()) return;
      if (flight) {
        const elapsed = Math.max(0, time - flight.startedAt);
        if (elapsed >= duration) flight = null;
        paint(flight ? travelPose(flight, elapsed) : resting(target), time);
      } else if (time - paintedAt >= 32) {
        paint(resting(target), time);
      }
      schedule();
    }

    function select(button, animate) {
      if (desktop.matches) return;
      selected = button;
      const bounds = layer.getBoundingClientRect();
      if (!bounds.width) return;
      stops = buttons.map(button => {
        const icon = button.querySelector('.rail-icon').getBoundingClientRect();
        return { button, x: icon.left + icon.width / 2 - bounds.left, y: icon.top + icon.height / 2 - bounds.top, color: palette[button.dataset.tab] };
      });
      const next = stops.find(stop => stop.button === button);
      if (!next) return;
      const changed = target?.button !== button;
      if (animate && !changed && next.x === target.x && next.y === target.y) return;
      const now = performance.now();
      target = next;
      if (animate && changed && lastPose && canAnimate()) {
        const distance = target.x - lastPose.x;
        flight = {
          from: lastPose, to: target, distance, startedAt: now,
          travelTime: 150 + Math.min(36, .15 * Math.abs(distance)),
          overshoot: Math.sign(distance) * Math.min(24, .09 * Math.abs(distance)),
          velocity: flight ? Math.max(-1.5, Math.min(1.5, velocity)) : 0
        };
      } else {
        flight = null;
        paint(resting(target), now);
      }
      rail.setAttribute('data-liquid-dock', '');
      schedule();
    }

    function refreshMotion() {
      cancelAnimationFrame(frame);
      frame = 0;
      flight = null;
      if (selected && !desktop.matches) select(selected, false);
    }
    desktop.addEventListener('change', refreshMotion);
    staticMotion.addEventListener('change', refreshMotion);
    document.addEventListener('visibilitychange', refreshMotion);
    new MutationObserver(refreshMotion).observe(rail, { attributes: true, attributeFilter: ['inert'] });
    return { select };
  };
})();
