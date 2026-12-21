(() => {
  const sequence = document.getElementById('connectSequence');
  const stage = sequence?.querySelector('.sequence-stage');
  const plus = document.getElementById('sequencePlus');
  const welcome = sequence?.querySelector('.sequence-welcome');
  const start = sequence?.querySelector('.sequence-start');
  const replay = sequence?.querySelector('.sequence-replay');
  const login = document.querySelector('.wrap');
  if (!sequence || !stage || !plus || !welcome || !start || !login) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const originalOverflow = document.body.style.overflow;
  let animation, overlay, timer, fallback, gentleZoom = false, finished = false, exiting = false;

  function showWelcome() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    clearTimeout(fallback);
    sequence.classList.add('is-welcome');
    welcome.inert = false;
    welcome.removeAttribute('aria-hidden');
    stage.style.visibility = 'hidden';
    animation?.cancel();
    overlay?.remove();
  }

  function positionZoom(gentle) {
    const rect = plus.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const centerX = innerWidth / 2;
      const centerY = innerHeight / 2;
      Object.assign(overlay.style, {
        left: x + 'px', top: y + 'px',
        width: rect.width + 'px', height: rect.height + 'px',
      });
      // The camera approaches the symbol's center, then passes through its
      // vertical stroke as the next screen fades in behind it.
      const target = gentle ? 1.3 : Math.max(innerWidth / (rect.width * .2), innerHeight / (rect.height * .2)) * 1.25;
      return Array.from({ length: 61 }, (_, i) => {
        const t = i / 60;
        const smooth = t * t * (3 - 2 * t);
        const focus = Math.min(1, smooth / .38);
        const travel = focus * focus * (3 - 2 * focus);
        const scale = Math.exp(Math.log(target) * Math.pow(smooth, 1.45));
        const dx = gentle ? 0 : (centerX - x) * travel;
        const dy = gentle ? 0 : (centerY - y) * travel;
        const fadeStart = gentle ? .4 : .76;
        const fade = Math.max(0, Math.min(1, (t - fadeStart) / (1 - fadeStart)));
        return {
          transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${scale})`,
          opacity: 1 - fade * fade * (3 - 2 * fade),
          offset: t,
        };
      });
  }

  function zoomIntoPlus(gentle = false) {
    if (finished || exiting) return;
    if (!plus.querySelector('svg') || !plus.animate) { showWelcome(); return; }
    try {
      gentleZoom = gentle;
      overlay = plus.cloneNode(true);
      overlay.removeAttribute('id');
      overlay.className = 'sequence-zoom-plus';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.querySelector('linearGradient').id = 'sequenceCameraGradient';
      overlay.querySelector('path').setAttribute('fill', 'url(#sequenceCameraGradient)');
      const frames = positionZoom(gentle);
      if (!frames) { showWelcome(); return; }
      sequence.appendChild(overlay);
      plus.style.visibility = 'hidden';
      sequence.classList.add('is-zooming');
      animation = overlay.animate(frames, { duration: gentle ? 900 : 2200, easing: 'linear', fill: 'forwards' });
      timer = setTimeout(() => {
        sequence.classList.add('is-welcome');
        welcome.inert = false;
        welcome.removeAttribute('aria-hidden');
      }, gentle ? 400 : 1550);
      animation.finished.then(showWelcome, showWelcome);
      fallback = setTimeout(showWelcome, gentle ? 1600 : 3000);
    } catch {
      showWelcome();
    }
  }

  function openLogin() {
    if (exiting) return;
    exiting = true;
    clearTimeout(timer);
    clearTimeout(fallback);
    animation?.cancel();
    overlay?.remove();
    sequence.classList.add('is-exiting');
    welcome.inert = true;
    setTimeout(() => {
      sequence.remove();
      login.inert = false;
      document.body.style.overflow = originalOverflow;
      const title = document.getElementById('title');
      if (title) {
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
    }, reduced.matches ? 20 : 600);
  }

  function playFullZoom() {
    if (exiting) return;
    finished = false;
    stage.style.visibility = '';
    plus.style.visibility = '';
    sequence.classList.remove('is-welcome', 'is-zooming');
    welcome.inert = true;
    welcome.setAttribute('aria-hidden', 'true');
    requestAnimationFrame(() => zoomIntoPlus());
  }

  login.inert = true;
  document.body.style.overflow = 'hidden';
  start.addEventListener('click', openLogin);
  replay?.addEventListener('click', playFullZoom);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showWelcome();
  });
  addEventListener('resize', () => {
    if (overlay && animation && !finished) {
      const frames = positionZoom(gentleZoom);
      if (frames) animation.effect?.setKeyframes(frames);
    }
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) showWelcome();
  });
  if (reduced.matches) {
    if (replay) replay.hidden = false;
    timer = setTimeout(() => zoomIntoPlus(true), 1200);
    fallback = setTimeout(showWelcome, 3500);
  }
  else {
    timer = setTimeout(zoomIntoPlus, 2700);
    fallback = setTimeout(showWelcome, 6500);
  }
})();
