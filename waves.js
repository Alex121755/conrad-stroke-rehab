// Only decorative motion. The still is a CSS background independent of video and JS.
(() => {
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('#loop');
  const button = hero.querySelector('.wave-switch');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = !('IntersectionObserver' in window);
  const connection = navigator.connection;
  let userPaused = Boolean(connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType));
  let canStart = false;
  let failed = false;
  let request = 0;

  function setAction(paused) {
    button.title = paused ? 'Play waves' : 'Pause waves';
    button.querySelector('span').textContent = button.title;
    button.querySelector('path').setAttribute('d', paused ? 'M6 4l9 6-9 6Z' : 'M7 5v10m6-10v10');
  }

  function showStill() {
    request++;
    video.pause();
    video.classList.remove('visible');
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    if (document.activeElement === button) hero.querySelector('.primary').focus({preventScroll:true});
    button.hidden = true;
  }

  function fail() {
    failed = true;
    showStill();
  }

  async function update() {
    if (motion.matches || failed) return showStill();
    if (!canStart) return;
    const current = ++request;
    if (userPaused) {
      setAction(true);
      button.hidden = false;
    }
    if (userPaused || document.hidden || !inView || document.querySelector('dialog[open]')) {
      video.pause();
      return;
    }
    video.muted = true;
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    try {
      await video.play();
      if (current !== request) return;
      video.classList.add('visible');
      button.hidden = false;
      setAction(false);
    } catch (err) {
      if (current !== request) return;
      if (err.name !== 'NotAllowedError') return fail();
      // Browser autoplay policy. Keep the still and let the visitor start playback.
      userPaused = true;
      button.hidden = false;
      setAction(true);
    }
  }

  video.addEventListener('error', () => { if (video.hasAttribute('src')) fail(); });
  button.addEventListener('click', () => {
    userPaused = !userPaused;
    setAction(userPaused);
    update();
  });
  motion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  const dialogObserver = new MutationObserver(update);
  document.querySelectorAll('dialog').forEach(dialog => dialogObserver.observe(dialog, {attributes:true, attributeFilter:['open']}));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }).observe(hero);
  }
  // Let the model and the first still paint before requesting decorative media.
  function start() {
    canStart = true;
    update();
  }
  requestAnimationFrame(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(start, {timeout:1200});
    else requestAnimationFrame(start);
  });
})();
