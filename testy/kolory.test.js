import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OKLADKI } from '../notatniki.js';
import { ZESTAWY, UKRYTE, naLiscie, DOMYSLNY, paleta, kontrast, ktory, wysokiKontrast } from '../kolory.js';

const ids = Object.keys(ZESTAWY), zwykle = ids.slice(0, -2), mocne = ids.slice(-2);
const TEKST = [['tekst', 'tlo'], ['tekst', 'jasny'], ['tekst', 'ekran'], ['szary', 'tlo'], ['szary', 'ekran'], ['blad', 'tlo'], ['blad', 'ekran'], ['zmieniona', 'tlo'], ['na-akcencie', 'zolty']];
const sprawdz = (id, pary, ile) => { for (const [tryb, p] of Object.entries(paleta(id))) for (const [a, b] of pary) assert.ok(kontrast(p[a], p[b]) >= ile, `${id} ${tryb}: ${a} na ${b} = ${kontrast(p[a], p[b]).toFixed(2)}`); };

test('20 zestawów, każdy czytelny w trybie jasnym i ciemnym', () => {
  assert.equal(ids.length, 20);
  for (const i of [0, 1, 2, 3]) assert.equal(new Set(zwykle.map(id => ZESTAWY[id][i])).size, 18);
  for (const id of ids) { sprawdz(id, TEKST, 4.5); sprawdz(id, [['zaznaczenie', 'tlo']], 3);
    for (const p of Object.values(paleta(id))) assert.ok(kontrast('#ffffff', p.czerwony) >= 4.5, id); }
});
test('ukryte zestawy też są czytelne i nie ma ich na zwykłej liście', () => {
  assert.deepEqual(Object.keys(UKRYTE), ['vice-city', 'gryffindor', 'epoka-lodowcowa', 'papugi-faliste']);
  const ile = (p, w) => Object.keys(naLiscie(p, w)).slice(20).join();
  assert.deepEqual([ile(0), ile(1), ile(2), ile(0, 'papugi-faliste')], ['', 'vice-city,gryffindor', Object.keys(UKRYTE).join(), 'papugi-faliste']);
  for (const id in UKRYTE) { assert.ok(!ZESTAWY[id]); assert.equal(ktory(id), id); sprawdz(id, TEKST, 4.5); sprawdz(id, [['zaznaczenie', 'tlo']], 3); }
  for (const k of ['#55296f', '#9c2c6c', '#3d6f88']) assert.ok(kontrast('#ffffff', k) >= 4.5, k); // gradienty nagłówków
  for (const k of ['#8a0a0a', '#5e0001']) assert.ok(kontrast('#f3c94b', k) >= 4.5, k); // złoty tytuł Gryffindoru
});
test('zmieniona ilość odróżnia się od zwykłego tekstu (w wysokim kontraście podkreśleniem)', () => {
  for (const id of [...zwykle, ...Object.keys(UKRYTE)]) for (const p of Object.values(paleta(id))) assert.ok(kontrast(p.zmieniona, p.tekst) >= 2, id);
  assert.match(fs.readFileSync(new URL('../styl.css', import.meta.url), 'utf8'), /data-kontrast=dark\]\) \.zmieniona\{text-decoration:underline/);
});
test('zestawy różnią się od siebie: kolory główne nie są prawie takie same', () => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (const a of zwykle) for (const b of zwykle) if (a < b) {
    const d = [1, 2, 3].reduce((s, i) => s + Math.hypot(...rgb(ZESTAWY[a][i]).map((v, k) => v - rgb(ZESTAWY[b][i])[k])), 0);
    assert.ok(d > 70, `${a} i ${b}: ${Math.round(d)}`);
  }
});
test('dwa ostatnie to wysoki kontrast (co najmniej 7:1), jeden jasny i jeden ciemny, niezależnie od trybu telefonu', () => {
  assert.deepEqual(mocne.map(wysokiKontrast), ['light', 'dark']); assert.ok(zwykle.every(id => !wysokiKontrast(id)));
  for (const id of mocne) { sprawdz(id, [...TEKST, ['linia', 'tlo'], ['zaznaczenie', 'tlo']], 7); assert.deepEqual(paleta(id).jasna, paleta(id).ciemna); }
});
test('dawny wybór przechodzi na najbliższy zestaw, a domyślny w styl.css zgadza się z kolory.js', () => {
  assert.equal(ktory('burak'), 'fuksja'); assert.equal(ktory('morze'), 'morze'); assert.equal(ktory('xyz'), DOMYSLNY); assert.equal(ktory('toString'), DOMYSLNY);
  const css = fs.readFileSync(new URL('../styl.css', import.meta.url), 'utf8');
  for (const p of Object.values(paleta(DOMYSLNY))) assert.ok(css.includes(Object.entries(p).map(([k, v]) => `--${k}:${v}`).join(';')));
});

test('okładki list: jasny i złoty tekst z Gryffindoru jest na nich czytelny', () => {
  for (const [id, [, k]] of Object.entries(OKLADKI)) { assert.ok(kontrast('#ffe9c9', k) >= 4.5, id); assert.ok(kontrast('#f3c94b', k) >= 3, id); }
});
