import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import * as D from '../synchronizacja.js';
import { SLOWA } from '../slowa.js';

const DZIS = '2027-01-04';
const stan = () => { const s = L.nowyStan(); L.dolacz(s, L.sprawdzBaze(JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url))))); return s; };
const lista = (...dopisane) => L.nowaLista({ rodzaj: 'dodatkowa', dopisane: dopisane.map((d, i) => ({ id: 'd' + i, odhaczona: false, ...d })) }, DZIS);
const nazwy = (s, f, l = lista()) => L.podpowiedzi(s, SLOWA, f, l, DZIS).map(x => x.nazwa);

test('startowa baza słów: bez powtórek, pustych i ilości', () => {
  const k = SLOWA.map(L.kluczSlowa);
  assert.ok(SLOWA.length > 400); assert.equal(new Set(k).size, k.length);
  for (const n of SLOWA) { assert.ok(n && n.length <= 60); assert.equal(L.bezIlosci(n), n); }
});
test('ilość wpisana razem z nazwą', () => {
  const r = t => { const { nazwa, ilosc, jednostka } = L.rozbijDopisek(t); return ilosc ? `${nazwa}|${ilosc}|${jednostka}` : nazwa; };
  for (const [t, w] of Object.entries({ 'Kawa 2': 'Kawa|2|szt.', ' kawa 2szt. ': 'kawa|2|szt.', '2 x mleko': 'mleko|2|szt.', 'mleko x2': 'mleko|2|szt.', 'Ziemniaki 1,5 kg': 'Ziemniaki|1.5|kg', '2 kg ziemniaków': 'ziemniaków|2|kg', 'Szynka 20 dag': 'Szynka|20|dag', 'Cola 0,5 l': 'Cola|0.5|l', 'Ryż 2 opak.': 'Ryż|2|opak.', 'Mleko, 500 ml': 'Mleko|500|ml',
    'Śmietana 18 2': 'Śmietana 18|2|szt.', 'Śmietana 18': 'Śmietana 18', 'Mleko 3,2%': 'Mleko 3,2%', 'Mleko 3.2': 'Mleko 3.2', 'Omega 3': 'Omega 3', 'Witamina B 12': 'Witamina B 12', 'Mąka 650': 'Mąka 650', '7up': '7up', 'Kawa 0': 'Kawa 0', '2': '2', '2 kg': '2 kg', '': '', 'Papier do pieczenia': 'Papier do pieczenia' })) assert.equal(r(t), w, t);
});
test('podpowiedzi: kolejność, bez ogonków, rzeczy już na liście', () => {
  const s = stan();
  assert.ok(nazwy(s, 'maslo').includes('Masło')); assert.equal(nazwy(s, 'kaw 2')[0], 'Kawa'); assert.deepEqual(nazwy(s, ' '), []); assert.deepEqual(nazwy(s, 'qqq'), []);
  assert.ok(nazwy(s, 'ma').every(n => /^ma/.test(L.kluczSlowa(n)))); assert.ok(nazwy(s, 'zmywarki').includes('Tabletki do zmywarki'));
  assert.ok(nazwy(s, 'czosnek').includes('Czosnek') && !nazwy(s, 'czosnek').some(n => n.includes('(')));
  for (let i = 0; i < 2; i++) L.policzSlowo(s, 'Mango 2', true, DZIS);
  L.policzSlowo(s, 'Magiczny pył', true, DZIS);
  assert.deepEqual(nazwy(s, 'ma').slice(0, 2), ['Mango', 'Magiczny pył'], 'najczęściej kupowane pierwsze');
  const jest = l => L.podpowiedzi(s, SLOWA, 'mango', l, DZIS)[0].jest;
  assert.equal(jest(lista({ nazwa: 'mango' })), true); assert.equal(jest(lista({ nazwa: 'mango', odhaczona: true })), false, 'kupione można dopisać znowu');
});
test('uczenie się: cofnięcie odhaczenia, „Nie podpowiadaj”, powrót słowa i limit', () => {
  const s = stan();
  L.policzSlowo(s, 'Kawa z rynku', true, DZIS); L.policzSlowo(s, 'kawa z rynku 3', true, DZIS); assert.equal(s.slowa['kawa z rynku'].ile, 2); assert.equal(s.slowa['kawa z rynku'].nazwa, 'Kawa z rynku');
  L.policzSlowo(s, 'Kawa z rynku', false, DZIS); L.policzSlowo(s, 'Kawa z rynku', false, DZIS); assert.ok(!s.slowa['kawa z rynku']); L.policzSlowo(s, 'Kawa z rynku', false, DZIS); L.policzSlowo(s, '🙂', true, DZIS); assert.deepEqual(s.slowa, {});
  L.niePodpowiadaj(s, 'Masło', DZIS, 1000); assert.ok(!nazwy(s, 'maslo').includes('Masło'));
  L.policzSlowo(s, 'Masło', true, DZIS, 500); L.policzSlowo(s, 'Masło', false, DZIS, 500); assert.ok(!nazwy(s, 'maslo').includes('Masło'), 'wpis sprzed ukrycia');
  L.policzSlowo(s, 'Masło', true, DZIS, 2000); assert.equal(nazwy(s, 'maslo')[0], 'Masło');
  for (let i = 0; i < 700; i++) L.policzSlowo(s, 'rzecz ' + 'abcdefghij'[i % 10] + 'klmnoprstu'[Math.floor(i / 10) % 10] + 'vwxyzabc'[Math.floor(i / 100)], true, DZIS);
  assert.equal(Object.keys(s.slowa).length, 600); L.policzSlowo(s, 'constructor', true, DZIS); assert.equal(s.slowa.constructor.ile, 1);
});
test('ilości dopisków: kroki, kopia listy, plik, zły zapis', () => {
  assert.deepEqual([L.krokIlosci(1, 'szt.', true), L.krokIlosci(1, 'szt.', false), L.krokIlosci(1, 'kg', true), L.krokIlosci(1, 'kg', false), L.krokIlosci(.1, 'kg', false), L.krokIlosci(20, 'dag', true), L.krokIlosci(.3, 'l', true)], [2, 1, 1.5, .9, .1, 25, .4]);
  const s = stan(), l = lista({ nazwa: 'Kawa', ilosc: 2, jednostka: 'szt.' }, { nazwa: 'Chleb' }); s.listy.push(l);
  assert.deepEqual(L.kopiaPozycji(s, l, DZIS, 'x').dopisane.map(({ id, ...d }) => d), [{ nazwa: 'Kawa', ilosc: 2, jednostka: 'szt.', odhaczona: false }, { nazwa: 'Chleb', odhaczona: false }]);
  assert.match(L.tekstListy(s, l, DZIS, {}), /Kawa.*2 szt\./);
  l.dopisane[1].ilosc = 'zle'; assert.deepEqual(L.sprawdzStan(structuredClone(s)).listy[0].dopisane[1], { id: 'd1', odhaczona: false, nazwa: 'Chleb' });
});
test('wspólna baza: słowa i ilości przechodzą, dwie osoby naraz się nie nadpisują', () => {
  const s = stan(); s.listy.push(lista({ nazwa: 'Kawa', ilosc: 2, jednostka: 'szt.' })); L.policzSlowo(s, 'Kawa', true, DZIS);
  const baza = D.naDokumenty(s); assert.deepEqual(D.zDokumentow(structuredClone(baza)).slowa, s.slowa); assert.deepEqual(D.zDokumentow(structuredClone(baza)).listy[0].dopisane, s.listy[0].dopisane);
  L.policzSlowo(s, 'Chleb', true, DZIS); assert.deepEqual(D.roznice(baza, D.naDokumenty(s)), [{ id: 'slowa', rodzaj: 'pola', dane: { lista: { chleb: s.slowa.chleb } } }]);
  const stara = structuredClone(baza); delete stara.slowa; assert.deepEqual(D.zDokumentow(stara).slowa, {}); // baza sprzed podpowiedzi
  assert.deepEqual(D.zDokumentow({ ...baza, slowa: { lista: { kawa: { ile: 3 } } } }).slowa, {}, 'resztka po usuniętym słowie');
  const dawny = structuredClone(s); delete dawny.slowa; assert.deepEqual(L.sprawdzStan(dawny).slowa, {});
  const inny = stan(); L.policzSlowo(inny, 'Herbata', true, DZIS); assert.deepEqual(Object.keys(D.polacz(inny, s).slowa).sort(), ['chleb', 'herbata', 'kawa']);
  assert.equal(D.opiszZmiany([{ id: 'slowa', rodzaj: 'pola', dane: { lista: {} } }], baza, baza), null);
});
