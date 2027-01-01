// Zestawy kolorów. Każdy to kolor główny (biały tekst na nim) i akcent (ciemny tekst na nim); reszta jest wyliczana.
// Czytelność wszystkich zestawów, jasnych i ciemnych, sprawdza testy/kolory.test.js
export const ZESTAWY = {
  pomidor: ['Pomidor', '#c92a17', '#ffd34d'],
  malina: ['Malina', '#b8154f', '#ffc2d4'],
  wisnia: ['Wiśnia', '#8c1230', '#ffb59e'],
  burak: ['Burak', '#8a1a66', '#ffcf5c'],
  sliwka: ['Śliwka', '#5f2a82', '#f7c948'],
  baklazan: ['Bakłażan', '#3f2a6b', '#c9b3ff'],
  lawenda: ['Lawenda', '#6a55b5', '#ffe38a'],
  jagoda: ['Jagoda', '#2f3e9e', '#ffb3c7'],
  chaber: ['Chaber', '#1f57c3', '#ffd84d'],
  morze: ['Morze', '#0b6a94', '#ffc27a'],
  laguna: ['Laguna', '#0a7075', '#ffe08a'],
  mieta: ['Mięta', '#0f7355', '#b8f2d5'],
  bazylia: ['Bazylia', '#2a7033', '#ffe169'],
  oliwka: ['Oliwka', '#5d6412', '#ffd9a0'],
  awokado: ['Awokado', '#3d5a1e', '#d8ee8a'],
  musztarda: ['Musztarda', '#8a5a00', '#ffe27a'],
  marchewka: ['Marchewka', '#b34700', '#c5e88a'],
  cynamon: ['Cynamon', '#934020', '#ffd6a8'],
  kakao: ['Kakao', '#5a3825', '#f2c79b'],
  mak: ['Mak i sól', '#2e2e33', '#ffb02e'],
};
export const DOMYSLNY = 'pomidor';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Miesza kolor a z b; ile = udział b
export const mieszaj = (a, b, ile) => '#' + rgb(a).map((v, i) => Math.round(v * (1 - ile) + rgb(b)[i] * ile).toString(16).padStart(2, '0')).join('');
const jasnosc = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const kontrast = (a, b) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

export function paleta(id) {
  const [, glowny, akcent] = ZESTAWY[id] ?? ZESTAWY[DOMYSLNY], m = (b, ile) => mieszaj(glowny, b, ile);
  const wspolne = { czerwony: glowny, zolty: akcent, 'na-akcencie': m('#000000', .78) };
  return {
    jasna: { ...wspolne, tlo: '#ffffff', ekran: m('#ffffff', .94), tekst: m('#000000', .78), jasny: m('#ffffff', .89), linia: m('#ffffff', .72), szary: mieszaj(m('#000000', .35), '#666666', .45), blad: '#b3200e' },
    ciemna: { ...wspolne, tlo: m('#0c0c0e', .88), ekran: m('#0c0c0e', .96), tekst: m('#ffffff', .92), jasny: m('#0c0c0e', .7), linia: mieszaj(m('#0c0c0e', .5), '#ffffff', .15), szary: m('#ffffff', .68), blad: '#ff9d8c' },
  };
}
export function css(id) {
  const z = p => Object.entries(p).map(([k, v]) => `--${k}:${v}`).join(';'), { jasna, ciemna } = paleta(id);
  return `:root:root{${z(jasna)}}@media(prefers-color-scheme:dark){:root:root:not([data-theme=light]){${z(ciemna)}}}:root:root[data-theme=dark]{${z(ciemna)}}`;
}
