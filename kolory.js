import N from './dodatki.js';
// Zestawy kolorów: nazwa, kolor główny (biały tekst na nim), akcent (ciemny tekst na nim), tło dań w trybie jasnym; reszta jest wyliczana.
// Czytelność wszystkich zestawów, jasnych i ciemnych, sprawdza testy/kolory.test.js
export const ZESTAWY = {
  pomidor: ['Pomidor', '#c92a17', '#ffd34d', '#ffe9e4'],
  marchewka: ['Marchewka i niebo', '#b84a00', '#a9e5f5', '#fdebd3'],
  musztarda: ['Musztarda', '#7a5c00', '#ffd23f', '#fff3c4'],
  oliwka: ['Oliwka i morela', '#55611a', '#ffc7a8', '#eef2cf'],
  bazylia: ['Bazylia i cytryna', '#2a7033', '#ffe169', '#e1f3d8'],
  mieta: ['Mięta i róż', '#0f7355', '#ffb8c9', '#d6f5ea'],
  laguna: ['Laguna i piasek', '#0a7075', '#ffd08a', '#fbeed9'],
  morze: ['Morze i mandarynka', '#0b6a94', '#ffb37a', '#dceffa'],
  chaber: ['Chaber i słońce', '#1f57c3', '#ffe04d', '#e1e9ff'],
  noc: ['Granatowa noc', '#14213d', '#fca311', '#e3e7f1'],
  jagoda: ['Jagoda z kremem', '#3b3fa8', '#ffb3c7', '#ffeaf0'],
  lawenda: ['Lawenda i limonka', '#6a55b5', '#d9f27a', '#ece6ff'],
  sliwka: ['Śliwka i miód', '#5f2a82', '#f7c948', '#fff2d0'],
  fuksja: ['Fuksja i lód', '#b0178f', '#b6f0ff', '#ffe0f6'],
  malina: ['Malina i mięta', '#c2185b', '#a8f0cf', '#e0f7ec'],
  wisnia: ['Wiśnia i brzoskwinia', '#7d1128', '#ffc6a3', '#f9e4d4'],
  kakao: ['Kakao', '#5a3825', '#f2c79b', '#f3e6d8'],
  mak: ['Mak i sól', '#2e2e33', '#d5d8de', '#ececef'],
  'kontrast-jasny': ['Wysoki kontrast, jasny', '#000000', '#ffe600', '#ffffff'],
  'kontrast-ciemny': ['Wysoki kontrast, ciemny', '#000000', '#ffe600', '#000000'],
};
export const UKRYTE = N.zestawy;
export const POZIOMY = N.poziomy;
export const naLiscie = (poziom, wybrany) => ({ ...ZESTAWY, ...Object.fromEntries(Object.entries(UKRYTE).filter(([id], i) => i < poziom * 2 || id === wybrany)) });
const WSZYSTKIE = { ...ZESTAWY, ...UKRYTE };
// Zestawy, których już nie ma: telefon dostaje najbliższy
const DAWNE = { burak: 'fuksja', baklazan: 'lawenda', awokado: 'oliwka', cynamon: 'kakao' };
export const ktory = id => Object.hasOwn(WSZYSTKIE, id) ? id : Object.hasOwn(DAWNE, id) ? DAWNE[id] : DOMYSLNY;
// Dla słabowidzących: czerń, biel i żółty, bez półtonów, takie same w dzień i w nocy
const KONTRAST = {
  'kontrast-jasny': { tryb: 'light', czerwony: '#000000', zolty: '#ffe600', 'na-akcencie': '#000000', zaznaczenie: '#000000', okladka: '#000000', tlo: '#ffffff', ekran: '#ffffff', tekst: '#000000', jasny: '#ffffff', linia: '#000000', szary: '#000000', zmieniona: '#000000', blad: '#a00000' },
  'kontrast-ciemny': { tryb: 'dark', czerwony: '#000000', zolty: '#ffe600', 'na-akcencie': '#000000', zaznaczenie: '#ffe600', okladka: '#ffffff', tlo: '#000000', ekran: '#000000', tekst: '#ffffff', jasny: '#000000', linia: '#ffffff', szary: '#ffffff', zmieniona: '#ffffff', blad: '#ffb3a8' },
};
export const nazwa = id => WSZYSTKIE[ktory(id)][0];
export const glowny = id => WSZYSTKIE[ktory(id)][1];
export const wysokiKontrast = id => KONTRAST[id]?.tryb ?? '';
export const DOMYSLNY = 'pomidor';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Miesza kolor a z b; ile = udział b
export const mieszaj = (a, b, ile) => '#' + rgb(a).map((v, i) => Math.round(v * (1 - ile) + rgb(b)[i] * ile).toString(16).padStart(2, '0')).join('');
const jasnosc = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const kontrast = (a, b) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

// Rozjaśnia kolor po trochu, aż odetnie się od tła
const wyrazny = (k, tlo, ile) => { let w = k; for (let i = 1; i < 20 && kontrast(w, tlo) < ile; i++) w = mieszaj(k, '#ffffff', i / 20); return w; };
// Ręcznie zmieniona ilość na liście: przygaszony kolor zestawu, czytelny na tle i odróżniający się od zwykłego tekstu
function przygaszony(k, tlo, tekst) {
  for (const cel of ['#ffffff', '#000000']) for (let i = 0; i < 20; i++) { const w = mieszaj(mieszaj(k, '#808080', .25), cel, i / 20); if (kontrast(w, tlo) >= 4.5 && kontrast(w, tekst) >= 2) return w; }
  return tekst;
}
export function paleta(id) {
  if (KONTRAST[id]) { const { tryb, ...p } = KONTRAST[id]; return { jasna: p, ciemna: p }; }
  const [, glowny, akcent, jasny] = WSZYSTKIE[ktory(id)], m = (b, ile) => mieszaj(glowny, b, ile), czarny = '#0c0c0e';
  const noca = wyrazny(glowny, czarny, 2.4), n = (b, ile) => mieszaj(noca, b, ile), tlo = n(czarny, .88); // granat i grafit zlałyby się z ciemnym tłem
  const wspolne = { zolty: akcent, 'na-akcencie': m('#000000', .78) };
  const nocny = n('#ffffff', .92);
  return {
    jasna: { czerwony: glowny, ...wspolne, zaznaczenie: glowny, okladka: mieszaj(m('#000000', .35), '#555555', .45), tlo: '#ffffff', ekran: mieszaj(jasny, '#ffffff', .45), tekst: m('#000000', .78), jasny, linia: mieszaj(jasny, glowny, .2), szary: mieszaj(m('#000000', .35), '#555555', .45), zmieniona: przygaszony(glowny, '#ffffff', m('#000000', .78)), blad: '#b3200e' },
    ciemna: { czerwony: noca, ...wspolne, zaznaczenie: wyrazny(noca, tlo, 3), okladka: mieszaj(n(czarny, .35), '#888888', .3), tlo, ekran: n(czarny, .96), tekst: nocny, jasny: n(czarny, .7), linia: mieszaj(mieszaj(akcent, czarny, .7), noca, .3), szary: mieszaj(akcent, '#dddddd', .6), zmieniona: przygaszony(noca, tlo, nocny), blad: '#ff9d8c' },
  };
}
export function css(id) {
  const z = p => Object.entries(p).map(([k, v]) => `--${k}:${v}`).join(';'), { jasna, ciemna } = paleta(id);
  if (wysokiKontrast(id)) return `:root:root:root:root{color-scheme:${wysokiKontrast(id)};${z(jasna)}}`;
  return `:root:root{${z(jasna)}}@media(prefers-color-scheme:dark){:root:root:not([data-theme=light]){${z(ciemna)}}}:root:root[data-theme=dark]{${z(ciemna)}}`;
}
