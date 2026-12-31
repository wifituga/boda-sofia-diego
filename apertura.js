/* ===== Apertura de la carta =====
   El sobre tiene dos capas fijas: el fondo (detrás) y las tapas con el lacre (delante).
   Entre las dos queda la tarjeta REAL de la portada, no una copia: por eso, al terminar,
   está exactamente en su lugar y no hay ningún cambio que se note. */
(() => {
  const front = document.getElementById('envelope');
  const back = document.getElementById('envelopeBack');
  const page = document.querySelector('main');
  const sheet = page.querySelector('.hero .letter-sheet');
  if (front.hidden) return;                       // se entró con un enlace a una sección

  // Las medidas se escriben solo en las dos capas del sobre, no en todo el documento.
  const measure = (name, value) => { for (const layer of [front, back]) layer.style.setProperty(name, value); };
  const $ = selector => front.querySelector(selector);
  const mails = [$('.mail'), back.querySelector('.mail')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  const toTop = () => scrollTo({ top: 0, left: 0, behavior: 'instant' });
  let state = 'cerrado';
  let running = [];

  /* ---- Medidas: el sobre tiene la proporción de la tarjeta, con un margen alrededor ---- */
  const BORDER = .055;
  const at = (x, y, s) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  let scale = 1, home, cx, cy;
  function layout() {
    if (state !== 'cerrado') return;
    const w = sheet.offsetWidth, h = sheet.offsetHeight;
    const maxW = Math.min(innerWidth * .86, 980), maxH = innerHeight * .66;
    scale = Math.min(maxW / (w * (1 + BORDER)), maxH / (h + w * BORDER), 1);
    measure('--sobre-w', (w * scale * (1 + BORDER)).toFixed(1) + 'px');
    measure('--sobre-h', ((h + w * BORDER) * scale).toFixed(1) + 'px');
    // Si la tapa casi coincide con la proporción del sobre se ajusta exacta; si no, cubre y se recorta.
    const lidW = w * scale * (1 + BORDER), lidH = (h + w * BORDER) * scale, natural = lidW / .7595;
    const exact = Math.abs(natural / lidH - 1) < .12;
    measure('--tapa', exact ? `${lidW.toFixed(1)}px ${lidH.toFixed(1)}px` : `${Math.max(lidW, lidH * .7595).toFixed(1)}px auto`);
    // La tarjeta espera ya colocada y pintada detrás de las tapas: así el toque responde sin tirones.
    sheet.style.transform = 'none';
    home = sheet.getBoundingClientRect();
    const middle = back.clientHeight * parseFloat(getComputedStyle(mails[1]).getPropertyValue('--centro')) / 100;
    cx = back.clientWidth / 2 - (home.left + home.width / 2);
    cy = middle - (home.top + home.height / 2);
    sheet.style.transform = at(cx, cy, scale);
  }
  layout();
  addEventListener('resize', layout);
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(sheet);

  // En iPhone, arrastrar sobre el sobre movía la página de atrás.
  for (const layer of [front, back]) layer.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  /* ---- Llegada: el sobre aparece cuando la tapa y las letras ya cargaron ---- */
  const cover = new Image();
  cover.src = 'img/cubierta-hd.webp';
  const settle = ms => new Promise(done => setTimeout(done, ms));
  Promise.race([
    Promise.all([cover.decode?.().catch(() => {}), document.fonts?.ready]),
    settle(1800)
  ]).then(() => {
    layout();
    front.classList.add('listo');
    back.classList.add('listo');
    if (calm || state !== 'cerrado') return;
    // Las dos capas flotan con el mismo reloj, para moverse como una sola pieza.
    const now = document.timeline.currentTime;
    const move = (frames, options) => mails.map(mail => {
      const a = mail.animate(frames, options);
      a.startTime = now;
      return a;
    });
    move([
      { opacity: 0, transform: 'translate3d(0, 46px, 0) scale(.965)' },
      { opacity: 1, offset: .45 },
      { opacity: 1, transform: 'none' }
    ], { duration: 1500, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    move([
      { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
      { transform: 'translate3d(0, -4px, 0) rotate(.28deg)' },
      { transform: 'translate3d(0, -7px, 0) rotate(0deg)' },
      { transform: 'translate3d(0, -4px, 0) rotate(-.28deg)' },
      { transform: 'translate3d(0, 0, 0) rotate(0deg)' }
    ], { duration: 7600, delay: 1500, iterations: Infinity, easing: 'linear' });
  });

  /* ---- Curvas ---- */
  function bezier(x1, y1, x2, y2) {
    const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return x => {
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 22; i++) { at(x1, x2, t) < x ? lo = t : hi = t; t = (lo + hi) / 2; }
      return at(y1, y2, t);
    };
  }

  function finish() {
    if (state === 'abierto') return;
    state = 'abierto';
    front.hidden = back.hidden = true;
    page.inert = false;
    document.body.classList.remove('locked', 'abriendo');
    removeEventListener('resize', layout);
    toTop();
    sheet.style.transform = sheet.style.zIndex = '';
    running.forEach(a => a.cancel());
    document.getElementById('titulo').focus({ preventScroll: true });
    requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('invitacion:abierta')));
  }

  function open() {
    if (state === 'abriendo') {                    // otro toque: adelanta la apertura
      running.forEach(a => { a.playbackRate = 2.6; });
      return;
    }
    if (state !== 'cerrado') return;
    state = 'abriendo';
    if (scrollY) toTop();
    navigator.vibrate?.(12);

    const run = (el, frames, options) => {
      const a = el.animate(frames, { fill: 'both', ...options });
      running.push(a);
      return a;
    };

    if (calm) {
      if (!Element.prototype.animate) { finish(); return; }
      run(front, [{ opacity: 1 }, { opacity: 0 }], { duration: 320 });
      run(back, [{ opacity: 1 }, { opacity: 0 }], { duration: 320 }).finished.then(finish, finish);
      return;
    }

    // El sobre se asienta desde donde esté flotando.
    for (const mail of mails) {
      const from = getComputedStyle(mail).transform;
      mail.getAnimations?.().forEach(a => a.cancel());
      run(mail, [{ transform: from === 'none' ? 'translate3d(0, 0, 0)' : from }, { transform: 'translate3d(0, 0, 0)' }], { duration: 520, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    }

    const box = mails[1];
    const zoom = Math.max(1, Math.min(1.09, innerWidth * .94 / home.width, innerHeight * .97 / home.height));
    const zy = innerHeight / 2 - (home.top + home.height / 2);

    document.body.classList.add('abriendo');

    /* 1. El lacre se hunde y se suelta de la tapa derecha; queda pegado a la izquierda */
    const hint = $('.intro-hint'), seen = getComputedStyle(hint).opacity;
    hint.style.animation = 'none';
    run(hint, [{ opacity: seen }, { opacity: 0 }], { duration: 260 });
    run($('.intro-shade'), [{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 150 });
    run($('.mail-seal'), [
      { transform: 'translate(-50%, -50%) rotate(-3deg) scale(1)', easing: 'cubic-bezier(.3, 0, .4, 1)' },
      { transform: 'translate(-50%, -50%) rotate(-3deg) scale(.91)', offset: .34, easing: 'cubic-bezier(.2, .9, .3, 1)' },
      { transform: 'translate(-52%, -50.5%) rotate(-6deg) scale(1.035)', offset: .72 },
      { transform: 'translate(-51.5%, -50%) rotate(-5deg) scale(1)' }
    ], { duration: 640 });

    /* 2. Las tapas giran. Cada cuadro calcula el ángulo, la luz de la cara y el cambio de cara a forro
          cuando la tapa queda de canto: así no depende de backface-visibility, que en Safari fallaba. */
    const swing = bezier(.56, .02, .16, 1), STEPS = 44, LAST = 162;
    function door(side, delay, duration) {
      const el = $(`.door-${side}`), sign = side === 'left' ? -1 : 1;
      const turn = [], face = [], lining = [], dark = [], glow = [], cast = [];
      for (let i = 0; i <= STEPS; i++) {
        const offset = i / STEPS, angle = LAST * swing(offset), rad = angle * Math.PI / 180;
        turn.push({ offset, transform: `rotateY(${(sign * angle).toFixed(2)}deg)` });
        face.push({ offset, opacity: angle < 90 ? 1 : 0 });
        lining.push({ offset, opacity: angle < 90 ? 0 : 1 });
        dark.push({ offset, opacity: (.72 * Math.sin(Math.min(rad, Math.PI / 2)) ** 1.5).toFixed(3) });
        glow.push({ offset, opacity: (.34 * Math.sin(Math.max(rad, Math.PI / 2))).toFixed(3) });
        cast.push({ offset, opacity: (.62 * Math.max(0, 1 - angle / 128)).toFixed(3), transform: `scaleX(${Math.max(.12, Math.cos(rad * .62)).toFixed(3)})` });
      }
      const options = { duration, delay, easing: 'linear' };
      run(el, turn, options);
      run(el.querySelector('.door-face'), face, options);
      run(el.querySelector('.door-lining'), lining, options);
      run(el.querySelector('.door-face .door-shade'), dark, options);
      run(el.querySelector('.door-lining .door-shade'), glow, options);
      run($(`.mail-cast-${side}`), cast, options);
      const stuck = el.querySelector('.mail-seal');
      if (stuck) run(stuck, face, options);
    }
    door('left', 330, 1720);
    door('right', 430, 1680);

    /* 3. Pétalos: escapan cuando las tapas se separan */
    const { top, width, height } = box.getBoundingClientRect();
    window.soltarPetalos?.({
      x: back.clientWidth / 2, y: top + height / 2, ancho: width * .5, alto: height * .62,
      cantidad: innerWidth > 700 ? 38 : 26, fuerza: Math.min(420, innerWidth * .8), espera: .72
    });

    /* 4. La carta se eleva, se acerca y vuelve hasta su sitio */
    run(sheet, [
      { transform: at(cx, cy, scale), offset: 0 },
      { transform: at(cx, cy, scale), offset: .235, easing: 'cubic-bezier(.45, 0, .55, 1)' },
      { transform: at(cx, cy - 5, scale * 1.012), offset: .37, easing: 'cubic-bezier(.5, 0, .2, 1)' },
      { transform: at(cx, zy, zoom), offset: .625, easing: 'cubic-bezier(.4, 0, .6, 1)' },
      { transform: at(cx, zy - 1, zoom * 1.004), offset: .69, easing: 'cubic-bezier(.62, 0, .12, 1)' },
      { transform: at(0, 0, 1), offset: 1 }
    ], { duration: 4050 }).finished.then(finish, () => {});
    // Pasa delante de las tapas cuando ya están abiertas y todavía no las toca.
    run(sheet, [{ opacity: 1 }, { opacity: 1 }], { duration: 1560 }).finished.then(() => { sheet.style.zIndex = 8; }, () => {});

    /* 5. Las flores estaban plegadas dentro del sobre y se despliegan al salir */
    const unfold = { duration: 1500, easing: 'cubic-bezier(.22, 1.12, .36, 1)' };
    run(sheet.querySelector('.flor-cascada img'), [{ transform: 'translate3d(-20%, 10%, 0) rotate(16deg) scale(.62)' }, { transform: 'none' }], { ...unfold, delay: 1050 });
    run(sheet.querySelector('.flor-cala'), [{ transform: 'translate3d(9%, -5%, 0) rotate(-14deg) scale(.66)' }, { transform: 'none' }], { ...unfold, delay: 1160 });

    /* 6. El sobre baja y se va; la mesa se disuelve en la página */
    for (const mail of mails) run(mail, [
      { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      { transform: 'translate3d(0, 34px, 0) scale(.965)', opacity: 0 }
    ], { duration: 820, delay: 1760, easing: 'cubic-bezier(.5, 0, .6, 1)', fill: 'forwards' });
    run(back.querySelector('.intro-table'), [{ opacity: 1 }, { opacity: 0 }], { duration: 1150, delay: 2350, easing: 'ease-in-out' });
  }

  front.addEventListener('click', open);          // incluye el teclado: el lacre es un botón
})();
