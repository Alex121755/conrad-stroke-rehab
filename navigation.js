const menu = document.querySelector('.menu');
const links = document.querySelector('nav');
const anchors = [...links.querySelectorAll('a')];
// Header puts the team shortcut last, while the page ends with the vision.
const sections = [...document.querySelectorAll('main > section[id]')];

menu.hidden = false;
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
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
  const current = atEnd ? sections.at(-1) :
    sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .35).pop() || sections[0];
  for (const link of anchors) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
markSection();
addEventListener('scroll', markSection, {passive:true});
addEventListener('resize', markSection);

// Use the existing viewer controls for every preset. Without WebGL, product
// links lead to the labeled still and the four close-ups remain on the page.
const study = document.querySelector('#study');
const expandedStudy = document.querySelector('dialog');
document.querySelectorAll('a[data-expand]').forEach(link => {
  // Explicitly preserve the return target in browsers that don't focus clicked links.
  link.addEventListener('click', () => {
    if (study.classList.contains('ready')) link.focus({preventScroll:true});
  }, {capture:true});

  link.addEventListener('click', () => {
    if (!expandedStudy.open || !link.dataset.part) return;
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
