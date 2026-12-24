// Plays the Lottie animations: one in each service card, one beside the Studio line.
// Without the player (CDN unreachable) the cards keep their icons.
if (window.lottie && window.LOTTIES) {
  const play = (box, name) => {
    const anim = lottie.loadAnimation({ container: box, renderer: 'svg', loop: true, autoplay: false, animationData: LOTTIES[name] });
    // runs only while on screen
    new IntersectionObserver(([e]) => (e.isIntersecting ? anim.play() : anim.pause())).observe(box);
  };
  ['website', 'mobile', 'ai', 'desktop', 'video', 'design'].forEach((name, i) => {
    const box = document.querySelectorAll('.service .ico')[i];
    if (!box) return;
    box.textContent = '';
    box.classList.add('lot');
    play(box, name);
  });
  const studio = document.querySelector('.studio-art');
  if (studio) play(studio, 'studio');
}
