// Effects modelled on ideas from reactbits.dev, written from scratch in plain JS.
(() => {
  const still = calm; // set in main.js
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const make = (tag, cls, parent) => {
    const el = document.createElement(tag);
    el.className = cls;
    parent.append(el);
    return el;
  };

  /* 2. 3D ring of app screens: spins on its own, can be dragged, speeds up with scroll. */
  function ring() {
    const shots = $$('#apps .app:not(.solo) .shots img');
    const section = document.createElement('section');
    section.className = 'ringwrap';
    section.innerHTML = '<h2>Spin through our work</h2><p>Drag it.</p><div class="stage"><div class="ring"></div></div>';
    $('#apps').before(section);
    const wheel = $('.ring', section);
    const step = 360 / shots.length;
    shots.forEach((s, i) => {
      const img = s.cloneNode();
      img.removeAttribute('style');
      img.alt = '';
      img.draggable = false;
      img.style.setProperty('--a', `${i * step}deg`);
      wheel.append(img);
    });
    const radius = () => {
      const w = wheel.firstElementChild.offsetWidth || 220;
      wheel.style.setProperty('--r', `${Math.round((w * 0.56) / Math.tan(Math.PI / shots.length))}px`);
    };
    addEventListener('resize', radius);
    radius();

    let angle = 0, speed = 0, last = null, lastY = scrollY;
    const stage = $('.stage', section);
    stage.addEventListener('pointerdown', (e) => { last = e.clientX; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', (e) => {
      if (last === null) return;
      speed = (e.clientX - last) * 0.22;
      angle += speed;
      last = e.clientX;
      if (still) wheel.style.setProperty('--spin-y', `${angle}deg`);
    });
    ['pointerup', 'pointercancel'].forEach((t) => stage.addEventListener(t, () => { last = null; }));
    if (still) return;
    let seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
    requestAnimationFrame(function loop() {
      if (!seen) { lastY = scrollY; requestAnimationFrame(loop); return; }
      const scrolled = scrollY - lastY;
      lastY = scrollY;
      if (last === null) {
        speed *= 0.94;
        angle += 0.12 + speed + scrolled * 0.05;
      }
      wheel.style.setProperty('--spin-y', `${angle}deg`);
      requestAnimationFrame(loop);
    });
  }

  /* 3. Dock with magnifying app icons. */
  function dock() {
    const bar = make('nav', 'dock', document.body);
    bar.setAttribute('aria-label', 'Quick links to apps');
    $$('#apps .app').forEach((app, i) => {
      app.id = `app-${i}`;
      const a = make('a', '', bar);
      a.href = `#app-${i}`;
      const img = make('img', '', a);
      img.src = $('.icon', app).src;
      img.alt = $('h2', app).textContent;
    });
    const mail = make('a', 'mailme', bar);
    mail.href = '#contact';
    mail.textContent = 'Hire us';
    const items = $$('a:not(.mailme)', bar);
    bar.addEventListener('pointermove', (e) => items.forEach((a) => {
      const r = a.getBoundingClientRect();
      const near = Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / 130);
      a.style.setProperty('--s', 1 + near * 0.6);
    }));
    bar.addEventListener('pointerleave', () => items.forEach((a) => a.style.removeProperty('--s')));
    const show = () => bar.classList.toggle('on', scrollY > innerHeight * 0.7);
    addEventListener('scroll', show, { passive: true });
    show();
  }

  /* 4. Sparks wherever you click or tap. */
  function sparks() {
    addEventListener('pointerdown', (e) => {
      for (let i = 0; i < 10; i++) {
        const s = make('i', 'spark', document.body);
        s.style.left = `${e.clientX}px`;
        s.style.top = `${e.clientY}px`;
        const turn = `rotate(${i * 36}deg)`;
        s.animate(
          [{ transform: `${turn} translateX(6px) scaleX(1)`, opacity: 1 }, { transform: `${turn} translateX(46px) scaleX(0)`, opacity: 0 }],
          { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' },
        ).onfinish = () => s.remove();
      }
    });
  }

  /* 6. Screens pop up and say hello each time an app section arrives.
     Uses `scale` and `rotate`, which leave the parallax (translate) and tilt (transform) alone. */
  function hello() {
    $$('#apps .app').forEach((app) => {
      const parts = [$('.icon', app), ...$$('.shots img', app)];
      let shown = false;
      new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) { shown = false; return; }
        if (e.intersectionRatio < 0.3 || shown) return;
        shown = true;
        parts.forEach((el, i) => el.animate(
          [{ scale: '0.92', opacity: 0 }, { scale: '1', opacity: 1 }],
          { duration: 900, delay: i * 90, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards' },
        ));
      }, { threshold: [0, 0.3] }).observe(app);
    });
  }

  ring();
  dock();
  if (!still) {
    sparks();
    hello();
  }
  window.ScrollTrigger?.refresh();
})();
