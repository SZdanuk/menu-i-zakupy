import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ikona } from '../ikony.js';
import N from '../dodatki.js';
const { rysunek: kremowka, tekst: kremowkaTekst } = N;

test('ikonki: nazwy złożone i podobne początki słów nie mylą', () => {
  const { produkty } = JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)));
  const oczekiwane = { Masło: '🧈', 'Masło orzechowe': '🥜', Granat: '🍒', 'Grana padano': '🧀', Żelatyna: '🍬', 'Trawa cytrynowa (łodygi)': '🌿', 'Tuńczyk w sosie własnym': '🐟', 'Olej sezamowy': '🌻', 'Ocet ryżowy': '🥣', 'Mak mielony': '🌾', Por: '🧅', Papryka: '🫑', 'Papryka ostra mielona': '🌶️', 'Chleb tostowy': '🍞', Jajka: '🥚' };
  const poNazwie = Object.fromEntries(Object.values(produkty).map(p => [p.nazwa, p.dzial]));
  for (const [n, i] of Object.entries(oczekiwane)) { assert.ok(n in poNazwie, n); assert.equal(ikona(n, poNazwie[n]), i, n); }
  for (const p of Object.values(produkty)) assert.notEqual(ikona(p.nazwa, p.dzial), '🛒', p.nazwa);
  for (const [n, i] of Object.entries({ kawa: '☕', 'Papier toaletowy': '🧻', serwetki: '🧻', 'ser żółty': '🧀', 'płyn do naczyń': '🧼', portki: '🛒', proszek: '🧼', 'Proszek do prania': '🧼', 'proszek do pieczenia': '🧁', '': '🛒', rumianek: '🛒' })) assert.equal(ikona(n), i, n);
  for (const n of ['Leon', 'leon', ' LEON ']) assert.equal(ikona(n), '🔥'); assert.notEqual(ikona('Leonardo'), '🔥');
  for (const n of ['Leon', ' leon ']) { assert.match(kremowka(n), /plomien/); assert.equal(kremowkaTekst(n), '🔥🍰'); }
  for (const n of ['Leonardo', 'mleko']) { assert.doesNotMatch(kremowka(n), /plomien/); assert.equal(kremowkaTekst(n), '🍰'); }
  assert.equal(ikona('Coś nowego', 'Ryby'), '🐟');
});
