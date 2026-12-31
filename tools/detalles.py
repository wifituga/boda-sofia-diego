"""Genera los recursos de textura y movimiento de la invitación a partir de las imágenes del propio sitio.

Uso:  python tools/detalles.py        (necesita pillow, numpy y scipy)
Crea: img/cubierta-hd.webp   tapa del sobre a 1080 px, con grano de cuero para pantallas de alta densidad
      img/sombra-hojas.webp  sombra de hojas sobre la mesa donde descansa el sobre
      img/grano-papel.webp   grano de papel, transparente y repetible, para cualquier fondo
      img/petalos.webp       seis pétalos (cuatro vino, dos marfil) sacados de las flores de la invitación
      img/borde-papel.webp   borde rasgado de papel para las uniones entre secciones
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates

IMG = Path(__file__).resolve().parent.parent / "img"
rng = np.random.default_rng(11062027)


def tile_noise(h, w, sigma):
    """Ruido suave que se repite sin costura, normalizado a desviación 1."""
    n = gaussian_filter(rng.standard_normal((h, w)), sigma, mode="wrap")
    return (n - n.mean()) / n.std()


def cubierta():
    src = Image.open(IMG / "cubierta-relieve.webp").convert("RGB")
    w = 1080
    big = src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=2))
    a = np.asarray(big).astype(np.float32)
    h, w, _ = a.shape
    grain = tile_noise(h, w, 0.8) * 1.5 + tile_noise(h, w, 2.2) * 1.1
    a *= 1 + (grain / 100)[..., None] * 1.7
    a += grain[..., None] * 0.55
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(IMG / "cubierta-hd.webp", quality=84, method=6)


def sombra():
    """Ramas del sitio como siluetas, desenfocadas: lejos de la mesa más suaves, cerca más nítidas."""
    W, H = 620, 1100
    total = np.zeros((H, W), np.float32)

    def branch(name, width, angle, pos, blur, strength, flip=False):
        nonlocal total
        im = Image.open(IMG / name).convert("RGBA").getchannel("A")
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).rotate(angle, expand=True, resample=Image.BICUBIC)
        layer = Image.new("L", (W, H), 0)
        layer.paste(im, pos)
        total = 1 - (1 - total) * (1 - np.asarray(layer.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255 * strength)

    branch("olivo-de-la-carta.webp", 620, -38, (210, -130), 9, .60)
    branch("olivo-de-la-carta.webp", 560, -64, (330, -60), 14, .50, True)
    branch("olivo-de-la-carta.webp", 520, -20, (60, -110), 18, .42)
    branch("olivo-de-la-carta.webp", 480, 62, (-190, 700), 15, .46)
    branch("olivo-de-la-carta.webp", 420, 38, (-120, 850), 10, .52)
    branch("rama-botanica.webp", 420, 20, (330, 330), 22, .30)
    # A menor tamaño y con alfa sin comprimir no aparecen escalones en el degradado.
    small = np.asarray(Image.fromarray(total).resize((W * 3 // 5, H * 3 // 5), Image.LANCZOS))
    out = np.zeros((*small.shape, 4), np.uint8)
    out[..., :3] = (74, 44, 34)
    out[..., 3] = np.clip(small * 255 * .62 + rng.random(small.shape) - .5, 0, 255)
    Image.fromarray(out).save(IMG / "sombra-hojas.webp", quality=50, alpha_quality=100, method=6)


def grano():
    """Se muestra a la mitad de su tamaño (160 px) para que el grano sea fino en pantallas de alta densidad."""
    n = 320
    g = tile_noise(n, n, .7) * .5 + tile_noise(n, n, 1.3) * .5
    fibre = gaussian_filter(rng.standard_normal((n, n)), (.7, 5), mode="wrap")
    g += fibre / fibre.std() * .25
    out = np.zeros((n, n, 4), np.uint8)
    out[..., :3] = np.where(g[..., None] > 0, 255, (112, 80, 54))
    out[..., 3] = np.clip(np.round(np.abs(g) * np.where(g > 0, 7, 3.4) / 2) * 2, 0, 14)
    Image.fromarray(out).save(IMG / "grano-papel.webp", lossless=True, method=6)


def petalos():
    """Cada pétalo toma su color y sus vetas de una zona real de una flor."""
    S, N = 160, 6
    orq = np.asarray(Image.open(IMG / "orquidea-suelta.webp").convert("RGB")).astype(np.float32)
    cre = np.asarray(Image.open(IMG / "flores-editoriales.webp").convert("RGB")).astype(np.float32)
    # origen, (x, y, ancho, alto) de la zona, giro
    zones = [
        (orq, (26, 78, 62, 56), 0.0), (orq, (150, 14, 80, 62), .5), (orq, (330, 82, 60, 56), 1.1),
        (orq, (66, 236, 76, 50), 2.2), (cre, (190, 640, 150, 150), .4), (cre, (330, 800, 150, 150), 1.2),
    ]
    # ancho, altura del punto más ancho, inclinación, curva del costado
    shapes = [
        (.86, .60, .10, .60), (.70, .72, -.22, .66), (.94, .52, .06, .56), (.62, .80, .26, .70), (.84, .58, -.12, .60), (.72, .70, .20, .66),
    ]
    atlas = np.zeros((S, S * N, 4), np.float32)
    ss = 3
    n = S * ss
    yy, xx = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1
    for k, ((tex, (x0, y0, tw, th), turn), (wide, peak, skew, side)) in enumerate(zip(zones, shapes)):
        top = .06 + .035 * np.sin(xx * 5.5 + k * 1.7) + .02 * np.sin(xx * 13 + k)      # borde libre ondulado
        t = np.clip(((yy + 1) / 2 - top) / (.95 - top), 0, 1)                             # 0 borde libre, 1 base
        v = t
        prof = wide * np.sin(np.pi * t ** peak) ** side * (1 - .30 * t ** 2) + 1e-4
        prof *= 1 + .05 * np.sin(t * 8 + k * 2.1) + np.sign(xx) * .07 * np.sin(t * 4.6 + k)
        axis = skew * (t - .45) ** 2 * 1.9 + skew * .7 * (t - .5)
        d = np.abs(xx - axis) / prof
        inside = gaussian_filter(((d < 1) & (t > 0) & (t < 1)).astype(np.float32), 1.6)
        c, s = np.cos(turn), np.sin(turn)
        u, w_ = (xx * c - yy * s) * .62, (xx * s + yy * c) * .62
        col = np.stack([map_coordinates(tex[..., ch], [y0 + (w_ + 1) / 2 * th, x0 + (u + 1) / 2 * tw], order=1, mode="reflect") for ch in range(3)], -1)
        mean = col[inside > .5].mean(0)
        target = np.array([122, 16, 38]) if k < 4 else np.array([240, 224, 198])
        col = (col - mean) * (.55 if k < 4 else .4) + target
        q = np.clip((xx - axis) / np.maximum(prof, .1), -1, 1)
        shade = 1.0 - .30 * np.exp(-((q - .12 - .25 * np.sin(t * 3 + k)) / .20) ** 2) * np.clip(t * 1.4, 0, 1)   # pliegue central
        shade += .10 * np.exp(-((q + .45) / .28) ** 2) - .22 * np.clip(q, 0, 1) ** 2 - .34 * t ** 2.4
        shade *= 1 - .06 * np.abs(np.sin(q * 11 + t * 2)) * (1 - t * .5)                                       # vetas
        col = col * shade[..., None]
        # Borde enrollado: se ve el revés, más claro, y proyecta una sombra corta sobre el pétalo.
        lip = .13 + .11 * np.sin(q * 2.1 + k * 1.3) + .05 * q * (-1) ** k
        curl = 1 / (1 + np.exp((t - lip) * 95))
        drop = np.exp(-np.clip(t - lip, 0, 1) * 17) * (1 - curl)
        under = np.array([176, 62, 78] if k < 4 else [252, 243, 226]) * (.80 + .34 * np.clip(t / np.maximum(lip, .03), 0, 1))[..., None]
        col = col * (1 - .42 * drop[..., None])
        col = col * (1 - curl[..., None]) + under * curl[..., None]
        rgba = np.dstack([np.clip(col, 0, 255) * inside[..., None], inside * 255]).astype(np.float32)
        small = rgba.reshape(S, ss, S, ss, 4).mean((1, 3))
        alpha = np.maximum(small[..., 3:] / 255, 1e-3)
        small[..., :3] = np.clip(small[..., :3] / alpha, 0, 255)
        atlas[:, k * S:(k + 1) * S] = small
    Image.fromarray(atlas.astype(np.uint8), "RGBA").save(IMG / "petalos.webp", quality=88, alpha_quality=92, method=6)


def borde():
    """Borde rasgado del papel marfil, con su canto claro y su sombra, repetible a lo ancho.
    Se dibuja al doble: 1200 x 44 px para mostrarse a 600 x 22."""
    W, H = 1200, 44
    line = 21 + tile_noise(1, W, (0, 22))[0] * 3.4 + tile_noise(1, W, (0, 7))[0] * 1.9 + tile_noise(1, W, (0, 1.5))[0] * .9
    y = np.arange(H)[:, None]
    paper = np.clip(line[None, :] - y + .5, 0, 1)
    core = np.clip(line[None, :] - 3.2 - tile_noise(1, W, (0, 2.4))[0] * 1.5 - y + .5, 0, 1)   # canto: fibra más clara
    wide = np.tile(paper, (1, 3))
    shadow = gaussian_filter(np.vstack([np.ones((20, W * 3)), wide])[:H + 20], (3.6, 3.0))[17:17 + H, W:2 * W]
    shadow = np.clip(shadow, 0, 1) * .55 * np.clip((H - 1 - y) / 12, 0, 1)
    rim = np.array([255, 254, 250]); body = np.array([251, 247, 239]); dark = np.array([34, 10, 14])
    col = body * core[..., None] + rim * (1 - core[..., None])
    alpha = paper + shadow * (1 - paper)
    rgb = (col * paper[..., None] + dark * (shadow * (1 - paper))[..., None]) / np.maximum(alpha, 1e-3)[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    Image.fromarray(out).save(IMG / "borde-papel.webp", quality=90, alpha_quality=100, method=6)


if __name__ == "__main__":
    for job in (cubierta, sombra, grano, petalos, borde):
        job()
    for name in ("cubierta-hd", "sombra-hojas", "grano-papel", "petalos", "borde-papel"):
        f = IMG / f"{name}.webp"
        print(f"{f.name:22s} {Image.open(f).size} {f.stat().st_size / 1024:.1f} KB")
