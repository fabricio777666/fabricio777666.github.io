(() => {
  'use strict';
  const $ = (query, el = document) => el.querySelector(query);
  const $$ = (query, el = document) => [...el.querySelectorAll(query)];
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const mobile = matchMedia('(max-width: 650px)');
  const head = $('.site-head');
  const menu = $('.menu-toggle');
  const sound = $('.sound');
  const theme = $('.theme');
  const dialog = $('dialog');
  const computer = $('.computer');
  const monitor = $('.crt');
  const pointer = $('.pointer');
  const rig = $('.rig');
  const sections = $$('nav a').map(link => ({link, target: $(link.hash)}));
  const ease = 'cubic-bezier(.2,.75,.23,1)';
  const canMove = () => !motion.matches && !!Element.prototype.animate;

  // Short, locally synthesized sounds, enabled only by an explicit click.
  let audio;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) sound.hidden = true;
  function play(notes) {
    if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    notes.forEach((hz, i) => {
      const start = audio.currentTime + .05 * i;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.052, start + .009);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .155);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + .16);
    });
  }
  sound.addEventListener('click', () => {
    const enabled = sound.getAttribute('aria-pressed') !== 'true';
    try {
      if (enabled) audio ??= new Audio();
      sound.setAttribute('aria-pressed', String(enabled));
      sound.title = enabled ? 'Desativar som' : 'Ativar som';
      $('b', sound).textContent = enabled ? 'on' : 'off';
      play([440,659,880]);
    } catch { sound.hidden = true; }
  });

  function setTheme(light) {
    root.dataset.theme = light ? 'light' : 'dark';
    $('.theme use').setAttribute('href', light ? '#moon' : '#sun');
    theme.title = light ? 'Ativar tema escuro' : 'Ativar tema claro';
    theme.setAttribute('aria-label', theme.title);
    $('meta[name=theme-color]').content = light ? '#f2f3ed' : '#0d1011';
  }
  setTheme(root.dataset.theme === 'light');
  theme.addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    const change = () => setTheme(light);
    if (!document.startViewTransition || !canMove()) change();
    else {
      const {x,y,width,height} = theme.getBoundingClientRect();
      const origin = (x + width/2) + 'px ' + (y + height/2) + 'px';
      const transition = document.startViewTransition(change);
      transition.ready.then(() => {
        root.animate({clipPath:['circle(0 at ' + origin + ')','circle(150vmax at ' + origin + ')']},
          {duration:580,easing:ease,pseudoElement:'::view-transition-new(root)'});
      }).catch(() => {});
    }
    try { localStorage.setItem('fm-theme',light ? 'light' : 'dark'); } catch {}
    play(light ? [523,784] : [659,440]);
  });

  // Same-page navigation keeps normal deep links, back/forward and focus.
  function setMenu(open) {
    head.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Fechar menu' : 'Abrir menu');
  }
  menu.addEventListener('click', e => {
    const opening = !head.classList.contains('expanded');
    setMenu(opening);
    if (opening && e.detail === 0) sections[0].link.focus({preventScroll:true});
    play([494]);
  });
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('click', e => { if (!head.contains(e.target)) setMenu(false); });
  document.addEventListener('focusin', e => { if (!head.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && head.classList.contains('expanded')) {
      setMenu(false); menu.focus();
    }
  });

  let active;
  function scrollState() {
    head.classList.toggle('sticky',scrollY > 16);
    const bottom = scrollY + innerHeight >= root.scrollHeight - 3;
    const current = bottom ? sections.at(-1) : sections.filter(item => item.target.getBoundingClientRect().top < innerHeight * .4).at(-1) || sections[0];
    if (current !== active) {
      active?.link.removeAttribute('aria-current');
      active = current;
      active.link.setAttribute('aria-current','location');
    }
  }
  window.addEventListener('scroll',scrollState,{passive:true});
  window.addEventListener('resize',scrollState);
  window.addEventListener('pageshow',scrollState);
  const strips = Array.from({length:12}, () => $('.shutter').appendChild(document.createElement('i')));
  let journey = 0;
  function goTo(target) {
    const id = ++journey;
    rest();
    const change = () => {
      if (id !== journey) return;
      const hash = '#' + target.id;
      if (location.hash !== hash) history.pushState(null,'',hash);
      target.scrollIntoView({block:'start',behavior:'instant'});
      target.focus({preventScroll:true});
      scrollState();
    };
    if (!canMove() || Math.abs(target.getBoundingClientRect().top - head.offsetHeight) < 12) return change();
    const down = target.getBoundingClientRect().top > head.offsetHeight;
    strips.forEach((strip,i) => {
      strip.getAnimations().forEach(a => a.cancel());
      const from = down ? 'bottom' : 'top';
      const to = down ? 'top' : 'bottom';
      strip.animate([
        {transform:'scaleY(0)',transformOrigin:from},
        {offset:.4,transform:'scaleY(1)',transformOrigin:from},
        {offset:.6,transform:'scaleY(1)',transformOrigin:to},
        {transform:'scaleY(0)',transformOrigin:to}
      ], {duration:445,delay:(down ? i : 11-i)*6,easing:'linear'});
    });
    window.setTimeout(change,255);
  }
  for (const link of $$('a[href^="#"]')) {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      play([392,587]);
      goTo(target);
    });
  }
  window.addEventListener('popstate', () => {
    journey++;
    if (dialog.open) dialog.close();
    setMenu(false);
  });

  // The CRT responds to motion and touch. The native cursor stays usable.
  let expression = 0;
  const reactions = [[523,659,784],[659,784,988,1319],[440,330,494],[784,523]];
  const labels = ['Sorriso','Coração','Visitante espacial','Terminal'];
  const prompt = $('.hint span');
  function hint() {prompt.textContent = desktop.matches ? 'Clique na tela' : 'Toque na tela';}
  hint();
  desktop.addEventListener('change',hint);
  computer.disabled = false;
  computer.addEventListener('click', () => {
    expression = (expression + 1) % labels.length;
    monitor.dataset.mode = String(expression);
    computer.setAttribute('aria-label',labels[expression] + ' no monitor. Mudar animação');
    $('.scene').classList.add('used');
    if (canMove()) {
      $('.display').animate([{transform:'scaleY(.035) scaleX(.66)',opacity:.3},{transform:'scaleY(1.08)'},{transform:'none'}],{duration:370,easing:ease});
      computer.animate([{transform:'none'},{transform:'translateY(3px) scale(.983)'},{transform:'none'}],{duration:370,easing:ease});
    }
    play(reactions[expression]);
  });

  let nextFrame = 0;
  function rest() {
    pointer.style.opacity = 0;
    pointer.classList.remove('over','press');
    for (const p of ['--rx','--ry','--x','--y']) rig.style.removeProperty(p);
  }
  motion.addEventListener('change',rest);
  window.addEventListener('blur',rest);
  document.addEventListener('pointerleave',rest);
  document.addEventListener('pointermove', e => {
    if (!desktop.matches || e.pointerType === 'touch' || !canMove()) return;
    cancelAnimationFrame(nextFrame);
    nextFrame = requestAnimationFrame(() => {
      const {clientX:x,clientY:y} = e;
      pointer.style.opacity = dialog.open ? 0 : 1;
      pointer.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      pointer.classList.toggle('over',!!e.target.closest('a,button,summary'));
      if (scrollY > innerHeight || dialog.open) return;
      const rx = 2 * y / innerHeight - 1;
      const ry = 2 * x / innerWidth - 1;
      rig.style.setProperty('--rx',(-rx*3) + 'deg');
      rig.style.setProperty('--ry',(ry*4) + 'deg');
      rig.style.setProperty('--x', (ry*6 - 2) + 'px');
      rig.style.setProperty('--y', (rx*6) + 'px');
    });
  },{passive:true});
  document.addEventListener('pointerdown',() => pointer.classList.add('press'));
  document.addEventListener('pointerup',() => pointer.classList.remove('press'));

  // Native disclosure elements also work when JavaScript is unavailable.
  const projects = $$('.archive details');
  const shelf = $('.shelf');
  const discs = projects.map(project => {
    const image = $('img',project).cloneNode();
    image.draggable = false;
    return shelf.appendChild(image);
  });
  let visible = -1;
  function preview(index) {
    if (visible === index) return;
    discs[visible]?.classList.remove('current');
    discs[index].classList.add('current');
    visible = index;
    shelf.setAttribute('aria-label','Abrir ' + $('strong',projects[index]).textContent);
  }
  preview(0);
  shelf.hidden = false;
  shelf.addEventListener('click', () => $('summary',projects[visible]).click());
  let index = 0;
  function loadProject(next) {
    index = (next + projects.length) % projects.length;
    const item = projects[index];
    const artwork = discs[index].cloneNode();
    artwork.loading = 'eager';
    $('.record').replaceChildren(artwork);
    $('.info .date').textContent = $('small',item).textContent;
    $('#disc-title').textContent = $('strong',item).textContent;
    $('.description').replaceChildren($('.story',item).cloneNode(true));
    $('.browse span').textContent = 'Projeto ' + (index+1) + ' de ' + projects.length;
    dialog.scrollTop = 0;
    preview(index);
    if (canMove()) {
      artwork.animate([{transform:'translateX(-35%) rotate(-24deg)',opacity:0},{transform:'rotate(-8deg)',opacity:1}],{duration:520,easing:ease});
      $('.info').animate([{opacity:.1,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:390,easing:ease});
    }
    play([330,494+index*65]);
  }
  projects.forEach((item, i) => {
    const trigger = $('summary',item);
    trigger.addEventListener('pointerenter', () => preview(i));
    trigger.addEventListener('focus', () => preview(i));
    if (dialog.showModal) {
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.addEventListener('click', e => {
        e.preventDefault();
        dialog.showModal();
        loadProject(i);
        rest();
      });
    }
  });
  $('.next').addEventListener('click', () => loadProject(index + 1));
  $('.prev').addEventListener('click', () => loadProject(index - 1));
  $('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') loadProject(index + 1);
    if (e.key === 'ArrowLeft') loadProject(index - 1);
  });
  dialog.addEventListener('close', () => play([392,294]));
  $('.settings').hidden = false;
  root.classList.add('ready');
  scrollState();
})();
