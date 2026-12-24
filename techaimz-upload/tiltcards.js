// Tilted Card for the service cards, after React Bits (https://reactbits.dev/components/tilted-card, MIT + Commons Clause):
// spring tilt toward the pointer, glare, lit edge and floating layers. Mouse only; off when motion is off.
if (matchMedia('(pointer: fine)').matches && document.documentElement.dataset.motion !== 'off') {
  const AMPLITUDE = 11, SCALE = 1.045, OMEGA = 9, ZETA = 0.82;

  document.querySelectorAll('.service').forEach((card) => {
    ['tc-glare', 'tc-edge'].forEach((name) => {
      const el = document.createElement('span');
      el.className = name;
      el.setAttribute('aria-hidden', 'true');
      card.append(el);
    });

    const now = { rx: 0, ry: 0, lift: 0 }, speed = { rx: 0, ry: 0, lift: 0 }, goal = { rx: 0, ry: 0, lift: 0 };
    let raf = 0, last = 0;

    const frame = (time) => {
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      let moving = false;
      for (const k in now) {
        speed[k] += (OMEGA * OMEGA * (goal[k] - now[k]) - 2 * ZETA * OMEGA * speed[k]) * dt;
        now[k] += speed[k] * dt;
        if (Math.abs(goal[k] - now[k]) > 0.002 || Math.abs(speed[k]) > 0.02) moving = true;
      }
      const resting = !moving && !goal.lift;
      card.style.transform = resting ? '' :
        `perspective(1000px) rotateX(${now.rx.toFixed(2)}deg) rotateY(${now.ry.toFixed(2)}deg) scale(${(1 + (SCALE - 1) * now.lift).toFixed(4)})`;
      card.style.setProperty('--gx', `${(50 + (now.ry / AMPLITUDE) * 46).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(50 - (now.rx / AMPLITUDE) * 46).toFixed(1)}%`);
      card.style.setProperty('--lit', Math.max(0, now.lift).toFixed(3));
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    card.addEventListener('pointermove', (e) => {
      // measured on the untilted box, so the tilt does not feed back into itself
      const r = card.parentElement.getBoundingClientRect();
      const x = (e.clientX - r.left - card.offsetLeft) / card.offsetWidth;
      const y = (e.clientY - r.top - card.offsetTop) / card.offsetHeight;
      goal.ry = (Math.min(1, Math.max(0, x)) - 0.5) * 2 * AMPLITUDE;
      goal.rx = -(Math.min(1, Math.max(0, y)) - 0.5) * 2 * AMPLITUDE;
      goal.lift = 1;
      wake();
    });
    card.addEventListener('pointerleave', () => { goal.rx = goal.ry = goal.lift = 0; wake(); });
  });
}
