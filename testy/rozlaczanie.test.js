import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import * as D from '../synchronizacja.js';

const DZIS = '2027-01-04', BAZA = JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)));
const stan = () => { const s = L.nowyStan(); L.dolacz(s, L.sprawdzBaze(structuredClone(BAZA))); return s; };
const lista = (s, id, dopisane = [], x = {}) => { const l = L.nowaLista({ id, rodzaj: 'dodatkowa', nazwa: id, dopisane: dopisane.map((d, i) => ({ id: id + 'x' + i, odhaczona: false, ...L.rozbijDopisek(d) })), ...x }, DZIS); s.listy.push(l); return l; };
const [A, B, C] = Object.entries(stan().produkty).filter(([, p]) => p.jednostka === 'g' && !p.wDomu).map(([id]) => id);
const dod = (pre, o) => Object.fromEntries(Object.entries(o).map(([produkt, ilosc], i) => [pre + i, { produkt, ilosc }]));
const we = (s, id) => s.listy.find(l => l.id === id), zrzut = s => Object.fromEntries(s.listy.map(l => [l.id, l]));
const dop = l => l.dopisane.map(d => (d.odhaczona ? '✓' : '') + d.nazwa + (d.ilosc ?? ''));
const kup = (s, l, id) => { l.kupione[id] = L.produktyListy(s, l, DZIS).find(p => p.id === id).ilosc; };
const tak = (s, l) => L.produktyListy(s, l, DZIS).filter(p => L.czyKupione(l, p)).map(p => p.id);

test('bez zmian po połączeniu wraca dokładnie to, co było', () => {
  const s = stan(); lista(s, 'a', ['Kawa 1', 'Sól'], { kolor: 'zielony', wlepka: 'apteka', napis: 'LIDL', miejsce: 1, dodane: dod('p', { [A]: 100, [B]: 50 }), kupione: { [A]: 100 }, poprawki: { [B]: 20 } }).dopisane[1].odhaczona = true;
  lista(s, 'b', ['Kawa 2', 'Sól'], { dodane: dod('q', { [A]: 30, [C]: 10 }), usuniete: [B] }); lista(s, 'c', ['Ser']); lista(s, 'd', ['Gips']);
  const przed = structuredClone(zrzut(s));
  for (const x of ['a', 'c', 'd']) L.polaczListy(s, we(s, x), we(s, 'b'), DZIS); // czwarta: na kafelku widać 2, a wracają wszystkie
  assert.equal(L.ileZlaczonych(we(s, 'b')), 2); assert.ok(L.naListach(s, B));
  assert.equal(L.rozlaczListe(s, we(s, 'b'), DZIS).length, 4); assert.deepEqual(zrzut(s), przed);
});
test('kupione i odznaczone po połączeniu przechodzi, a nowe rzeczy zostają na liście docelowej', () => {
  const s = stan(), a = lista(s, 'a', ['Kawa 1', 'Mleko', 'Sól'], { dodane: dod('p', { [A]: 100, [B]: 50 }), kupione: { [B]: 50 } }), b = lista(s, 'b', ['Kawa 2', 'Chleb'], { dodane: dod('q', { [A]: 30 }) }); a.dopisane[2].odhaczona = true;
  L.polaczListy(s, a, b, DZIS); kup(s, b, A); delete b.kupione[B];
  for (const d of b.dopisane) { if (d.nazwa === 'Kawa') d.odhaczona = true; if (d.nazwa === 'Sól') d.odhaczona = false; }
  b.dopisane.push({ id: 'nowy', nazwa: 'Lody', odhaczona: true }); L.dodajNaListe(b, dod('r', { [C]: 70 })); kup(s, b, C);
  L.rozlaczListe(s, b, DZIS); const [x, y] = [we(s, 'a'), we(s, 'b')];
  assert.deepEqual([dop(x), dop(y)], [['✓Kawa1', 'Mleko', 'Sól'], ['✓Kawa2', 'Chleb', '✓Lody']]);
  assert.deepEqual([tak(s, x), tak(s, y).sort()], [[A], [A, C].sort()]); assert.ok(!y.sklad && !y.polaczone && !x.archiwum);
});
test('kupione tylko na jednej: bez zmian zostaje tak samo, a dołożone później nie jest kupione', () => {
  const s = stan(), a = lista(s, 'a', [], { dodane: dod('p', { [A]: 100 }), kupione: { [A]: 100 } }), b = lista(s, 'b', [], { dodane: dod('q', { [A]: 30 }) });
  L.polaczListy(s, a, b, DZIS); L.dodajNaListe(b, dod('r', { [A]: 50 })); L.rozlaczListe(s, b, DZIS);
  assert.deepEqual([tak(s, we(s, 'a')), tak(s, we(s, 'b'))], [[A], []]); assert.equal(L.produktyListy(s, we(s, 'b'), DZIS)[0].ilosc, 80);
});
test('rzeczy dodane między połączeniami też wracają na swoją listę', () => {
  const s = stan(), a = lista(s, 'a', ['A']), b = lista(s, 'b', ['B']), c = lista(s, 'c', ['C']);
  L.polaczListy(s, a, b, DZIS); b.dopisane.push({ id: 'n', nazwa: 'Nowe', odhaczona: false }); b.dopisane[1].odhaczona = true;
  L.polaczListy(s, b, c, DZIS); assert.equal(c.sklad.listy.length, 3); assert.ok(c.sklad.listy.every(l => !l.sklad)); L.rozlaczListe(s, c, DZIS);
  assert.deepEqual(['a', 'b', 'c'].map(x => dop(we(s, x))), [['✓A'], ['B', 'Nowe'], ['C']]);
});
test('dwie listy z menu: wracają obie i znowu liczą się z menu, a wspólna znika', () => {
  const s = stan(); for (const t of [DZIS, '2027-01-11']) { s.tygodnie[t] = L.nowyTydzien(); L.losujTydzien(L.widoczne(s), s.tygodnie[t], () => .6); }
  const a = lista(s, 'a', [], { nazwa: '', rodzaj: 'menu', od: DZIS, doDnia: '2027-01-10' }), b = lista(s, 'b', [], { nazwa: '', rodzaj: 'menu', od: '2027-01-11', doDnia: '2027-01-17' }), przed = structuredClone(zrzut(s));
  const w = L.polaczListy(s, a, b, DZIS); L.rozlaczListe(s, w, DZIS); assert.deepEqual(zrzut(s), przed);
  L.wyczyscTydzien(s.tygodnie[DZIS]); assert.equal(L.produktyListy(s, we(s, 'a'), DZIS).length, 0);
  // po miesiącu wracają do Zakupów, a nie od razu do archiwum
  const w2 = L.polaczListy(s, we(s, 'a'), we(s, 'b'), DZIS); L.rozlaczListe(s, w2, '2027-03-20'); assert.ok(s.listy.every(l => !L.wArchiwum(l, '2027-03-20') && !l.zamrozone));
});
test('lista wyjęta z archiwum zostaje, usunięta wraca, zajęta nazwa dostaje numer', () => {
  const s = stan(), a = lista(s, 'a', ['A']), b = lista(s, 'b', ['B']), c = lista(s, 'c', ['C']);
  L.polaczListy(s, a, b, DZIS); L.polaczListy(s, c, b, DZIS); L.zArchiwum(s, a, DZIS); a.dopisane.push({ id: 'z', nazwa: 'Moje', odhaczona: false });
  s.listy = s.listy.filter(l => l !== c); lista(s, 'inna', [], { nazwa: 'C' });
  assert.deepEqual(L.poRozlaczeniu(s, b, DZIS).listy.map(l => l.id), ['b', 'c']); L.rozlaczListe(s, b, DZIS);
  assert.deepEqual(dop(we(s, 'a')), ['A', 'Moje']); assert.deepEqual(dop(we(s, 'b')), ['B']); assert.equal(we(s, 'c').nazwa, 'c (2)'); assert.equal(s.listy.length, 4);
  // dołączona drugi raz nie dubluje się
  L.polaczListy(s, we(s, 'a'), we(s, 'b'), DZIS); L.zArchiwum(s, we(s, 'a'), DZIS); we(s, 'a').dopisane.pop(); L.polaczListy(s, we(s, 'a'), we(s, 'b'), DZIS); L.rozlaczListe(s, we(s, 'b'), DZIS);
  assert.deepEqual(dop(we(s, 'a')), ['A']); assert.equal(s.listy.length, 4);
});
test('skład przechodzi przez wspólną bazę, a uszkodzony nie blokuje danych', () => {
  const s = stan(), a = lista(s, 'a', ['A'], { dodane: dod('p', { [A]: 100 }) }), b = lista(s, 'b', ['B']), stare = structuredClone(zrzut(s)); L.polaczListy(s, a, b, DZIS);
  const t = L.sprawdzStan(D.zDokumentow(structuredClone(D.naDokumenty(s)))); assert.deepEqual(we(t, 'b').sklad, b.sklad);
  const przed = D.naDokumenty(t); L.rozlaczListe(t, we(t, 'b'), DZIS); assert.deepEqual(zrzut(t), stare);
  assert.equal(D.roznice(przed, D.naDokumenty(t)).find(z => z.id === 'lista:b').dane.sklad, D.USUN);
  const z = structuredClone(s); we(z, 'b').sklad.listy[0].dopisane = 'źle'; L.sprawdzStan(z); assert.equal(we(z, 'b').sklad, undefined);
  assert.equal(L.poRozlaczeniu(z, we(z, 'b'), DZIS).dom, undefined); assert.deepEqual(L.rozlaczListe(z, we(z, 'b'), DZIS), []);
});
test('„Pilne!”: znika po kupieniu, przechodzi przy łączeniu i wraca przy rozłączaniu', () => {
  const s = stan(), a = lista(s, 'a', ['Kawa', 'Sól'], { dodane: dod('p', { [A]: 100, [B]: 50 }), pilne: { ['k-' + A]: true, 'd-ax0': true } }), b = lista(s, 'b', ['Kawa', 'Ser'], { dodane: dod('q', { [A]: 30 }) });
  assert.ok(L.maPilne(s, a, DZIS)); assert.ok(!L.maPilne(s, b, DZIS));
  kup(s, a, A); a.dopisane[0].odhaczona = true; assert.ok(!L.maPilne(s, a, DZIS)); a.kupione = {}; assert.ok(L.maPilne(s, a, DZIS)); a.dopisane[0].odhaczona = false;
  const przed = structuredClone(zrzut(s)); L.polaczListy(s, a, b, DZIS); assert.deepEqual(b.pilne, { ['k-' + A]: true, 'd-bx0': true });
  const t = structuredClone(s); L.rozlaczListe(t, we(t, 'b'), DZIS); assert.deepEqual(zrzut(t), przed, 'bez zmian po połączeniu');
  // zmienione na wspólnej liście i dopisane po połączeniu
  L.ustawPilne(b, 'k-' + A, false); L.ustawPilne(b, 'k-' + B, true); b.dopisane.push({ id: 'n', nazwa: 'Nowe', odhaczona: false }); L.ustawPilne(b, 'd-n', true);
  L.rozlaczListe(s, b, DZIS); assert.deepEqual(we(s, 'a').pilne, { 'd-ax0': true, ['k-' + B]: true }); assert.deepEqual(we(s, 'b').pilne, { 'd-n': true });
  // kupione i pilne na jednej, zwykłe na drugiej: zostaje zwykłe
  const c = lista(s, 'c', [], { dodane: dod('r', { [C]: 100 }), pilne: { ['k-' + C]: true } }), d = lista(s, 'd', [], { dodane: dod('t', { [C]: 40 }) }); kup(s, c, C); L.polaczListy(s, d, c, DZIS); assert.ok(!L.maPilne(s, c, DZIS));
  assert.equal(L.sprawdzStan({ ...structuredClone(s), listy: [{ ...structuredClone(a), pilne: ['x'] }] }).listy[0].pilne, undefined);
});
