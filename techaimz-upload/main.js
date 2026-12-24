// Motion is always on (owner's choice).
const calm = false;
document.documentElement.dataset.motion = 'on';

const themeBtn = document.getElementById('theme');
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.textContent = t === 'dark' ? 'Light' : 'Dark';
  themeBtn.setAttribute('aria-pressed', t === 'light');
}
setTheme(localStorage.getItem('theme') || 'dark');
themeBtn.onclick = () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', t);
  setTheme(t);
  dispatchEvent(new Event('themechange'));
};

// Without the CDN scripts, or with reduced motion, the page stays static and complete.
if (window.gsap && window.ScrollTrigger && !calm) {
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    const lenis = window.smooth = new Lenis({ anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // hero intro
  // headline: words come into focus one by one (h1 keeps its aria-label)
  const h1 = document.querySelector('.hero h1');
  h1.innerHTML = [...h1.childNodes].map((n) => (n.nodeType === 3
    ? n.textContent.split(' ').filter(Boolean).map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ')
    : `<span class="w" aria-hidden="true">${n.outerHTML}</span>`)).join(' ');
  gsap.from(h1, { y: 24, opacity: 0, duration: 1.2, ease: 'power3.out', clearProps: 'all' });
  gsap.from('.hero p, .actions', { y: 20, opacity: 0, duration: 1.1, stagger: 0.12, delay: 0.5, ease: 'power2.out' });
  // Bounce Cards (reactbits.dev, MIT + Commons Clause, (c) David Haz), its springs ported to the hero screenshots:
  // they pop in one after another on their own, and the one under the mouse straightens while the rest make room.
  // Uses `scale`, `rotate` and `left`, so the CSS 3D fan and the scroll parallax (`translate`) stay as they are.
  {
    const fan = document.querySelector('.fan');
    const TILT = [-9, -4, 0, 4, 9]; // the fan's own rotation, cancelled on hover
    const cards = [...fan.querySelectorAll('img')].map((el) => ({ el, scale: 0, vs: 0, x: 0, vx: 0, r: 0, vr: 0 }));
    let hovered = -1, time = 0, last = 0, raf = 0;
    cards.forEach((c) => { c.el.style.position = 'relative'; });

    const spring = (c, key, vel, target, stiffness, damping, dt) => {
      c[vel] += ((target - c[key]) * stiffness - c[vel] * damping) * dt;
      c[key] += c[vel] * dt;
    };
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      time += dt;
      let moving = 0;
      cards.forEach((c, i) => {
        const shown = time >= 0.35 + i * 0.11;
        const scale = !shown ? 0 : i === hovered ? 1.06 : 1;
        const x = hovered < 0 || i === hovered ? 0 : Math.sign(i - hovered) * c.el.offsetWidth * 0.22;
        const r = i === hovered ? -TILT[i] : 0;
        for (let k = 0; k < 4; k++) {
          spring(c, 'scale', 'vs', scale, 170, 13, dt / 4);
          spring(c, 'x', 'vx', x, 210, 21, dt / 4);
          spring(c, 'r', 'vr', r, 210, 21, dt / 4);
        }
        moving += Math.abs(scale - c.scale) * 100 + Math.abs(c.vs) * 100 + Math.abs(x - c.x) + Math.abs(c.vx) +
          Math.abs(r - c.r) + Math.abs(c.vr) + (shown ? 0 : 1);
        c.el.style.scale = Math.max(0, c.scale).toFixed(4);
        c.el.style.opacity = Math.max(0, Math.min(1, c.scale * 2)).toFixed(3);
        c.el.style.left = `${c.x.toFixed(2)}px`;
        c.el.style.rotate = `${c.r.toFixed(3)}deg`;
      });
      if (moving > 0.05) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const hover = (i) => {
      if (i === hovered) return;
      hovered = i;
      cards.forEach((c, k) => { c.el.style.zIndex = k === i ? 5 : ''; });
      wake();
    };
    fan.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      // nearest resting position, so a card sliding away does not make the choice flicker
      const at = e.clientX - fan.getBoundingClientRect().left;
      let best = -1, gap = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(at - (c.el.offsetLeft - fan.offsetLeft - c.x + c.el.offsetWidth / 2));
        if (d < gap) { gap = d; best = i; }
      });
      hover(gap < cards[best].el.offsetWidth * 0.6 ? best : -1);
    });
    fan.addEventListener('pointerleave', () => hover(-1));

    // plays on load, and again after the screenshots have been scrolled fully out of view
    let gone = true;
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { gone = true; return; }
      if (!gone) return;
      gone = false;
      time = 0;
      cards.forEach((c) => { c.scale = c.vs = 0; c.el.style.scale = c.el.style.opacity = '0'; });
      wake();
    }).observe(fan);
    cards.forEach((c) => { c.el.style.scale = c.el.style.opacity = '0'; });
  }

  // hero parallax: `translate` leaves the CSS 3D transform alone
  document.querySelectorAll('.fan img').forEach((img) => {
    gsap.fromTo(img, { translate: '0 0px' }, { translate: `0 ${-45 * img.dataset.depth}px`, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  });

  // ribbons: always moving, faster (and reversed on scroll up) with the scroll, like React Bits "Scroll Velocity"
  let boost = 0, dir = 1;
  ScrollTrigger.create({ onUpdate: (st) => { dir = st.direction; boost = Math.min(Math.abs(st.getVelocity()) / 250, 10); } });
  document.querySelectorAll('.ticker .track').forEach((track, i) => {
    const one = [...track.children];
    for (let n = 0; n < 3; n++) one.forEach((el) => track.append(el.cloneNode(true)));
    let x = 0, loop = 0, seen = false;
    new ResizeObserver(() => { loop = track.scrollWidth / 4; }).observe(track);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(track.parentElement);
    gsap.ticker.add((_, ms) => {
      if (!seen || !loop) return;
      x = gsap.utils.wrap(-loop, 0, x + (i ? 1 : -1) * dir * (1 + boost) * ms * 0.06);
      track.style.transform = `translateX(${x}px)`;
    });
  });
  gsap.ticker.add(() => { boost *= 0.94; });

  document.querySelectorAll('.app').forEach((app) => {
    const scroll = { trigger: app, start: 'top bottom', end: 'bottom top', scrub: true };
    if (matchMedia('(min-width: 801px)').matches) app.querySelectorAll('.shots img').forEach((img, i) => {
      const amp = [90, 180, 130][i];
      gsap.fromTo(img, { translate: `0 ${amp}px` }, { translate: `0 ${-amp / 2}px`, ease: 'none', scrollTrigger: scroll });
    });
    gsap.from(app.querySelectorAll('.info > :not(.btn)'), { y: 50, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: app, start: 'top 65%' } });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
}

// pointer effects (spotlight, tilt, magnet). Mouse only, skipped with reduced motion.
if (matchMedia('(pointer: fine)').matches && !calm) {
  const follow = (el, move, leave) => { el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave); };
  const offset = (el, e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r]; };

  document.querySelectorAll('.app').forEach((app) => follow(app, (e) => {
    const r = app.getBoundingClientRect();
    app.style.setProperty('--mx', `${e.clientX - r.left}px`);
    app.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, () => app.style.removeProperty('--mx')));

  document.querySelectorAll('.shots img').forEach((img) => follow(img, (e) => {
    const [x, y, r] = offset(img, e);
    img.style.setProperty('--ry', `${(x / r.width) * 14}deg`);
    img.style.setProperty('--rx', `${(-y / r.height) * 14}deg`);
  }, () => { img.style.removeProperty('--rx'); img.style.removeProperty('--ry'); }));

  document.querySelectorAll('.btn').forEach((b) => follow(b, (e) => {
    const [x, y] = offset(b, e);
    b.style.translate = `${x * 0.25}px ${y * 0.35}px`;
  }, () => { b.style.translate = ''; }));
}

// dot grid background, after React Bits "Dot Grid": springy dots the cursor flicks, plus click shockwaves.
// Settings from the chosen preset (dot 2, gap 18, proximity 140, shock radius 320); colors are ours.
{
  const canvas = document.getElementById('dots');
  const ctx = canvas.getContext('2d');
  const still = calm;
  const SIZE = 2, STEP = SIZE + 18, NEAR = 110, SHOCK = 320;
  let w, h, color, dots = [], px = -999, py = -999, running = false;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    // where is the page white right now? (flipped sections in the dark theme, everything else in the light one)
    const light = document.documentElement.dataset.theme === 'light';
    const flipped = [...document.querySelectorAll('.flip')].map((el) => el.getBoundingClientRect());
    const onWhite = (y) => flipped.some((r) => y >= r.top && y <= r.bottom) !== light;
    const dark = new Path2D(), pale = new Path2D();
    const lit = [];
    let moving = false;
    for (const d of dots) {
      // spring back to the home position
      d.vx = (d.vx - d.ox * 0.04) * 0.88;
      d.vy = (d.vy - d.oy * 0.04) * 0.88;
      d.ox += d.vx;
      d.oy += d.vy;
      if (Math.abs(d.ox) + Math.abs(d.oy) + Math.abs(d.vx) + Math.abs(d.vy) > 0.1) moving = true;
      else d.ox = d.oy = d.vx = d.vy = 0;
      const x = d.x + d.ox, y = d.y + d.oy;
      const near = Math.max(0, 1 - Math.hypot(x - px, y - py) / NEAR);
      const glow = Math.max(near, Math.min(1, Math.hypot(d.ox, d.oy) / 14));
      if (glow > 0.02) lit.push([x, y, glow]);
      else {
        const path = onWhite(y) ? dark : pale;
        path.moveTo(x + SIZE / 2, y);
        path.arc(x, y, SIZE / 2, 0, 7);
      }
    }
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#35323c';
    ctx.fill(dark);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = color;
    ctx.fill(pale);
    ctx.fillStyle = '#ff9a0a';
    for (const [x, y, glow] of lit) {
      ctx.globalAlpha = 0.14 + glow * 0.3;
      ctx.beginPath();
      ctx.arc(x, y, (SIZE / 2) * (1 + glow * 0.3), 0, 7);
      ctx.fill();
    }
    return moving;
  }
  // redraw only while something moves, so an idle page costs nothing
  function wake() {
    if (running) return;
    running = true;
    requestAnimationFrame(function loop() {
      if (draw()) requestAnimationFrame(loop);
      else running = false;
    });
  }
  function push(cx, cy, radius, fx, fy) {
    for (const d of dots) {
      const dx = d.x - cx, dy = d.y - cy, dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const k = 1 - dist / radius;
      d.vx += fx(dx, dist) * k;
      d.vy += fy(dy, dist) * k;
    }
  }
  function size() {
    const dpr = Math.min(devicePixelRatio, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    color = '#8a8790'; // mid grey reads on both the black and the white sections
    dots = [];
    for (let x = STEP / 2; x < w; x += STEP) {
      for (let y = STEP / 2; y < h; y += STEP) dots.push({ x, y, ox: 0, oy: 0, vx: 0, vy: 0 });
    }
    draw();
  }

  addEventListener('resize', size);
  addEventListener('themechange', size);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', (e) => {
    const mx = px < 0 ? 0 : Math.max(-40, Math.min(40, e.clientX - px));
    const my = py < 0 ? 0 : Math.max(-40, Math.min(40, e.clientY - py));
    px = e.clientX; py = e.clientY;
    if (!still) push(px, py, NEAR, () => mx * 0.09, () => my * 0.09);
    wake();
  });
  addEventListener('pointerdown', (e) => {
    if (still) return;
    push(e.clientX, e.clientY, SHOCK, (dx, dist) => (dx / (dist || 1)) * 9, (dy, dist) => (dy / (dist || 1)) * 9);
    wake();
  });
  document.documentElement.addEventListener('pointerleave', () => { px = py = -999; wake(); });
  size();
}

// back to top: appears once the hero is behind you
{
  const up = document.getElementById('totop');
  const toggle = () => up.classList.toggle('show', scrollY > innerHeight * 0.8);
  addEventListener('scroll', toggle, { passive: true });
  toggle();
  up.addEventListener('click', () => {
    if (window.smooth) window.smooth.scrollTo(0, { duration: 1.2, lock: true, force: true });
    else scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    // a layout refresh can cut the glide short, so make sure it ends at the top
    setTimeout(() => {
      if (scrollY < 5) return;
      if (window.smooth) window.smooth.scrollTo(0, { immediate: true, force: true });
      else scrollTo(0, 0);
    }, 1500);
  });
}

// service cards rise in as they arrive
if (!calm) {
  document.querySelectorAll('.service, .review').forEach((card, i) => {
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      card.animate([{ opacity: 0, transform: 'translateY(48px) scale(.97)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: (i % 3) * 110, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards' });
    }, { threshold: 0.15 }).observe(card);
  });
}

// hide the app dock while the contact section or footer is on screen
{
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    document.body.classList.toggle('at-end', seen.size > 0);
  }, { threshold: 0.2 });
  document.querySelectorAll('.contact, footer').forEach((el) => io.observe(el));
}

// menu on narrow screens
{
  const bar = document.querySelector('.nav');
  const menu = document.getElementById('menu');
  const set = (open) => { bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => set(!bar.classList.contains('open')));
  bar.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) set(false); });
}

// glass nav follows the colour of the section under it
{
  const bar = document.querySelector('.nav');
  const flips = [...document.querySelectorAll('.flip')];
  const tone = () => bar.classList.toggle('on-flip', flips.some((s) => { const r = s.getBoundingClientRect(); return r.top < 45 && r.bottom > 45; }));
  addEventListener('scroll', tone, { passive: true });
  tone();
}

// Phones: the hero screenshots become a stack with the middle one in front; it moves on by itself and can be swiped.
{
  const fan = document.querySelector('.fan');
  const cards = [...fan.querySelectorAll('img')];
  const small = matchMedia('(max-width: 800px)');
  const n = cards.length;
  let front = 2, timer, x0 = null;
  const place = () => cards.forEach((c, i) => {
    const d = ((i - front + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
    c.dataset.pos = Math.abs(d) > 1 ? 'back' : ['left', 'front', 'right'][d + 1];
  });
  const go = (step) => { front = (front + step + n) % n; place(); };
  const run = () => { clearInterval(timer); if (small.matches) timer = setInterval(() => { if (!document.hidden && fan.getBoundingClientRect().bottom > 0) go(1); }, 2800); };
  fan.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  fan.addEventListener('pointerup', (e) => {
    if (!small.matches || x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 30) go(dx < 0 ? 1 : -1);
    else if (e.target.dataset.pos === 'left') go(-1);
    else if (e.target.dataset.pos === 'right') go(1);
    x0 = null;
    run();
  });
  small.addEventListener('change', run);
  place();
  run();
}
