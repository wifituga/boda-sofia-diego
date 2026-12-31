/* ===== Apertura de la carta =====
   El sobre tiene dos capas fijas: el fondo (detrás) y las tapas con el lacre (delante).
   Entre las dos queda la tarjeta REAL de la portada, no una copia: por eso, al terminar,
   está exactamente en su lugar y no hay ningún cambio que se note.

   La escena dura unos 6 segundos (otro toque la adelanta):
   lacre y noche · línea de luz · tapas, rayos y oro · ramo · la carta avanza · amanece y cae en su sitio.
   Sobre la carta nunca pasa ningún brillo: la luz va siempre detrás. */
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
  const modest = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;   // menos piezas, misma escena
  const toTop = () => scrollTo({ top: 0, left: 0, behavior: 'instant' });
  let state = 'cerrado';
  let running = [], rush = 1;

  /* ---- El ramo: archivo, ángulo de salida, tamaño y distancia (en anchos de sobre), dirección propia del dibujo, espejo ----
     Van de atrás hacia delante. El tallo queda escondido detrás del sobre. */
  const OLIVO = ['olivo-de-la-carta.webp', -8], CALA = ['cala-prensada.webp', -45], CASCADA = ['cascada-orquideas-460.webp', 122], ORQUIDEA = ['orquidea-suelta.webp', null], ROSA = ['rosa-itinerario.webp', null];
  const RAMO = [
    [OLIVO, -128, .62, .2], [OLIVO, -58, .62, .2, 1], [OLIVO, 122, .6, .2, 1], [OLIVO, 60, .6, .2], [OLIVO, -92, .5, .26], [OLIVO, 90, .5, .24, 1],
    [CASCADA, 74, .4, .26], [CASCADA, 108, .4, .26, 1],
    [CALA, -112, .52, .3, 1], [CALA, -68, .52, .3], [CALA, -36, .44, .3], [CALA, -144, .44, .3, 1], [CALA, 42, .42, .28], [CALA, 138, .42, .28, 1],
    [ROSA, -122, .25, .16], [ROSA, -57, .27, .14], [ROSA, 62, .24, .18], [ROSA, 121, .27, .16],
    [ORQUIDEA, -90, .42, .16], [ORQUIDEA, 90, .36, .2], [ORQUIDEA, -48, .27, .3], [ORQUIDEA, -133, .3, .28], [ORQUIDEA, 131, .27, .34], [ORQUIDEA, 50, .29, .3]
  ];
  const ALIVIO = [2, 3, 10, 11, 12, 13, 20, 21];      // las que se omiten en equipos modestos
  const bouquet = document.getElementById('ramo');
  const flowers = [];
  let gold = null, near = [];
  function plant() {
    if (calm || flowers.length) return;
    for (const [[file, axis], angle, size, reach, flip] of modest ? RAMO.filter((_, i) => !ALIVIO.includes(i)) : RAMO) {
      const img = new Image();
      img.className = 'ramo-flor';
      img.src = 'img/' + file; img.alt = ''; img.decoding = 'async';
      img.decode?.().catch(() => {});
      bouquet.append(img);
      flowers.push({ img, axis, angle, size, reach, flip });
    }
    near = [[-1, 1], [1, -1], [1, 1]].map(([sx, sy], i) => {
      const img = new Image();
      img.src = 'img/cerca.webp'; img.alt = ''; img.className = 'cerca';
      img.style.cssText = `${sx < 0 ? 'left' : 'right'}:${['-27', '-33', '-30'][i]}vmin;${sy < 0 ? 'top' : 'bottom'}:${['-15', '-19', '-24'][i]}vmin`;
      document.body.append(img);
      return { img, sx, sy };
    });
    gold = window.polvoDeOro?.(back) || null;
    if (gold) back.insertBefore(back.lastChild, bouquet);          // el oro queda detrás de las flores
  }
  function arrange(w, h) {
    for (const f of flowers) {
      const a = f.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), side = f.size * Math.min(w, 520);
      const edge = Math.min(w / 2 / Math.max(Math.abs(c), 1e-3), h / 2 / Math.max(Math.abs(s), 1e-3));
      f.dx = c; f.dy = s; f.edge = edge;
      f.x = c * (edge + f.reach * side); f.y = s * (edge + f.reach * side);
      const own = f.flip ? 180 - f.axis : f.axis;
      f.turn = f.axis === null ? (s < 0 ? 1 : -1) * c * 26 : ((f.angle - own + 540) % 360) - 180;
      f.img.style.width = side.toFixed(1) + 'px';
      f.img.style.margin = `${(-side * (f.img.naturalHeight / f.img.naturalWidth || 1) / 2).toFixed(1)}px 0 0 ${(-side / 2).toFixed(1)}px`;
    }
  }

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
  if (!calm) for (const name of ['forro', 'rayos', 'resplandor']) new Image().src = `img/${name}.webp`;
  const settle = ms => new Promise(done => setTimeout(done, ms));
  Promise.race([
    Promise.all([cover.decode?.().catch(() => {}), document.fonts?.ready]),
    settle(1800)
  ]).then(() => {
    layout();
    front.classList.add('listo');
    back.classList.add('listo');
    if (calm || state !== 'cerrado') return;
    plant();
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
    gold?.quitar();
    bouquet.textContent = '';
    near.forEach(n => n.img.remove());
    document.getElementById('titulo').focus({ preventScroll: true });
    requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('invitacion:abierta')));
  }

  function open() {
    if (state === 'abriendo') {                    // otro toque: adelanta la apertura
      rush = 2.6;
      running.forEach(a => { a.playbackRate = rush; });
      return;
    }
    if (state !== 'cerrado') return;
    state = 'abriendo';
    if (scrollY) toTop();
    navigator.vibrate?.(12);

    const began = document.timeline?.currentTime ?? null;
    const run = (el, frames, options) => {
      const a = el.animate(frames, { fill: 'both', ...options });
      if (began !== null) a.startTime = began;
      if (rush > 1) a.playbackRate = rush;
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

    const box = mails[1].getBoundingClientRect();
    const zoom = Math.max(1, Math.min(1.09, innerWidth * .94 / home.width, innerHeight * .97 / home.height));
    const zy = innerHeight / 2 - (home.top + home.height / 2);
    const midX = back.clientWidth / 2, midY = box.top + box.height / 2;

    document.body.classList.add('abriendo');

    /* 1. Cae la noche; el lacre se hunde y suelta ondas y chispas de oro */
    const hint = $('.intro-hint'), seen = getComputedStyle(hint).opacity;
    hint.style.animation = 'none';
    run(hint, [{ opacity: seen }, { opacity: 0 }], { duration: 260 });
    run($('.intro-shade'), [{ opacity: 1 }, { opacity: 0 }], { duration: 700 });
    run(back.querySelector('.intro-noche'), [
      { opacity: 0, easing: 'cubic-bezier(.3, 0, .2, 1)' }, { opacity: 1, offset: .13 }, { opacity: 1, offset: .985 }, { opacity: 0 }
    ], { duration: 5100, delay: 40 });
    run($('.mail-seal'), [
      { transform: 'translate(-50%, -50%) rotate(-3deg) scale(1)', easing: 'cubic-bezier(.3, 0, .4, 1)' },
      { transform: 'translate(-50%, -50%) rotate(-3deg) scale(.88)', offset: .3, easing: 'cubic-bezier(.2, .9, .3, 1)' },
      { transform: 'translate(-50%, -50%) rotate(-3deg) scale(1.07)', offset: .62, easing: 'cubic-bezier(.4, 0, .4, 1)' },
      { transform: 'translate(-51%, -50%) rotate(-5deg) scale(1)' }
    ], { duration: 860 });
    front.querySelectorAll('.mail-onda').forEach((ring, i) => run(ring, [
      { transform: 'translate(-50%, -50%) scale(.8)', opacity: 0 },
      { opacity: i ? .6 : .95, offset: .14 },
      { transform: `translate(-50%, -50%) scale(${i ? 4.6 : 3.3})`, opacity: 0 }
    ], { duration: 1250 + i * 200, delay: 270 + i * 170, easing: 'cubic-bezier(.12, .7, .3, 1)' }));
    requestAnimationFrame(() => setTimeout(scene, 0));
    setTimeout(finish, 9000);                      // pase lo que pase, nadie se queda en el sobre

    // Lo demás empieza más tarde: se prepara cuando el toque ya respondió en pantalla, con el mismo reloj.
    function scene() {
      if (state !== 'abriendo') return;
      plant();
      arrange(box.width, box.height);
      const sparks = window.polvoDeOro?.(front);
      sparks?.estallar({ x: midX, y: midY, ancho: box.width * .2, alto: box.width * .2, cantidad: 46, fuerza: Math.min(620, box.width * 1.5), espera: .2, chispas: true });
      setTimeout(() => sparks?.quitar(), 1700);

      /* 2. La luz recorre la unión de las tapas */
      run($('.mail-rendija'), [
        { transform: 'scale(.35, 0)', opacity: 0, easing: 'cubic-bezier(.3, 0, .1, 1)' },
        { transform: 'scale(.6, 1)', opacity: 1, offset: .62, easing: 'ease-in' },
        { transform: 'scale(2.4, 1.04)', opacity: 0 }
      ], { duration: 940, delay: 430 });

      /* 3. Las tapas giran. Cada cuadro calcula el ángulo, la luz de la cara y el cambio de cara a forro
            cuando la tapa queda de canto: así no depende de backface-visibility, que en Safari fallaba. */
      const swing = bezier(.6, .01, .14, 1), STEPS = 40, LAST = 162;
      function door(side, delay, duration) {
        const el = $(`.door-${side}`), sign = side === 'left' ? -1 : 1;
        const turn = [], face = [], lining = [], dark = [], glow = [], cast = [];
        for (let i = 0; i <= STEPS; i++) {
          const offset = i / STEPS, angle = LAST * swing(offset), rad = angle * Math.PI / 180;
          turn.push({ offset, transform: `rotateY(${(sign * angle).toFixed(2)}deg)` });
          face.push({ offset, opacity: angle < 90 ? 1 : 0 });
          lining.push({ offset, opacity: angle < 90 ? 0 : 1 });
          dark.push({ offset, opacity: (.72 * Math.sin(Math.min(rad, Math.PI / 2)) ** 1.5).toFixed(3) });
          glow.push({ offset, opacity: (.4 * Math.sin(Math.max(rad, Math.PI / 2))).toFixed(3) });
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
      door('left', 960, 1860);
      door('right', 1030, 1820);

      /* 4. Detrás del sobre estalla la luz, con rayos que giran despacio */
      const reach = Math.hypot(innerWidth, innerHeight) / 360;
      run(back.querySelector('.resplandor'), [
        { transform: `scale(${(reach * .5).toFixed(3)})`, opacity: 0 },
        { transform: `scale(${(reach * 1.25).toFixed(3)})`, opacity: 1, offset: .3 },
        { transform: `scale(${(reach * 1.15).toFixed(3)})`, opacity: .8, offset: .72 },
        { transform: `scale(${(reach * 1.7).toFixed(3)})`, opacity: 0 }
      ], { duration: 4000, delay: 1000, easing: 'ease-in-out' });
      run(back.querySelector('.rayos'), [
        { transform: `rotate(-14deg) scale(${(reach * .45).toFixed(3)})`, opacity: 0, easing: 'cubic-bezier(.15, .7, .3, 1)' },
        { transform: `rotate(4deg) scale(${(reach * 1.32).toFixed(3)})`, opacity: 1, offset: .34, easing: 'linear' },
        { transform: `rotate(15deg) scale(${(reach * 1.4).toFixed(3)})`, opacity: .85, offset: .72, easing: 'ease-in' },
        { transform: `rotate(24deg) scale(${(reach * 1.75).toFixed(3)})`, opacity: 0 }
      ], { duration: 4100, delay: 1080 });
      // Amanece: la claridad crece desde detrás de la carta y se lleva la noche
      run(back.querySelector('.amanecer'), [
        { transform: 'scale(.2)', opacity: 0, offset: 0, easing: 'cubic-bezier(.5, 0, .5, 1)' },
        { transform: `scale(${(reach * .75).toFixed(3)})`, opacity: 1, offset: .24, easing: 'cubic-bezier(.4, 0, .3, 1)' },
        { transform: `scale(${(reach * 2.05).toFixed(3)})`, opacity: 1, offset: .56 },
        { transform: `scale(${(reach * 2.05).toFixed(3)})`, opacity: 0, offset: 1 }
      ], { duration: 1800, delay: 4180 });
      const many = innerWidth > 700 ? 1.5 : modest ? .6 : 1;
      if (gold) run(back.querySelector('.oro'), [{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 4250 });
      gold?.flotar(Math.round(28 * many));
      gold?.estallar({ x: midX, y: midY, ancho: box.width * .8, alto: box.height * .8, cantidad: Math.round(104 * many), fuerza: Math.min(720, innerHeight * .82), espera: 1.3 });
      window.soltarPetalos?.({
        x: midX, y: midY, ancho: box.width * .5, alto: box.height * .62,
        cantidad: Math.round(28 * many), fuerza: Math.min(460, innerWidth * .95), espera: 1.42
      });

      /* 5. El ramo florece desde detrás del sobre, se abre con la carta y sale volando al amanecer */
      const order = [...flowers].sort((p, q) => Math.abs(p.dx) - Math.abs(q.dx));
      order.forEach((f, i) => {
        const mirror = f.flip ? ' scaleX(-1)' : '', start = 1420 + i * 34, out = 4330 + (i % 6) * 45, span = 5560 - start;
        const lean = f.angle > -90 && f.angle < 90 ? 1 : -1;
        const pose = (far, turn, size) => `translate3d(${(f.x * far).toFixed(1)}px, ${(f.y * far).toFixed(1)}px, 0) rotate(${(f.turn + lean * turn).toFixed(1)}deg) scale(${size})${mirror}`;
        run(f.img, [
          { transform: pose(.5, -58, .08), opacity: 0, offset: 0, easing: 'cubic-bezier(.2, 1.14, .34, 1)' },
          { opacity: 1, offset: .06 },
          { transform: pose(1, 0, 1), opacity: 1, offset: .35, easing: 'cubic-bezier(.4, 0, .5, 1)' },
          { transform: pose(1.07, 5, 1.06), opacity: 1, offset: (out - start) / span, easing: 'cubic-bezier(.55, 0, .75, .4)' },
          { opacity: 1, offset: .95 },
          { transform: pose(3, 46, 1.6), opacity: 0, offset: 1 }
        ], { duration: span, delay: start });
      });
      near.forEach(({ img, sx, sy }, i) => run(img, [
        { transform: `translate3d(${sx * 60}%, ${sy * 50}%, 0) rotate(${sx * 30}deg) scale(1.1)`, opacity: 0, easing: 'cubic-bezier(.2, .7, .3, 1)' },
        { transform: `translate3d(0, 0, 0) rotate(${sx * 8}deg) scale(1.25)`, opacity: .95, offset: .42, easing: 'linear' },
        { transform: `translate3d(${-sx * 5}%, ${-sy * 4}%, 0) rotate(${-sx * 2}deg) scale(1.32)`, opacity: .95, offset: .64, easing: 'ease-in' },
        { transform: `translate3d(${sx * 90}%, ${sy * 60}%, 0) rotate(${-sx * 34}deg) scale(1.9)`, opacity: 0 }
      ], { duration: 2900, delay: 2380 + i * 110 }));

      /* 6. La carta se eleva, avanza hacia la cámara, se queda un instante y cae en su sitio */
      const TOTAL = 6150, t = ms => ms / TOTAL;
      run(sheet, [
        { transform: at(cx, cy, scale), offset: 0 },
        { transform: at(cx, cy, scale), offset: t(2150), easing: 'cubic-bezier(.4, 0, .5, 1)' },
        { transform: at(cx, cy - 6, scale * 1.015), offset: t(2700), easing: 'cubic-bezier(.5, 0, .16, 1)' },
        { transform: at(cx, zy, zoom), offset: t(3850), easing: 'linear' },
        { transform: at(cx, zy - 2, zoom * 1.008), offset: t(4420), easing: 'cubic-bezier(.62, 0, .1, 1)' },
        { transform: at(0, 0, 1), offset: 1 }
      ], { duration: TOTAL }).finished.then(finish, () => {});
      // Pasa delante de las tapas cuando ya están abiertas y todavía no las toca.
      run(sheet, [{ opacity: 1 }, { opacity: 1 }], { duration: 2280 }).finished.then(() => { sheet.style.zIndex = 8; }, () => {});

      /* 7. Las flores de la carta estaban plegadas dentro del sobre y se despliegan al salir */
      const unfold = { duration: 1700, easing: 'cubic-bezier(.22, 1.12, .36, 1)' };
      run(sheet.querySelector('.flor-cascada img'), [{ transform: 'translate3d(-20%, 10%, 0) rotate(16deg) scale(.62)' }, { transform: 'none' }], { ...unfold, delay: 2350 });
      run(sheet.querySelector('.flor-cala'), [{ transform: 'translate3d(9%, -5%, 0) rotate(-14deg) scale(.66)' }, { transform: 'none' }], { ...unfold, delay: 2480 });

      /* 8. El sobre se queda atrás; amanece, y una última lluvia de pétalos acompaña la caída de la carta */
      for (const mail of mails) run(mail, [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(0, 30px, 0) scale(.9)', opacity: 0 }
      ], { duration: 950, delay: 2950, easing: 'cubic-bezier(.5, 0, .6, 1)', fill: 'forwards' });
      run(back.querySelector('.intro-table'), [{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 5050, easing: 'ease-in-out' });
      window.soltarPetalos?.({ x: midX, y: -34, ancho: innerWidth, alto: 30, cantidad: Math.round(14 * many), fuerza: 40, espera: 4.2 });
    }
  }

  front.addEventListener('click', open);          // incluye el teclado: el lacre es un botón
})();
