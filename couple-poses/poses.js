/* Outlines draw themselves as they come into view, and the photos drift a little. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const clamp = x => Math.min(1, Math.max(0, x)), ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
  const row = [...document.querySelectorAll('.lineup svg')], drawn = [...document.querySelectorAll('.show svg, .app svg')], photos = [...document.querySelectorAll('.show img')];
  const begun = performance.now();
  let y = -1;
  function tick(now) {
    const time = (now - begun) / 1000;
    if (time < 4) row.forEach((el, i) => el.style.setProperty('--draw', 1 - ease(clamp((time - .15 - i * .18) / 1.6))));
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
