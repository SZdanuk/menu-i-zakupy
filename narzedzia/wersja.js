// Wpisuje do sw.js listę plików i ich odcisk. Dzięki temu telefon wie, że jest nowa wersja.
// Uruchom po każdej zmianie: npm run wersja
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { wczytaj, zapisz, naTekst, zapamietaj, zGita } from './baza.js';

const baza = new URL('../', import.meta.url);
export const PLIKI = ['index.html', 'styl.css', 'app.js', 'logika.js', 'dodatki.js', 'kolory.js', 'ikony.js', 'slowa.js', 'kategorie.js', 'notatniki.js', 'dzwieki.js', 'animacje.js', 'zdjecia.js', 'synchronizacja.js', 'chmura.js', 'firebase-config.js', 'aktualizacja.js', 'nowosci.js',
  'firebase/firebase-app.js', 'firebase/firebase-auth.js', 'firebase/firebase-firestore.js', 'manifest.webmanifest', 'dane/przepisy.json',
  'czcionki/figtree-latin-wght-normal.woff2', 'czcionki/figtree-latin-ext-wght-normal.woff2',
  'papier/pognieciony-1.webp', 'papier/pognieciony-2.webp', 'papier/kubek-1.webp', 'papier/kubek-2.webp',
  'ikony/180.png', 'ikony/192.png', 'ikony/512.png'];
export function odcisk() {
  const h = createHash('sha256');
  for (const p of PLIKI) h.update(p).update(fs.readFileSync(new URL(p, baza)));
  return h.digest('hex').slice(0, 12);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sw = new URL('sw.js', baza), czas = new URL('aktualizacja.js', baza);
  // poprawki w przepisach: zostaw odciski dawnych wartości, żeby telefony mogły się odświeżyć
  const b = wczytaj(), przed = naTekst(b), stara = zGita();
  if (stara && naTekst(zapamietaj(b, stara)) !== przed) zapisz(b);
  // nowy czas tylko wtedy, gdy coś się zmieniło
  if (!fs.readFileSync(sw, 'utf8').includes(`const WERSJA = '${odcisk()}';`))
    fs.writeFileSync(czas, fs.readFileSync(czas, 'utf8').replace(/AKTUALIZACJA = .*;/, `AKTUALIZACJA = '${new Date().toISOString().slice(0, 16)}:00Z';`));
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8')
    .replace(/const WERSJA = .*;/, `const WERSJA = '${odcisk()}';`)
    .replace(/const PLIKI = .*;/, `const PLIKI = ${JSON.stringify(['./', ...PLIKI])};`));
  console.log('Wersja', odcisk());
}
