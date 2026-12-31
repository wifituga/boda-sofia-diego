/* Foto de portada, foto del lugar, rosa del itinerario y canción. Las apariciones al bajar están en detalles.js. */
(() => {
  /* ---- Fotos opcionales ---- */
  function loadPhoto(holder, src, alt, onMissing) {
    if (!holder) return;
    if (!src) { onMissing(); return; }
    const img = new Image();
    img.alt = alt;
    img.decoding = 'async';
    img.addEventListener('load', () => { holder.replaceChildren(img); holder.hidden = false; }, { once: true });
    img.addEventListener('error', onMissing, { once: true });
    img.src = src;
  }

  const hero = document.getElementById('heroPhoto');
  loadPhoto(hero, CONFIG.fotoPortada, 'Sofía y Diego', () => {
    hero.innerHTML = '<div class="photo-slot"><span>Su foto</span></div>';
  });

  const venue = document.getElementById('venuePhoto');
  loadPhoto(venue, CONFIG.fotoLugar, 'El Fundo Pozo Santo, en Pachacámac', () => {
    venue.innerHTML = '<div class="photo-slot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 19l6-8 4 5 3-4 5 7Z"/><circle cx="16" cy="7" r="2"/></svg><span>Foto del fundo pendiente</span></div>';
  });

  /* ---- Itinerario: la rosa recorre la línea al bajar, con movimiento suavizado ---- */
  const route = document.getElementById('route');
  const rose = document.getElementById('routeRose');
  const fill = document.getElementById('routeFill');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (route && rose) {
    const bloom = rose.firstElementChild;
    const stops = [...route.querySelectorAll('.stop')];
    let geo = null;        // posiciones medidas una sola vez (y al cambiar el tamaño)
    let current = null;    // posición actual de la rosa
    let running = false;
    function measure() {
      // offsetTop no cuenta las animaciones de entrada: la línea nace justo en el primer punto.
      const inside = el => { let y = 0; for (let n = el; n && n !== route; n = n.offsetParent) y += n.offsetTop; return y; };
      const top = route.getBoundingClientRect().top + scrollY;
      const centers = stops.map(s => { const d = s.querySelector('.stop-dot'); return inside(d) + d.offsetHeight / 2; });
      geo = { top, start: centers[0], end: centers[centers.length - 1], centers };
      fill.style.top = geo.start + 'px';
      fill.style.height = (geo.end - geo.start) + 'px';
    }
    function target() {
      const y = innerHeight * 0.55 + scrollY - geo.top;
      return Math.max(geo.start, Math.min(geo.end, y));
    }
    function draw(y) {
      const span = geo.end - geo.start || 1;
      rose.style.transform = `translate3d(-50%, ${y}px, 0) translateY(-50%)`;
      bloom.style.transform = `rotate(${(y - geo.start) * 0.3}deg)`;   // gira la flor, no su sombra
      fill.style.transform = `scaleY(${(y - geo.start) / span})`;
      geo.centers.forEach((c, k) => stops[k].classList.toggle('reached', c <= y + 2));
    }
    function frame() {
      const t = target();
      current += (t - current) * (reduce ? 1 : 0.14);   // se acerca poco a poco: movimiento fluido
      if (Math.abs(t - current) < 0.3) current = t;
      draw(current);
      running = current !== t;
      if (running) requestAnimationFrame(frame);
    }
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => { measure(); kick(); });
    addEventListener('load', () => { measure(); kick(); });
    // La página cambia de alto al agregar acompañantes, cargar fotos o letras: se vuelve a medir.
    if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); kick(); }).observe(document.querySelector('main'));
    measure();
    current = target();
    draw(current);
    route.classList.add('is-live');
  }

  /* ---- Canción de los novios: disco en la página + botón flotante mientras suena ---- */
  const toggle = document.getElementById('musicToggle');
  const audio = document.getElementById('musicAudio');
  const label = document.getElementById('musicLabel');
  const record = document.getElementById('record');
  const recordAction = document.getElementById('recordAction');
  const song = CONFIG.cancion;
  let ready = Boolean(song && song.src);
  let wanted = false, discVisible = false;   // si el invitado quiere música, y si el disco está en pantalla
  if (ready) audio.src = song.src;
  if (song && song.titulo) record.querySelector('.record-kicker').textContent = song.titulo;

  function sync() {
    const on = !audio.paused;
    record.setAttribute('aria-pressed', String(on));
    record.classList.toggle('playing', on);
    toggle.setAttribute('aria-pressed', String(on));
    toggle.classList.toggle('playing', on);
    recordAction.textContent = on ? 'Toca para pausar' : 'Toca para escucharla';
    label.textContent = on ? 'Pausar la canción' : 'Escuchar nuestra canción';
    if (on) wanted = true;
    float();
  }
  // El botón flotante aparece solo cuando el disco ya no se ve, para no taparlo.
  function float() { toggle.hidden = !ready || discVisible || !(wanted || audio.currentTime > 0); }
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { discVisible = e.isIntersecting; float(); }).observe(record);
  async function playPause() {
    if (!ready) {
      recordAction.textContent = 'Muy pronto podrás escucharla aquí';
      record.classList.add('spin-once');
      setTimeout(() => record.classList.remove('spin-once'), 1200);
      return;
    }
    if (audio.paused) {
      try { await audio.play(); } catch { ready = false; recordAction.textContent = 'Muy pronto podrás escucharla aquí'; }
    } else {
      wanted = false;
      audio.pause();
    }
  }
  record.addEventListener('click', playPause);
  toggle.addEventListener('click', playPause);
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', () => {
    // Al repetir, Safari puede dejar la canción en pausa justo al volver al inicio.
    if (wanted && (audio.ended || audio.currentTime < .3)) audio.play().catch(() => { wanted = false; sync(); });
    else { wanted = false; sync(); }
  });
  audio.addEventListener('error', () => { ready = false; toggle.hidden = true; });
})();
