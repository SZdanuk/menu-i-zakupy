// Zapis dane/przepisy.json i pamięć poprzednich wartości.
// Telefon odświeża przepis z pliku tylko wtedy, gdy nikt go nie zmienił. Poznaje to po odciskach dawnych wartości
// (klucz „poprzednie”), dlatego każda poprawka w pliku musi zostawić odcisk tego, co było wcześniej.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { skrot, wartoscPola, POLA_PRZEPISU, POLA_PRODUKTU } from '../logika.js';

export const PLIK = new URL('../dane/przepisy.json', import.meta.url);
export const wczytaj = () => JSON.parse(fs.readFileSync(PLIK, 'utf8'));
// Jeden produkt i jeden przepis w wierszu, żeby zmiany w historii dało się czytać
export function naTekst(b) {
  const mapa = m => Object.entries(m).map(([id, v]) => `    ${JSON.stringify(id)}: ${JSON.stringify(v)}`).join(',\n');
  const stare = b.poprzednie && Object.keys(b.poprzednie).length ? `,\n  "poprzednie": {\n${mapa(b.poprzednie)}\n  }` : '';
  return `{\n  "produkty": {\n${mapa(b.produkty)}\n  },\n  "przepisy": [\n${b.przepisy.map(p => '    ' + JSON.stringify(p)).join(',\n')}\n  ]${stare}\n}\n`;
}
export const zapisz = b => fs.writeFileSync(PLIK, naTekst(b));

// Dopisuje do b.poprzednie odciski wartości ze starszej wersji pliku, które różnią się od obecnych
export function zapamietaj(b, stara) {
  const poprz = b.poprzednie ??= {};
  const porownaj = (klucz, s, n, pola) => {
    for (const pole of pola) {
      const v = wartoscPola(s, pole);
      if (v === undefined || skrot(v) === skrot(wartoscPola(n, pole) ?? null)) continue;
      const l = (poprz[klucz] ??= {})[pole] ??= [];
      if (!l.includes(skrot(v))) l.push(skrot(v));
    }
  };
  const teraz = new Map(b.przepisy.map(p => [p.id, p]));
  for (const p of stara.przepisy) if (teraz.has(p.id)) porownaj(p.id, p, teraz.get(p.id), POLA_PRZEPISU);
  for (const [id, p] of Object.entries(stara.produkty)) if (b.produkty[id]) porownaj('p:' + id, p, b.produkty[id], POLA_PRODUKTU);
  for (const [id, pola] of Object.entries(stara.poprzednie ?? {})) for (const [pole, l] of Object.entries(pola)) {
    const c = (poprz[id] ??= {})[pole] ??= []; for (const x of l) if (!c.includes(x)) c.push(x);
  }
  return b;
}
// Wersja pliku z ostatniego commita (albo podanego); null, gdy nie ma gita
export function zGita(ktora = 'HEAD') {
  try { return JSON.parse(execFileSync('git', ['show', `${ktora}:dane/przepisy.json`], { cwd: new URL('..', import.meta.url), maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] })); } catch { return null; }
}
