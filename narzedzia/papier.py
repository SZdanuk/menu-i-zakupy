# Tekstury do archiwum list: pognieciony papier i ślady po kubku z kawą. Własne, wyliczone; uruchom tylko, gdy trzeba je zmienić.
# python3 narzedzia/papier.py (potrzebne: numpy, Pillow)
import numpy as np
from PIL import Image, ImageFilter

def rozmyj(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255

def szum(r, h, w, oczko):  # gładki szum 0-1
    m = r.random((h // oczko + 3, w // oczko + 3))
    return np.asarray(Image.fromarray((m * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255

def zapisz(nazwa, rgb, alfa):
    o = np.dstack([rgb, np.clip(alfa, 0, 1) * 255]).round().astype('uint8')
    Image.fromarray(o, 'RGBA').save(f'papier/{nazwa}.webp', quality=70, alpha_quality=70, method=6)

def pognieciony(nr, w=300, h=360):  # płaskie ścianki o różnym nachyleniu, jaśniejsze i ciemniejsze, z cienką linią zagięcia
    r = np.random.default_rng(nr); y, x = np.mgrid[0:h, 0:w].astype(float)
    x += (szum(r, h, w, 40) - .5) * 26; y += (szum(r, h, w, 40) - .5) * 26
    swiatlo = np.zeros((h, w)); linie = np.zeros((h, w))
    for ile, sila in ((9, 1), (26, .5)):
        p = r.random((ile, 2)) * [w, h]; d = np.stack([np.hypot(x - a, y - b) for a, b in p]); k = np.sort(d, 0); nr_s = d.argmin(0)
        n = r.normal(size=(ile, 2)) / 120; jas = r.uniform(-1, 1, ile)
        swiatlo += sila * (jas[nr_s] * .55 + (x - p[nr_s, 0]) * n[nr_s, 0] + (y - p[nr_s, 1]) * n[nr_s, 1]); linie = np.maximum(linie, sila * np.clip(1 - (k[1] - k[0]) / 3.2, 0, 1))
    swiatlo = (rozmyj(swiatlo / 4 + .5, .8) - .5) * 4; jasna = np.roll(linie, (2, 2), (0, 1))
    ciemne = np.clip(-swiatlo, 0, 1.6) * .15 + linie * .2; biale = np.clip(swiatlo, 0, 1.6) * .22 + jasna * .3
    a = biale - ciemne; rgb = np.where(a[..., None] > 0, [255, 252, 240], [70, 42, 14])
    zapisz(f'pognieciony-{nr}', rgb, np.abs(a))

def kubek(nr, s=200):  # nierówny pierścień: ostry ciemny brzeg, jaśniejszy środek, przerwy i krople
    r = np.random.default_rng(nr + 40); y, x = np.mgrid[0:s, 0:s] - s / 2; kat = np.arctan2(y, x); d = np.hypot(x, y)
    fala = sum(r.uniform(.4, 1.3) * np.sin(k * kat + r.uniform(0, 6)) for k in (2, 3, 5)); R = 74 + fala
    grub = 5 + 3 * np.sin(kat + r.uniform(0, 6)); moc = .55 + .45 * np.sin(kat * 1 + r.uniform(0, 6)) * np.sin(kat * 2 + r.uniform(0, 6)) + .25 * (szum(r, s, s, 18) - .5)
    a = np.exp(-((d - R) / 1.6) ** 2) * .62 + np.exp(-((d - R + grub) / (grub * .7)) ** 2) * .34 + np.exp(-((d - R + 2 * grub) / 1.3) ** 2) * .2
    a *= np.clip(moc, .3, 1) * 1.3; a += (d < R) * .08
    for _ in range(4):
        k, o, p = r.uniform(0, 6.28), r.uniform(84, 95), r.uniform(1.2, 3.4); b = np.hypot(x - o * np.cos(k), y - o * np.sin(k)); a += np.clip(p + .7 - b, 0, 1) * .3 + np.exp(-((b - p) / .8) ** 2) * .2
    zapisz(f'kubek-{nr}', np.broadcast_to([104, 52, 10], (s, s, 3)), a)

for n in (1, 2): pognieciony(n); kubek(n)
