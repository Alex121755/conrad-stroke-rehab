const menu = document.querySelector('.menu');
const links = document.querySelector('#links');
const anchors = [...links.querySelectorAll('a')];
const readingLine = document.querySelector('.reading-line');
const shortcut = document.querySelector('.model-shortcut, .split-shortcut');
const compact = matchMedia('(max-width:980px)');

// Keep bookmarks from the single-page and three-page editions working.
function followPreviousLink() {
  const {page} = document.body.dataset;
  const routes = {
    index: {'#team':'team.html', '#technology':'technology.html', '#product':'product.html',
            '#business':'business.html', '#vision':'vision.html'},
    product: {'#business':'business.html#rental', '#rental-preview-title':'business.html#rental-preview-title'}
  };
  const target = routes[page]?.[location.hash];
  if (target) location.replace(target);
}
followPreviousLink();
addEventListener('hashchange', followPreviousLink);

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

// Each page has one current chapter, marked directly in its HTML.
function markProgress() {
  const travel = document.documentElement.scrollHeight - innerHeight;
  const atEnd = scrollY >= travel - 3;
  const progress = travel <= 0 ? 0 : atEnd ? 1 : Math.max(0, scrollY / travel);
  readingLine.style.transform = 'scaleX(' + progress + ')';
}
markProgress();
addEventListener('scroll', markProgress, {passive:true});
addEventListener('resize', markProgress);
if ('ResizeObserver' in window) new ResizeObserver(markProgress).observe(document.body);
