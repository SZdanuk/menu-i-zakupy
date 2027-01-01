import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZDJECIA } from '../zdjecia.js';
import { ZESTAWY, UKRYTE, wysokiKontrast } from '../kolory.js';

const tla = new URL('../tla/', import.meta.url);
test('każdy zestaw poza wysokim kontrastem ma lekkie zdjęcie z autorem, źródłem i wolną licencją', () => {
  assert.deepEqual(Object.keys(ZDJECIA).sort(), Object.keys({ ...ZESTAWY, ...UKRYTE }).filter(id => !wysokiKontrast(id)).sort());
  for (const [id, z] of Object.entries(ZDJECIA)) {
    assert.ok(z.tytul && z.autor, id); assert.match(z.strona, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, id);
    assert.match(z.licencja, /^(CC0|CC BY(-SA)? \d\.\d|Domena publiczna)$/, id); if (z.licencja.startsWith('CC')) assert.match(z.licencjaUrl, /^https:\/\/creativecommons\.org\//, id);
    const rozmiar = fs.statSync(new URL(z.plik, tla)).size; assert.ok(rozmiar > 1e4 && rozmiar < 2.5e5, `${id}: ${rozmiar} B`);
  }
  assert.deepEqual(fs.readdirSync(tla).sort(), Object.values(ZDJECIA).map(z => z.plik).sort());
});
