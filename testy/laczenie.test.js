import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import * as D from '../synchronizacja.js';

const DZIS = '2027-01-04', BAZA = JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)));
const stan = () => { const s = L.nowyStan(); L.dolacz(s, L.sprawdzBaze(structuredClone(BAZA))); return s; };
let nr = 0;
const lista = (s, nazwa, dopisane = [], x = {}) => { const l = L.nowaLista({ id: 'l' + ++nr, rodzaj: 'dodatkowa', nazwa, dopisane: dopisane.map((d, i) => { const { nazwa, ...r } = typeof d === 'string' ? L.rozbijDopisek(d) : d; return { id: `l${nr}x${i}`, nazwa, odhaczona: false, ...r }; }), ...x }, DZIS); s.listy.push(l); return l; };
const dop = l => l.dopisane.map(d => `${d.odhaczona ? '✓' : ''}${d.nazwa}${d.ilosc ? ` ${d.ilosc} ${d.jednostka}` : ''}`);
const widac = (s, l) => Object.fromEntries(L.naLiscie(l, L.produktyListy(s, l, DZIS)).map(p => [p.id, [p.ilosc, L.czyKupione(l, p)]]));
const IDS = Object.entries(stan().produkty).filter(([, p]) => p.jednostka === 'g' && !p.wDomu).map(([id]) => id).slice(0, 5), [A, B, C, E, F] = IDS;
const dod = o => Object.fromEntries(Object.entries(o).map(([produkt, ilosc], i) => ['n' + i, { produkt, ilosc }]));

test('dopiski: te same sumują się, także w innej mierze, a kupione zostają osobno', () => {
  const s = stan(), a = lista(s, 'Apteka', ['Kawa 1', 'kawa mielona', 'Cukier 500 g', 'Mleko', 'Jajka 10', { nazwa: 'Sól', odhaczona: true }, { nazwa: 'Chleb', odhaczona: true }, 'Ser 2 kg', 'Herbata']), b = lista(s, 'Sobota', ['Kawa 2', 'Cukier 1 kg', 'Mleko', 'Jajka', { nazwa: 'Chleb', odhaczona: false }, 'Ser 2']);
  const w = L.polaczListy(s, a, b, DZIS);
  assert.equal(w, b); assert.deepEqual(dop(w), ['Kawa 3 szt.', 'Cukier 1.5 kg', 'Mleko', 'Jajka 11 szt.', 'Chleb', 'Ser 2 szt.', 'kawa mielona', '✓Sól', '✓Chleb', 'Ser 2 kg', 'Herbata']);
  assert.deepEqual(b.polaczone, ['Apteka']); assert.ok(L.wArchiwum(a, DZIS) && !L.wArchiwum(b, DZIS)); assert.equal(a.dopisane.length, 9, 'stara lista bez zmian');
  assert.equal(new Set(w.dopisane.map(d => d.id)).size, w.dopisane.length); L.sprawdzStan(structuredClone(s));
});
test('produkty z przepisów: suma, kupione tylko na jednej, zmieniona ilość, usunięte', () => {
  const s = stan(), a = lista(s, 'A', [], { dodane: dod({ [A]: 100, [B]: 200, [C]: 300, [E]: 400, [F]: 50 }), kupione: { [A]: 100, [B]: 200 }, poprawki: { [E]: 50 } });
  const b = lista(s, 'B', [], { dodane: dod({ [A]: 300, [B]: 100, [C]: 200, [E]: 100, [F]: 500 }), kupione: { [A]: 300, [C]: 200 }, usuniete: [F] });
  const w = widac(s, L.polaczListy(s, a, b, DZIS));
  assert.deepEqual(w, { [A]: [400, true], [B]: [100, false], [C]: [300, false], [E]: [550, false], [F]: [50, false] });
});
test('lista z menu zawsze zostaje i dalej liczy się z menu', () => {
  const s = stan(); s.tygodnie[DZIS] = L.nowyTydzien(); L.losujTydzien(L.widoczne(s), s.tygodnie[DZIS], () => .3);
  const m = lista(s, '', [], { rodzaj: 'menu', od: DZIS, doDnia: '2027-01-10' }), przed = widac(s, m), [x, y] = Object.keys(przed).filter(k => przed[k][0] && s.produkty[k].jednostka === 'g');
  m.usuniete = [y]; m.kupione = { [x]: przed[x][0] };
  const z = lista(s, 'Sobota', ['Kawa'], { dodane: dod({ [x]: 70, [y]: 30 }) }), w = L.polaczListy(s, m, z, DZIS);
  assert.equal(w, m); assert.ok(L.wArchiwum(z, DZIS)); assert.deepEqual(m.polaczone, ['Sobota']);
  assert.deepEqual([widac(s, m)[x], widac(s, m)[y]], [[70, false], [30, false]], 'kupione i usunięte z menu nie wracają');
  L.wyczyscTydzien(s.tygodnie[DZIS]); assert.ok(Object.keys(widac(s, m)).length <= 2, 'zmiana menu dalej działa');
});
test('dwie listy z menu: nowa zwykła lista, wspólne dni liczą się raz', () => {
  const s = stan(); for (const t of [DZIS, '2027-01-11']) { s.tygodnie[t] = L.nowyTydzien(); L.losujTydzien(L.widoczne(s), s.tygodnie[t], () => .6); }
  const a = lista(s, '', [], { rodzaj: 'menu', od: DZIS, doDnia: '2027-01-12' }), b = lista(s, '', [], { rodzaj: 'menu', od: '2027-01-08', doDnia: '2027-01-17', kolor: 'zielony' }), ile = s.listy.length;
  const calosc = Object.fromEntries(L.listaZakresu(s, DZIS, '2027-01-17').map(p => [p.id, p.ilosc])), w = L.polaczListy(s, a, b, DZIS), po = widac(s, w);
  assert.equal(w.rodzaj, 'dodatkowa'); assert.equal(w.nazwa, 'Menu 8 – 17 sty'); assert.equal(w.kolor, 'zielony'); assert.equal(s.listy.length, ile + 1); assert.ok(L.wArchiwum(a, DZIS) && L.wArchiwum(b, DZIS));
  assert.deepEqual(Object.keys(po).sort(), Object.keys(calosc).sort());
  for (const k in calosc) if (calosc[k] !== null) assert.ok(po[k][0] >= calosc[k] && po[k][0] <= calosc[k] + 10, `${k}: ${po[k][0]} zamiast ${calosc[k]}`); // zaokrąglane są dwie części
  const ilosci = JSON.stringify(po); L.wyczyscTydzien(s.tygodnie[DZIS]); assert.equal(JSON.stringify(widac(s, w)), ilosci); L.sprawdzStan(structuredClone(s));
});
test('stos ma najwyżej 3 listy, a stos z kolejną liczy się jako dwie', () => {
  const s = stan(), l = ['A', 'B', 'C', 'D', 'E', 'F'].map(n => lista(s, n, [n + 'x'])), n = [];
  for (const i of [1, 2, 3, 4]) { L.polaczListy(s, l[i], l[0], DZIS); n.push([L.ileZlaczonych(l[0]), l[0].polaczone.join()]); }
  assert.deepEqual(n, [[2, 'B'], [3, 'B,C'], [2, 'D'], [3, 'D,E']]); assert.equal(l[0].dopisane.length, 5);
  L.polaczListy(s, l[0], l[5], DZIS); assert.deepEqual([L.ileZlaczonych(l[5]), l[5].polaczone.join()], [2, 'A']);
});
test('połączenie przechodzi przez wspólną bazę', () => {
  const s = stan(), a = lista(s, 'A', ['Kawa 1']), b = lista(s, 'B', ['Kawa 2']), stare = D.naDokumenty(s); L.polaczListy(s, a, b, DZIS);
  const r = D.roznice(stare, D.naDokumenty(s)); assert.deepEqual(r.map(x => x.id).sort(), ['lista:' + a.id, 'lista:' + b.id]); assert.deepEqual(r.find(x => x.id === 'lista:' + b.id).dane.polaczone, ['A']);
  const w = D.zDokumentow(structuredClone(D.naDokumenty(s))).listy.find(l => l.id === b.id); assert.deepEqual(w.polaczone, ['A']); assert.deepEqual(dop(w), ['Kawa 3 szt.']);
  assert.throws(() => L.sprawdzStan({ ...structuredClone(s), listy: [{ ...b, polaczone: 'A' }] }));
});
test('zajęte nazwy list dostają kolejny numer', () => {
  const l = ['Sobota', 'sobota (2)', 'X (3)'].map(nazwa => ({ nazwa, rodzaj: 'dodatkowa' })), w = n => L.wolnaNazwa(l, n);
  assert.deepEqual([w('Sobota'), w('SOBOTA (2)'), w('Inna'), w('X (3)')], ['Sobota (3)', 'SOBOTA (3)', 'Inna', 'X (2)']);
  const d = 'a'.repeat(40); assert.equal(L.wolnaNazwa([{ nazwa: d }], d), 'a'.repeat(36) + ' (2)');
});
