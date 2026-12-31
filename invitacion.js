/* La primera foto aparece en Nuestra historia. Las siguientes forman la galería. */
const FOTOS = [
  { src: "img/fotos/historia.webp?v=2", alt: "Sofia y Diego abrazados entre las olas" },
];

/* ===== Fotos ===== */
if (FOTOS.length) {
  const photos = document.getElementById('galeria');
  const portrait = document.getElementById('storyPortrait');
  const gallery = document.getElementById('gal');

  for (const photo of FOTOS) {
    if (!photo.src) continue;
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.alt = photo.alt || '';
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      figure.remove();
      if (!portrait.firstElementChild && gallery.firstElementChild) {
        portrait.append(gallery.firstElementChild);
      }
      photos.hidden = !portrait.firstElementChild;
    });
    image.src = photo.src;
    figure.append(image);
    if (photo.texto) {
      const caption = document.createElement('figcaption');
      caption.textContent = photo.texto;
      figure.append(caption);
    }
    (portrait.firstElementChild ? gallery : portrait).append(figure);
  }
  photos.hidden = !portrait.firstElementChild;
}

/* ===== Calendario ===== */
(function(){
  const g=document.getElementById('calG'), y=2027, m=5, mark=11;
  ['L','M','M','J','V','S','D'].forEach(d=>g.insertAdjacentHTML('beforeend',`<div class="w">${d}</div>`));
  const first=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate();
  for(let i=0;i<first;i++)g.insertAdjacentHTML('beforeend','<div></div>');
  for(let d=1;d<=days;d++)g.insertAdjacentHTML('beforeend',`<div class="d${d===mark?' m':''}">${d}</div>`);
})();

/* ===== Cuenta regresiva: solo cambia el dígito que cambió, y rueda si está a la vista ===== */
(() => {
  const box = document.querySelector('.countdown');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = !('IntersectionObserver' in window);
  if (!visible) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(box);

  function show(id, text) {
    const el = document.getElementById(id);
    if (el.dataset.valor === text) return;
    const before = el.dataset.valor;
    el.dataset.valor = text;
    if (!before || before.length !== text.length) {
      el.replaceChildren(...[...text].map(d => {
        const cell = document.createElement('span'), n = document.createElement('b');
        cell.className = 'digito'; n.textContent = d; cell.append(n);
        return cell;
      }));
      return;
    }
    [...text].forEach((d, i) => {
      if (d === before[i]) return;
      const cell = el.children[i], old = cell.lastElementChild;
      if (calm || !visible || document.hidden) { old.textContent = d; return; }
      const next = document.createElement('b');
      next.textContent = d;
      old.className = 'sale'; next.className = 'entra';
      cell.replaceChildren(old, next);
      setTimeout(() => { if (next.parentNode === cell) { next.className = ''; cell.replaceChildren(next); } }, 520);
    });
  }
  function tick() {
    const s = Math.max(0, Math.floor((CONFIG.fecha - new Date()) / 1000));
    const two = n => String(n).padStart(2, '0');
    show('cdD', String(Math.floor(s / 86400)));
    show('cdH', two(Math.floor(s / 3600) % 24));
    show('cdM', two(Math.floor(s / 60) % 60));
    show('cdS', two(s % 60));
  }
  tick();
  setInterval(tick, 1000);
})();

/* ===== Agendar (Google Calendar) ===== */
calBtn.href='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Boda de '+CONFIG.novios)
 +'&dates=20270611T183000Z/20270612T050000Z&details='+encodeURIComponent('¡Te esperamos para celebrar juntos!')+'&location='+encodeURIComponent(CONFIG.lugar);

/* El código de la invitación (?i=...) viaja a la página de regalos y vuelve. */
for (const link of document.querySelectorAll('a[href="regalos.html"]')) link.href = 'regalos.html' + location.search;
