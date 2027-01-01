import test from 'node:test';
import assert from 'node:assert/strict';
import { ZESTAWY, paleta, kontrast } from '../kolory.js';

test('20 różnych zestawów, każdy czytelny w trybie jasnym i ciemnym', () => {
  const w = Object.values(ZESTAWY);
  assert.equal(w.length, 20);
  for (const i of [0, 1]) assert.equal(new Set(w.map(z => z[i])).size, 20);
  for (const id in ZESTAWY) for (const [tryb, p] of Object.entries(paleta(id)))
    for (const [a, b] of [['tekst', 'tlo'], ['tekst', 'jasny'], ['szary', 'tlo'], ['tekst', 'ekran'], ['szary', 'ekran'], ['blad', 'ekran'], ['blad', 'tlo'], ['na-akcencie', 'zolty']])
      assert.ok(kontrast(p[a], p[b]) >= 4.5, `${id} ${tryb}: ${a} na ${b} = ${kontrast(p[a], p[b]).toFixed(2)}`);
  for (const id in ZESTAWY) assert.ok(kontrast('#ffffff', ZESTAWY[id][1]) >= 4.5, id);
});
