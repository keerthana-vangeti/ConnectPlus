export function animateOrbit(stage, cards) {
  if (!stage || !cards.length) return () => {};
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, phase = 0, last = 0, paused = false, stopped = false;
  function draw(now) {
    if (stopped) return;
    if (last && !paused && stage.dataset.paused !== "true" && !motion.matches) phase += Math.min(now - last, 50) * 0.000075;
    last = now;
    const w = stage.clientWidth, h = stage.clientHeight;
    const rx = w < 700 ? Math.max(0, w / 2 - 49) : w * .40;
    const ry = h * .35;
    cards.forEach((card, i) => {
      const a = (i / cards.length) * Math.PI * 2 + phase - Math.PI / 2;
      const depth = (Math.sin(a) + 1) / 2;
      const x = w / 2 + Math.cos(a) * rx;
      const y = h / 2 + Math.sin(a) * ry;
      const scale = (w < 700 ? .75 : .88) + depth * .16;
      const tilt = Math.cos(a) * 9;
      card.style.left = x + 'px';
      card.style.top = y + 'px';
      card.style.transform = 'translate(-50%, -50%) rotate(' + tilt + 'deg) scale(' + scale + ')';
      card.style.zIndex = String(2 + Math.round(depth * 10));
    });
    frame = requestAnimationFrame(draw);
  }
  const enter = (event) => { if (event.target.closest('.or-card')) paused = true; };
  const leave = (event) => { if (event.target.closest('.or-card') && !event.relatedTarget?.closest?.('.or-card')) paused = false; };
  stage.addEventListener('pointerover', enter);
  stage.addEventListener('pointerout', leave);
  stage.addEventListener('focusin', enter);
  stage.addEventListener('focusout', leave);
  frame = requestAnimationFrame(draw);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    stage.removeEventListener('pointerover', enter);
    stage.removeEventListener('pointerout', leave);
    stage.removeEventListener('focusin', enter);
    stage.removeEventListener('focusout', leave);
    cards.forEach((card) => { card.style.left = ''; card.style.top = ''; card.style.transform = ''; card.style.zIndex = ''; });
  };
}
