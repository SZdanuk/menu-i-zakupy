// Pakuje i rozpakowuje dodatki.js. Plik czytelny trzymaj poza repozytorium.
// node narzedzia/dodatki.js rozpakuj <plik>   albo   node narzedzia/dodatki.js spakuj <plik>, a potem npm run wersja
import fs from 'node:fs';

const CEL = new URL('../dodatki.js', import.meta.url), [, , co, plik] = process.argv;
const klucz = i => (i * 73 + (i >> 3) * 41 + 157) & 255;
const zamien = b => b.map((v, i) => v ^ klucz(i));
if (co === 'spakuj' && plik) {
  const kod = fs.readFileSync(plik, 'utf8');
  new Function(kod)(); // błąd składni ma wyjść tutaj, a nie w telefonie
  const dane = Buffer.from(zamien(Uint8Array.from(Buffer.from(kod)))).toString('base64');
  fs.writeFileSync(CEL, `// Plik spakowany, nie zmieniaj ręcznie (narzedzia/dodatki.js)\nconst d = '${dane}';\nexport default new Function(new TextDecoder().decode(Uint8Array.from(atob(d), (c, i) => c.charCodeAt(0) ^ ((i * 73 + (i >> 3) * 41 + 157) & 255))))();\n`);
} else if (co === 'rozpakuj' && plik) {
  const dane = fs.readFileSync(CEL, 'utf8').match(/const d = '([^']+)'/)[1];
  fs.writeFileSync(plik, Buffer.from(zamien(Uint8Array.from(Buffer.from(dane, 'base64')))));
} else { console.error('Użycie: node narzedzia/dodatki.js spakuj|rozpakuj <plik>'); process.exit(1); }
