/* Pétalos que caen: salen del sobre al abrirse y al confirmar la asistencia.
   Se dibujan en un solo lienzo y todo se detiene cuando el último sale de la pantalla. */
window.soltarPetalos = (() => {
  const CELL = 160, KINDS = 6;
  const atlas = new Image();
  atlas.decoding = 'async';
  atlas.src = 'img/petalos.webp';

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  let canvas, ctx, W, H, dpr, last = 0, frame = 0;
  let petals = [];

  function fit() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  function loop(now) {
    if (now - last < 14) { frame = requestAnimationFrame(loop); return; }   // en pantallas de 120 Hz basta con la mitad
    // En un celular lento cada cuadro avanza varios pasos: los pétalos caen a la misma velocidad en todos.
    const real = Math.min(Math.max(0, (now - last) / 1000), .5);
    const steps = Math.max(1, Math.ceil(real / .034)), dt = real / steps;
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    petals = petals.filter(p => p.age < 9 && p.y < H + 60 && p.x > -90 && p.x < W + 90);
    for (const p of petals) {
      p.wait -= real;
      if (p.wait > 0) continue;
      for (let i = 0; i < steps; i++) {
        p.age += dt;
        // El impulso inicial se frena con el aire; después el pétalo se mece y cae a su velocidad límite.
        const drag = Math.exp(-2.4 * dt), sway = Math.sin(p.age * p.pace + p.phase);
        p.vx *= drag;
        p.vy = p.fall + (p.vy - p.fall) * drag;
        p.x += (p.vx + sway * p.drift) * dt;
        p.y += (p.vy + Math.abs(sway) * p.drift * .35) * dt;
        p.turn += (p.spin + sway * .7) * dt;
        p.flip += p.tumble * dt;
      }
      const face = Math.cos(p.flip), lean = .35 + .65 * Math.abs(face);
      const size = p.size * (.55 + .45 * Math.min(1, p.age * 3));
      ctx.globalAlpha = Math.min(1, p.age * 7, (9 - p.age) * 2) * p.alpha;
      ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
      ctx.rotate(p.turn);
      ctx.scale(face < 0 ? -1 : 1, lean);
      ctx.drawImage(atlas, p.kind * CELL, 0, CELL, CELL, -size / 2, -size / 2, size, size);
    }
    if (petals.length) { frame = requestAnimationFrame(loop); return; }
    canvas.remove();
    canvas = null; frame = 0;
    removeEventListener('resize', fit);
  }

  /* x, y: centro de salida · ancho, alto: zona de salida · fuerza: impulso inicial en px/s */
  return function soltarPetalos({ x, y, ancho = 120, alto = 200, cantidad = 24, fuerza = 260, espera = 0 }) {
    if (still.matches || !atlas.complete || !atlas.naturalWidth) return;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'petalos';
      canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d');
      if (!ctx) { canvas = null; return; }
      document.body.append(canvas);
      fit();
      addEventListener('resize', fit);
    }
    for (let i = 0; i < cantidad; i++) {
      const near = Math.random() < .16;            // unos pocos pasan cerca de la cámara
      const angle = rand(-Math.PI, 0);             // hacia arriba y a los lados
      const push = fuerza * rand(.35, 1);
      petals.push({
        x: x + rand(-.5, .5) * ancho, y: y + rand(-.5, .5) * alto,
        vx: Math.cos(angle) * push, vy: Math.sin(angle) * push,
        fall: near ? rand(120, 160) : rand(52, 98), drift: rand(16, 44),
        pace: rand(1.3, 2.5), phase: rand(0, 6.3),
        turn: rand(0, 6.3), spin: rand(-.9, .9), flip: rand(0, 6.3), tumble: rand(1.2, 3) * (Math.random() < .5 ? -1 : 1),
        size: near ? rand(30, 38) : rand(13, 23), alpha: near ? .92 : 1,
        kind: Math.random() < .72 ? Math.floor(rand(0, 4)) : Math.floor(rand(4, KINDS)),
        wait: espera + rand(0, .55), age: 0
      });
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
  };
})();
