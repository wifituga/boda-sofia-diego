/* Polvo de oro de la apertura: motas de luz, hojuelas que destellan al girar y chispas.
   Cada llamada crea un lienzo dentro de `capa` y devuelve sus controles. */
window.polvoDeOro = capa => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  canvas.className = 'oro';
  canvas.setAttribute('aria-hidden', 'true');
  capa.append(canvas);

  const rand = (a, b) => a + Math.random() * (b - a);
  let W, H, dpr, last = 0, frame = 0, bits = [], floating = 0;

  // La mota se dibuja una vez y después solo se copia: es lo que la hace barata en el celular.
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const d = dot.getContext('2d'), g = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  [[0, 'rgba(255,250,228,1)'], [.12, 'rgba(255,229,164,.95)'], [.34, 'rgba(244,190,96,.34)'], [1, 'rgba(232,164,66,0)']].forEach(s => g.addColorStop(...s));
  d.fillStyle = g;
  d.fillRect(0, 0, 64, 64);

  function fit() {
    dpr = Math.min(devicePixelRatio || 1, 1.25);     // son luces difusas: más resolución no se nota y sí cuesta
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  fit();
  addEventListener('resize', fit);

  function mote(first) {
    return { kind: 0, x: rand(0, W), y: first ? rand(0, H) : H + 12, vx: 0, vy: 0, rise: rand(9, 30), size: rand(4, 12), life: Infinity, age: first ? rand(1, 4) : 0, phase: rand(0, 6.3), pace: rand(.7, 2.1), drag: 1, fall: 0 };
  }

  function loop(now) {
    if (now - last < 14) { frame = requestAnimationFrame(loop); return; }   // en pantallas de 120 Hz basta con la mitad
    const real = Math.min(Math.max(0, (now - last) / 1000), .4);
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let motes = 0, flakes = false;
    bits = bits.filter(b => b.age < b.life && b.y > -30 && b.y < H + 40);
    for (const b of bits) {
      if (b.wait > 0) { b.wait -= real; continue; }
      b.age += real;
      const k = Math.exp(-b.drag * real), twinkle = .55 + .45 * Math.sin(b.age * b.pace * 2.4 + b.phase);
      b.vx *= k; b.vy *= k;
      b.x += (b.vx + Math.sin(b.age * b.pace + b.phase) * 9) * real;
      b.y += (b.vy + b.fall * Math.min(1, b.age) - b.rise) * real;
      if (b.life === Infinity) motes++;
      b.alpha = Math.min(1, b.age * 5) * (b.life === Infinity ? 1 : Math.min(1, (b.life - b.age) / (b.life * .45)));
      if (b.kind === 1) { flakes = true; continue; }
      const s = b.size * (b.kind === 2 ? 1 : .8 + .3 * twinkle);
      ctx.globalAlpha = b.alpha * (b.kind === 2 ? 1 : .25 + .75 * twinkle);
      ctx.drawImage(dot, b.x - s, b.y - s, s * 2, s * 2);
    }
    // Hojuelas: trocitos irregulares de lámina que brillan cuando quedan de frente. Dos trazos para todas.
    if (flakes) for (const lit of [false, true]) {
      ctx.globalAlpha = lit ? .95 : .7;
      ctx.fillStyle = lit ? '#ffe6a6' : '#c98f38';
      ctx.beginPath();
      for (const b of bits) {
        if (b.kind !== 1 || b.wait > 0) continue;
        const face = Math.abs(Math.cos(b.age * b.spin + b.phase));
        if (face > .88 !== lit) continue;
        const a = b.phase + b.age * b.spin * .3, c = Math.cos(a), n = Math.sin(a), r = b.size / 2 * Math.min(1, b.alpha * 1.4), v = r * (.2 + .8 * face);
        const p = (x, y, first) => ctx[first ? 'moveTo' : 'lineTo'](b.x + x * c - y * n, b.y + x * n + y * c);
        p(-r, -v * .15, true); p(-r * .2, -v * .8); p(r * b.cut, -v * .35); p(r * .55, v * .6); p(-r * .45, v * .55);
        ctx.closePath();
      }
      ctx.fill();
    }
    for (let i = motes; i < floating; i++) bits.push(mote(false));
    if (bits.length || floating) { frame = requestAnimationFrame(loop); return; }
    frame = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } };

  return {
    /* Motas que suben despacio, como polvo a contraluz */
    flotar(n) { while (floating < n) { floating++; bits.push(mote(true)); } wake(); },
    /* Estallido: borde de un rectángulo (ancho × alto) centrado en x, y; `fuerza` en px/s */
    estallar({ x, y, ancho = 0, alto = 0, cantidad = 40, fuerza = 300, espera = 0, chispas = false }) {
      for (let i = 0; i < cantidad; i++) {
        const angle = rand(0, Math.PI * 2), c = Math.cos(angle), s = Math.sin(angle), push = fuerza * rand(.25, 1) ** 1.2;
        const flake = !chispas && Math.random() < .42;
        bits.push({
          kind: flake ? 1 : chispas ? 2 : 0,
          x: x + c * ancho / 2 * rand(.6, 1), y: y + s * alto / 2 * rand(.6, 1),
          vx: c * push, vy: s * push - fuerza * .12, drag: chispas ? 3.4 : 1.9, fall: chispas ? 60 : flake ? rand(26, 54) : rand(4, 20), rise: 0,
          size: flake ? rand(4.5, 10) : chispas ? rand(3, 7.5) : rand(5, 17), spin: rand(2, 6) * (Math.random() < .5 ? -1 : 1),
          life: chispas ? rand(.5, 1.15) : rand(2.6, 5.2), age: 0, wait: espera + rand(0, chispas ? .08 : .35), phase: rand(0, 6.3), pace: rand(.8, 2.4), cut: rand(.5, 1)
        });
      }
      wake();
    },
    quitar() { cancelAnimationFrame(frame); removeEventListener('resize', fit); canvas.remove(); bits = []; floating = 0; }
  };
};
