import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DZWIEKI } from '../dzwieki.js';
import { UKRYTE } from '../kolory.js';

test('każdy dźwięk grany w aplikacji istnieje, a ukryte zestawy mają swoje motywy', () => {
  const kod = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  for (const n of ['odhacz', 'cofnij', 'komplet', 'losuj', 'losujDanie', 'kosz', 'archiwum']) { assert.ok(DZWIEKI[n], n); assert.ok(kod.includes(`'${n}'`), n); }
  for (const id of Object.keys(UKRYTE)) assert.ok(DZWIEKI[id], id);
});
