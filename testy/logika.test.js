import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import N from '../dodatki.js';
import * as L from '../logika.js';
import { odcisk } from '../narzedzia/wersja.js';
import { naTekst, zapamietaj, zGita } from '../narzedzia/baza.js';
import { policz, WARTOSCI } from '../narzedzia/wartosci.js';
import { AKTUALIZACJA } from '../aktualizacja.js';
import { NUMER, NOWOSCI } from '../nowosci.js';

const plik = () => JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)));
const stan = () => { const s = L.nowyStan(); L.dolacz(s, plik()); return s; };
const przepis = (id, posilki, poziom = 1, skladniki = []) => ({ id, nazwa: id, posilki, poziom, porcje: 2, skladniki, opis: '' });
const reczny = id => ({ przepis: id, reczny: true });

test('plik z przepisami jest poprawny', () => { L.sprawdzBaze(plik()); L.sprawdzStan(stan()); });

test('wersja w sw.js zgadza się z plikami (npm run wersja)', () => {
  assert.ok(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`'${odcisk()}'`));
  assert.ok(Date.parse(AKTUALIZACJA) > Date.parse('2027-01-01T12:00:00Z'));
});

test('tydzień zaczyna się w poniedziałek, także na przełomie roku i przy zmianie czasu', () => {
  assert.equal(L.poniedzialek('2027-01-01'), '2026-12-28');
  assert.equal(L.poniedzialek('2026-12-28'), '2026-12-28');
  assert.equal(L.poniedzialek('2027-01-03'), '2026-12-28');
  assert.equal(L.przesun('2027-03-22', 7), '2027-03-29');
});

test('w dzień pracy losowane są tylko szybkie, w wolny dowolne', () => {
  const s = stan(), wolne = new Set();
  for (let i = 0; i < 200; i++) {
    const t = L.nowyTydzien(); L.losujTydzien(s.przepisy, t);
    for (const d of t.dni) for (const m in L.POSILKI) {
      const p = L.znajdz(s, d[m].przepis);
      assert.ok(p.posilki.includes(m));
      if (d.praca) assert.equal(p.poziom, 1); else wolne.add(p.poziom);
    }
  }
  assert.deepEqual([...wolne].sort(), [1, 2, 3]);
});

test('losowanie tygodnia nie rusza wybranych ręcznie, także celowo pustych', () => {
  const s = stan(), t = L.nowyTydzien();
  t.dni[0].o = reczny('schabowy'); t.dni[1].k = reczny(null);
  L.losujTydzien(s.przepisy, t);
  assert.deepEqual(t.dni[0].o, reczny('schabowy'));
  assert.deepEqual(t.dni[1].k, reczny(null));
});

test('ponowne losowanie zmienia danie, a jedyne pasujące zostawia', () => {
  const t = L.nowyTydzien(), a = przepis('a', ['o']), b = przepis('b', ['o']);
  t.dni[0].o = reczny('a');
  L.losujPosilek([a, b], t, 0, 'o'); assert.deepEqual(t.dni[0].o, { przepis: 'b', reczny: false });
  L.losujPosilek([b], t, 0, 'o'); assert.equal(t.dni[0].o.przepis, 'b');
  L.losujPosilek([], t, 0, 'o'); assert.equal(t.dni[0].o, null);
});

test('najpierw bez powtórki w dniu, potem najrzadziej użyte', () => {
  const t = L.nowyTydzien(), p = [przepis('a', ['o', 'k']), przepis('b', ['o', 'k']), przepis('c', ['o', 'k'])];
  t.dni[0].o = reczny('a');
  for (const i of [1, 2, 3]) t.dni[i].o = reczny('b');
  t.dni[4].o = reczny('c');
  L.losujPosilek(p, t, 0, 'k'); assert.equal(t.dni[0].k.przepis, 'c');
});

test('losowanie: cele kcal, dania z kłódką i poprzedni tydzień', () => {
  const s = stan(), T = '2027-01-04';
  s.osoby = [{ id: 'a', nazwa: 'A', kcal: 2000 }, { id: 'b', nazwa: 'B', kcal: 1600 }];
  const ids = t => t.dni.flatMap(d => ['s', 'o', 'k'].map(m => d[m].przepis));
  const pasuje = d => L.porcjeOsob(s, d).every(o => o.roznica === 0);
  let ziarno = 1; const los = () => (ziarno = ziarno * 48271 % 2147483647) / 2147483647; // powtarzalne losowanie
  let chybione = 0;
  for (let n = 0; n < 20; n++) {
    s.tygodnie = {}; L.losujZakres(s, T, '2027-01-17', los);
    const a = s.tygodnie[T], b = s.tygodnie['2027-01-11'];
    chybione += [...a.dni, ...b.dni].filter(d => !pasuje(d)).length;
    assert.ok(ids(b).filter(id => ids(a).includes(id)).length <= 2);
    // jedno danie: pasujące, jeśli jest takie wśród nieużytych w tygodniu
    for (const m of ['s', 'o', 'k']) {
      const uzyte = ids(a), d = a.dni[2], przed = d[m].przepis;
      const jest = s.przepisy.some(p => p.posilki.includes(m) && p.poziom === 1 && !uzyte.includes(p.id) && pasuje({ ...d, [m]: { przepis: p.id } }));
      L.losujPosilek(s.przepisy, a, 2, m, los, L.wskazowki(s, T));
      assert.ok(pasuje(d) || !jest); assert.ok(!uzyte.includes(d[m].przepis)); assert.notEqual(d[m].przepis, przed);
    }
  }
  assert.ok(chybione <= 14, `dni poza celem: ${chybione} z 280`);
  // bardzo lekki obiad z kłódką: reszta dnia wyrównuje, a kłódka zostaje
  const lekki = s.przepisy.filter(p => p.posilki.includes('o') && p.kcal).sort((x, y) => x.kcal - y.kcal)[0], t = L.nowyTydzien();
  t.dni[6].o = reczny(lekki.id); L.losujTydzien(s.przepisy, t, los, [6], L.wskazowki(s, T));
  assert.deepEqual(t.dni[6].o, reczny(lekki.id)); assert.ok(pasuje(t.dni[6]));
  // własny przepis bez kalorii nadal bierze udział
  assert.equal((t.dni[5].s = null, L.losujPosilek([przepis('x', ['s'])], t, 5, 's', Math.random, L.wskazowki(s, T)), t.dni[5].s.przepis), 'x');
});

test('losowanie tygodnia dobiera dania o wspólnych składnikach', () => {
  const s = stan(), T = '2027-01-04'; s.przepisy = s.przepisy.filter(p => !p.przyklad);
  let ziarno = 7; const los = () => (ziarno = ziarno * 48271 % 2147483647) / 2147483647;
  const ile = opcje => { let n = 0; for (let i = 0; i < 10; i++) { const t = L.nowyTydzien(); L.losujTydzien(s.przepisy, t, los, undefined, opcje); n += L.listaZakupow(s, t).filter(p => !s.produkty[p.id].wDomu).length; } return n / 10; };
  const zwykle = ile({}), krotsze = ile(L.wskazowki(s, T));
  assert.ok(krotsze < zwykle * 0.8, `${krotsze} z ${zwykle}`);
});

test('ulubione wypadają ok. dwa razy częściej, a lista zakupów prawie się nie wydłuża', () => {
  const s = stan(), T = '2027-01-04'; s.przepisy = s.przepisy.filter(p => !p.przyklad);
  let ziarno = 7; const los = () => (ziarno = ziarno * 48271 % 2147483647) / 2147483647;
  const lubiane = Object.keys(L.POSILKI).flatMap(m => s.przepisy.filter(p => p.posilki.includes(m)).filter((_, i) => i % 9 === 4).slice(0, 10).map(p => p.id));
  const proba = () => { let n = 0, pr = 0; for (let i = 0; i < 15; i++) { const t = L.nowyTydzien(); L.losujTydzien(s.przepisy, t, los, undefined, L.wskazowki(s, T)); n += t.dni.flatMap(d => Object.keys(L.POSILKI).map(m => d[m].przepis)).filter(id => lubiane.includes(id)).length; pr += L.listaZakupow(s, t).filter(p => !p.wDomu).length; } return [n, pr]; };
  const [przed, prod] = proba(); for (const id of lubiane) L.ustawUlubione(s, id, true); const [po, prodPo] = proba();
  assert.ok(po > przed * 1.5 && po < przed * 3.5, `${po} zamiast ${przed}`); assert.ok(prodPo < prod * 1.2, `${prodPo} z ${prod}`);
  // jeden posiłek: dwa losy
  const a = przepis('a', ['o']), b = przepis('b', ['o']), t = L.nowyTydzien(); let ile = 0;
  for (let i = 0; i < 900; i++) { t.dni[0].o = null; L.losujPosilek([a, b], t, 0, 'o', los, { ulubione: new Set(['b']) }); if (t.dni[0].o.przepis === 'b') ile++; }
  assert.ok(ile > 540 && ile < 660, String(ile));
  const stare = stan(); delete stare.ulubione; assert.deepEqual(L.sprawdzStan(stare).ulubione, []);
});
test('składniki przepisu na listę: porcje, zaokrąglenie i dania z menu', () => {
  const s = L.nowyStan(), T = '2027-01-04';
  s.produkty = { ser: { nazwa: 'Ser', jednostka: 'g', dzial: 'Nabiał', wDomu: false }, jajko: { nazwa: 'Jajko', jednostka: 'szt.', dzial: 'Nabiał', wDomu: false }, sol: { nazwa: 'Sól', jednostka: 'g', dzial: 'Przyprawy', wDomu: true } };
  s.przepisy = [przepis('a', ['o'], 1, [{ produkt: 'ser', ilosc: 100 }, { produkt: 'sol', ilosc: null }, { produkt: 'jajko', ilosc: 1 }])];
  s.przepisy[0].porcje = 2;
  assert.deepEqual(L.skladnikiNaListe(s, s.przepisy[0], 3, 'x'), { 'x-000': { produkt: 'ser', ilosc: 150 }, 'x-001': { produkt: 'jajko', ilosc: 1.5 } });
  s.tygodnie[T] = L.nowyTydzien(); s.tygodnie[T].dni[1].o = reczny('a');
  const l = L.nowaLista({ rodzaj: 'menu', od: T, doDnia: '2027-01-10' }, T);
  assert.deepEqual(L.daniaListy(s, l, T), ['a']); assert.deepEqual(L.daniaListy(s, l, '2027-01-06'), []);
  // produkty z przepisu sumują się z menu, a zaokrąglenie jest dopiero na końcu
  const ile = (x, d = T) => Object.fromEntries(L.produktyListy(s, x, d).map(p => [p.id, p.ilosc])), dodaj = (x, id, n = 3) => L.dodajNaListe(x, L.skladnikiNaListe(s, s.przepisy[0], n, id));
  s.listy = [l]; l.kupione = { ser: 100, jajko: 1 }; l.usuniete = ['jajko', 'sol'];
  assert.deepEqual(ile(l), { ser: 100, jajko: 1, sol: null });
  dodaj(l, 'x', 1);
  assert.deepEqual(ile(l), { ser: 150, jajko: 2, sol: null }); // 1 + 0,5
  assert.deepEqual(l.usuniete, ['sol'], 'usunięty produkt wraca, gdy potrzebuje go przepis');
  assert.equal(L.czyKupione(l, L.produktyListy(s, l, T).find(p => p.id === 'ser')), false, 'potrzeba więcej, niż kupiono');
  dodaj(l, 'y', 1); assert.deepEqual(ile(l), { ser: 200, jajko: 2, sol: null }); // 1 + 0,5 + 0,5
  assert.deepEqual(ile(l, '2027-01-06'), { ser: 100, jajko: 1 }, 'dania z minionych dni odpadają, dodane zostają');
  L.sprawdzStan(s); assert.ok(L.naListach(s, 'ser') && !L.naListach(s, 'sol'));
  // archiwum zamraża sumę, a przywrócenie nie dolicza niczego drugi raz
  L.doArchiwum(s, l, T); assert.equal(ile(l).ser, 200); s.tygodnie[T].dni[1].o = null; assert.equal(ile(l).ser, 200);
  const k = L.kopiaPozycji(s, l, T, 'k'); assert.deepEqual(k, { dopisane: [], dodane: { 'k-000': { produkt: 'jajko', ilosc: 2 }, 'k-001': { produkt: 'ser', ilosc: 200 } } });
  L.zArchiwum(s, l, T); assert.equal(ile(l).ser, 100);
  // lista dodatkowa: ten sam produkt z dwóch przepisów jest raz
  const d = L.nowaLista({ rodzaj: 'dodatkowa', nazwa: 'Lidl' }, T); dodaj(d, 'x'); dodaj(d, 'y');
  assert.deepEqual(ile(d), { ser: 300, jajko: 3 }); assert.deepEqual(L.postep(s, d, T), { razem: 2, zostalo: 2 }); assert.match(L.tekstListy(s, d, T), /NABIAŁ\n☐ Jajko – 3 szt\.\n☐ Ser – 300 g/);
  s.listy = [{ ...d, dodane: { a: { produkt: 'ser', ilosc: 'dużo' } } }]; assert.throws(() => L.sprawdzStan(s));
});

test('numer tygodnia: także na przełomie roku', () => {
  for (const [t, rok, numer] of [['2027-02-22', '2027', 8], ['2026-12-28', '2026/2027', 53], ['2027-01-04', '2027', 1], ['2027-03-29', '2027', 13], ['2024-12-30', '2024/2025', 1]])
    assert.deepEqual(L.numerTygodnia(t), { rok, numer });
});

test('lista: sumuje po produkcie i dopiero wtedy zaokrągla', () => {
  const s = L.nowyStan();
  s.produkty = { cebula: { nazwa: 'Cebula', jednostka: 'szt.', dzial: 'Warzywa i owoce', wDomu: false }, ser: { nazwa: 'Ser', jednostka: 'g', dzial: 'Nabiał', wDomu: false }, sol: { nazwa: 'Sól', jednostka: 'g', dzial: 'Przyprawy', wDomu: true } };
  s.przepisy = [przepis('a', ['o'], 1, [{ produkt: 'cebula', ilosc: 0.25 }, { produkt: 'ser', ilosc: 33 }, { produkt: 'sol', ilosc: null }])];
  const t = L.nowyTydzien(); t.porcje = 2;
  t.dni[0].o = reczny('a'); t.dni[1].o = reczny('a');
  const l = L.listaZakupow(s, t), il = Object.fromEntries(l.map(p => [p.id, p.ilosc]));
  assert.deepEqual(il, { cebula: 1, ser: 70, sol: null });
  t.porcje = 3; assert.equal(L.listaZakupow(s, t).find(p => p.id === 'ser').ilosc, 100);
  assert.deepEqual(L.pogrupuj(l).map(g => g.nazwa), ['Warzywa i owoce', 'Nabiał', 'Sprawdź, czy jest w domu']);
});

test('odhaczony produkt wraca, gdy potrzeba go więcej', () => {
  const t = L.nowyTydzien(); t.kupione.ser = 100;
  assert.ok(L.czyKupione(t, { id: 'ser', ilosc: 80 }));
  assert.ok(!L.czyKupione(t, { id: 'ser', ilosc: 200 }));
  assert.ok(!L.czyKupione(t, { id: 'chleb', ilosc: null }));
});

test('usunięte z listy znikają tylko w tym tygodniu, starsze dane dają się wczytać', () => {
  const s = stan(), t = s.tygodnie['2026-12-28'] = L.nowyTydzien(); t.dni[0].o = reczny('schabowy');
  t.usuniete.push('schab');
  const l = L.listaZakupow(s, t);
  assert.ok(l.some(p => p.id === 'schab')); assert.ok(!L.naLiscie(t, l).some(p => p.id === 'schab'));
  delete t.usuniete; L.sprawdzStan(s); assert.deepEqual(t.usuniete, []);
});

test('dołączanie pliku nie przywraca usuniętych i nie nadpisuje zmian', () => {
  const s = stan(); L.usunPrzepisy(s, ['omlet']); s.przepisy[0].nazwa = 'Zmieniona';
  const p = plik(); p.przepisy.push({ ...przepis('nowy', ['o'], 1, [{ produkt: 'ryz', ilosc: 100 }]) });
  assert.equal(L.dolacz(s, p), 1);
  assert.ok(!L.znajdz(s, 'omlet')); assert.equal(s.przepisy[0].nazwa, 'Zmieniona'); assert.ok(L.znajdz(s, 'nowy'));
});

test('usunięcie przepisu czyści plan', () => {
  const s = stan(), t = s.tygodnie['2026-12-28'] = L.nowyTydzien(); t.dni[2].k = reczny('omlet');
  assert.equal(L.ileRazyWPlanie(s, 'omlet'), 1); L.usunPrzepisy(s, ['omlet']); assert.equal(t.dni[2].k, null);
});

test('kalorie: porcje do celu osoby, granice i dni bez kompletu', () => {
  const s = stan(), d = L.nowyTydzien().dni[0];
  for (const [m, k] of [['s', 400], ['o', 544], ['k', 456]]) { s.przepisy.push({ ...przepis('x' + m, [m], 1, [{ produkt: 'ryz', ilosc: 300 }]), kcal: k }); d[m] = reczny('x' + m); }
  s.osoby = [{ id: 'a', nazwa: 'A', kcal: 1800 }, { id: 'b', nazwa: 'B', kcal: 2400 }, { id: 'c', nazwa: 'C', kcal: 700 }, { id: 'd', nazwa: 'D', kcal: null }];
  assert.deepEqual(L.porcjeOsob(s, d).map(o => [+o.porcja.toFixed(3), o.roznica]), [[1.286, 0], [1.5, 300], [0.7, -280], [1, 0]]);
  s.osoby = s.osoby.slice(0, 1);
  const t = L.nowyTydzien(); t.dni[0] = d;
  assert.equal(L.listaZakupow(s, t)[0].ilosc, 580); // 3 posiłki * 150 g * 1,2857 = 578,6
  L.znajdz(s, 'xo').kcal = null; assert.equal(L.porcjeDnia(s, t, d), 1);
  L.znajdz(s, 'xo').kcal = 544; d.k = null; assert.equal(L.porcjeDnia(s, t, d), 1);
  s.osoby = []; assert.equal(L.porcjeDnia(s, t, d), 2); // domyślnie dwie osoby
});

test('kalorie z pliku uzupełniają stare przepisy, ale nie nadpisują zmian', () => {
  const s = stan(); delete L.znajdz(s, 'pizza-z-batatu').kcal; L.znajdz(s, 'bolognese-tofu').kcal = null; L.znajdz(s, 'omlet').kcal = 111;
  L.dolacz(s, plik());
  assert.equal(L.znajdz(s, 'pizza-z-batatu').kcal, 544); assert.equal(L.znajdz(s, 'bolognese-tofu').kcal, null); assert.equal(L.znajdz(s, 'omlet').kcal, 111);
});

test('osoby: kontrola danych', () => {
  assert.deepEqual(L.sprawdzOsobe(' Ala ', '1800').osoba, { nazwa: 'Ala', kcal: 1800 }); assert.equal(L.sprawdzOsobe('Ala', '').osoba.kcal, null);
  for (const [n, k] of [['', '1800'], ['Ala', '20'], ['Ala', 'x'], ['Ala', '99999']]) assert.ok(L.sprawdzOsobe(n, k).blad);
  const s = stan(); delete s.osoby; assert.deepEqual(L.sprawdzStan(s).osoby, []);
});

test('zakres dat przez dwa tygodnie i puste dni', () => {
  const s = stan(), a = '2026-12-28', b = '2027-01-04', t = s.tygodnie[b] = L.nowyTydzien();
  t.dni[0].pusty = true; t.dni[0].o = { przepis: 'schabowy', reczny: false };
  L.losujZakres(s, '2027-01-02', '2027-01-06');
  assert.deepEqual(s.tygodnie[a].dni.map(d => !!d.o), [false, false, false, false, false, true, true]);
  assert.deepEqual(t.dni.map(d => !!d.s), [false, true, true, false, false, false, false]);
  assert.equal(t.dni[0].o.przepis, 'schabowy'); // wróci, gdy dzień przestanie być pusty
  const x = L.nowyTydzien(); x.dni[0] = { ...t.dni[0] }; assert.deepEqual(L.listaZakupow(s, x), []);
  x.dni[0].pusty = false; assert.ok(L.listaZakupow(s, x).length);
  assert.equal(L.sprawdzZakres('2027-01-02', '2027-01-02'), '');
  for (const [o, d] of [['', '2027-01-02'], ['2027-01-03', '2027-01-02'], ['2027-01-01', '2028-01-01']]) assert.ok(L.sprawdzZakres(o, d));
  delete t.dni[1].pusty; L.sprawdzStan(s); assert.equal(t.dni[1].pusty, false);
});

test('lista na zakres dat: tylko te dni, porcje swojego tygodnia', () => {
  const s = stan(), a = s.tygodnie['2026-12-28'] = L.nowyTydzien(), b = s.tygodnie['2027-01-04'] = L.nowyTydzien();
  s.przepisy.push(przepis('r', ['o'], 1, [{ produkt: 'ryz', ilosc: 200 }])); // 100 g na porcję
  for (const d of [...a.dni, ...b.dni]) d.o = reczny('r');
  a.porcje = 3; b.porcje = 2;
  const ile = (o, d) => L.listaZakresu(s, o, d)[0]?.ilosc;
  assert.equal(ile('2027-01-02', '2027-01-04'), 300 + 300 + 200);
  assert.equal(ile('2026-12-28', '2027-01-03'), L.listaZakupow(s, a)[0].ilosc);
  assert.deepEqual(L.listaZakresu(s, '2027-02-01', '2027-02-09'), []);
});

test('„Inne” nie są losowane', () => {
  const t = L.nowyTydzien(); L.losujTydzien([przepis('ogorki', ['i'])], t);
  assert.ok(t.dni.every(d => !d.s && !d.o && !d.k));
});

test('ilości', () => {
  assert.equal(L.doGotowania(1.29, 'szt.'), 1.5); assert.equal(L.doGotowania(0.25, 'szt.'), 0.25); assert.equal(L.doGotowania(192.86, 'g'), 193);
  assert.equal(L.czytajIlosc('1,5'), 1.5); assert.equal(L.czytajIlosc(' '), null);
  for (const x of ['0', '-2', 'dwa', '1,2,3']) assert.ok(Number.isNaN(L.czytajIlosc(x)));
  assert.equal(L.zapisIlosci(1250, 'g'), '1,25 kg'); assert.equal(L.zapisIlosci(0.5, 'szt.'), '0,5 szt.'); assert.equal(L.zapisIlosci(null, 'g'), '');
});

test('formularz przepisu i błędne dane', () => {
  const sz = { id: 'x', nazwa: ' Zupa ', posilki: ['k', 'o'], poziom: 1, porcje: 4, opis: '', skladniki: [{ produkt: 'ryz', ilosc: '0,5' }, { produkt: '', ilosc: '' }] };
  const w = L.sprawdzPrzepis(sz).przepis;
  assert.equal(w.nazwa, 'Zupa'); assert.deepEqual(w.posilki, ['o', 'k']); assert.deepEqual(w.skladniki, [{ produkt: 'ryz', ilosc: 0.5 }]);
  assert.equal(L.sprawdzPrzepis({ ...sz, nazwa: '', posilki: [], skladniki: [] }).bledy.length, 3);
  const s = stan(); s.przepisy[0].skladniki[0].produkt = 'brak'; assert.throws(() => L.sprawdzBaze(s));
  const t = L.nowyTydzien(); t.dni[0].s = reczny(s.przepisy[0].id); L.sprawdzStan(s);
  assert.ok(L.listaZakupow(s, t).some(p => p.nazwa === 'Usunięty produkt'));
  assert.throws(() => L.sprawdzBaze({}));
});

test('kasowanie tygodnia usuwa także dania ręczne, zostawia rodzaj dni i zakupy', () => {
  const t = L.nowyTydzien(); t.dni[0].s = { przepis: 'a', reczny: true }; t.dni[1].o = { przepis: 'b', reczny: false }; t.dni[1].pusty = true; t.dni[2].praca = false; t.kupione.ser = 1;
  L.wyczyscTydzien(t);
  assert.ok(t.dni.every(d => !d.s && !d.o && !d.k)); assert.equal(t.dni[1].pusty, true); assert.equal(t.dni[2].praca, false); assert.deepEqual(t.kupione, { ser: 1 });
});

test('źródło: ma je każdy prawdziwy przepis, dociera do wczytanych, zmienione w telefonie zostaje', () => {
  for (const p of plik().przepisy) assert.equal(!!p.zrodlo?.nazwa, !p.przyklad, p.nazwa);
  const s = stan(), [a, b, c] = s.przepisy.filter(p => p.zrodlo), wzor = id => plik().przepisy.find(p => p.id === id).zrodlo;
  delete a.zrodlo; b.zrodlo = { nazwa: 'Od babci', wlasne: true }; c.zrodlo = { nazwa: 'Stara nazwa' };
  a.opis = 'Mój opis'; b.opis = 'Gotuj.\n\nŹródło: okiemdietetyka.pl, „Dieta 2000 kcal” (Viola Urban).';
  const p = plik(); (p.poprzednie ??= {})[c.id] = { zrodlo: [L.skrot({ nazwa: 'Stara nazwa' })] };
  L.dolacz(s, p);
  assert.deepEqual(a.zrodlo, wzor(a.id)); assert.equal(a.opis, 'Mój opis');
  assert.equal(b.zrodlo.nazwa, 'Od babci'); assert.equal(b.opis, 'Gotuj.'); assert.deepEqual(c.zrodlo, wzor(c.id));
  const { przepis } = L.sprawdzPrzepis({ ...b, kcal: '', skladniki: b.skladniki.map(x => ({ produkt: x.produkt, ilosc: '' })) });
  assert.deepEqual(przepis.zrodlo, b.zrodlo);
  b.zrodlo = { nazwa: 'x', link: 'javascript:alert(1)' };
  assert.throws(() => L.sprawdzBaze(s), /źródło/);
});

test('przepis z pliku odświeża się w telefonie, o ile nikt go nie zmienił', () => {
  const s = stan(), p = plik(), stary = plik(), x = (id, b = p) => b.przepisy.find(q => q.id === id);
  // dwie kolejne poprawki w pliku; telefon pamięta wersję sprzed obu
  x('bigos', stary).opis = 'Bardzo stary'; x('bigos', stary).kcal = 1; L.znajdz(s, 'bigos').opis = 'Bardzo stary'; L.znajdz(s, 'bigos').kcal = 1;
  zapamietaj(p, stary);
  x('bigos').skladniki.push({ produkt: 'nowy-produkt', ilosc: 5 }); p.produkty['nowy-produkt'] = { nazwa: 'Nowy', jednostka: 'g', dzial: 'Suche', wDomu: false };
  zapamietaj(p, plik()); p.produkty.ryz = { ...p.produkty.ryz, dzial: 'Inne', alergeny: [] }; zapamietaj(p, plik());
  x('gyros').opis = 'Z pliku'; L.znajdz(s, 'gyros').porcje = 7; L.znajdz(s, 'keks').zrodlo = { nazwa: 'Ciocia', wlasne: true }; x('keks').opis = 'Nowy keks'; zapamietaj(p, plik());
  s.produkty.makaron.nazwa = 'Mój makaron'; delete s.produkty.makaron.alergeny; // tak samo robi formularz produktu
  p.produkty.makaron = { ...p.produkty.makaron, dzial: 'Inne', alergeny: ['gluten'] }; zapamietaj(p, plik());
  assert.equal(L.dolacz(s, p), 0);
  assert.deepEqual(L.znajdz(s, 'bigos'), x('bigos')); assert.ok(s.produkty['nowy-produkt']);
  assert.equal(L.znajdz(s, 'gyros').porcje, 7); assert.notEqual(L.znajdz(s, 'gyros').opis, 'Z pliku');
  assert.equal(L.znajdz(s, 'keks').opis, 'Nowy keks'); assert.equal(L.znajdz(s, 'keks').zrodlo.nazwa, 'Ciocia');
  assert.equal(s.produkty.ryz.dzial, 'Inne'); assert.deepEqual(s.produkty.ryz.alergeny, []);
  assert.equal(s.produkty.makaron.nazwa, 'Mój makaron'); assert.equal(s.produkty.makaron.dzial, 'Inne'); assert.equal(s.produkty.makaron.alergeny, undefined);
});

test('telefon ze starszym plikiem nie cofa nowszych przepisów', () => {
  const s = stan(), nowy = plik(), b = nowy.przepisy.find(p => p.id === 'bigos'); b.opis = 'Nowszy'; b.zrodlo = { nazwa: 'Zeszyt', miejsce: 's. 5' }; zapamietaj(nowy, plik());
  L.dolacz(s, nowy); L.dolacz(s, plik());
  assert.equal(L.znajdz(s, 'bigos').opis, 'Nowszy'); assert.equal(L.znajdz(s, 'bigos').zrodlo.miejsce, 's. 5');
});

const poprzedni = zGita();
test('każda poprawka w pliku dociera do telefonów z ostatnio wysłaną wersją', { skip: !poprzedni }, () => {
  const s = L.nowyStan(), wzor = stan(); L.dolacz(s, poprzedni); L.dolacz(s, plik());
  for (const p of poprzedni.przepisy) assert.deepEqual(L.znajdz(s, p.id), L.znajdz(wzor, p.id), p.nazwa);
  for (const id in poprzedni.produkty) { assert.deepEqual(s.produkty[id], wzor.produkty[id], id); assert.equal(plik().produkty[id].jednostka, poprzedni.produkty[id].jednostka, `${id}: jednostki nie wolno zmieniać`); }
  assert.equal(naTekst(plik()), fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url), 'utf8'));
});

test('minione dni: bez losowania i bez zakupów, miniony tydzień nie ma czego losować', () => {
  assert.deepEqual(L.dniOd('2027-01-04', '2027-01-08'), [4, 5, 6]); assert.equal(L.dniOd('2027-01-11', '2027-01-08').length, 7); assert.equal(L.dniOd('2026-12-28', '2027-01-08').length, 0);
  const s = stan(), t = L.nowyTydzien(), dni = L.dniOd('2027-01-04', '2027-01-08');
  L.losujTydzien(s.przepisy, t, Math.random, dni);
  assert.ok(t.dni.slice(0, 4).every(d => !d.s && !d.o && !d.k)); assert.ok(t.dni.slice(4).every(d => d.s && d.o && d.k));
  const w = L.nowyTydzien(); w.dni[0].o = reczny('schabowy'); w.dni[5].o = reczny('bigos');
  assert.ok(L.listaZakupow(s, w).some(p => p.id === 'schab')); assert.ok(!L.listaZakupow(s, w, dni).some(p => p.id === 'schab')); assert.ok(L.listaZakupow(s, w, dni).some(p => p.id === 'kapusta-kiszona'));
});

test('szukanie: po składnikach, bez polskich znaków i z inną końcówką', () => {
  const s = stan(), ile = f => s.przepisy.filter(p => L.pasuje(L.tekstPrzepisu(s, p), f)).map(p => p.id);
  const zeSkladnikiem = (...ids) => s.przepisy.filter(p => p.skladniki.some(x => ids.includes(x.produkt))).map(p => p.id);
  for (const id of zeSkladnikiem('dynia', 'puree-dynia')) assert.ok(ile('dynia').includes(id), id);
  for (const id of zeSkladnikiem('losos', 'losos-wedzony')) for (const f of ['łosoś', 'LOSOS']) assert.ok(ile(f).includes(id), id);
  for (const id of zeSkladnikiem('jajka')) assert.ok(ile('jajko').includes(id), id);
  assert.deepEqual(ile('dynią'), ile('dynia')); assert.equal(ile('').length, s.przepisy.length); assert.equal(ile('zzz').length, 0);
  assert.ok(ile('makaron szpinak').length < ile('makaron').length); assert.ok(ile('okiem diet').length >= 50);
  assert.ok(!L.pasuje(L.bezOgonkow('Papryka'), 'ryż'));
});

test('dodatkowe pola przepisu i alergeny: kontrola, edycja, wyliczanie ze składników', () => {
  const s = stan(), p = { ...structuredClone(L.znajdz(s, 'bigos')), id: 'x', krotkiOpis: 'Opis', kategoria: 'Zupy', podkategoria: 'kremy', czas: { razem: 30, gotowanie: 20 }, temperatura: 180, makro: { bialko: 10, tluszcze: 0, weglowodany: 5.5 }, wartosci: 'strona', zamienniki: 'Tofu.' };
  s.przepisy.push(p); L.sprawdzBaze(s);
  const { przepis } = L.sprawdzPrzepis({ ...p, skladniki: p.skladniki.map(x => ({ produkt: x.produkt, ilosc: x.ilosc ?? '' })) });
  assert.deepEqual(przepis, p);
  for (const zle of [{ czas: { razem: 0 } }, { temperatura: '180' }, { makro: { bialko: 1 } }, { wartosci: 'inne' }, { kategoria: '' }, { zamienniki: 5 }]) { const t = stan(); t.przepisy.push({ ...p, ...zle }); assert.throws(() => L.sprawdzBaze(t), JSON.stringify(zle)); }
  const m = L.nowyStan(); m.produkty = { a: { nazwa: 'Ser', jednostka: 'g', dzial: 'Nabiał', wDomu: false, alergeny: ['mleko'] }, b: { nazwa: 'Chleb', jednostka: 'g', dzial: 'Pieczywo', wDomu: false, alergeny: ['gluten'] }, c: { nazwa: 'Moje', jednostka: 'g', dzial: 'Inne', wDomu: false } };
  assert.deepEqual(L.alergeny(m, przepis_('a', 'b')), { lista: ['gluten', 'mleko'], nieznane: [] }); assert.deepEqual(L.alergeny(m, przepis_('a', 'c')), { lista: ['mleko'], nieznane: ['Moje'] });
  m.produkty.a.alergeny = ['laktoza']; assert.throws(() => L.sprawdzBaze(m), /produkt/);
});
const przepis_ = (...ids) => przepis('y', ['o'], 1, ids.map(produkt => ({ produkt, ilosc: 1 })));

test('przepisy z internetu: komplet pól, kroki, link do oryginału, bez duplikatów', () => {
  const b = plik(), zeStron = b.przepisy.filter(p => p.kategoria), bez = f => { const l = b.przepisy.map(f).filter(Boolean); return l.filter((x, i) => l.indexOf(x) !== i); };
  assert.ok(zeStron.length >= 130);
  assert.deepEqual(bez(p => L.bezOgonkow(p.nazwa).replace(/[^a-z0-9]+/g, ' ')), []);
  assert.deepEqual(bez(p => p.kategoria && p.zrodlo.link), []);
  for (const p of zeStron) {
    assert.ok(p.krotkiOpis && p.podkategoria && p.kcal && p.makro && p.wartosci, p.nazwa);
    assert.match(p.zrodlo.link, /^https:/, p.nazwa); assert.match(p.opis, /^1\. .+\n2\. /, p.nazwa);
    assert.equal(!!p.kcalSzacunek, p.wartosci !== 'strona', p.nazwa);
    const zMakro = p.makro.bialko * 4 + p.makro.tluszcze * 9 + p.makro.weglowodany * 4; // reszta to najwyżej alkohol i zaokrąglenia
    assert.ok(Math.abs(zMakro / p.kcal - 1) < 0.2, `${p.nazwa}: ${p.kcal} kcal, a z makroskładników ${zMakro}`);
  }
});

test('kalorie „wyliczone” zgadzają się ze składnikami', () => {
  const b = plik(), lista = b.przepisy.filter(p => p.wartosci === 'wyliczone');
  assert.ok(lista.length > 50);
  for (const p of lista) {
    const [kcal, ...makro] = policz(p, b.produkty);
    assert.equal(p.kcal, Math.round(kcal / 5) * 5, p.nazwa); assert.deepEqual(Object.values(p.makro), makro.map(Math.round), p.nazwa);
  }
});

test('szukanie „wysokobiałkowe”: co najmniej 20 g białka i 20% energii', () => {
  const s = stan(), p = { ...s.przepisy[0], kcal: 500, makro: { bialko: 25, tluszcze: 20, weglowodany: 55 } };
  assert.ok(L.pasuje(L.tekstPrzepisu(s, p), 'wysokobiałkowe'));
  assert.ok(!L.wysokobialkowy({ ...p, kcal: 520 })); assert.ok(!L.wysokobialkowy({ ...p, kcal: 300, makro: { ...p.makro, bialko: 19 } })); assert.ok(!L.wysokobialkowy({ kcal: 300 }));
});

test('szukanie produktu: bez polskich znaków, najpierw nazwy zaczynające się od frazy', () => {
  const p = nazwa => ({ nazwa, jednostka: 'g', dzial: 'Inne', wDomu: false });
  const stan = { produkty: { a: p('Biała kapusta'), b: p('Kapusta kiszona'), c: p('Śmietana 18%'), d: p('Kapusta') } };
  const szukaj = f => L.szukajProduktow(stan, f).map(x => x.id).join('');
  assert.equal(szukaj('kapus'), 'dba');
  assert.equal(szukaj('SMIET'), 'c');
  assert.equal(szukaj(' '), 'adbc');
  assert.equal(szukaj('xyz'), '');
});

test('przepisu z pliku nie da się usunąć, można go ukryć; własny i przykładowy da się usunąć', () => {
  const s = stan(), id = 'dorsz-z-cukinia', t = s.tygodnie['2026-12-28'] = L.nowyTydzien();
  t.dni[0].o = reczny(id); s.przepisy.push(przepis('moj-abc12', ['o']));
  L.usunPrzepisy(s, [id, 'moj-abc12', 'omlet']);
  assert.ok(L.znajdz(s, id)); assert.ok(!L.znajdz(s, 'moj-abc12')); assert.ok(!L.znajdz(s, 'omlet')); assert.equal(t.dni[0].o.przepis, id);
  const widac = () => L.widoczne(s).some(p => p.id === id);
  L.ukryj(s, id); L.ukryj(s, id);
  assert.ok(!widac()); assert.deepEqual(s.ukryte, [id]); assert.ok(L.listaZakupow(s, t).length); // ułożone menu zostaje
  for (const p of s.przepisy) if (p.id !== id && p.id !== 'schabowy') L.ukryj(s, p.id);
  L.losujZakres(s, '2027-01-04', '2027-01-10');
  assert.ok(s.tygodnie['2027-01-04'].dni.every(d => [null, 'schabowy'].includes(d.o?.przepis ?? null)));
  L.dolacz(s, plik()); assert.ok(!widac()); // plik nie odkrywa
  L.ukryj(s, id, false); assert.ok(widac());
  const stare = stan(); delete stare.ukryte; assert.deepEqual(L.sprawdzStan(stare).ukryte, []);
});

test('sztuki i gramy: wpisywanie w obu jednostkach, lista sumuje razem', () => {
  const s = stan(), chleb = s.produkty['chleb-tostowy'];
  assert.deepEqual([chleb.jednostka, chleb.waga, chleb.kcal], ['kromki', 30, 81]);
  assert.equal(L.drugaJednostka(chleb), 'g'); assert.equal(L.drugaJednostka(s.produkty.ziemniaki), 'szt.'); assert.equal(L.drugaJednostka(s.produkty.mleko), '');
  assert.equal(L.naJednostke(60, 'g', chleb), 2); assert.equal(L.naJednostke(2, undefined, chleb), 2); assert.equal(L.naJednostke(3, 'szt.', s.produkty.ziemniaki), 300);
  assert.equal(L.drugaMiara(2, chleb), 'ok. 60 g'); assert.equal(L.drugaMiara(300, s.produkty.ziemniaki), 'ok. 3 szt.'); assert.equal(L.drugaMiara(null, chleb), '');
  const szkic = (ilosc, jm, kcal = '') => ({ id: 'a', nazwa: 'A', posilki: ['s'], poziom: 1, porcje: 2, opis: '', kcal, skladniki: [{ produkt: 'chleb-tostowy', ilosc, jm }] });
  const a = L.sprawdzPrzepis(szkic('120', 'g'), s).przepis, b = L.sprawdzPrzepis(szkic('4', 'kromki'), s).przepis;
  assert.deepEqual(a, b); assert.deepEqual([a.kcal, a.kcalSzacunek, a.wartosci, a.skladniki[0].ilosc], [162, true, 'wyliczone', 4]);
  assert.equal(L.sprawdzPrzepis(szkic('4', 'kromki', '500'), s).przepis.kcal, 500); // wpisane ręcznie ma pierwszeństwo
  assert.equal(L.sprawdzPrzepis(szkic(''), s).przepis.kcal, null);
  s.przepisy.push(a); const t = s.tygodnie['2026-12-28'] = L.nowyTydzien(); t.dni[0].s = reczny('a'); t.dni[1].s = reczny('a');
  assert.equal(L.listaZakupow(s, t).find(p => p.id === 'chleb-tostowy').ilosc, 8);
});
test('kalorie ze składników: brakujące są wypisane, przyprawy pominięte', () => {
  const s = stan(); s.produkty.moj = { nazwa: 'Mój', jednostka: 'g', dzial: 'Inne', wDomu: false };
  const w = L.policzKalorie(s, [{ produkt: 'maslo', ilosc: '10' }, { produkt: 'moj', ilosc: '5' }, { produkt: 'ser', ilosc: '' }, { produkt: 'sol', ilosc: '' }, { produkt: '', ilosc: '' }], 1);
  assert.deepEqual(w, { kcal: 74, brak: ['moj'], bezIlosci: [s.produkty.ser.nazwa] });
  for (const p of Object.values(plik().produkty)) assert.ok(p.dzial === 'Przyprawy' || Number.isFinite(p.kcal), 'brak kcal: ' + p.nazwa);
  for (const [id, p] of Object.entries(plik().produkty)) if (WARTOSCI[id]) assert.equal(p.kcal, WARTOSCI[id][0], id);
});
test('dane z okna produktu: kalorie ze 100 g albo z jednej sztuki', () => {
  const c = o => L.czytajProdukt({ waga: '', sztuka: 'kromki', kcal: '', na: '100', ...o });
  assert.deepEqual(c({ jednostka: 'kromki', waga: '30', kcal: '270' }), { waga: 30, kcal: 81 });
  assert.deepEqual(c({ jednostka: 'kromki', kcal: '81', na: '1' }), { waga: null, kcal: 81 });
  assert.deepEqual(c({ jednostka: 'g', waga: '30', kcal: '81', na: '1' }), { waga: 30, kcal: 270, sztuka: 'kromki' });
  assert.deepEqual(c({ jednostka: 'ml', waga: '30', kcal: '0' }), { waga: null, kcal: 0 });
  assert.match(c({ jednostka: 'szt.', kcal: '100' }).blad, /ile gramów/); assert.ok(c({ jednostka: 'g', waga: 'x' }).blad); assert.ok(c({ jednostka: 'g', kcal: 'x' }).blad);
});
test('plik uzupełnia wagę i kalorie, nie dokłada drugiego takiego samego produktu i nie nadpisuje zmian człowieka', () => {
  const s = stan(), p = plik(); s.znane = s.znane.filter(x => x !== 'p:chleb-tostowy'); delete s.produkty['chleb-tostowy'];
  s.produkty['chleb-tostowy-x1'] = { nazwa: 'chleb tostowy', jednostka: 'g', dzial: 'Pieczywo', wDomu: false };
  delete s.produkty.cebula.waga; delete s.produkty.cebula.kcal; s.produkty.pomidor.waga = 90; s.produkty.papryka.kcal = null;
  L.dolacz(s, p); L.sprawdzStan(s);
  assert.ok(!s.produkty['chleb-tostowy']);
  const moj = s.produkty['chleb-tostowy-x1']; assert.deepEqual([moj.waga, moj.sztuka, moj.kcal], [30, 'kromki', 270]);
  assert.deepEqual([s.produkty.cebula.waga, s.produkty.cebula.kcal, s.produkty.pomidor.waga, s.produkty.papryka.kcal], [100, 38, 90, null]);
  assert.ok(Object.values(s.produkty).every(x => Object.values(x).every(v => v !== undefined))); // Firestore nie przyjmuje undefined
});

test('listy: nazwa z dat, archiwum po miesiącu, przywracanie', () => {
  const menu = (od, doDnia, x = {}) => L.nowaLista({ rodzaj: 'menu', od, doDnia, ...x }, '2027-01-01'), dod = (zmiana, x = {}) => L.nowaLista({ rodzaj: 'dodatkowa', ...x }, zmiana);
  assert.equal(L.nazwaListy(menu('2027-01-04', '2027-01-10')), '4 – 10 sty'); assert.equal(L.nazwaListy(menu('2026-12-28', '2027-01-03')), '28 gru – 3 sty');
  assert.equal(L.nazwaListy(menu('2027-01-04', '2027-01-04')), '4 sty'); assert.equal(L.nazwaListy(dod('2027-01-01')), 'Lista zakupów'); assert.equal(L.nazwaListy(dod('2027-01-01', { nazwa: 'Drogeria' })), 'Drogeria');
  assert.deepEqual(['2027-01-31', '2026-12-31', '2027-03-15'].map(L.zaMiesiac), ['2027-02-28', '2027-01-31', '2027-04-15']);
  const l = menu('2027-01-04', '2027-01-10'); assert.ok(!L.wArchiwum(l, '2027-02-10')); assert.ok(L.wArchiwum(l, '2027-02-11'));
  l.przywrocona = '2027-02-11'; assert.ok(!L.wArchiwum(l, '2027-03-11')); assert.ok(L.wArchiwum(l, '2027-03-12'));
  const d = dod('2027-01-05'); assert.ok(!L.wArchiwum(d, '2027-02-05')); assert.ok(L.wArchiwum(d, '2027-02-06'));
  const s = L.nowyStan(); s.listy = [menu('2026-12-28', '2027-01-03', { id: 'stara' }), d, menu('2027-01-11', '2027-01-17', { id: 'przyszla' }), menu('2027-01-04', '2027-01-10', { id: 'teraz' })]; d.id = 'dod';
  assert.deepEqual(L.ulozListy(s.listy, '2027-01-05').map(x => x.id), ['teraz', 'przyszla', 'dod', 'stara']);
  assert.deepEqual(L.listyNaDni(s, '2027-01-10', '2027-01-11', '2027-01-05').map(x => x.id), ['przyszla', 'teraz']); assert.deepEqual(L.listyNaDni(s, '2027-01-18', '2027-01-20', '2027-01-05'), []);
});
test('lista idzie za menu, odhaczenia zostają, a postęp nie liczy rzeczy z domu', () => {
  const s = stan(), t = s.tygodnie['2027-01-04'] = L.nowyTydzien(), l = L.nowaLista({ rodzaj: 'menu', od: '2027-01-04', doDnia: '2027-01-10' }, '2027-01-04'), dzis = '2027-01-04';
  s.listy.push(l); assert.deepEqual(L.postep(s, l, dzis), { razem: 0, zostalo: 0 });
  t.dni[0].o = reczny('schabowy');
  const ile = (id, d = dzis) => L.produktyListy(s, l, d).find(p => p.id === id)?.ilosc, schab = ile('schab'); assert.ok(schab > 0);
  const przed = L.postep(s, l, dzis); l.kupione.schab = schab; assert.equal(L.postep(s, l, dzis).zostalo, przed.zostalo - 1);
  t.dni[1].o = reczny('schabowy'); assert.ok(ile('schab') > schab); assert.equal(L.postep(s, l, dzis).zostalo, przed.zostalo); // potrzeba więcej, więc wraca
  t.dni[1].o = null; l.dopisane.push({ id: 'a', nazwa: 'kawa', odhaczona: true }); assert.deepEqual(L.postep(s, l, dzis), { razem: przed.razem + 1, zostalo: przed.zostalo - 1 });
  assert.equal(ile('schab', '2027-01-05'), undefined); assert.equal(ile('schab', '2027-01-11'), schab); // trwająca od dziś, miniona w całości
  assert.deepEqual(L.produktyListy(s, L.nowaLista({ rodzaj: 'dodatkowa' }, dzis), dzis), []);
  L.sprawdzStan(s); for (const zle of [{ rodzaj: 'x' }, { od: '2027-01-11' }, { zmiana: 'dziś' }, { id: '"><b>' }, { kupione: null }]) assert.throws(() => L.sprawdzStan({ ...structuredClone(s), listy: [{ ...structuredClone(l), ...zle }] }));
});
test('dawne odhaczenia i dopiski przechodzą na listy, tylko raz', () => {
  const s = stan(), t = s.tygodnie['2026-12-28'] = L.nowyTydzien(), n = s.tygodnie['2027-01-04'] = L.nowyTydzien(), dawny = s.tygodnie['2026-11-02'] = L.nowyTydzien(); delete s.listy;
  t.dni[5].o = reczny('schabowy'); n.dni[0].o = reczny('schabowy'); dawny.dopisane.push({ id: 'd', nazwa: 'sok', odhaczona: false });
  t.kupione.schab = 600; t.usuniete.push('cebula'); s.zakres = { od: '2027-01-02', doDnia: '2027-01-05', kupione: {}, dopisane: [{ id: 'k', nazwa: 'kawa', odhaczona: true }], usuniete: [] };
  L.sprawdzStan(s); assert.equal(L.przeniesListy(s, '2027-01-01'), true); L.sprawdzStan(s);
  assert.deepEqual(s.listy.map(l => l.id).sort(), ['t-2026-11-02', 't-2026-12-28', 'z-2027-01-02-2027-01-05']); // przyszły tydzień bez śladów nie dostaje listy
  const l = s.listy.find(x => x.id === 't-2026-12-28'); assert.deepEqual([l.kupione, l.usuniete, L.nazwaListy(l)], [{ schab: 600 }, ['cebula'], '28 gru – 3 sty']);
  assert.ok(!('zakres' in s)); assert.ok(L.wArchiwum(s.listy.find(x => x.id === 't-2026-11-02'), '2027-01-01'));
  s.listy = []; assert.equal(L.przeniesListy(s, '2027-01-01'), false); assert.deepEqual(s.listy, []); // usunięta lista nie wraca
});

test('lista: ręczne archiwum, przywracanie i tekst do wysłania', () => {
  const s = stan(), dzis = '2027-01-04', t = s.tygodnie[dzis] = L.nowyTydzien(), l = L.nowaLista({ rodzaj: 'menu', od: dzis, doDnia: '2027-01-10', kolor: 'zielony' }, dzis);
  t.dni[0].o = { przepis: 'schabowy', reczny: true }; s.listy = [l]; l.dopisane.push({ id: 'a', nazwa: 'kawa', odhaczona: false }, { id: 'b', nazwa: 'mydło', odhaczona: true });
  L.doArchiwum(s, l, dzis); L.sprawdzStan(s); assert.ok(L.wArchiwum(l, dzis)); assert.deepEqual(L.listyNaDni(s, dzis, dzis, dzis), []);
  L.zArchiwum(s, l, dzis); L.sprawdzStan(s); assert.ok(!L.wArchiwum(l, dzis)); assert.ok(!('archiwum' in l));
  const p = L.produktyListy(s, l, dzis), [kupiony, usuniety] = p.filter(x => !x.wDomu); l.kupione[kupiony.id] = kupiony.ilosc ?? 0;
  const tekst = L.tekstListy(s, l, dzis, { opis: 'Z menu' }), [przed, po] = tekst.split('JUŻ KUPIONE');
  assert.match(tekst, /^LISTA ZAKUPÓW\n4 – 10 sty\nZ menu\n━+\nDo kupienia: \d+\n\nDOPISANE\n☐ kawa\n/);
  assert.ok(po.includes('☑ mydło') && po.includes('☑ ' + kupiony.nazwa) && !przed.includes(kupiony.nazwa)); assert.ok(!/undefined|null|NaN/.test(tekst));
  if (usuniety) { assert.ok(przed.includes('☐ ' + usuniety.nazwa)); l.usuniete.push(usuniety.id); assert.ok(!L.tekstListy(s, l, dzis).includes(usuniety.nazwa)); }
  assert.match(L.tekstListy(s, l, dzis, { ikona: () => '🍎' }), /☐ 🍎 kawa/);
  s.listy[0].archiwum = 'x'; assert.throws(() => L.sprawdzStan(s));
});

test('lista w archiwum jest zamrożona: zmiany menu i przepisów jej nie ruszają, po przywróceniu liczy się z menu', () => {
  const s = stan(), dzis = '2027-01-04', t = s.tygodnie[dzis] = L.nowyTydzien(), l = L.nowaLista({ rodzaj: 'menu', od: dzis, doDnia: '2027-01-10', autor: 'Ala' }, dzis), d = L.nowaLista({ rodzaj: 'dodatkowa' }, dzis); s.listy = [l, d];
  t.dni[0].o = { przepis: 'schabowy', reczny: true }; const przed = L.produktyListy(s, l, dzis), widok = p => p.map(x => [x.id, x.nazwa, x.ilosc, x.jednostka, x.dzial, !!x.wDomu, L.drugaMiara(x.ilosc, x)]);
  assert.ok(przed.length); assert.equal(L.zamrozListy(s, dzis), false); // czynna lista zostaje żywa
  L.doArchiwum(s, l, dzis); L.sprawdzStan(structuredClone(s)); const post = L.postep(s, l, dzis);
  L.znajdz(s, 'schabowy').skladniki.forEach(x => { if (x.ilosc) x.ilosc *= 2; }); L.wyczyscTydzien(t); s.produkty[przed[0].id].nazwa = 'Inna';
  assert.deepEqual(widok(L.produktyListy(s, l, '2027-06-01')), widok(przed)); assert.deepEqual(L.postep(s, l, '2027-06-01'), post); assert.ok(L.tekstListy(s, l, dzis).includes(przed[0].nazwa));
  assert.equal(L.zamrozListy(s, dzis), false); L.zArchiwum(s, l, dzis); assert.ok(!('zamrozone' in l)); assert.deepEqual(L.produktyListy(s, l, dzis), []);
  // archiwum z upływu czasu zamraża się samo, lista dodatkowa nie potrzebuje
  t.dni[0].o = { przepis: 'schabowy', reczny: true }; assert.equal(L.zamrozListy(s, '2027-03-01'), true); assert.ok(l.zamrozone.length); assert.ok(!d.zamrozone);
  l.zamrozone[0].ilosc = 'x'; assert.throws(() => L.sprawdzStan(s));
});

test('kolejność list: ręczna ma pierwszeństwo, nowa jest na początku, archiwum ją zapomina', () => {
  const s = stan(), dzis = '2027-01-04', n = (nazwa, x = {}) => ({ ...L.nowaLista({ rodzaj: 'dodatkowa', nazwa, ...x }, dzis), id: nazwa }), ulozone = () => L.ulozListy(s.listy, dzis).map(l => l.id).join('');
  s.listy = [n('a'), n('b'), n('m', { rodzaj: 'menu', od: dzis, doDnia: dzis })]; assert.equal(ulozone(), 'mab');
  L.ustawKolejnosc(s, ['b', 'm', 'a']); L.sprawdzStan(s); assert.equal(ulozone(), 'bma'); s.listy.push(n('c')); assert.equal(ulozone(), 'cbma');
  L.doArchiwum(s, s.listy[1], dzis); assert.ok(!('miejsce' in s.listy[1]));
});

test('dopiski z 21:37 są rozpoznawane po id, inne nie', () => {
  const id = (g, m) => new Date(2027, 0, 1, g, m, 30).getTime().toString(36);
  assert.ok(N.klasa(id(21, 37))); assert.ok(N.klasa(id(21, 37) + '-03'));
  const s = stan(), l = L.nowaLista({ rodzaj: 'dodatkowa', dopisane: [{ id: id(21, 37), nazwa: 'Leon', odhaczona: false }, { id: id(21, 38), nazwa: 'kawa', odhaczona: false }] }, '2027-01-01'), t = L.tekstListy(s, l, '2027-01-01', { ikona: () => '🍎', znaczek: n => '🍰' + n.length });
  assert.match(t, /☐ 🍰4 Leon/); assert.match(t, /☐ 🍎 kawa/); assert.ok(!L.tekstListy(s, l, '2027-01-01', { znaczek: () => '🍰' }).includes('🍰'));
  for (const x of [id(21, 36), id(21, 38), id(9, 37), 'a', 'zzzzzzzz', '']) assert.ok(!N.klasa(x), x);
});

test('lista: ręczna zmiana ilości to różnica, która idzie za menu', () => {
  const s = stan(), dzis = '2027-01-04', t = s.tygodnie[dzis] = L.nowyTydzien(), l = L.nowaLista({ rodzaj: 'menu', od: dzis, doDnia: '2027-01-10' }, dzis), jest = () => L.produktyListy(s, l, dzis).find(p => p.id === 'schab');
  s.listy = [l]; t.dni[0].o = reczny('schabowy'); const ile = jest().ilosc;
  L.ustawIlosc(l, jest(), ile + 150); assert.deepEqual([jest().ilosc, jest().zPrzepisow], [ile + 150, ile]); L.sprawdzStan(s);
  t.dni[1].o = reczny('schabowy'); assert.ok(jest().ilosc === jest().zPrzepisow + 150 && jest().zPrzepisow > ile); t.dni[1].o = null;
  l.kupione.schab = ile; assert.ok(!L.czyKupione(l, jest())); l.kupione = {}; // odhaczony przy mniejszej ilości wraca
  assert.ok(L.tekstListy(s, l, dzis).includes(L.zapisIlosci(ile + 150, 'g')));
  const kopia = L.kopiaPozycji(s, l, dzis, 'n'); assert.equal(Object.values(kopia.dodane).find(d => d.produkt === 'schab').ilosc, ile + 150);
  L.doArchiwum(s, l, dzis); L.sprawdzStan(s); assert.deepEqual([jest().ilosc, jest().zPrzepisow], [ile + 150, ile]); L.zArchiwum(s, l, dzis);
  L.ustawIlosc(l, jest(), ile); assert.deepEqual(l.poprawki, {}); assert.ok(!('zPrzepisow' in jest()));
  L.ustawIlosc(l, jest(), 10); l.poprawki.schab -= 500; assert.equal(jest().ilosc, 10); // mniej niż zero nie będzie
  for (const zle of [[], { schab: 'x' }, { schab: null }]) assert.throws(() => L.sprawdzStan({ ...structuredClone(s), listy: [{ ...structuredClone(l), poprawki: zle }] }));
  const w = (v, j, plus) => L.krokIlosci(v, j, plus);
  assert.deepEqual([w(350, 'g', true), w(350, 'g', false), w(370, 'g', true), w(370, 'g', false), w(100, 'g', true), w(100, 'g', false), w(90, 'ml', true), w(10, 'g', false)], [400, 300, 400, 350, 150, 90, 100, 10]);
  assert.deepEqual([w(99950, 'g', true), w(99999, 'szt.', true), w(99999, 'g', false), w(120000, 'g', true), w(120000, 'g', false)], [99999, 99999, 99950, 120000, 119950], 'plus najwyżej do 99999, a większa suma zostaje');
  assert.deepEqual([w(2, 'szt.', true), w(2, 'szt.', false), w(1, 'szt.', false), w(1.5, 'kromki', true), w(1.5, 'kromki', false)], [3, 1, 1, 2, 1]);
});

test('numery wersji idą od najnowszego i każdy ma opis', () => {
  const nr = v => v.split('.').reduce((s, x, i) => s + x * 1000 ** (2 - i), 0);
  assert.equal(NUMER, NOWOSCI[0][0]);
  NOWOSCI.forEach(([v, data, zmiany], i) => { assert.match(v, /^\d+\.\d+(\.\d+)?$/); assert.match(data, /^\d{4}-\d\d-\d\d$/); assert.ok(zmiany.length); if (i) assert.ok(nr(v) < nr(NOWOSCI[i - 1][0]) && data <= NOWOSCI[i - 1][1]); });
});
