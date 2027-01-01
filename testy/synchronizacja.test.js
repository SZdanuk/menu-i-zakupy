import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import { naDokumenty, zDokumentow, roznice, polacz, rowne, USUN } from '../synchronizacja.js';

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
  L.ustawZakres(s, '2027-01-02', '2027-01-05'); s.zakres.kupione.ryz = 50; s.zakres.dopisane = [{ id: 'z', nazwa: 'sok', odhaczona: false }];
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

test('wspólny zakres dni: jednoczesne odhaczanie, a nowy zakres nie dziedziczy resztek', () => {
  const s = stan(); L.ustawZakres(s, '2027-01-02', '2027-01-05');
  const a = zmiana(s, (t, k) => { k.zakres.kupione.ryz = 50; }), b = zmiana(s, (t, k) => { k.zakres.kupione.ser = 20; });
  assert.deepEqual(zDokumentow(naloz(naloz(naDokumenty(s), a), b)).zakres.kupione, { ryz: 50, ser: 20 });
  const po = naloz(naloz(naDokumenty(s), zmiana(s, (t, k) => { k.zakres = null; })), a), bez = zDokumentow(po);
  assert.equal(bez.zakres, null);
  const nowe = zmiana(bez, (t, k) => L.ustawZakres(k, '2027-01-10', '2027-01-11'));
  assert.deepEqual(zDokumentow(naloz(po, nowe)).zakres.kupione, {});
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
