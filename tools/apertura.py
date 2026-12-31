"""Genera los recursos de la apertura de la carta a partir de las imágenes del propio sitio.

Uso:  python tools/apertura.py        (necesita pillow, numpy y scipy)
Crea: img/forro.webp      interior del sobre: las flores del relieve impresas en dorado sobre marfil
      img/rayos.webp      rayos de luz que salen por detrás del sobre
      img/resplandor.webp luz cálida difusa
      img/cerca.webp      orquídea desenfocada que pasa cerca de la cámara
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

IMG = Path(__file__).resolve().parent.parent / "img"
rng = np.random.default_rng(11062027)


def forro():
    w, h = 760, 1001
    src = np.asarray(Image.open(IMG / "cubierta-hd.webp").convert("L").resize((w, h), Image.LANCZOS)).astype(np.float32)
    smooth = gaussian_filter(src, 1.1)
    line = np.maximum(smooth - gaussian_filter(smooth, 7), 0) + .55 * np.maximum(gaussian_filter(smooth, 7) - smooth, 0)
    ink = np.clip((line - 3.3) / 8.2, 0, 1) ** .8
    foil = Image.open(IMG / "foil.jpg").convert("RGB")
    tile = np.asarray(foil.resize((w, w // 2), Image.LANCZOS)).astype(np.float32)
    tile = np.tile(tile, (3, 1, 1))[:h]
    gold = tile * .5 + np.array([176, 126, 52], np.float32) * .5
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    base = np.array([247, 236, 212], np.float32) * (1 - .07 * (y / h))[..., None]
    base += (gaussian_filter(rng.standard_normal((h, w)), .7) * 4.0)[..., None]
    out = base * (1 - ink[..., None]) + gold * ink[..., None]
    # Doble filete dorado, como el marco de la carta
    d = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y])
    for at, thick in ((17, 2.2), (25, 1.0)):
        a = np.clip(thick - np.abs(d - at), 0, 1)[..., None]
        out = out * (1 - a) + gold * a
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(IMG / "forro.webp", quality=84, method=6)


def polar(size):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    x, y = (x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1
    return np.hypot(x, y), np.arctan2(y, x)


def guardar(alpha, rgb, name, quality=80):
    alpha = alpha * 255 + rng.uniform(-.5, .5, alpha.shape)          # tramado: sin anillos visibles
    out = np.dstack([np.broadcast_to(rgb, (*alpha.shape, 3)), alpha[..., None]])
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(IMG / name, quality=quality, alpha_quality=92, method=6)


def rayos():
    r, t = polar(560)
    beam = np.zeros_like(r)
    for k in range(34):
        c = 2 * np.pi * (k + rng.uniform(-.36, .36)) / 34
        width, power = rng.uniform(.018, .085), rng.uniform(.25, 1)
        d = np.angle(np.exp(1j * (t - c)))
        beam += power * np.exp(-(d / width) ** 2)
    fall = np.clip(1 - r, 0, 1) ** 1.35 * np.clip((r - .04) / .2, 0, 1)
    guardar(np.clip(beam, 0, 1.15) / 1.15 * fall * .95, np.array([255, 214, 138], np.float32), "rayos.webp")


def resplandor():
    r, _ = polar(360)
    a = np.clip(1 - r, 0, 1)
    rgb = np.array([255, 196, 112], np.float32) + (np.array([255, 240, 206], np.float32) - np.array([255, 196, 112], np.float32)) * (a ** 1.6)[..., None]
    guardar(a ** 2.1 * .95, rgb, "resplandor.webp")


def cerca():
    src = Image.open(IMG / "orquidea-suelta.webp").convert("RGBA").resize((210, 155), Image.LANCZOS)
    pad = Image.new("RGBA", (290, 235))
    pad.paste(src, (40, 40))
    a = np.asarray(pad).astype(np.float32)
    al = a[..., 3:] / 255
    pre = gaussian_filter(a[..., :3] * al, (8, 8, 0))
    ab = gaussian_filter(al, (8, 8, 0))
    out = np.dstack([pre / np.maximum(ab, 1e-3), ab * 255])
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(IMG / "cerca.webp", quality=80, method=6)


if __name__ == "__main__":
    for job in (forro, rayos, resplandor, cerca):
        job()
    for name in ("forro", "rayos", "resplandor", "cerca"):
        f = IMG / f"{name}.webp"
        print(f"{f.name:18s} {Image.open(f).size} {f.stat().st_size / 1024:.1f} KB")
