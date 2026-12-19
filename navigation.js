const menu = document.querySelector('.menu');
const links = document.querySelector('#links');
const anchors = [...links.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section[id]')];
const readingLine = document.querySelector('.reading-line');
const shortcut = document.querySelector('.split-shortcut');
const compact = matchMedia('(max-width:980px)');

// Old one-page links might be shared or bookmarked. Keep them working on
// file URLs and when the site is served under a GitHub Pages project path.
if (document.getElementById('overview')) {
  function followPreviousLink() {
    const pages = new Map([
      ['#product', 'product.html'],
      ['#business', 'product.html#business'],
      ['#technology', 'technology.html']
    ]);
    const target = pages.get(location.hash);
    if (target) location.replace(target);
  }
  followPreviousLink();
  addEventListener('hashchange', followPreviousLink);
}

menu.hidden = false;
function arrangeHeader() {
  const focused = document.activeElement;
  setOpen(false);
  // Keep the tab sequence in visual order at both menu sizes.
  if (compact.matches) menu.before(shortcut);
  else links.after(shortcut);
  if (focused === shortcut) shortcut.focus({preventScroll:true});
  if (compact.matches && links.contains(focused)) menu.focus({preventScroll:true});
  if (!compact.matches && focused === menu) anchors[0].focus({preventScroll:true});
}
arrangeHeader();
compact.addEventListener('change', arrangeHeader);
function setOpen(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}
menu.onclick = () => setOpen(!links.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    setOpen(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setOpen(false);
});

function markSection() {
  const travel = document.documentElement.scrollHeight - innerHeight;
  const atEnd = scrollY >= travel - 3;
  const progress = travel <= 0 ? 0 : atEnd ? 1 : Math.max(0, scrollY / travel);
  readingLine.style.transform = 'scaleX(' + progress + ')';
  // Tall windows can fit more than one chapter at the last scroll position.
  const target = atEnd && sections.find(section => '#' + section.id === location.hash &&
    section.getBoundingClientRect().top >= 0);
  const current = target || (travel <= 0 ? sections[0] : atEnd ? sections.at(-1) :
    sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .35).pop() || sections[0]);
  for (const link of anchors) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', current === sections[0] ? 'page' : 'location');
    else link.removeAttribute('aria-current');
  }
}
markSection();
addEventListener('scroll', markSection, {passive:true});
addEventListener('resize', markSection);
addEventListener('hashchange', markSection);
if ('ResizeObserver' in window) new ResizeObserver(markSection).observe(document.body);

// Use the existing viewer controls for every preset. Without WebGL, product
// links lead to the labeled still and the four close-ups remain on the page.
const study = document.querySelector('#study');
const expandedStudy = document.querySelector('dialog');
document.querySelectorAll('a[data-expand]').forEach(link => {
  // Explicitly preserve the return target in browsers that don't focus clicked links.
  link.addEventListener('click', () => {
    if (study?.classList.contains('ready')) link.focus({preventScroll:true});
  }, {capture:true});

  link.addEventListener('click', () => {
    if (!expandedStudy?.open || !link.dataset.part) return;
    const reset = study.querySelector('#reset');
    const eeg = study.querySelector('#eeg');
    const shells = study.querySelector('#covers');
    const wasLinked = eeg.checked;
    const wasCovered = shells.getAttribute('aria-pressed') === 'true';
    function layers(linked,covered) {
      if (eeg.checked !== linked) eeg.click();
      if ((shells.getAttribute('aria-pressed') === 'true') !== covered) shells.click();
    }
    // Product links show the same unadorned study as their thumbnail.
    reset.click();
    layers(link.dataset.part === 'eeg',false);
    if (link.dataset.part !== 'assembly') {
      study.querySelector('[data-focus="' + link.dataset.part + '"]').click();
    }
    expandedStudy.addEventListener('close', () => {
      if (!study.classList.contains('ready')) return;
      reset.click();
      layers(wasLinked,wasCovered);
    }, {once:true});
  });
});
