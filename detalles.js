/* Apariciones al bajar, círculo del calendario y calendario del iPhone.
   Todo es decorativo: si algo falta o el invitado pidió menos movimiento, el contenido se ve completo. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Círculo a mano sobre el 11 ---- */
  document.querySelector('.calendar .d.m')?.insertAdjacentHTML('beforeend',
    '<svg class="circulo" viewBox="0 0 58 52" aria-hidden="true"><path pathLength="1" d="M41 7.5C30 1.6 11.500 4.800 6 17.500 .8 30 9.500 45.500 27 47.600 44 49.500 55 39 53.500 25 52 11.500 38 3.800 22 6.200"/></svg>');

  /* ---- iPhone y iPad: archivo para su propio calendario ---- */
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ics = document.getElementById('calApple');
  if (ics && apple) ics.hidden = false;

  /* ---- Apariciones ---- */
  function start() {
    document.body.classList.add('viva');
    if (reduce || !('IntersectionObserver' in window)) return;
    seen.takeRecords();
    pieces.forEach(el => seen.observe(el));
  }

  let seen, pieces = [];
  if (!reduce && 'IntersectionObserver' in window) {
    // Títulos: cada palabra en su propia pieza, sin cambiar el texto ni los saltos de línea.
    document.querySelectorAll('main > section:not(.hero) h2').forEach(h => {
      let n = 0;
      const split = node => {
        for (const child of [...node.childNodes]) {
          if (child.nodeType === 3) {
            const parts = child.textContent.split(/(\s+)/).filter(Boolean).map(t => {
              if (!t.trim()) return document.createTextNode(' ');
              const w = document.createElement('span');
              w.className = 'w'; w.textContent = t; w.style.setProperty('--n', n++);
              return w;
            });
            child.replaceWith(...parts);
          } else split(child);
        }
      };
      split(h);
      h.classList.add('titulo-fx');
      pieces.push(h);
    });
    const add = (selector, name) => document.querySelectorAll(selector).forEach(el => { el.classList.add(name); pieces.push(el); });
    add('.story-photos figure, .venue-photo, .moments-stage', 'foto-fx');
    add([
      'main > section:not(.hero) > .kicker', 'main > section:not(.hero) > .prose',
      '.story-divider', '.record', '.date-copy > :not(h2)', '.calendar', '.itinerary .wrap > .kicker', '.stop',
      '.venue-content', '.dress-heading > .kicker', '.dress-tabs', '.outfit-panels', '.dress-palette',
      '.rsvp-copy > p', '.rsvp .letter', '.gifts > .btn', '.song-form', '.closing .wrap > *'
    ].join(','), 'fx');

    seen = new IntersectionObserver(entries => {
      let n = 0;
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.style.transitionDelay = (n++ * 80) + 'ms';
        target.classList.add('fx-in');
        seen.unobserve(target);
        // Al terminar se limpia todo, para no dejar capas ni retrasos en otras transiciones.
        setTimeout(() => { target.style.transitionDelay = ''; }, 1600);
      }
    }, { rootMargin: '0px 0px -7% 0px', threshold: .06 });
  }

  // Mientras el sobre está cerrado no se gasta ninguna aparición.
  if (document.body.classList.contains('locked')) document.addEventListener('invitacion:abierta', start, { once: true });
  else start();
})();
