/* The stage at the top of the page. Time `t` is the scroll position: 0 is the top, END is where the stage lets go.
   Every moving thing is a function of `t`, so scrolling back plays it backwards. */
{
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
  const part = (t, a, b) => clamp((t - a) / (b - a));
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, out = p => 1 - Math.pow(1 - p, 3);
  /** Fades in from a to b and out from c to d. */
  const during = (t, a, b, c, d) => Math.min(part(t, a, b), 1 - part(t, c, d));
  /** Moves through [time, value] pairs. */
  const keys = (t, list) => {
    if (t <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], ease(part(t, list[i - 1][0], list[i][0])));
    return list[list.length - 1][1];
  };

  const END = 11.7, GREEN = '#30d158', MID = [220, 409.300];   // MID: the middle of the camera picture on the phone
  // When each scene takes over: scan, line up, poses, camera, looks, frame.
  const START = [.15, 2.55, 4.7, 6.55, 8.15, 9.8];
  // One calm moment per scene, for people who asked for less motion.
  const STILL = [0, 1.75, 3.35, 5.35, 7.35, 9.1, 11.05];

  const track = $('#track'), stage = $('#stage'), phone = $('#phone'), view = $('.view'), grounds = all('.ground'), words = all('.words');
  const photo = Object.fromEntries(['peak', 'road', 'street', 'view'].map(n => { const el = $('#' + n); return [n, { el, w: +el.getAttribute('width'), h: +el.getAttribute('height') }]; }));
  const poses = all('.pose'), looks = all('#looks img'), says = all('.say');
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  let W, H, tall, S, spots, now = -1, begun = performance.now();

  const set = (el, name, v) => { if (el['_' + name] !== v) { el['_' + name] = v; el.style[name] = v; } };
  const show = (el, o) => { set(el, 'opacity', o); set(el, 'visibility', o > 0 ? 'visible' : 'hidden'); };

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    tall = matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)').matches;
    track.style.height = `calc(${less.matches ? 7 * 60 : END * 82}vh + 100vh)`;
    if (tall) {
      const top = Math.max(...words.slice(1).map(w => w.offsetHeight)) + 78 + 26;
      S = Math.min((H - top) / 872, (W - 56) / 462);
      spots = [0, 0].map(() => [W / 2, top + 11 * S + 478 * S]);
    } else {
      S = Math.min(H * .83 / 978, W * .3 / 462);
      spots = [[W * .76, H / 2 + 24], [W * .24, H / 2 + 24]];
    }
    now = -1;
  }

  /** Puts a photo so that its point (cx, cy) is at `at` and `w` of its width fills the camera picture. */
  function aim(p, cx, cy, w, at = MID) {
    const k = 440 / (w * p.w), x = at[0] - cx * p.w * k, y = at[1] - cy * p.h * k;
    p.el.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    return { x: u => x + u * p.w * k, y: v => y + v * p.h * k };
  }
  const corners = (x, y, w, h, l) => [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].map(([a, b, i, j]) => `M${a + i * l} ${b}H${a}V${b + j * l}`).join('');
  function frame(x, y, w, h, o, color = '#fff', full = 1, grow = 1) {
    if (o <= 0) return '';
    const l = Math.min(24, w / 4) * grow, d = corners(x, y, w, h, l);
    return `<g opacity="${o}"><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="#000" stroke-opacity=".4" stroke-width="3.500"/><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${color}" stroke-width="1.500"/><path d="${d}" stroke="#000" stroke-opacity="${.45 * full}" stroke-width="6.500"/><path d="${d}" stroke="${color}" stroke-opacity="${full}" stroke-width="4"/></g>`;
  }

  function shutter(o, fill, green, press) {
    if (o <= 0) return '';
    const cx = 220, cy = 774, r = 38, arc = (n, k, c, op) => {
      const a = -Math.PI / 2 + n * Math.PI / 2 + .1, b = a + (Math.PI / 2 - .2) * k, p = q => `${cx + r * Math.cos(q)} ${cy + r * Math.sin(q)}`;
      return k > 0 ? `<path d="M${p(a)}A${r} ${r} 0 0 1 ${p(b)}" stroke="${c}" stroke-opacity="${op}" stroke-width="3.600"/>` : '';
    };
    let g = `<g opacity="${o}"><circle cx="${cx}" cy="${cy}" r="${32.5 * (1 - .14 * press)}" fill="${green > .5 ? GREEN : '#fff'}"/>`;
    for (let n = 0; n < 4; n++) g += arc(n, 1, green > .5 ? GREEN : '#fff', fill >= 0 && green <= .5 ? .4 : .95) + (fill > 0 ? arc(n, clamp(fill * 4 - n), green > .5 ? GREEN : '#fff', 1) : '');
    return g + '</g>';
  }

  function draw(t, clock) {
    // Where the phone is. It changes sides while a new color opens from its shutter.
    const side = [0, 1, 0, 1, 0, 1];
    let x = spots[0][0], y = spots[0][1], turn = 0;
    START.forEach((s, i) => {
      if (!i) return;
      const p = ease(part(t, s - .05, s + .6)), q = Math.sin(Math.PI * part(t, s - .05, s + .6));
      if (p > 0) { x = mix(spots[side[i - 1]][0], spots[side[i]][0], p); y = spots[0][1] + (tall ? q * 14 : 0); turn = tall ? 0 : q * (side[i] ? -5 : 5); }
    });
    phone.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg) scale(${S}) translate(-220px,-478px)`;

    const sx = x, sy = y + (774 - 478) * S, far = Math.hypot(Math.max(sx, W - sx), Math.max(sy, H - sy)) + 20;
    grounds.forEach((g, i) => {
      const p = i ? ease(part(t, START[i], START[i] + .55)) : 1, on = i ? p > 0 && t < (START[i + 1] ?? 99) + .6 : t > .1 && t < START[1] + .6;
      set(g, 'visibility', on ? 'visible' : 'hidden');
      if (on) set(g, 'clipPath', p < 1 ? `circle(${p * far}px at ${sx}px ${sy}px)` : 'none');
    });

    // The first picture fills the window, then closes down to the phone's screen.
    const close = ease(part(t, START[0], .95)), inPhone = part(t, .8, 1);
    const L = (0 - x) / S + 220, T = (0 - y) / S + 478, R = L + W / S, B = T + H / S;
    view.style.clipPath = close >= 1 ? 'inset(0 round 59px)' : `inset(${T * (1 - close)}px ${(440 - R) * (1 - close)}px ${(956 - B) * (1 - close)}px ${L * (1 - close)}px round ${59 * close}px)`;
    show($('.shade'), 1 - part(t, .1, .5));

    const which = t < START[1] + .12 ? 'peak' : t < START[2] + .12 ? 'road' : t < START[3] + .12 ? 'street' : 'view', editing = part(t, START[4] - .02, START[4] + .1);
    for (const n in photo) set(photo[n].el, 'visibility', n === which && editing < 1 ? 'visible' : 'hidden');

    let boxes = '', target = '', dim = '', dimmed = 0, fill = -1, green = 0;
    if (which === 'peak') {
      const p = photo.peak, cx = .37, cy = .43, w = .46;
      const k0 = Math.max((R - L) / p.w, (B - T) / p.h) * mix(1.1, 1.01, out(part(clock, 0, 2.2))), k1 = 440 / (w * p.w), k = k0 * Math.pow(k1 / k0, close);
      const wx = clamp((L + R) / 2 - .5 * p.w * k0, R - p.w * k0, L), wy = clamp(T + (B - T) * (tall ? .33 : .36) - cy * p.h * k0, B - p.h * k0, T);
      const wide = tall ? clamp((L + R) / 2 - cx * p.w * k0, R - p.w * k0, L) : wx;
      const m = aim(p, cx, cy, 440 / (k * p.w), [mix(wide + cx * p.w * k0, MID[0], close), mix(wy + cy * p.h * k0, MID[1], close)]);
      // The box around the best photo, first on the page and then on the phone. Two more join it there.
      const spot = (u, v, h, o, c, best) => { const hh = h * p.h * k, ww = hh * .75, g = mix(1.14, 1, out(o)); boxes += frame(m.x(u) - ww * g / 2, m.y(v) - hh * g / 2, ww * g, hh * g, c, '#fff', best ? 1 : .9); };
      const chosen = part(t, 1.9, 2.1), first = part(clock, .5, 1.1);
      spot(.37, .43, .5, first, first, true);
      const a = part(t, 1.15, 1.35), b = part(t, 1.25, 1.45);
      spot(.475, .66, .34, a, a * (1 - chosen) * .8); spot(.265, .36, .4, b, b * (1 - chosen) * .8);
      dimmed = .38 * chosen; if (dimmed) { const hh = .5 * p.h * k, ww = hh * .75; dim = `M0 116H440V702.700H0ZM${m.x(.37) - ww / 2} ${m.y(.43) - hh / 2}h${ww}v${hh}h${-ww}Z`; }
    }
    if (which === 'road') {
      const p = photo.road, move = ease(part(t, 2.95, 3.75)), zoom = ease(part(t, 3.8, 4.15)), bx = .47, by = .66, bw = .6;
      green = part(t, 3.72, 3.76); fill = move;
      const m = aim(p, mix(.535, bx, move), mix(.46, by, move), mix(mix(.9, .74, move), bw, zoom));
      const ww = bw * p.w * 440 / (mix(mix(.9, .74, move), bw, zoom) * p.w), hh = ww * 4 / 3, X = m.x(bx), Y = m.y(by), o = part(t, 2.75, 2.9), gone = 1 - part(t, 3.95, 4.15), c = green > .5 ? GREEN : '#fff';
      const top = Math.max(118, Y - hh / 2), end = Math.min(701, Y + hh / 2);
      boxes = frame(X - ww / 2, top, ww, end - top, o * gone, c);
      dimmed = .38 * o * (1 - zoom); dim = `M0 116H440V702.700H0ZM${X - ww / 2} ${top}h${ww}V${end}h${-ww}Z`;
      const d = Math.hypot(X - MID[0], Y - MID[1]), dot = [];
      for (let q = 18; q < d - 28; q += 9) dot.push(`<circle cx="${mix(MID[0], X, q / d)}" cy="${mix(MID[1], Y, q / d)}" r="2.200" fill="#fff" stroke="#000" stroke-opacity=".4"/>`);
      const mark = `M${MID[0] - 11} ${MID[1]}h22M${MID[0]} ${MID[1] - 11}v22`;
      target = `<g opacity="${o * (1 - part(t, 4.25, 4.35))}">${dot.join('')}<circle cx="${X}" cy="${Y}" r="20" stroke="#000" stroke-opacity=".45" stroke-width="5.500"/><circle cx="${X}" cy="${Y}" r="20" stroke="${c}" stroke-width="3"/><path d="${mark}" stroke="#000" stroke-opacity=".45" stroke-width="5.500"/><path d="${mark}" stroke="${c}" stroke-width="3"/></g>`;
    }
    if (which === 'street') aim(photo.street, .5, .5, mix(1, .93, part(t, 4.7, 6.6)));
    const steps = keys(t, [[7, 0], [7.200, 1], [7.500, 1], [7.700, 2]]);
    if (which === 'view') { const z = clamp(steps), y2 = clamp(steps - 1); aim(photo.view, mix(mix(.5, .56, z), .6, y2), mix(mix(.555, .62, z), .575, y2), Math.pow(2, -keys(t, [[7, 0], [7.200, .85], [7.500, .85], [7.700, 1.75]]))); }

    // The shutter closes for a moment whenever a new photo starts.
    const press = START.slice(1, 5).reduce((v, s) => Math.max(v, 1 - Math.abs(t - s - .1) / .1), Math.max(0, 1 - Math.abs(t - 4.32) / .07));
    show($('.shut'), clamp(press * 1.3));

    // The poses draw themselves one after the other.
    const pick = keys(t, [[5.4, 0], [5.600, 1], [5.950, 1], [6.150, 2]]);
    poses.forEach((g, i) => {
      const a = [4.95, 5.45, 6][i], b = [5.4, 5.95, START[3]][i], on = part(t, a, a + .35), o = Math.min(on > 0 ? 1 : 0, 1 - part(t, b, b + .12));
      show(g, o);
      if (o > 0) g.firstChild.style.strokeDashoffset = 1 - ease(on);
    });

    // Controls
    const ui = inPhone * (1 - editing), scan = Math.min(part(t, 1, 1.1), 1 - part(t, 4.45, 4.6)), posing = during(t, 4.8, 4.95, START[3], START[3] + .1);
    show($('.ui'), ui);
    says[0].style.opacity = during(t, .95, 1.05, 1.15, 1.25);
    says[1].style.opacity = during(t, 1.25, 1.4, 2.45, 2.55);
    says[2].style.opacity = during(t, 2.75, 2.9, 3.7, 3.74);
    says[3].style.opacity = during(t, 3.7, 3.74, 4.4, 4.5);
    $('#r1').style.opacity = during(t, 1.15, 1.3, 2.45, 2.55); $('#r2').style.opacity = during(t, 2.7, 2.85, 4.4, 4.5);
    $('.row.mode').style.opacity = part(t, START[3] + .1, START[3] + .25) + (1 - part(t, 1, 1.1));
    $('.strip').style.opacity = posing; $('.strip i').style.transform = `translateX(${pick * 73.3}px)`;
    $('#kflip').style.opacity = clamp(posing + part(t, START[3], START[3] + .2));
    $('#kscan').style.setProperty('--on', scan); $('#kpose').style.setProperty('--on', posing);
    text('#kscan b', scan > .5 ? 'Close scan' : 'Scan'); text('#kpose b', posing > .5 ? 'Close poses' : 'Poses');
    $('.zoom').style.opacity = clamp(posing + part(t, START[3], START[3] + .2)); $('.zoom i').style.transform = `translateX(${steps * 44}px)`;
    all('.zoom span').forEach((s, i) => text(s, ['.5', '1', '2'][i] + (Math.round(steps) === i ? '×' : '')));
    $('#boxes').innerHTML = boxes; $('#aim').innerHTML = target; $('#dim').setAttribute('d', dim || 'M0 0'); $('#dim').setAttribute('opacity', dimmed);
    $('#shutter').innerHTML = shutter(ui, fill, green, clamp(press));

    // The photo that was just taken jumps out of the phone.
    const pop = part(t, 4.3, 4.62), fly = part(t, 4.72, 5.15), print = $('#print');
    set(print, 'visibility', pop > 0 && fly < 1 ? 'visible' : 'hidden');
    if (pop > 0 && fly < 1) { const q = out(pop); print.style.opacity = part(pop, 0, .15); print.style.transform = `translate(${mix(6, 20, q) + (tall ? 0 : fly * fly * 500)}px,${mix(116, tall ? 60 : 150, q) - fly * fly * 1500}px) rotate(${-5 * q - 12 * fly}deg) scale(${mix(1.06, tall ? .98 : 1.1, q)})`; }

    // Looks and frames
    show($('.edit'), editing); text('#etitle', t < START[5] + .3 ? 'Looks' : 'Frame');
    const toFrame = part(t, START[5] + .22, START[5] + .38), look = [part(t, 8.55, 8.85), part(t, 8.95, 9.25), part(t, 9.35, 9.65)].map(ease);
    show($('#looks'), editing * (1 - toFrame)); $('#looks').style.transform = 'translateY(175px)';
    looks.forEach((el, i) => { set(el, 'visibility', editing && (!i || look[i - 1] > 0) && toFrame < 1 ? 'visible' : 'hidden'); if (i) el.style.clipPath = `inset(0 0 0 ${(1 - look[i - 1]) * 100}%)`; });
    const cut = look.findIndex(v => v > 0 && v < 1); show($('.cut'), cut < 0 ? 0 : 1); if (cut >= 0) $('.cut').style.left = (1 - look[cut]) * 100 + '%';
    show($('#p1'), editing * (1 - toFrame)); $('#p1 i').style.transform = `translateX(${67 + look.reduce((a, b) => a + b) * 80}px)`;
    show($('#p2'), toFrame);
    const f = keys(t, [[10.350, 0], [10.600, 1], [10.900, 1], [11.150, 2]]), white = clamp(f), glow = clamp(f - 1), lift = ease(part(t, 11.2, 11.7));
    $('#p2 i').style.transform = `translateX(${107 + f * 80}px)`;
    show($('#frame'), toFrame);
    const box = i => mix(mix([0, 0, 440][i], [14.5, 14.5, 411][i], white), [38.7, 43.5, 362.6][i], glow), k = box(2) / 1000, fh = mix(587, mix(621, 620, glow), white);
    $('#frame').style.height = fh + 'px'; $('#frame').style.transform = `translateY(${468 - fh / 2 - lift * 40}px) rotate(${lift * 4}deg) scale(${1 + lift * (tall ? .06 : .16)})`;
    set(framed, 'visibility', toFrame ? 'visible' : 'hidden'); framed.style.transform = `translate(${box(0)}px,${box(1)}px) scale(${k})`; framed.style.borderRadius = glow * 19 / k + 'px';
    const glowing = $('.paper img'); set(glowing, 'visibility', glow ? 'visible' : 'hidden'); glowing.style.opacity = glow; $('.paper').style.boxShadow = lift ? `0 ${40 * lift}px ${80 * lift}px rgba(0,0,0,.4)` : 'none';
    $('.paper p').style.color = `rgb(${[0, 0, 0].map(() => mix(34, 255, glow))})`; $('.paper p').style.opacity = white;

    // Headlines rise line by line and leave the same way.
    words.forEach((w, i) => {
      const a = i ? START[i - 1] + (i === 1 ? .55 : .22) : -9, b = i ? (START[i] ?? 99) - .12 : .12, on = t > a && t < b + .4;
      set(w, 'visibility', on ? 'visible' : 'hidden');
      if (!on) return;
      const up = (el, n) => {
        const inn = i ? out(part(t, a + n * .06, a + n * .06 + .32)) : out(part(clock, .15 + n * .12, 1.1 + n * .12)), gone = Math.pow(part(t, b + n * .03, b + n * .03 + .26), 2);
        return [(1 - inn) * 135 - gone * 135, Math.min(inn, 1 - gone)];
      };
      w.querySelectorAll('.line > span').forEach((s, n) => { s.style.transform = `translateY(${up(s, n)[0]}%)`; });
      const rest = w.querySelector('.foot') || w.querySelector('p'), [r, o] = up(rest, 2);
      rest.style.opacity = o; rest.style.transform = `translateY(${r * .25}px)`;
    });
  }
  const framed = $('#framed');
  function text(s, v) { const el = typeof s === 'string' ? $(s) : s; if (el.textContent !== v) el.textContent = v; }

  // The outlines stand on the ground line and keep the size they have in the app.
  poses.forEach(g => {
    const k = 422 / 760;
    g.setAttribute('transform', `translate(${220 - g.dataset.w * k / 2} 222) scale(${k})`);
    const line = g.firstChild;
    line.style.strokeDasharray = 1; g.setAttribute('stroke', '#fff'); g.setAttribute('stroke-width', 7.5); g.style.filter = 'drop-shadow(0 0 2px rgba(0,0,0,.6))';
  });

  const prints = all('.wall img'), sign = $('.sign'), couple = $('.sign path');
  couple.style.strokeDasharray = 1;
  function below() {
    const h = innerHeight;
    if (!less.matches) for (const el of prints) {
      const box = el.parentNode.getBoundingClientRect();
      if (box.top < h && box.bottom > 0) el.style.transform = `translateY(${(h / 2 - box.top) * +el.dataset.speed + h * .12}px)`;
    }
    const s = sign.getBoundingClientRect();
    couple.style.strokeDashoffset = less.matches ? 0 : 1 - ease(part(h - s.top, s.height * .45, s.height * 1.0));
  }

  let last = performance.now();
  function tick(time) {
    const dt = Math.min(.1, (time - last) / 1000), clock = less.matches ? 9 : (time - begun) / 1000; last = time;
    const room = track.offsetHeight - H, p = clamp(-track.getBoundingClientRect().top / room);
    let goal = p * END;
    if (less.matches) goal = STILL[Math.round(p * 6)];
    const before = now;
    now = now < 0 || less.matches ? goal : now + (goal - now) * (1 - Math.exp(-dt * 11));
    if (Math.abs(goal - now) < .0004) now = goal;
    if (now !== before || clock < 2.4) draw(now, clock);
    below();
    requestAnimationFrame(tick);
  }
  measure();
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  less.addEventListener?.('change', measure);
  requestAnimationFrame(tick);

  // "How it works" goes to the first scene, not to the top.
  document.querySelector('a[href="#tour"]').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: track.offsetTop + (track.offsetHeight - H) * 1.7 / END }); });
  window.stageTime = v => { scrollTo({ top: track.offsetTop + (track.offsetHeight - H) * v / END, behavior: 'instant' }); };
}
