/* Tapping a pose shows it in the phone. Until then the phone goes through the poses by itself. */
{
  const buttons = [...document.querySelectorAll('.choose button')], outlines = [...document.querySelectorAll('.poses svg')], name = document.querySelector('.name a');
  const ids = [...document.querySelectorAll('.pose')].map(s => s.id);
  let at = 0;
  const pick = i => {
    at = i;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    outlines.forEach((o, k) => o.classList.toggle('on', k === i));
    name.textContent = buttons[i].getAttribute('aria-label');
    name.href = '#' + ids[i];
  };
  const turn = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => document.hidden || scrollY > innerHeight * 1.5 || pick((at + 1) % buttons.length), 3000);
  buttons.forEach((b, i) => b.addEventListener('click', () => { clearInterval(turn); pick(i); }));
}

/* Outlines draw themselves as they come into view, and the photos drift a little. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const clamp = x => Math.min(1, Math.max(0, x)), ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
  const drawn = [...document.querySelectorAll('.show svg, .app svg')], photos = [...document.querySelectorAll('.show img')];
  let y = -1;
  function tick() {
    if (scrollY !== y) {
      y = scrollY;
      const h = innerHeight;
      for (const el of drawn) { const b = el.getBoundingClientRect(); el.style.setProperty('--draw', 1 - ease(clamp((h * .95 - b.top) / (h * .6)))); }
      for (const el of photos) { const b = el.parentNode.getBoundingClientRect(); if (b.top < h && b.bottom > 0) el.style.transform = `translateY(${((b.top + b.height / 2) / h - .5) * 50}px)`; }
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', () => y = -1);
  addEventListener('load', () => y = -1);
  requestAnimationFrame(tick);
}
