import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import { odcisk } from '../narzedzia/wersja.js';
import { AKTUALIZACJA } from '../aktualizacja.js';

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

test('lista na zakres dat: tylko te dni, porcje swojego tygodnia, odhaczenia przy zmianie dat', () => {
  const s = stan(), a = s.tygodnie['2026-12-28'] = L.nowyTydzien(), b = s.tygodnie['2027-01-04'] = L.nowyTydzien();
  s.przepisy.push(przepis('r', ['o'], 1, [{ produkt: 'ryz', ilosc: 200 }])); // 100 g na porcję
  for (const d of [...a.dni, ...b.dni]) d.o = reczny('r');
  a.porcje = 3; b.porcje = 2;
  const ile = (o, d) => L.listaZakresu(s, o, d)[0]?.ilosc;
  assert.equal(ile('2027-01-02', '2027-01-04'), 300 + 300 + 200);
  assert.equal(ile('2026-12-28', '2027-01-03'), L.listaZakupow(s, a)[0].ilosc);
  assert.deepEqual(L.listaZakresu(s, '2027-02-01', '2027-02-09'), []);
  L.ustawZakres(s, '2027-01-02', '2027-01-04'); s.zakres.kupione.ryz = 800;
  L.ustawZakres(s, '2027-01-02', '2027-01-05'); assert.equal(s.zakres.kupione.ryz, 800);
  assert.ok(!L.czyKupione(s.zakres, L.listaZakresu(s, s.zakres.od, s.zakres.doDnia)[0]));
  L.sprawdzStan(s);
  L.ustawZakres(s, '2027-01-08', '2027-01-09'); assert.deepEqual(s.zakres.kupione, {});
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
  L.dolacz(s, plik());
  assert.deepEqual(a.zrodlo, wzor(a.id)); assert.equal(a.opis, 'Mój opis');
  assert.equal(b.zrodlo.nazwa, 'Od babci'); assert.equal(b.opis, 'Gotuj.'); assert.deepEqual(c.zrodlo, wzor(c.id));
  const { przepis } = L.sprawdzPrzepis({ ...b, kcal: '', skladniki: b.skladniki.map(x => ({ produkt: x.produkt, ilosc: '' })) });
  assert.deepEqual(przepis.zrodlo, b.zrodlo);
  b.zrodlo = { nazwa: 'x', link: 'javascript:alert(1)' };
  assert.throws(() => L.sprawdzBaze(s), /źródło/);
});
