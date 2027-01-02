import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../logika.js';
import { KATEGORIE, kategoriaRzeczy, kategoriaListy } from '../kategorie.js';

const stan = L.nowyStan(); L.dolacz(stan, L.sprawdzBaze(JSON.parse(fs.readFileSync(new URL('../dane/przepisy.json', import.meta.url)))));
const D = '2027-01-04', lista = (nazwy, x = {}) => L.nowaLista({ rodzaj: 'dodatkowa', dopisane: nazwy.map((nazwa, i) => ({ id: 'a' + i, nazwa, odhaczona: false })), ...x }, D);
const kat = (nazwy, x) => kategoriaListy(L.nowyStan(), lista(nazwy, x), D);
test('kategoria pojedynczej rzeczy', () => {
  for (const [k, l] of Object.entries({
    spozywcze: 'kawa 2, Mleko łaciate, Chleb wiejski, pomidorki, 2 kg ziemniaków, Ser żółty w plastrach, Jajka, Lekki jogurt, Masło, Woda, Guma do żucia, Korzeń pietruszki, Trawa cytrynowa, Lody, Papryka, Deska serów, Gruszki, Kolendra, Pasta jajeczna, Ziemniaki, Banany, Jabłka 6, miód lipowy, mięsko, Łopatka wieprzowa, Piwo, Lizaki',
    drogeria: 'Szampon, Płyn do naczyń, Farba do włosów, Krem do twarzy, Lakier do paznokci, Papier toaletowy, Worki na śmieci', apteka: 'Apap, Witamina D, Lek na alergię, Syrop na kaszel, Plastry, Ibuprom',
    budowlane: 'Farba biała, Wkręty 50, Klej do płytek, Taśma malarska, Silikon sanitarny, Pędzel, Deski', sportowe: 'Piłka do nogi, Hantle 2, Mata do jogi, Kask, Bidon', zwierzeta: 'Karma dla kota, Żwirek, Smycz',
    dziecko: 'Pieluchy, Pampersy, Krem na odparzenia, Chusteczki dla dzieci', ogrod: 'Nawóz, Ziemia do kwiatów, Doniczka, Nasiona trawy', '': 'Baterie, qwerty, Zeszyt, 123' })) for (const n of l.split(', ')) assert.equal(kategoriaRzeczy(n, stan), k, n);
  for (const p of Object.values(stan.produkty)) assert.equal(kategoriaRzeczy(p.nazwa, stan), 'spozywcze', p.nazwa);
});
test('wlepka listy: od 3 rzeczy i od 80%, kupione też się liczą, wybór ręczny ma pierwszeństwo', () => {
  assert.equal(kat(['Kawa', 'Mleko']), ''); assert.equal(kat(['Kawa', 'Mleko', 'Chleb']), 'spozywcze'); assert.equal(kat(['Kawa', 'Mleko', 'Chleb', 'Gips']), 'rozne', '75%'); assert.equal(kat(['Kawa', 'Mleko', 'Chleb', 'Masło', 'Gips']), 'spozywcze', 'równo 80%'); assert.equal(kat(['Kawa', 'qwerty', 'zxcv']), 'rozne'); assert.equal(kat([]), '');
  const l = lista(['Gips', 'Farba', 'Wkręty']); l.dopisane.forEach(d => { d.odhaczona = true; }); assert.equal(kategoriaListy(L.nowyStan(), l, D), 'budowlane');
  assert.equal(kat(['Kawa'], { wlepka: 'ogrod' }), 'ogrod'); assert.equal(kat(['Kawa', 'Mleko', 'Chleb'], { wlepka: 'brak' }), ''); assert.equal(kat(['Kawa', 'Mleko', 'Chleb'], { wlepka: 'nieznana' }), 'spozywcze');
  assert.equal(kategoriaListy(L.nowyStan(), lista(['Kawa', 'Mleko', 'Chleb'], { wlepka: 'brak' }), D, true), 'spozywcze'); assert.equal(Object.keys(KATEGORIE).length, 9);
});
