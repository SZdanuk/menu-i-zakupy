import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import { naDokumenty, zDokumentow, roznice, polacz, rowne, USUN, opiszZmiany, dopiszZmiane, inneTelefony, podglad, kiedyBylo, DOBA } from '../synchronizacja.js';

const plik = () => JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)));
const T = '2026-12-28';
const stan = () => { const s = L.nowyStan(); L.dolacz(s, plik()); return s; };
// Tak samo jak Firestore: pola scalane w głąb, reszta w całości
const scal = (a, d) => { const w = { ...a }; for (const [k, v] of Object.entries(d)) if (v === USUN) delete w[k]; else w[k] = v && typeof v === 'object' ? scal(w[k] ?? {}, v) : v; return w; };
function naloz(dok, zmiany) {
  const w = { ...dok };
  for (const z of zmiany) if (z.rodzaj === 'usun') delete w[z.id]; else w[z.id] = z.rodzaj === 'calosc' ? z.dane : scal(w[z.id] ?? {}, z.dane);
  return w;
}
const zmiana = (s, f) => { const k = structuredClone(s); f(k.tygodnie[T] ??= L.nowyTydzien(), k); return roznice(naDokumenty(s), naDokumenty(k)); };

test('stan przechodzi przez dokumenty bez zmian', () => {
  const s = stan(), t = s.tygodnie[T] = L.nowyTydzien(); L.losujTydzien(s.przepisy, t);
  t.dni[0].s = { przepis: null, reczny: true }; t.dni[3].pusty = true; t.kupione.ser = 100; t.usuniete = ['ryz']; t.dopisane = [{ id: 'a', nazwa: 'kawa', odhaczona: true }];
  assert.deepEqual(L.sprawdzStan(zDokumentow(naDokumenty(s))), s);
  s.osoby = [{ id: 'a', nazwa: 'Ala', kcal: 1800 }, { id: 'b', nazwa: 'Olek', kcal: null }];
  assert.deepEqual(zDokumentow(naDokumenty(s)).osoby, s.osoby);
  s.zakres = { od: '2027-01-02', doDnia: '2027-01-05', kupione: { ryz: 50 }, dopisane: [{ id: 'z', nazwa: 'sok', odhaczona: false }], usuniete: [] };
  assert.deepEqual(zDokumentow(naDokumenty(s)).zakres, s.zakres);
  const puste = zDokumentow(naloz({}, roznice({}, naDokumenty(s))));
  assert.ok(rowne(naDokumenty(puste), naDokumenty(s)));
});

test('dwie osoby zmieniają ten sam, także nowy, tydzień jednocześnie', () => {
  const s = stan(), dok = naDokumenty(s);
  const a = zmiana(s, t => { t.dni[0].o = { przepis: 'schabowy', reczny: true }; t.kupione.ser = 50; t.dopisane.push({ id: '1', nazwa: 'kawa', odhaczona: false }); });
  const b = zmiana(s, t => { t.dni[0].k = { przepis: 'omlet', reczny: true }; t.kupione.ryz = 10; t.porcje = 4; t.dopisane.push({ id: '2', nazwa: 'herbata', odhaczona: false }); });
  for (const kolej of [[a, b], [b, a]]) {
    const t = zDokumentow(kolej.reduce(naloz, dok)).tygodnie[T];
    assert.equal(t.dni[0].o.przepis, 'schabowy'); assert.equal(t.dni[0].k.przepis, 'omlet'); assert.equal(t.porcje, 4);
    assert.deepEqual(t.kupione, { ser: 50, ryz: 10 }); assert.deepEqual(t.dopisane.map(d => d.nazwa), ['kawa', 'herbata']);
  }
});

test('listy zakupów: przepisy dodane naraz na dwóch telefonach sumują się', () => {
  const s = stan(), id = Object.keys(s.produkty)[0]; s.listy = [{ id: 'a1', rodzaj: 'dodatkowa', nazwa: 'Lidl', zmiana: '2027-01-01', kupione: {}, dopisane: [], usuniete: [] }];
  const dodaj = (klucz, ilosc) => zmiana(s, (t, k) => L.dodajNaListe(k.listy[0], { [klucz]: { produkt: id, ilosc } }));
  const razem = L.sprawdzStan(zDokumentow(naloz(naloz(naDokumenty(s), dodaj('x-000', 100)), dodaj('y-000', 50))));
  assert.deepEqual(razem.listy[0].dodane, { 'x-000': { produkt: id, ilosc: 100 }, 'y-000': { produkt: id, ilosc: 50 } });
  assert.deepEqual(zDokumentow(naDokumenty(razem)).listy, razem.listy);
  // pierwsze połączenie: ten sam produkt ma we wspólnej bazie inne id
  const l = structuredClone(razem), p = l.produkty[id]; delete l.produkty[id]; l.produkty.moj = p; l.przepisy = []; l.listy = [{ ...l.listy[0], id: 'b1', kupione: { moj: 5 }, dodane: { z: { produkt: 'moj', ilosc: 5 } } }];
  const po = polacz(l, s).listy.find(x => x.id === 'b1'); assert.equal(po.dodane.z.produkt, id); assert.deepEqual(po.kupione, { [id]: 5 });
});

test('listy zakupów: jednoczesne odhaczanie, usunięta lista nie wraca po odhaczeniu bez zasięgu', () => {
  const s = stan(); s.listy = [{ id: 'a1', rodzaj: 'menu', nazwa: '', od: '2027-01-02', doDnia: '2027-01-05', zmiana: '2027-01-01', kupione: {}, dopisane: [{ id: 'k', nazwa: 'kawa', odhaczona: false }], usuniete: ['ser'] }, { id: 'b1', rodzaj: 'dodatkowa', nazwa: 'Drogeria', zmiana: '2027-01-01', kupione: {}, dopisane: [], usuniete: [] }];
  assert.deepEqual(zDokumentow(naDokumenty(s)).listy, s.listy); L.sprawdzStan(zDokumentow(naDokumenty(s)));
  const a = zmiana(s, (t, k) => { k.listy[0].kupione.ryz = 50; }), b = zmiana(s, (t, k) => { k.listy[0].kupione.ser = 20; k.listy[0].dopisane[0].odhaczona = true; });
  const razem = zDokumentow(naloz(naloz(naDokumenty(s), a), b)).listy[0]; assert.deepEqual(razem.kupione, { ryz: 50, ser: 20 }); assert.equal(razem.dopisane[0].odhaczona, true);
  const po = zDokumentow(naloz(naloz(naDokumenty(s), zmiana(s, (t, k) => { k.listy.shift(); })), a)); assert.deepEqual(po.listy.map(l => l.id), ['b1']);
  const opis = f => { const k = structuredClone(s); f(k); const x = naDokumenty(s), y = naDokumenty(k); return opiszZmiany(roznice(x, y), x, y).o; };
  assert.equal(opis(k => { k.listy[1].dopisane.push({ id: 'm', nazwa: 'mydło', odhaczona: false }); }), 'lista zakupów „Drogeria”'); assert.equal(opis(k => k.listy.pop()), 'usunięta lista zakupów „Drogeria”');
  assert.equal(opis(k => k.listy.push({ ...k.listy[0], id: 'c1' })), 'nowa lista zakupów „2 – 5 sty”');
  const l = stan(); l.listy = [{ ...structuredClone(s.listy[1]), id: 'moja' }, { ...structuredClone(s.listy[1]), nazwa: 'Inna nazwa' }]; assert.deepEqual(polacz(l, s).listy.map(x => x.nazwa), ['', 'Drogeria', 'Drogeria']);
});
test('dwa telefony przenoszą te same dane: wychodzi jedna lista', () => {
  const s = stan(), t = s.tygodnie[T] ??= L.nowyTydzien(); t.kupione.ser = 5;
  const f = (x, k) => L.przeniesListy(k, '2027-01-01'), po = L.sprawdzStan(zDokumentow(naloz(naloz(naDokumenty(s), zmiana(s, f)), zmiana(s, f))));
  assert.deepEqual(po.listy.map(l => [l.id, l.kupione]), [['t-' + T, { ser: 5 }]]); assert.equal(L.przeniesListy(po, '2027-01-01'), false);
});

test('odhaczenie usuniętej pozycji nie psuje danych', () => {
  const s = stan(); s.tygodnie[T] = L.nowyTydzien(); s.tygodnie[T].dopisane = [{ id: '1', nazwa: 'kawa', odhaczona: false }];
  const a = zmiana(s, t => { t.dopisane = []; }), b = zmiana(s, t => { t.dopisane[0].odhaczona = true; });
  assert.deepEqual(L.sprawdzStan(zDokumentow(naloz(naloz(naDokumenty(s), a), b))).tygodnie[T].dopisane, []);
});

test('bez zmian nic nie jest wysyłane, a jedno odhaczenie to jedna mała zmiana', () => {
  const s = stan(); assert.deepEqual(roznice(naDokumenty(s), naDokumenty(s)), []);
  assert.deepEqual(zmiana(s, () => { }), []);
  assert.deepEqual(zmiana(s, t => { t.kupione.ser = 50; }), [{ id: 'tydzien:' + T, rodzaj: 'pola', dane: { kupione: { ser: 50 } } }]);
});

test('pierwsze połączenie: wspólne ma pierwszeństwo, własne przepisy dochodzą, usunięte nie wracają', () => {
  const w = stan(), l = stan();
  L.usunPrzepisy(w, ['omlet']); w.przepisy[0].nazwa = 'Wspólna nazwa';
  w.produkty['koper-1'] = { nazwa: 'Koperek', jednostka: 'szt.', dzial: 'Inne', wDomu: false };
  l.produkty['koper-2'] = { nazwa: 'koperek', jednostka: 'szt.', dzial: 'Inne', wDomu: false };
  l.przepisy.push({ id: 'zupa', nazwa: 'Zupa', posilki: ['o'], poziom: 1, porcje: 2, opis: '', skladniki: [{ produkt: 'koper-2', ilosc: 1 }] });
  const s = L.sprawdzStan(polacz(l, w));
  assert.ok(!L.znajdz(s, 'omlet')); assert.equal(s.przepisy[0].nazwa, 'Wspólna nazwa');
  assert.equal(L.znajdz(s, 'zupa').skladniki[0].produkt, 'koper-1'); assert.ok(!s.produkty['koper-2']);
});

test('opis zmian dla drugiej osoby', () => {
  const s = stan(), opis = f => { const k = structuredClone(s); f(k.tygodnie[T] ??= L.nowyTydzien(), k); const a = naDokumenty(s), b = naDokumenty(k); return opiszZmiany(roznice(a, b), a, b); };
  const p = s.przepisy[0];
  let o = opis(t => { t.dni[1].o = { przepis: p.id, reczny: true }; });
  assert.match(o.o, /^wtorek 29 gru, obiad: /); assert.ok(o.o.endsWith(p.nazwa)); assert.deepEqual(o.g, [T + '/1o']);
  o = opis(t => L.losujTydzien(s.przepisy, t)); assert.match(o.o, /^nowe dania, 28 gru – 3 sty$/); assert.deepEqual(o.g, []);
  assert.equal(opis(t => { t.kupione.ser = 1; }).o, 'lista zakupów');
  assert.match(opis(t => { t.dni[2].pusty = true; }).o, /^środa 30 gru: pusty$/);
  assert.match(opis((t, k) => L.usunPrzepisy(k, [p.id])).o, /usunięty przepis „/);
  L.losujTydzien(s.przepisy, s.tygodnie[T] = L.nowyTydzien());
  assert.match(opis(t => L.wyczyscTydzien(t)).o, /^skasowane dania, /);
});
test('podgląd: kto edytuje, ostatnie zmiany, dopiski przy posiłkach', () => {
  const t = new Date(2027, 0, 1, 15, 0).getTime(), g = [T + '/1o'], min = 60e3;
  const dok = { znane: {}, 'obecnosc:ja': { nazwa: 'Ja', kiedy: t }, 'obecnosc:x': { nazwa: 'Ala', kiedy: t - 30e3, teraz: { t, o: 'wybiera danie', g: [T + '/2o'] }, zmiany: [{ t: t - 5 * min, o: 'obiad', g }, { t: t - 9 * DOBA, o: 'stare', g: [] }, null] }, 'obecnosc:y': {} };
  const inne = inneTelefony(dok, 'ja'); assert.equal(inne.length, 2);
  let p = podglad(inne, [], t);
  assert.equal(p.aktywni.length, 1); assert.equal(p.zmiany.length, 1);
  assert.deepEqual(p.posilki, { [T + '/1o']: 'Ala, 5 min temu', [T + '/2o']: 'Ala teraz wybiera…' });
  p = podglad(inne, [{ t: t - min, o: '', g }], t + 5 * min); // moja późniejsza zmiana zasłania cudzą, a brak oznak życia kończy edycję
  assert.deepEqual(p.posilki, {}); assert.equal(p.aktywni.length, 0);
  assert.equal(kiedyBylo(t - 3 * 3600e3, t), '12:00'); assert.equal(kiedyBylo(t - 20 * 3600e3, t), 'wczoraj 19:00');
  let z = []; for (let i = 0; i < 15; i++) z = dopiszZmiane(z, { t: i, o: 'o' + i, g: [] }); assert.equal(z.length, 10); assert.equal(dopiszZmiane(z, { t: 99, o: 'o14', g: [] }).length, 10);
  assert.deepEqual(zDokumentow(dok), L.nowyStan());
});

test('ukryte przepisy: osobny mały dokument, brak go w starszych danych nic nie psuje', () => {
  const s = stan(), id = 'dorsz-z-cukinia', k = structuredClone(s); L.ukryj(k, id);
  const a = naDokumenty(s), b = naDokumenty(k), r = roznice(a, b);
  assert.deepEqual(r, [{ id: 'ukryte', rodzaj: 'pola', dane: { lista: { [id]: true } } }]);
  assert.match(opiszZmiany(r, a, b).o, /^ukryty przepis „/); assert.match(opiszZmiany(roznice(b, a), b, a).o, /^przywrócony przepis „/);
  assert.deepEqual(zDokumentow(b).ukryte, [id]); assert.deepEqual(polacz(k, s).ukryte, [id]);
  const u = structuredClone(s); L.ustawUlubione(u, id, true); const c = naDokumenty(u), ru = roznice(a, c);
  assert.deepEqual(ru, [{ id: 'ulubione', rodzaj: 'pola', dane: { lista: { [id]: true } } }]); assert.match(opiszZmiany(ru, a, c).o, /^ulubione danie „/);
  assert.deepEqual(zDokumentow(c).ulubione, [id]); assert.deepEqual(polacz(u, s).ulubione, [id]);
  const stara = { ...a }; delete stara.ukryte; delete stara.ulubione;
  assert.deepEqual(roznice(stara, a), []); assert.deepEqual(zDokumentow(stara).ukryte, []);
});

test('kolor i archiwum listy trafiają do wspólnej bazy, a cofnięte znikają', () => {
  const s = stan(), l = L.nowaLista({ rodzaj: 'dodatkowa', nazwa: 'Drogeria' }, '2027-01-01'); s.listy = [l];
  const k = structuredClone(s); k.listy[0].kolor = 'zielony'; L.doArchiwum(k, k.listy[0], '2027-01-01');
  const a = naDokumenty(s), b = naDokumenty(k);
  assert.deepEqual(roznice(a, b)[0].dane, { kolor: 'zielony', archiwum: '2027-01-01' }); assert.equal(zDokumentow(b).listy[0].archiwum, '2027-01-01');
  assert.deepEqual(Object.keys(roznice(b, a)[0].dane).sort(), ['archiwum', 'kolor']);
});

test('zamrożone produkty i autor listy przechodzą przez wspólną bazę bez strat', () => {
  const s = stan(), dzis = '2027-01-04'; s.tygodnie[dzis] = L.nowyTydzien(); L.losujTydzien(s.przepisy, s.tygodnie[dzis]);
  s.listy = [L.nowaLista({ rodzaj: 'menu', od: dzis, doDnia: '2027-01-10', autor: 'Ala' }, dzis)]; L.doArchiwum(s, s.listy[0], dzis);
  const a = naDokumenty(s), [l] = zDokumentow(structuredClone(a)).listy; assert.ok(l.zamrozone.length > 5); assert.deepEqual(l, s.listy[0]);
  assert.ok(!JSON.stringify(a, (k, v) => v === undefined ? 'BRAK' : v).includes('BRAK')); // Firestore nie przyjmuje undefined
});

test('ręczne zmiany ilości: dwa telefony naraz, kasowanie i pierwsze połączenie', () => {
  const s = L.nowyStan(); s.produkty = { a: { nazwa: 'A', jednostka: 'g' }, b: { nazwa: 'B', jednostka: 'g' } };
  s.listy = [{ id: 'x1', rodzaj: 'dodatkowa', nazwa: 'X', zmiana: '2027-01-04', kupione: {}, dopisane: [], usuniete: [], poprawki: { a: 50 } }];
  const stare = naDokumenty(s), n = structuredClone(s); n.listy[0].poprawki = { b: -20 };
  const [z] = roznice(stare, naDokumenty(n)); assert.deepEqual(z.dane, { poprawki: { b: -20, a: USUN } });
  assert.deepEqual(zDokumentow(naDokumenty(n)).listy[0].poprawki, { b: -20 });
  const moj = structuredClone(s); moj.produkty = { moj: { nazwa: 'A', jednostka: 'g' } }; moj.listy = [{ ...moj.listy[0], id: 'y1', poprawki: { moj: 7 } }];
  assert.deepEqual(polacz(moj, s).listy.find(l => l.id === 'y1').poprawki, { a: 7 });
});

test('„Pilne!” przechodzi przez wspólną bazę: dwa telefony naraz, kasowanie i pierwsze połączenie', () => {
  const s = L.nowyStan(); s.produkty = { a: { nazwa: 'A', jednostka: 'g' } };
  s.listy = [{ id: 'x1', rodzaj: 'dodatkowa', nazwa: 'X', zmiana: '2027-01-04', kupione: {}, dopisane: [], usuniete: [], pilne: { 'k-a': true } }];
  const n = structuredClone(s); L.ustawPilne(n.listy[0], 'k-a', false); L.ustawPilne(n.listy[0], 'd-b', true);
  assert.deepEqual(roznice(naDokumenty(s), naDokumenty(n))[0].dane, { pilne: { 'd-b': true, 'k-a': USUN } });
  assert.deepEqual(zDokumentow(naDokumenty(n)).listy[0].pilne, { 'd-b': true });
  const moj = structuredClone(s); moj.produkty = { moj: { nazwa: 'A', jednostka: 'g' } }; moj.listy = [{ ...moj.listy[0], id: 'y1', pilne: { 'k-moj': true, 'd-z': true } }];
  assert.deepEqual(polacz(moj, s).listy.find(l => l.id === 'y1').pilne, { 'k-a': true, 'd-z': true });
});
