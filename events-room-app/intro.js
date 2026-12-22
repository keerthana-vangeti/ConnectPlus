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
  let phase = 'waiting', animation, overlay, timer, fallback, gentleZoom = false;

  function clearTimers() {
    clearTimeout(timer);
    clearTimeout(fallback);
  }

  function showWelcome() {
    if (phase === 'welcome' || phase === 'exiting') return;
    phase = 'welcome';
    clearTimers();
    sequence.classList.add('is-welcome');
    welcome.inert = false;
    welcome.removeAttribute('aria-hidden');
    stage.style.visibility = 'hidden';
    overlay?.remove();
    animation?.cancel();
    animation = null;
  }

  function zoomFrames(gentle) {
    const rect = plus.getBoundingClientRect();
    if (!rect.width || !rect.height || !overlay) return null;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    Object.assign(overlay.style, {
      left: x + 'px', top: y + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
    });
    const target = gentle ? 1.3 : Math.max(innerWidth / (rect.width * .2), innerHeight / (rect.height * .2)) * 1.25;
    return Array.from({ length: 61 }, (_, i) => {
      const t = i / 60;
      const smooth = t * t * (3 - 2 * t);
      const focus = Math.min(1, smooth / .38);
      const travel = focus * focus * (3 - 2 * focus);
      const scale = Math.exp(Math.log(target) * Math.pow(smooth, 1.45));
      const dx = gentle ? 0 : (innerWidth / 2 - x) * travel;
      const dy = gentle ? 0 : (innerHeight / 2 - y) * travel;
      const fade = Math.max(0, Math.min(1, (t - (gentle ? .4 : .76)) / (gentle ? .6 : .24)));
      return {
        transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${scale})`,
        opacity: 1 - fade * fade * (3 - 2 * fade), offset: t,
      };
    });
  }

  function armFallback() {
    clearTimeout(fallback);
    if (!document.hidden) fallback = setTimeout(showWelcome, gentleZoom ? 2200 : 3500);
  }

  function zoomIntoPlus(gentle = false) {
    if (phase !== 'waiting' || document.hidden) return;
    if (!plus.querySelector('svg') || !plus.animate) { showWelcome(); return; }
    try {
      gentleZoom = gentle;
      overlay = plus.cloneNode(true);
      overlay.removeAttribute('id');
      overlay.className = 'sequence-zoom-plus';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.querySelector('linearGradient').id = 'sequenceCameraGradient';
      overlay.querySelector('path').setAttribute('fill', 'url(#sequenceCameraGradient)');
      const frames = zoomFrames(gentle);
      if (!frames) { showWelcome(); return; }
      sequence.appendChild(overlay);
      plus.style.visibility = 'hidden';
      sequence.classList.add('is-zooming');
      phase = 'zooming';
      animation = overlay.animate(frames, { duration: gentle ? 900 : 2200, easing: 'linear', fill: 'forwards' });
      const current = animation;
      animation.finished.then(() => {
        if (animation === current && phase === 'zooming') showWelcome();
      }, () => {});
      timer = setTimeout(() => {
        if (phase !== 'zooming') return;
        sequence.classList.add('is-welcome');
        welcome.inert = false;
        welcome.removeAttribute('aria-hidden');
      }, gentle ? 400 : 1550);
      armFallback();
    } catch {
      showWelcome();
    }
  }

  function scheduleIntro() {
    clearTimeout(timer);
    if (phase === 'waiting' && !document.hidden) {
      timer = setTimeout(() => zoomIntoPlus(reduced.matches), reduced.matches ? 1200 : 2700);
    }
  }

  function openLogin() {
    if (phase === 'exiting') return;
    phase = 'exiting';
    clearTimers();
    animation?.cancel();
    overlay?.remove();
    sequence.classList.add('is-exiting');
    welcome.inert = true;
    setTimeout(() => {
      sequence.remove();
      login.inert = false;
      document.body.style.overflow = originalOverflow;
      const title = document.getElementById('title');
      if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    }, reduced.matches ? 20 : 600);
  }

  function playFullZoom() {
    if (phase !== 'welcome') return;
    clearTimers();
    phase = 'waiting';
    stage.style.visibility = '';
    plus.style.visibility = '';
    sequence.classList.remove('is-welcome', 'is-zooming');
    welcome.inert = true;
    welcome.setAttribute('aria-hidden', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => zoomIntoPlus(false)));
  }

  login.inert = true;
  document.body.style.overflow = 'hidden';
  start.addEventListener('click', openLogin);
  replay?.addEventListener('click', playFullZoom);
  if (replay) replay.hidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimers();
      if (phase === 'zooming') animation?.pause();
    } else if (phase === 'waiting') {
      scheduleIntro();
    } else if (phase === 'zooming') {
      const revealDelay = Math.max(0, (gentleZoom ? 400 : 1550) - Number(animation?.currentTime || 0));
      animation?.play();
      timer = setTimeout(() => {
        if (phase !== 'zooming') return;
        sequence.classList.add('is-welcome');
        welcome.inert = false;
        welcome.removeAttribute('aria-hidden');
      }, revealDelay);
      armFallback();
    }
  });
  addEventListener('resize', () => {
    if (phase === 'zooming' && animation) {
      const frames = zoomFrames(gentleZoom);
      if (frames) animation.effect?.setKeyframes(frames);
    }
  });
  reduced.addEventListener('change', () => {
    if (replay) replay.hidden = false;
    if (reduced.matches && phase === 'zooming' && !gentleZoom) showWelcome();
    else if (phase === 'waiting') scheduleIntro();
  });
  scheduleIntro();
})();
