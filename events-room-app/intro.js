(() => {
  const sequence = document.getElementById('connectSequence');
  const stage = sequence?.querySelector('.sequence-stage');
  const plus = document.getElementById('sequencePlus');
  const welcome = sequence?.querySelector('.sequence-welcome');
  const start = sequence?.querySelector('.sequence-start');
  const login = document.querySelector('.wrap');
  if (!sequence || !stage || !plus || !welcome || !start || !login) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const originalOverflow = document.body.style.overflow;
  let focus, zoom, clone, finished = false, exiting = false;
  const timers = [];
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };
  function showWelcome() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    sequence.classList.add('is-welcome');
    welcome.inert = false;
    welcome.removeAttribute('aria-hidden');
    stage.style.visibility = 'hidden';
    focus?.cancel();
    zoom?.cancel();
    clone?.remove();
  }
  function zoomIntoPlus() {
    if (finished) return;
    try {
      const p = plus.getBoundingClientRect();
      const style = getComputedStyle(plus);
      if (!p.width || !p.height) { showWelcome(); return; }
      const cx = p.left + p.width / 2, cy = p.top + p.height / 2;
      const dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
      clone = document.createElement('span');
      clone.className = 'sequence-zoom-plus';
      clone.textContent = '+';
      clone.setAttribute('aria-hidden', 'true');
      Object.assign(clone.style, {
        left: cx + 'px', top: cy + 'px',
        fontFamily: style.fontFamily, fontSize: style.fontSize,
        fontWeight: style.fontWeight, lineHeight: style.lineHeight,
        background: style.backgroundImage
      });
      clone.style.backgroundClip = 'text';
      clone.style.webkitBackgroundClip = 'text';
      sequence.appendChild(clone);
      plus.style.visibility = 'hidden';
      const pose = (x, y, scale) =>
        'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) scale(' + (1.2 * scale) + ')';

      // Fade the stationary wordmark while bringing the plus into focus.
      stage.style.opacity = '0';
      focus = clone.animate([
        { transform: pose(0, 0, 1) },
        { transform: pose(dx, dy, 1) }
      ], { duration: 700, easing: 'cubic-bezier(.35,0,.25,1)', fill: 'forwards' });
      later(() => {
        if (finished) return;
        const target = Math.max(2, Math.max(innerWidth, innerHeight) * 1.8 /
          (Math.min(p.width, p.height) * .16));
        const frames = Array.from({ length: 41 }, (_, i) => {
          const z = i / 40, ease = z * z * (3 - 2 * z);
          const fade = Math.max(0, Math.min(1, (z - .76) / .24));
          return {
            transform: pose(dx, dy, 1 + (target - 1) * Math.pow(ease, 3)),
            opacity: 1 - fade * fade * (3 - 2 * fade),
            offset: z
          };
        });
        zoom = clone.animate(frames, { duration: 1700, easing: 'linear', fill: 'forwards' });
        focus.cancel();
        later(() => sequence.classList.add('is-welcome'), 1400);
        later(showWelcome, 2400);
      }, 700);
    } catch {
      showWelcome();
    }
  }
  function openLogin() {
    if (exiting) return;
    exiting = true;
    timers.forEach(clearTimeout);
    focus?.cancel();
    zoom?.cancel();
    clone?.remove();
    sequence.classList.add('is-exiting');
    welcome.inert = true;
    const delay = reduced.matches ? 20 : 600;
    setTimeout(() => {
      sequence.remove();
      login.inert = false;
      document.body.style.overflow = originalOverflow;
      const title = document.getElementById('title');
      if (title) {
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
    }, delay);
  }

  login.inert = true;
  document.body.style.overflow = 'hidden';
  start.addEventListener('click', openLogin);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showWelcome();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) showWelcome();
  });
  if (reduced.matches) {
    // Keep the brand visible while avoiding the large camera zoom.
    later(() => {
      stage.style.opacity = '0';
      later(showWelcome, 500);
    }, 1100);
  }
  else {
    later(zoomIntoPlus, 2700);
    // A suspended animation must never leave the login entry stuck.
    later(showWelcome, 6500);
  }
})();
