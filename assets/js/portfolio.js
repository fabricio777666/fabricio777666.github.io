const filterGroup = document.querySelector('.project-filters');
const filters = [...filterGroup.querySelectorAll('button')];
const projects = [...document.querySelectorAll('.project')];
const filterStatus = document.querySelector('#filter-status');

filterGroup.hidden = false;
for (const button of filters) {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button));
    let visible = 0;
    for (const project of projects) {
      project.hidden = category !== 'todos' && category !== project.dataset.category;
      if (!project.hidden) visible++;
    }
    filterStatus.textContent = visible === 1 ? '1 projeto exibido.' : visible + ' projetos exibidos.';
  });
}

const root = document.documentElement;
const nav = [...document.querySelectorAll('nav a')];
const sections = nav.map(link => document.querySelector(link.hash));
let scrollFrame = 0;

function updateNavigation() {
  scrollFrame = 0;
  const range = root.scrollHeight - innerHeight;
  root.style.setProperty('--progress', range > 0 ? Math.min(1, scrollY / range) : 1);
  let current = -1;
  for (const [index, section] of sections.entries()) {
    if (section.getBoundingClientRect().top < innerHeight * .35) current = index;
  }
  if (range > 0 && scrollY >= range - 2) current = nav.length - 1;
  for (const [index, link] of nav.entries()) {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function scheduleNavigation() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateNavigation);
}

addEventListener('scroll', scheduleNavigation, { passive: true });
addEventListener('resize', scheduleNavigation);
document.addEventListener('toggle', scheduleNavigation, true);
scheduleNavigation();

const hero = document.querySelector('.hero');
const halo = document.querySelector('.cursor-halo');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pointerFrame = 0;
let pointer;

function resetPointer() {
  halo.classList.remove('active');
  halo.hidden = true;
  hero.style.removeProperty('--art-x');
  hero.style.removeProperty('--art-y');
}

function renderPointer() {
  pointerFrame = 0;
  const { x, y, target } = pointer;
  if (!finePointer.matches || reducedMotion.matches) return;
  halo.hidden = false;
  halo.style.setProperty('--pointer-x', x + 'px');
  halo.style.setProperty('--pointer-y', y + 'px');
  halo.classList.toggle('active', Boolean(target.closest('a, button, summary')));
  if (hero.contains(target)) {
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--art-x', ((x - bounds.left) / bounds.width - .5) * 24 + 'px');
    hero.style.setProperty('--art-y', ((y - bounds.top) / bounds.height - .5) * 16 + 'px');
  }
}

document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;
  pointer = { x: event.clientX, y: event.clientY, target: event.target };
  if (!pointerFrame) pointerFrame = requestAnimationFrame(renderPointer);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', resetPointer);
hero.addEventListener('pointerleave', () => {
  hero.style.removeProperty('--art-x');
  hero.style.removeProperty('--art-y');
});
finePointer.addEventListener('change', resetPointer);
reducedMotion.addEventListener('change', resetPointer);
