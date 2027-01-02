// Zasady działania aplikacji: bez interfejsu, zapisu i sieci. Testy: testy/logika.test.js

import N from './dodatki.js';
export const POSILKI = { s: 'Śniadanie', o: 'Obiad', k: 'Kolacja' };
// „Inne”: przetwory i dodatki poza menu, nigdy nie są losowane
export const KATEGORIE = { ...POSILKI, i: 'Inne' };
export const POZIOMY = { 1: 'Szybkie', 2: 'Normalne', 3: 'Pracochłonne' };
export const JEDNOSTKI = ['g', 'ml', 'szt.', 'kromki'];
// Kolejność działów na liście zakupów
export const DZIALY = ['Warzywa i owoce', 'Pieczywo', 'Mięso', 'Ryby', 'Nabiał', 'Suche', 'Przyprawy', 'Mrożonki', 'Napoje', 'Inne'];
// 14 alergenów, które w Unii trzeba podawać na etykietach
export const ALERGENY = ['gluten', 'skorupiaki', 'jaja', 'ryby', 'orzeszki ziemne', 'soja', 'mleko', 'orzechy', 'seler', 'gorczyca', 'sezam', 'siarczyny', 'łubin', 'mięczaki'];
// Skąd są kalorie i makroskładniki nowych przepisów
export const WARTOSCI = { strona: 'ze strony z przepisem', przeliczone: 'przeliczone z wartości na 100 g podanych na stronie', wyliczone: 'wyliczone ze składników' };
// Dodatkowe pola przepisu, których nie ma w formularzu; przy edycji zostają
const DODATKOWE = ['krotkiOpis', 'kategoria', 'podkategoria', 'czas', 'makro', 'wartosci', 'temperatura', 'zamienniki'];
export const PORCJE = 2;
export const WERSJA = 1;

// ---- Daty: zawsze lokalne, zapis RRRR-MM-DD ----
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const naDate = s => { const [r, m, d] = s.split('-').map(Number); return new Date(r, m - 1, d); };
export const dataIso = iso;
export function przesun(data, dni) { const d = naDate(data); d.setDate(d.getDate() + dni); return iso(d); }
export const poniedzialek = data => przesun(data, -((naDate(data).getDay() + 6) % 7));

const DNI_TYGODNIA = [0, 1, 2, 3, 4, 5, 6];
// Numer tygodnia w roku (jak w kalendarzach w Polsce, ISO 8601) i rok; tydzień na przełomie ma oba lata.
export function numerTygodnia(tydzien) {
  const rok = +przesun(tydzien, 3).slice(0, 4), pierwszy = poniedzialek(`${rok}-01-04`), a = tydzien.slice(0, 4), b = przesun(tydzien, 6).slice(0, 4);
  return { rok: a === b ? a : `${a}/${b}`, numer: Math.round((naDate(tydzien) - naDate(pierwszy)) / 6048e5) + 1 };
}
// Numery dni tygodnia, które jeszcze nie minęły (dziś też się liczy); dla minionego tygodnia pusta lista
export const dniOd = (tydzien, dzis) => DNI_TYGODNIA.filter(i => przesun(tydzien, i) >= dzis);

// ---- Stan ----
export const nowyStan = () => ({ wersja: WERSJA, produkty: {}, przepisy: [], tygodnie: {}, znane: [], ukryte: [], ulubione: [], osoby: [], listy: [], slowa: {} });
export const nowyTydzien = () => ({
  porcje: PORCJE,
  dni: Array.from({ length: 7 }, (_, i) => ({ praca: i < 5, pusty: false, s: null, o: null, k: null })),
  kupione: {},
  dopisane: [],
  usuniete: [], // produkty z przepisów, których w tym tygodniu nie kupujemy
});
// Przy wspólnej bazie ktoś może usunąć produkt, gdy druga osoba właśnie go używa
export const produkt = (stan, id) => stan.produkty[id] ?? { nazwa: 'Usunięty produkt', jednostka: 'szt.', dzial: 'Inne', wDomu: false };
export const znajdz = (stan, id) => stan.przepisy.find(p => p.id === id);

// Krótki odcisk wartości, taki sam niezależnie od kolejności pól
const kanon = v => Array.isArray(v) ? v.map(kanon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, kanon(v[k])])) : v;
export function skrot(v) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (const z of JSON.stringify(kanon(v))) { const k = z.codePointAt(0); a = Math.imul(a ^ k, 0x01000193); b = Math.imul(b ^ k, 0x85ebca6b); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
// Pola, które można zmienić w telefonie. Po nich poznajemy, czy ktoś zmienił przepis albo produkt z pliku.
export const POLA_PRZEPISU = ['nazwa', 'posilki', 'poziom', 'porcje', 'skladniki', 'opis', 'kcal', 'kcalSzacunek', 'zrodlo'], POLA_PRODUKTU = ['nazwa', 'dzial', 'wDomu', 'waga', 'sztuka', 'kcal'];
const LICZBOWE = ['waga', 'sztuka', 'kcal']; // znaczą coś tylko razem z jednostką produktu; null = skasowane przez człowieka
const bezZrodla = opis => opis.replace(/\n\nŹródło: okiemdietetyka\.pl[^\n]*$/, ''); // dopisek z czasów, gdy źródło było w opisie
export const wartoscPola = (r, pole) => pole === 'posilki' ? [...r.posilki].sort() : pole === 'opis' ? bezZrodla(r.opis) : r[pole];
// Plik pamięta odciski poprzednich wartości (poprzednie). Wartość, której w pliku nigdy nie było, wpisał człowiek.
function zPliku(moj, nowy, stare, pole) {
  const v = wartoscPola(moj, pole);
  return v === undefined || skrot(v) === skrot(wartoscPola(nowy, pole) ?? null) || !!stare?.[pole]?.includes(skrot(v));
}
// Waga sztuki i kalorie z produktu o tej samej nazwie, przeliczone na jednostkę tego, który już jest
function uzupelnij(moj, p) {
  if (moj.jednostka === 'ml' || p.jednostka === 'ml') return;
  if (moj.waga === undefined && p.waga) { moj.waga = p.waga; if (moj.jednostka === 'g') moj.sztuka = p.jednostka === 'g' ? p.sztuka ?? 'szt.' : p.jednostka; }
  const na100 = p.jednostka === 'g' ? p.kcal : p.kcal / p.waga * 100;
  if (moj.kcal === undefined && Number.isFinite(na100) && (moj.jednostka === 'g' || moj.waga)) moj.kcal = moj.jednostka === 'g' ? setne(na100) : setne(na100 * moj.waga / 100);
}
// Dokłada przepisy z pliku i odświeża te, których nikt nie zmienił w telefonie. Usunięte nie wracają, zmiany z telefonu zostają.
export function dolacz(stan, plik) {
  const znane = new Set(stan.znane), stare = plik.poprzednie ?? {};
  const nowe = plik.przepisy.filter(p => !znane.has(p.id) && !znajdz(stan, p.id)), potrzebne = new Set();
  for (const p of nowe) for (const s of p.skladniki) potrzebne.add(s.produkt);
  for (const p of plik.przepisy) {
    const moj = znajdz(stan, p.id);
    if (!moj) continue;
    const wlasneZrodlo = !!moj.zrodlo?.wlasne;
    if (POLA_PRZEPISU.every(pole => (pole === 'zrodlo' && wlasneZrodlo) || zPliku(moj, p, stare[p.id], pole))) {
      const zrodlo = moj.zrodlo, przyklad = moj.przyklad;
      for (const k of Object.keys(moj)) delete moj[k];
      Object.assign(moj, structuredClone(p));
      if (wlasneZrodlo) moj.zrodlo = zrodlo;
      if (!przyklad) delete moj.przyklad; // przykład zapisany w telefonie jako własny nim zostaje
      for (const s of p.skladniki) potrzebne.add(s.produkt);
    } else { // zmieniony w telefonie: uzupełniamy tylko źródło i kalorie sprzed czasów, gdy je wprowadzono
      if (p.zrodlo && !wlasneZrodlo && zPliku(moj, p, stare[p.id], 'zrodlo')) moj.zrodlo = { ...p.zrodlo };
      if (moj.zrodlo) moj.opis = bezZrodla(moj.opis);
      if (moj.kcal === undefined && p.kcal) { moj.kcal = p.kcal; if (p.kcalSzacunek) moj.kcalSzacunek = true; }
    }
  }
  for (const [id, p] of Object.entries(plik.produkty)) {
    const moj = Object.hasOwn(stan.produkty, id) ? stan.produkty[id] : null;
    if (moj) {
      for (const pole of POLA_PRODUKTU) if (zPliku(moj, p, stare['p:' + id], pole) && (!LICZBOWE.includes(pole) || moj.jednostka === p.jednostka))
        if (p[pole] === undefined) delete moj[pole]; else moj[pole] = p[pole];
      if (p.alergeny && moj.nazwa === p.nazwa) moj.alergeny = [...p.alergeny];
    } else if (potrzebne.has(id)) stan.produkty[id] = structuredClone(p);
    else if (!znane.has('p:' + id)) { // ktoś mógł już dodać taki produkt sam: wtedy uzupełniamy jego, a drugiego nie dokładamy
      const taki = Object.values(stan.produkty).find(x => bezOgonkow(x.nazwa).trim() === bezOgonkow(p.nazwa));
      if (taki) uzupelnij(taki, p); else stan.produkty[id] = structuredClone(p);
    }
  }
  stan.przepisy.push(...structuredClone(nowe));
  for (const p of plik.przepisy) znane.add(p.id);
  for (const id of Object.keys(plik.produkty)) znane.add('p:' + id);
  stan.znane = [...znane];
  return nowe.length;
}

// Przepisów z pliku nie da się usunąć, można je tylko ukryć. Dodane w telefonie mają id z losową końcówką i nie ma ich w „znane”.
export const zBazy = (stan, p) => !p.przyklad && stan.znane.includes(p.id);
// Ukryty przepis znika z listy, wyboru dania i losowania. W ułożonym już menu i na liście zakupów zostaje.
export const widoczne = stan => { const u = new Set(stan.ukryte); return stan.przepisy.filter(p => !u.has(p.id)); };
export const ukryte = stan => { const u = new Set(stan.ukryte); return stan.przepisy.filter(p => u.has(p.id)); };
export function ukryj(stan, id, tak = true) { stan.ukryte = stan.ukryte.filter(x => x !== id); if (tak) stan.ukryte.push(id); }
export function ustawUlubione(stan, id, tak) { stan.ulubione = stan.ulubione.filter(x => x !== id); if (tak) stan.ulubione.push(id); }
export function usunPrzepisy(stan, ids) {
  const usun = new Set(ids.filter(id => { const p = znajdz(stan, id); return p && !zBazy(stan, p); }));
  stan.ukryte = stan.ukryte.filter(id => !usun.has(id)); stan.ulubione = stan.ulubione.filter(id => !usun.has(id));
  stan.przepisy = stan.przepisy.filter(p => !usun.has(p.id));
  stan.znane = [...new Set([...stan.znane, ...usun])]; // usunięte nie wracają z pliku ani z drugiego telefonu
  for (const t of Object.values(stan.tygodnie))
    for (const d of t.dni) for (const m in POSILKI) if (d[m] && usun.has(d[m].przepis)) d[m] = null;
}
export const ileRazyWPlanie = (stan, id) =>
  Object.values(stan.tygodnie).reduce((n, t) => n + t.dni.reduce((k, d) => k + Object.keys(POSILKI).filter(m => d[m]?.przepis === id).length, 0), 0);
export const gdzieUzyty = (stan, produkt) => stan.przepisy.filter(p => p.skladniki.some(s => s.produkt === produkt));

// ---- Szukanie ----
export const bezOgonkow = t => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Jak w unijnych oświadczeniach: co najmniej 20% energii z białka. Do tego co najmniej 20 g w porcji.
export const wysokobialkowy = p => !!p.makro && p.makro.bialko >= 20 && p.makro.bialko * 4 >= p.kcal * 0.2;
export const tekstPrzepisu = (stan, p) => bezOgonkow([p.nazwa, p.przyklad ? 'Przykładowy' : p.zrodlo?.nazwa, p.kategoria, p.podkategoria, wysokobialkowy(p) && 'wysokobiałkowe', ...p.skladniki.map(s => produkt(stan, s.produkt).nazwa)].filter(Boolean).join(' ')).replace(/[^a-z0-9]+/g, ' ');
// Każde wpisane słowo musi zaczynać jakieś słowo przepisu. Końcówka może być inna: „dynią” i „jajko” znajdą „Dynia” i „Jajka”.
export function pasuje(tekst, fraza) {
  const t = ' ' + tekst;
  return bezOgonkow(fraza).split(/[^a-z0-9]+/).filter(Boolean).every(s => t.includes(' ' + s) || (s.length > 4 && t.includes(' ' + s.slice(0, -1))) || (s.length > 6 && t.includes(' ' + s.slice(0, -2))));
}
// Produkty pasujące do frazy, alfabetycznie. Najpierw te, których nazwa zaczyna się od frazy.
export function szukajProduktow(stan, fraza) {
  const czysty = t => bezOgonkow(t).replace(/[^a-z0-9]+/g, ' ').trim(), f = czysty(fraza), dalej = p => !czysty(p.nazwa).startsWith(f);
  return Object.entries(stan.produkty).map(([id, p]) => ({ id, ...p })).filter(p => pasuje(czysty(p.nazwa), fraza))
    .sort((a, b) => dalej(a) - dalej(b) || a.nazwa.localeCompare(b.nazwa, 'pl'));
}
// ---- Podpowiedzi przy dopisywaniu na listę ----
// stan.slowa: { klucz: { nazwa, ile (razy kupione), dzien, ukryte (czas „Nie podpowiadaj”, 0 = nie) } }
const MAX_SLOW = 600;
export const MAX_ILOSC = 99999; // największa ilość wpisana ręcznie albo ustawiona plusem
// Ilość wpisana razem z nazwą: „Kawa 2”, „2 x mleko”, „Ziemniaki 1,5 kg”. Liczba z % albo litrażem w środku należy do nazwy.
const MIARY = [['x|sztuk[ai]?|szt', 'szt.'], ['kg', 'kg'], ['dag|dkg', 'dag'], ['gr|g', 'g'], ['ml', 'ml'], ['litr(?:y|ów)?|l', 'l'], ['opak|op|paczk[aię]', 'opak.']];
const ILOSC = String.raw`(\d+(?:[.,]\d+)?)\s*(${MIARY.map(m => m[0]).join('|')})?\.?`, NA_POCZATKU = new RegExp(`^${ILOSC}\\s+(?=\\S)`, 'i'), NA_KONCU = new RegExp(`,?\\s+(?:x\\s*)?${ILOSC}$`, 'i');
const SAMA_MIARA = new RegExp(`^(?:${MIARY.map(m => m[0]).join('|')})\\.?$`, 'i'); // „2 kg” bez nazwy
// Nazwy, w których sama liczba nie jest ilością: „Omega 3”, „Witamina B 12”, „Śmietana 18”
const LICZBA_W_NAZWIE = (nazwa, v) => /^(omega|koenzym q|witamina [a-z])$/.test(czyste(nazwa)) || (/^smietan/.test(czyste(nazwa)) && [12, 18, 22, 30, 36].includes(v));
export function rozbijDopisek(tekst) {
  const t = tekst.trim();
  for (const w of [NA_KONCU, NA_POCZATKU]) {
    const m = t.match(w), nazwa = m && t.replace(w, '').trim(), v = m && +m[1].replace(',', '.');
    if (!m || !/\p{L}/u.test(nazwa) || SAMA_MIARA.test(nazwa) || !(v > 0)) continue;
    const jednostka = m[2] ? MIARY.find(([x]) => new RegExp(`^(?:${x})$`, 'i').test(m[2]))[1] : 'szt.';
    if (m[2] ? v > MAX_ILOSC || (!Number.isInteger(v) && ['szt.', 'opak.'].includes(jednostka)) : v > 99 || !Number.isInteger(v) || LICZBA_W_NAZWIE(nazwa, v)) continue;
    return { nazwa, ilosc: v, jednostka };
  }
  return { nazwa: t };
}
export const bezIlosci = nazwa => rozbijDopisek(nazwa.replace(/\s*\([^)]*\)/g, '')).nazwa;
const czyste = t => bezOgonkow(t).replace(/[^a-z0-9]+/g, ' ').trim();
export const kluczSlowa = nazwa => czyste(bezIlosci(nazwa));
// Odhaczenie uczy, cofnięcie odhaczenia odejmuje. powstal: kiedy ktoś dopisał tę pozycję; ukryte słowo wraca, gdy wpisano je ponownie później
export function policzSlowo(stan, nazwa, kupione, dzis, powstal = 0) {
  const k = kluczSlowa(nazwa), s = Object.hasOwn(stan.slowa, k) ? stan.slowa[k] : null;
  if (!k) return;
  if (!kupione) { if (s && !s.ukryte) { if (s.ile > 1) s.ile--; else delete stan.slowa[k]; } return; }
  if (s?.ukryte && powstal <= s.ukryte) return;
  stan.slowa[k] = { nazwa: s?.nazwa ?? bezIlosci(nazwa), ile: (s?.ile ?? 0) + 1, dzien: dzis, ukryte: 0 };
  const nadmiar = Object.keys(stan.slowa).length - MAX_SLOW;
  if (nadmiar > 0) for (const [x] of Object.entries(stan.slowa).filter(([x, w]) => x !== k && !w.ukryte).sort(([, a], [, b]) => a.ile - b.ile || a.dzien.localeCompare(b.dzien)).slice(0, nadmiar)) delete stan.slowa[x];
}
export function niePodpowiadaj(stan, nazwa, dzis, teraz) { const k = kluczSlowa(nazwa); if (k) stan.slowa[k] = { nazwa: bezIlosci(nazwa), ile: 0, dzien: dzis, ukryte: teraz }; }
// Najpierw nazwy zaczynające się od frazy, wśród nich najczęściej kupowane, potem krótsze, czyli ogólniejsze. jest: taka rzecz czeka już na liście
export function podpowiedzi(stan, startowe, fraza, lista, dzis, ile = 12) {
  fraza = rozbijDopisek(fraza).nazwa; // „kawa 2” dalej podpowiada kawę
  const f = czyste(fraza);
  if (!f) return [];
  const pula = new Map(Object.entries(stan.slowa)), naLiscie_ = new Set();
  for (const n of [...Object.values(stan.produkty).map(p => bezIlosci(p.nazwa)), ...startowe]) { const k = kluczSlowa(n); if (k && !pula.has(k)) pula.set(k, { nazwa: n, ile: 0 }); }
  for (const d of lista.dopisane) if (!d.odhaczona) naLiscie_.add(kluczSlowa(d.nazwa));
  for (const p of naLiscie(lista, produktyListy(stan, lista, dzis))) if (!czyKupione(lista, p)) naLiscie_.add(kluczSlowa(p.nazwa));
  return [...pula].filter(([k, s]) => !s.ukryte && pasuje(k, fraza)).map(([k, s]) => ({ nazwa: s.nazwa, ile: s.ile, jest: naLiscie_.has(k), dalej: !k.startsWith(f) }))
    .sort((a, b) => a.dalej - b.dalej || b.ile - a.ile || a.nazwa.length - b.nazwa.length || a.nazwa.localeCompare(b.nazwa, 'pl')).slice(0, ile).map(({ nazwa, jest }) => ({ nazwa, jest }));
}
// Alergeny ze składników: {lista, nieznane: nazwy produktów, o których nic nie wiemy}
export function alergeny(stan, p) {
  const lista = new Set(), nieznane = [];
  for (const s of p.skladniki) { const pr = produkt(stan, s.produkt); if (pr.alergeny) for (const a of pr.alergeny) lista.add(a); else nieznane.push(pr.nazwa); }
  return { lista: ALERGENY.filter(a => lista.has(a)), nieznane };
}

// ---- Losowanie ----
// Pusty dzień: nic nie gotujemy. Dania zostają zapamiętane, ale nie liczą się nigdzie, dopóki dzień jest pusty.
// Koszt powtórzenia dania z poprzedniego tygodnia i sprzed dwóch tygodni.
const ZA_TYDZIEN = [100, 10];
// Wskazówki do losowania: cele kcal osób, dania z poprzednich tygodni (id i koszt), ulubione, wszystkie przepisy (także ukryte, bo mogą być w menu) i produkty.
export function wskazowki(stan, data) {
  const unikaj = new Map();
  ZA_TYDZIEN.forEach((koszt, i) => {
    for (const d of stan.tygodnie[przesun(data, -7 * (i + 1))]?.dni ?? []) if (!d.pusty) for (const m in POSILKI) { const id = d[m]?.przepis; if (id && !unikaj.has(id)) unikaj.set(id, koszt); }
  });
  return { cele: stan.osoby.map(o => o.kcal).filter(Boolean), unikaj, ulubione: new Set(stan.ulubione), wszystkie: new Map(stan.przepisy.map(p => [p.id, p])), produkty: stan.produkty };
}
// O ile kcal dzień mija się z celami po przeliczeniu porcji. Niepełny dzień i danie bez kalorii niczego nie przesądzają.
function pudlo(dania, cele = []) {
  if (!cele.length || dania.length < Object.keys(POSILKI).length || dania.some(p => !p?.kcal)) return 0;
  const suma = dania.reduce((n, p) => n + p.kcal, 0);
  return cele.reduce((n, cel) => n + Math.abs(Math.round(cel - suma * porcjaNaCel(cel, suma))), 0);
}
const pulaNa = (przepisy, dzien, m) => przepisy.filter(p => p.posilki.includes(m) && (!dzien.praca || p.poziom === 1));
export function losujPosilek(przepisy, tydzien, nr, m, los = Math.random, { cele, unikaj, ulubione, wszystkie } = {}) {
  const dzien = tydzien.dni[nr], teraz = dzien[m]?.przepis;
  let pula = pulaNa(przepisy, dzien, m);
  if (pula.length > 1) pula = pula.filter(p => p.id !== teraz);
  const wDniu = id => Object.keys(POSILKI).some(x => x !== m && dzien[x]?.przepis === id);
  const bezPowtorki = pula.filter(p => !wDniu(p.id));
  if (bezPowtorki.length) pula = bezPowtorki;
  const uzycia = id => tydzien.dni.reduce((n, d, i) => n + Object.keys(POSILKI).filter(x => !d.pusty && !(i === nr && x === m) && d[x]?.przepis === id).length, 0);
  const min = Math.min(...pula.map(p => uzycia(p.id)));
  pula = pula.filter(p => uzycia(p.id) === min);
  const swieze = pula.filter(p => !unikaj?.has(p.id));
  if (swieze.length) pula = swieze;
  if (cele?.length) {
    const reszta = Object.keys(POSILKI).filter(x => x !== m && dzien[x]?.przepis).map(x => wszystkie.get(dzien[x].przepis));
    const ocenione = pula.map(p => [p, pudlo([...reszta, p], cele)]).sort((a, b) => a[1] - b[1]), trafione = ocenione.filter(x => !x[1]);
    pula = (trafione.length ? trafione : ocenione.slice(0, 5)).map(x => x[0]); // gdy nic nie pasuje, pięć najbliższych
  }
  if (ulubione) pula = pula.flatMap(p => ulubione.has(p.id) ? [p, p] : [p]); // dwa losy zamiast jednego
  const wybor = pula[Math.floor(los() * pula.length)];
  dzien[m] = wybor ? { przepis: wybor.id, reczny: false } : null;
}
// Losuje naraz wszystkie wolne posiłki dnia: próbuje różnych zestawów i zostawia najlepszy.
// Koszt zestawu: kcal poza celem, 300 za każde użycie dania w tym tygodniu, 100 za danie z poprzedniego (10 sprzed dwóch), 3 za każdy nowy produkt do kupienia, 7 za danie spoza ulubionych (o ile są jakieś; ulubione wypadają wtedy ok. dwa razy częściej); dwa razy to samo jednego dnia to ostateczność.
const PROBY = 80, ZA_PRODUKT = 3, ZA_ZWYKLE = 7;
function losujDzien(przepisy, tydzien, nr, los, { cele, unikaj, ulubione, wszystkie, produkty }) {
  const dzien = tydzien.dni[nr], uzycia = new Map();
  tydzien.dni.forEach((d, i) => { if (i !== nr && !d.pusty) for (const m in POSILKI) if (d[m]?.przepis) uzycia.set(d[m].przepis, (uzycia.get(d[m].przepis) ?? 0) + 1); });
  const stale = [], wolne = [];
  for (const m in POSILKI) {
    if (dzien[m]?.reczny) { if (dzien[m].przepis) stale.push(wszystkie?.get(dzien[m].przepis) ?? { id: dzien[m].przepis }); continue; }
    const pula = pulaNa(przepisy, dzien, m);
    dzien[m] = null;
    if (pula.length) wolne.push([m, pula]);
  }
  if (!wolne.length) return;
  // produkty do kupienia, których nie ma jeszcze w innych daniach tygodnia
  const doKupienia = p => (p?.skladniki ?? []).map(s => s.produkt).filter(id => !produkty[id]?.wDomu);
  const wTygodniu = new Set(produkty ? [...uzycia.keys()].flatMap(id => doKupienia(wszystkie.get(id))) : []), nowe = new Map();
  const noweW = p => { if (!nowe.has(p)) nowe.set(p, doKupienia(p).filter(id => !wTygodniu.has(id))); return nowe.get(p); };
  const koszt = zestaw => {
    const dania = [...stale, ...zestaw];
    return pudlo(dania, cele) + (produkty ? new Set(dania.flatMap(noweW)).size * ZA_PRODUKT : 0) + (dania.length - new Set(dania.map(p => p.id)).size) * 1e5
      + zestaw.reduce((n, p) => n + (uzycia.get(p.id) ?? 0) * 300 + (unikaj?.get(p.id) ?? 0) + (ulubione?.size && !ulubione.has(p.id) ? ZA_ZWYKLE : 0), 0);
  };
  const traf = lista => lista[Math.floor(los() * lista.length)];
  let najlepszy, min = Infinity;
  for (let i = 0; i < PROBY && min > 0; i++) {
    let zestaw = wolne.map(([, pula]) => traf(pula));
    // gdy zwykłe losowanie nie wystarcza, jedno z dań dobieramy do pozostałych
    if (i >= PROBY / 2) {
      const k = Math.floor(los() * wolne.length), warianty = wolne[k][1].map(p => zestaw.map((x, j) => j === k ? p : x)), koszty = warianty.map(koszt), dno = Math.min(...koszty);
      zestaw = traf(warianty.filter((_, j) => koszty[j] === dno));
    }
    const k = koszt(zestaw);
    if (k < min) { min = k; najlepszy = zestaw; }
  }
  wolne.forEach(([m], i) => { dzien[m] = { przepis: najlepszy[i].id, reczny: false }; });
}
export function losujTydzien(przepisy, tydzien, los = Math.random, ktore = DNI_TYGODNIA, opcje = {}) {
  const numery = ktore.filter(i => !tydzien.dni[i].pusty);
  for (const i of numery) for (const m in POSILKI) if (!tydzien.dni[i][m]?.reczny) tydzien.dni[i][m] = null;
  for (const i of numery) losujDzien(przepisy, tydzien, i, los, opcje);
}
// Kasuje wszystkie dania, także ręczne i zapamiętane w pustych dniach. Rodzaj dnia i lista zakupów zostają.
export function wyczyscTydzien(tydzien) { for (const d of tydzien.dni) for (const m in POSILKI) d[m] = null; }
export const MAX_ZAKRES = 62;
export function sprawdzZakres(od, doDnia) {
  if (![od, doDnia].every(d => /^\d{4}-\d\d-\d\d$/.test(d))) return 'Wybierz obie daty.';
  if (od > doDnia) return 'Data końca jest wcześniejsza niż data początku.';
  if (przesun(od, MAX_ZAKRES - 1) < doDnia) return `Wybierz najwyżej ${MAX_ZAKRES} dni.`;
  return '';
}
// Dowolny zakres dat, także przez kilka tygodni
export function losujZakres(stan, od, doDnia, los = Math.random) {
  for (let t = poniedzialek(od); t <= doDnia; t = przesun(t, 7)) {
    const ktore = dniOd(t, od).filter(i => przesun(t, i) <= doDnia);
    losujTydzien(widoczne(stan), stan.tygodnie[t] ??= nowyTydzien(), los, ktore, wskazowki(stan, t));
  }
}

// ---- Kalorie ----
// Porcje przeliczamy tylko w tych granicach; resztę różnicy pokazujemy.
export const MIN_PORCJA = 0.7, MAX_PORCJA = 1.5;
const porcjaNaCel = (cel, suma) => Math.min(MAX_PORCJA, Math.max(MIN_PORCJA, cel / suma));
// {suma: kcal na jedną zwykłą porcję, zaplanowane, bezKcal: nazwy dań, pelny: czy można przeliczać}
export function kcalDnia(stan, dzien) {
  const dania = Object.keys(POSILKI).map(m => dzien[m]?.przepis && znajdz(stan, dzien[m].przepis)).filter(Boolean);
  const bezKcal = dania.filter(p => !p.kcal).map(p => p.nazwa);
  return { suma: dania.reduce((n, p) => n + (p.kcal ?? 0), 0), zaplanowane: dania.length, bezKcal, pelny: dania.length === Object.keys(POSILKI).length && !bezKcal.length };
}
// [{osoba, porcja, roznica}]: ile zwykłych porcji każdego dania zjada osoba i ile kcal brakuje (+) lub jest za dużo (-)
export function porcjeOsob(stan, dzien) {
  const { suma, pelny } = kcalDnia(stan, dzien);
  return stan.osoby.map(osoba => {
    if (!osoba.kcal || !pelny) return { osoba, porcja: 1, roznica: 0 };
    const porcja = porcjaNaCel(osoba.kcal, suma);
    return { osoba, porcja, roznica: Math.round(osoba.kcal - suma * porcja) || 0 };
  });
}
export const porcjeDnia = (stan, tydzien, dzien) => stan.osoby.length ? porcjeOsob(stan, dzien).reduce((n, o) => n + o.porcja, 0) : tydzien.porcje;
export function sprawdzOsobe(nazwa, kcal) {
  const n = nazwa.trim(), k = czytajIlosc(kcal);
  if (!n) return { blad: 'Wpisz imię.' };
  if (k !== null && !(k >= 500 && k <= 6000)) return { blad: 'Cel musi być liczbą od 500 do 6000 kcal. Puste pole oznacza zwykłą porcję.' };
  return { osoba: { nazwa: n, kcal: k === null ? null : Math.round(k) } };
}

// ---- Lista zakupów ----
const wGore = (v, j) => (j === 'g' || j === 'ml') ? Math.ceil(v / 10 - 1e-9) * 10 : Math.ceil(v - 1e-9);

// Zwraca [{id, nazwa, jednostka, dzial, wDomu, ilosc}]. ilosc = null: "do smaku", bez liczby.
export const listaZakupow = (stan, tydzien, ktore = DNI_TYGODNIA) => sumuj(stan, ktore.map(i => [tydzien, tydzien.dni[i]]));
// Dowolny zakres dat; każdy dzień liczy się z liczbą porcji swojego tygodnia
export const listaZakresu = (stan, od, doDnia) => sumuj(stan, paryZakresu(stan, od, doDnia));
function paryZakresu(stan, od, doDnia) {
  const pary = [];
  for (let t = poniedzialek(od); t <= doDnia; t = przesun(t, 7))
    stan.tygodnie[t]?.dni.forEach((d, i) => { const x = przesun(t, i); if (x >= od && x <= doDnia) pary.push([stan.tygodnie[t], d]); });
  return pary;
}

// ---- Listy zakupów ----
// Lista z menu: dni od-doDnia, produkty liczą się na bieżąco z menu. Dodatkowa: bez dat, same dopiski.
// zmiana: dzień ostatniej zmiany; przywrocona: dzień wyjęcia z archiwum; archiwum: dzień ręcznego odłożenia; autor: imię osoby, która ją utworzyła; miejsce: kolejność po ręcznym przesunięciu; zamrozone: produkty listy z menu zapisane przy przejściu do archiwum; kolor: okładka z notatniki.js; wlepka: ręcznie wybrana kategoria z kategorie.js albo 'brak'; napis: własna wlepka obok kategorii; dodane: produkty dodane z przepisów, { id: { produkt, ilosc } } (ilosc dokładna, null = do smaku), sumowane z produktami z menu; poprawki: ręczne zmiany ilości, { id produktu: różnica względem ilości z przepisów }; pilne: { wiersz: true }, wiersz to „k-” i id produktu albo „d-” i id dopisku.
export const nowaLista = (dane, dzis) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nazwa: '', zmiana: dzis, kupione: {}, dopisane: [], usuniete: [], ...dane });
const dzienMiesiac = d => naDate(d).toLocaleDateString('pl', { day: 'numeric', month: 'short' });
export const opisDni = (od, doDnia) => od === doDnia ? dzienMiesiac(od) : od.slice(0, 7) === doDnia.slice(0, 7) ? `${+od.slice(8)} – ${dzienMiesiac(doDnia)}` : `${dzienMiesiac(od)} – ${dzienMiesiac(doDnia)}`;
export const nazwaListy = l => l.nazwa || (l.rodzaj === 'menu' ? opisDni(l.od, l.doDnia) : 'Lista zakupów');
// Napisy z własnych wlepek na innych listach, do ponownego użycia: od ostatnio zmienianej listy, bez powtórek
export const MAX_NAPIS = 12;
export const czytajNapis = t => t.replace(/\s+/g, ' ').trim().slice(0, MAX_NAPIS).trim();
export const uzyteNapisy = (listy, bez = '') => [...new Map([...listy].filter(l => l.napis && l.napis !== bez).sort((a, b) => a.zmiana.localeCompare(b.zmiana)).map(l => [l.napis.toLocaleLowerCase('pl'), l.napis])).values()].reverse().slice(0, 6);
// Ten sam dzień następnego miesiąca, a gdy go nie ma, ostatni dzień tamtego miesiąca
export function zaMiesiac(data) { const d = naDate(data), n = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); }
export function wArchiwum(l, dzis) { if (l.archiwum) return true; const od = l.rodzaj === 'menu' ? l.doDnia : l.zmiana; return zaMiesiac(l.przywrocona > od ? l.przywrocona : od) < dzis; }
// Ręczna zmiana ilości to różnica, więc nowe danie w menu dalej dolicza swoje. zPrzepisow: ilość sprzed zmiany.
const setna = v => Math.round(v * 1000) / 1000, masa = j => j === 'g' || j === 'ml';
const duze = j => j === 'kg' || j === 'l';
export const najmniej = j => masa(j) ? 10 : duze(j) ? .1 : j === 'dag' ? 5 : 1;
function poprawiona(p, r) {
  if (p.ilosc === null || !Number.isFinite(r) || !r) return p;
  const v = setna(p.ilosc + r);
  return { ...p, ilosc: v > 0 ? v : Math.min(najmniej(p.jednostka), p.ilosc), zPrzepisow: p.ilosc };
}
// Następna okrągła ilość: gramy i mililitry co 50, a do 100 co 10; kilogramy i litry co 0,5, a do 1 co 0,1; dekagramy co 5; reszta co 1
export function krokIlosci(v, j, wGoreCzy) {
  const malo = g => v < g || (v === g && !wGoreCzy), k = masa(j) ? (malo(100) ? 10 : 50) : duze(j) ? (malo(1) ? .1 : .5) : j === 'dag' ? 5 : 1;
  if (wGoreCzy) return Math.max(v, setna(Math.min(MAX_ILOSC, (Math.floor(v / k + 1e-9) + 1) * k))); // suma z przepisów może być większa i wtedy zostaje
  return setna(Math.max(najmniej(j), (Math.ceil(v / k - 1e-9) - 1) * k));
}
export function ustawIlosc(l, p, ile) {
  const r = setna(ile - (p.zPrzepisow ?? p.ilosc));
  l.poprawki = { ...l.poprawki };
  if (r) l.poprawki[p.id] = r; else delete l.poprawki[p.id];
}
// „Pilne!” zostaje zapisane po odhaczeniu, a tylko przestaje być widoczne, więc wraca, gdy odhaczenie było pomyłką
export const czyPilne = (l, wiersz) => l.pilne?.[wiersz] === true;
export function ustawPilne(l, wiersz, tak) {
  const p = { ...l.pilne };
  if (tak) p[wiersz] = true; else delete p[wiersz];
  if (Object.keys(p).length) l.pilne = p; else delete l.pilne;
}
// Czy na liście jest jeszcze coś pilnego do kupienia
export const maPilne = (stan, l, dzis) => !!l.pilne && (l.dopisane.some(d => !d.odhaczona && czyPilne(l, 'd-' + d.id)) || naLiscie(l, produktyListy(stan, l, dzis)).some(p => czyPilne(l, 'k-' + p.id) && !czyKupione(l, p)));
// Trwająca lista liczy się od dziś, a miniona w całości
// Lista zamrożona nie patrzy już na menu ani na przepisy
export const produktyListy = (stan, l, dzis) => l.zamrozone ? structuredClone(l.zamrozone) : sumuj(stan, l.rodzaj !== 'menu' ? [] : paryZakresu(stan, l.od < dzis && l.doDnia >= dzis ? dzis : l.od, l.doDnia), Object.values(l.dodane ?? {})).map(p => poprawiona(p, l.poprawki?.[p.id]));
// Produkty „sprawdź, czy jest w domu” nie liczą się do postępu
export function postep(stan, l, dzis) {
  const p = naLiscie(l, produktyListy(stan, l, dzis)).filter(x => !x.wDomu);
  return { razem: p.length + l.dopisane.length, zostalo: p.filter(x => !czyKupione(l, x)).length + l.dopisane.filter(d => !d.odhaczona).length };
}
const doZapisu = ({ id, nazwa, jednostka, dzial, wDomu, ilosc, waga, sztuka, zPrzepisow }) => ({ id, nazwa, jednostka, dzial: dzial ?? '', wDomu: !!wDomu, ilosc, ...(waga ? { waga } : {}), ...(sztuka ? { sztuka } : {}), ...(zPrzepisow === undefined ? {} : { zPrzepisow }) });
// Listy z menu w archiwum dostają produkty na stałe, a przywrócone znowu liczą się z menu. Zwraca, czy coś się zmieniło.
export function zamrozListy(stan, dzis) {
  let zmiana = false;
  for (const l of stan.listy) {
    const ma = l.rodzaj === 'menu' && wArchiwum(l, dzis);
    if (ma && !l.zamrozone) l.zamrozone = produktyListy(stan, l, dzis).map(doZapisu); else if (!ma && l.zamrozone) delete l.zamrozone; else continue;
    zmiana = true;
  }
  return zmiana;
}
// ids: kafelki w nowej kolejności
export function ustawKolejnosc(stan, ids) { ids.forEach((id, i) => { const l = stan.listy.find(x => x.id === id); if (l) l.miejsce = i; }); }
export const doArchiwum = (stan, l, dzis) => { l.archiwum = dzis; delete l.miejsce; zamrozListy(stan, dzis); };
// Świeża kopia listy z archiwum: wszystko do kupienia od nowa, niezależnie od menu. Produkt, którego już nie ma w bazie, zostaje dopiskiem. id: początek nowych id.
const nrPozycji = (id, i) => `${id}-${String(i).padStart(3, '0')}`;
export function kopiaPozycji(stan, l, dzis, id) {
  const produkty = naLiscie(l, produktyListy(stan, l, dzis)).filter(p => p.ilosc !== null || !p.wDomu), sa = p => stan.produkty[p.id]?.jednostka === p.jednostka;
  const nazwy = [...l.dopisane, ...produkty.filter(p => !sa(p))].map(p => ({ nazwa: p.nazwa, ...ileDopisku(p) }));
  return {
    dopisane: nazwy.map((d, i) => ({ id: nrPozycji(id, i), ...d, odhaczona: false })),
    dodane: Object.fromEntries(produkty.filter(sa).map((p, i) => [nrPozycji(id, i), { produkt: p.id, ilosc: p.ilosc }])),
  };
}
export const naListach = (stan, id) => stan.listy.flatMap(l => [l, ...(l.sklad?.listy ?? [])]).some(l => Object.values(l.dodane ?? {}).some(d => d.produkt === id));
// Składniki jednego przepisu na podaną liczbę porcji, do pola dodane
export const skladnikiNaListe = (stan, p, porcje, id) => Object.fromEntries(p.skladniki.filter(s => s.ilosc !== null || !produkt(stan, s.produkt).wDomu)
  .map((s, i) => [nrPozycji(id, i), { produkt: s.produkt, ilosc: s.ilosc === null ? null : s.ilosc / p.porcje * porcje }]));
// Produkt usunięty wcześniej z listy wraca, gdy potrzebuje go dodany przepis
export function dodajNaListe(l, dodane) {
  l.dodane = { ...l.dodane, ...dodane };
  const wracaja = new Set(Object.values(dodane).map(d => d.produkt));
  l.usuniete = l.usuniete.filter(id => !wracaja.has(id));
}
// ---- Zajęte nazwy list ----
const MAX_NAZWA = 40, takaSama = (l, nazwa) => nazwaListy(l).trim().toLowerCase() === nazwa.trim().toLowerCase();
export const nazwaZajeta = (listy, nazwa) => listy.some(l => takaSama(l, nazwa));
// „Sobota”, a gdy jest zajęta, „Sobota (2)”, „Sobota (3)” i tak dalej
export function wolnaNazwa(listy, nazwa) {
  if (!nazwaZajeta(listy, nazwa)) return nazwa;
  const rdzen = nazwa.trim().replace(/\s*\(\d+\)$/, '') || nazwa;
  for (let n = 2; ; n++) { const x = `${rdzen.slice(0, MAX_NAZWA - String(n).length - 3).trim()} (${n})`; if (!nazwaZajeta(listy, x)) return x; }
}
// ---- Łączenie list ----
// polaczone: nazwy list dołączonych do tej (bez jej własnej). Stos ma najwyżej 3 listy; gdy wyszłoby więcej, dotychczasowy stos liczy się jako jedna.
export const MAX_STOS = 3;
export const ileZlaczonych = l => 1 + (l.polaczone?.length ?? 0);
// Lista z menu zawsze zostaje (dalej liczy się z menu), a z dwóch list z menu powstaje nowa, zwykła
export const kierunekLaczenia = (pierwsza, druga) => pierwsza.rodzaj === 'menu' && druga.rodzaj !== 'menu' ? { cel: pierwsza, zrodlo: druga } : { cel: druga, zrodlo: pierwsza };
const WAGI = { g: ['g', 1], dag: ['g', 10], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000] };
// Suma dwóch ilości dopisków w mierze pierwszego. null = nie da się dodać, więc zostają dwie pozycje. Brak ilości przy sztukach to jedna sztuka.
function sumaDopiskow(a, b) {
  const x = ileDopisku(a), y = ileDopisku(b);
  if (!x.ilosc && !y.ilosc) return {};
  const jeden = { ilosc: 1, jednostka: 'szt.' }, p = x.ilosc ? x : jeden, q = y.ilosc ? y : jeden, [r, k] = WAGI[p.jednostka] ?? [p.jednostka, 1], [s, m] = WAGI[q.jednostka] ?? [q.jednostka, 1];
  return r === s ? { ilosc: setna(p.ilosc + q.ilosc * m / k), jednostka: p.jednostka } : null;
}
// Dokłada do listy cel pozycje z listy l. produkty: to, co widać na l.
function dolej(stan, cel, l, produkty, dzis) {
  const przed = new Map(naLiscie(cel, produktyListy(stan, cel, dzis)).map(p => [p.id, { ilosc: p.ilosc, kupione: czyKupione(cel, p) }])), dodane = {}, kupione = [], ustaw = new Map();
  let i = 0; const zajete = new Set(Object.keys(cel.dodane ?? {})), nowyNr = () => { let id; do id = nrPozycji(l.id, i++); while (zajete.has(id)); return id; };
  for (const p of produkty) {
    const jest = przed.get(p.id), tak = czyKupione(l, p);
    if (jest && tak && !jest.kupione) continue; // ta część jest już kupiona, zostaje reszta
    if (!tak && (czyPilne(l, 'k-' + p.id) || jest?.kupione)) ustawPilne(cel, 'k-' + p.id, czyPilne(l, 'k-' + p.id));
    const wpisy = l.rodzaj === 'menu' ? [{ produkt: p.id, ilosc: p.ilosc }] : Object.values(l.dodane ?? {}).filter(d => d.produkt === p.id), sam = jest?.kupione && !tak;
    if (sam || cel.usuniete.includes(p.id)) { // liczy się tylko to, co dochodzi
      if (cel.rodzaj !== 'menu') cel.dodane = Object.fromEntries(Object.entries(cel.dodane ?? {}).filter(([, d]) => d.produkt !== p.id));
      if (cel.poprawki) delete cel.poprawki[p.id];
      if (p.ilosc !== null) ustaw.set(p.id, p.ilosc);
    } else if (l.rodzaj !== 'menu' && l.poprawki?.[p.id]) cel.poprawki = { ...cel.poprawki, [p.id]: setna((cel.poprawki?.[p.id] ?? 0) + l.poprawki[p.id]) };
    for (const d of wpisy) dodane[nowyNr()] = { ...d };
    if (tak) kupione.push(p.id); else delete cel.kupione[p.id];
  }
  dodajNaListe(cel, dodane);
  const po = () => new Map(produktyListy(stan, cel, dzis).map(p => [p.id, p])), teraz = po();
  for (const [id, ile] of ustaw) if (teraz.get(id)?.ilosc !== null && teraz.get(id)?.ilosc !== ile) ustawIlosc(cel, teraz.get(id), ile);
  const gotowe = po(); for (const id of kupione) cel.kupione[id] = gotowe.get(id)?.ilosc ?? 0;
  for (const d of l.dopisane) {
    let suma; const x = cel.dopisane.find(x => kluczSlowa(x.nazwa) === kluczSlowa(d.nazwa) && !!x.odhaczona === !!d.odhaczona && (suma = sumaDopiskow(x, d)));
    const id = x?.id ?? (cel.dopisane.some(y => y.id === d.id) ? nowyNr() : d.id);
    if (x) Object.assign(x, suma); else cel.dopisane.push({ ...d, id });
    if (!d.odhaczona && czyPilne(l, 'd-' + d.id)) ustawPilne(cel, 'd-' + id, true);
  }
}
// Zwraca listę, na której jest teraz wszystko. Pozostałe idą do archiwum. nowa: dane nowej listy, gdy łączą się dwie z menu.
export function polaczListy(stan, pierwsza, druga, dzis, nowa = {}) {
  let { cel, zrodlo } = kierunekLaczenia(pierwsza, druga); const widac = l => naLiscie(l, produktyListy(stan, l, dzis)), dolaczona = nazwaListy(zrodlo);
  const razem = ileZlaczonych(cel) + ileZlaczonych(zrodlo), polaczone = razem > MAX_STOS ? [dolaczona] : [...(cel.polaczone ?? []), dolaczona, ...(zrodlo.polaczone ?? [])];
  const odloz = [zrodlo], sklad = nowySklad(stan, cel, zrodlo, dzis);
  if (cel.rodzaj === 'menu' && zrodlo.rodzaj === 'menu') {
    const stara = cel; odloz.push(stara);
    cel = nowaLista({ rodzaj: 'dodatkowa', nazwa: wolnaNazwa(stan.listy.filter(l => !odloz.includes(l) && !wArchiwum(l, dzis)), stara.nazwa || `Menu ${opisDni(stara.od, stara.doDnia)}`), ...Object.fromEntries(['kolor', 'wlepka', 'napis', 'miejsce', 'autor'].filter(k => stara[k] !== undefined).map(k => [k, stara[k]])), ...nowa }, dzis);
    dolej(stan, cel, stara, widac(stara), dzis);
    // dni, które są na obu listach, liczą się raz
    const od = zrodlo.od < dzis && zrodlo.doDnia >= dzis ? dzis : zrodlo.od, odC = stara.od < dzis && stara.doDnia >= dzis ? dzis : stara.od, kawalki = [[od, [zrodlo.doDnia, przesun(odC, -1)].sort()[0]], [[od, przesun(stara.doDnia, 1)].sort()[1], zrodlo.doDnia]].filter(([a, b]) => a <= b);
    const pary = kawalki.flatMap(([a, b]) => paryZakresu(stan, a, b));
    dolej(stan, cel, zrodlo, naLiscie(zrodlo, sumuj(stan, pary, Object.values(zrodlo.dodane ?? {})).map(p => poprawiona(p, zrodlo.poprawki?.[p.id]))), dzis);
    stan.listy.push(cel);
  } else dolej(stan, cel, zrodlo, widac(zrodlo), dzis);
  if (!cel.napis && zrodlo.napis) cel.napis = zrodlo.napis;
  cel.polaczone = polaczone; cel.zmiana = dzis;
  cel.sklad = { listy: sklad, ids: [...Object.keys(cel.dodane ?? {}), ...cel.dopisane.map(d => d.id)] };
  for (const l of odloz) doArchiwum(stan, l, dzis);
  return cel;
}
// ---- Rozłączanie list ----
// sklad: { listy: listy sprzed połączenia, w całości; ids: wpisy, które były na wspólnej liście zaraz po połączeniu }
// Co było kupione albo odznaczone na wspólnej liście, przechodzi na listę sprzed połączenia. Gdy nie wiadomo, której części dotyczy, zostaje jak było.
function przeniesKupione(stan, l, listy, dzis) {
  // „Pilne!” zmienione na wspólnej liście dotyczy wszystkich części, a niezmienione zostaje tam, gdzie było; wpisy: [lista, wiersz]
  const pilne = (tak, wpisy) => { if (wpisy.some(([o, w]) => czyPilne(o, w)) !== tak) for (const [o, w] of wpisy) ustawPilne(o, w, tak); };
  const widac = x => naLiscie(x, produktyListy(stan, x, dzis)), czesci = listy.map(o => [o, new Map(widac(o).map(p => [p.id, p]))]);
  for (const p of widac(l)) {
    const maja = czesci.filter(([, m]) => m.has(p.id));
    if (maja.length) pilne(czyPilne(l, 'k-' + p.id), maja.map(([o]) => [o, 'k-' + p.id]));
    if (czyKupione(l, p)) { for (const [o, m] of maja) { const q = m.get(p.id); if (!czyKupione(o, q)) o.kupione[p.id] = Math.min(q.ilosc ?? 0, l.kupione[p.id]); } }
    else if (!Object.hasOwn(l.kupione, p.id) && maja.every(([o, m]) => czyKupione(o, m.get(p.id)))) for (const [o] of maja) delete o.kupione[p.id];
  }
  const poId = new Map(l.dopisane.map(d => [d.id, d]));
  for (const d of listy.flatMap(o => o.dopisane)) {
    const te = poId.has(d.id) ? [poId.get(d.id)] : l.dopisane.filter(x => kluczSlowa(x.nazwa) === kluczSlowa(d.nazwa)); // zsumowany dopisek ma id z drugiej listy
    if (te.length && te.every(x => !!x.odhaczona === !!te[0].odhaczona)) d.odhaczona = !!te[0].odhaczona;
  }
  for (const x of l.dopisane) {
    const wpisy = listy.flatMap(o => o.dopisane.filter(d => d.id === x.id || (!poId.has(d.id) && kluczSlowa(d.nazwa) === kluczSlowa(x.nazwa))).map(d => [o, 'd-' + d.id]));
    if (wpisy.length) pilne(czyPilne(l, 'd-' + x.id), wpisy);
  }
}
// Kopie list, z których powstała ta lista (albo jej samej). Rzeczy dodane po połączeniu trafiają na listę dom.
function rozlozona(stan, l, dzis, wraca = () => true) {
  if (!l.sklad) return [structuredClone(l)];
  const listy = structuredClone(l.sklad.listy).filter(wraca), dom = listy.find(x => x.id === l.id) ?? listy[0], znane = new Set(l.sklad.ids);
  if (!dom) return [];
  for (const o of listy) if (o.dodane) o.dodane = Object.fromEntries(Object.entries(o.dodane).filter(([, d]) => stan.produkty[d.produkt]));
  const dodane = Object.entries(l.dodane ?? {}).filter(([id]) => !znane.has(id)), dopisane = l.dopisane.filter(d => !znane.has(d.id));
  przeniesKupione(stan, { ...l, dopisane: l.dopisane.filter(d => znane.has(d.id)) }, listy, dzis);
  if (dodane.length) { dodajNaListe(dom, structuredClone(Object.fromEntries(dodane))); przeniesKupione(stan, { ...l, dopisane: [] }, [dom], dzis); }
  dom.dopisane.push(...structuredClone(dopisane));
  for (const d of dopisane) if (czyPilne(l, 'd-' + d.id)) ustawPilne(dom, 'd-' + d.id, true);
  return listy;
}
// Ta sama lista może być w obu stosach (wyjęta z archiwum i dołączona znowu); liczy się ta, którą właśnie łączymy
function nowySklad(stan, cel, zrodlo, dzis) {
  const w = new Map();
  for (const l of [cel, zrodlo]) for (const o of rozlozona(stan, l, dzis)) if (!w.has(o.id) || o.id === l.id) w.set(o.id, o);
  return [...w.values()];
}
// Lista, którą ktoś wyjął już z archiwum, żyje własnym życiem, więc rozłączanie jej nie rusza
const wrocilaJuz = (stan, l, dzis) => o => o.id !== l.id && stan.listy.some(x => x.id === o.id && !wArchiwum(x, dzis));
// Listy, które wrócą po rozłączeniu; pusto, gdy nie ma czego rozłączać. dom: ta, na którą trafią rzeczy dodane po połączeniu.
export function poRozlaczeniu(stan, l, dzis) {
  const byla = wrocilaJuz(stan, l, dzis), listy = (l.sklad?.listy ?? []).filter(o => !byla(o));
  return { listy, dom: listy.find(o => o.id === l.id) ?? listy[0] };
}
export function rozlaczListe(stan, l, dzis) {
  const byla = wrocilaJuz(stan, l, dzis), listy = l.sklad ? rozlozona(stan, l, dzis, o => !byla(o)) : [];
  if (!listy.length) return [];
  const ids = new Set([l.id, ...listy.map(o => o.id)]), reszta = stan.listy.filter(x => !ids.has(x.id)), czynne = reszta.filter(x => !wArchiwum(x, dzis));
  for (const o of listy) {
    if (o.nazwa && nazwaZajeta(czynne, o.nazwa)) o.nazwa = wolnaNazwa([...czynne, ...listy.filter(x => x !== o)], o.nazwa);
    o.zmiana = dzis; if (wArchiwum(o, dzis)) o.przywrocona = dzis;
  }
  stan.listy = [...reszta, ...listy]; zamrozListy(stan, dzis);
  return listy;
}
// Id dań, z których liczy się lista z menu (te same dni co produktyListy)
export function daniaListy(stan, l, dzis) {
  const ids = [];
  if (l.rodzaj === 'menu') for (let d = l.od < dzis && l.doDnia >= dzis ? dzis : l.od; d <= l.doDnia; d = przesun(d, 1)) {
    const t = poniedzialek(d), dzien = stan.tygodnie[t]?.dni[(naDate(d).getDay() + 6) % 7];
    if (dzien && !dzien.pusty) for (const m in POSILKI) if (dzien[m]?.przepis) ids.push(dzien[m].przepis);
  }
  return ids;
}
export const zArchiwum = (stan, l, dzis) => { delete l.archiwum; delete l.miejsce; l.przywrocona = dzis; zamrozListy(stan, dzis); };
// Lista jako zwykły tekst do wysłania. Bez wyrównywania w kolumnach, bo telefony pokazują txt różnymi czcionkami.
export function tekstListy(stan, l, dzis, { opis = '', ikona = null, znaczek = () => '' } = {}) {
  const produkty = naLiscie(l, produktyListy(stan, l, dzis)), doKupienia = produkty.filter(p => !czyKupione(l, p)), kreska = '━'.repeat(22);
  const wiersz = (znak, nazwa, ilosc = '', druga = '', dzial = '', obrazek = '') => `${znak} ${ikona ? (obrazek || ikona(nazwa, dzial)) + ' ' : ''}${nazwa}${ilosc ? ` – ${ilosc}` : ''}${druga ? ` (${druga})` : ''}`;
  const zProduktu = znak => p => wiersz(znak, p.nazwa, zapisIlosci(p.ilosc, p.jednostka), drugaMiara(p.ilosc, p), p.dzial), zDopisku = znak => d => wiersz(znak, d.nazwa, iloscDopisku(d), '', '', N.klasa(d.id) ? znaczek(d.nazwa) : '');
  const dopisane = l.dopisane.filter(d => !d.odhaczona).map(zDopisku('☐'));
  const kupione = [...l.dopisane.filter(d => d.odhaczona).map(zDopisku('☑')), ...produkty.filter(p => czyKupione(l, p)).map(zProduktu('☑'))];
  const grupy = [...(dopisane.length ? [['Dopisane', dopisane]] : []), ...pogrupuj(doKupienia).map(g => [g.nazwa, g.pozycje.map(zProduktu('☐'))])];
  const ile = postep(stan, l, dzis).zostalo;
  return [`${ikona ? '🛒 ' : ''}LISTA ZAKUPÓW`, nazwaListy(l), ...(opis ? [opis] : []), kreska, ile ? `Do kupienia: ${ile}` : 'Wszystko kupione', '',
    ...grupy.flatMap(([n, w]) => [n.toLocaleUpperCase('pl'), ...w, '']),
    ...(kupione.length ? [kreska, 'JUŻ KUPIONE', ...kupione, ''] : []), kreska, `Udanych zakupów!${ikona ? ' 🙂' : ''}`, ''].join('\n');
}
export const listyNaDni = (stan, od, doDnia, dzis) => stan.listy.filter(l => l.rodzaj === 'menu' && l.od <= doDnia && l.doDnia >= od && !wArchiwum(l, dzis));
// Kolejność kafelków: trwająca, przyszłe, dodatkowe, minione od najnowszej. Po ręcznym przesunięciu rządzi miejsce, a nowe listy są na początku.
export function ulozListy(listy, dzis) {
  const nr = l => l.rodzaj !== 'menu' ? 2 : l.doDnia < dzis ? 3 : l.od <= dzis ? 0 : 1;
  return [...listy].sort((a, b) => (a.miejsce ?? -1) - (b.miejsce ?? -1) || nr(a) - nr(b) || (nr(a) === 2 ? b.zmiana.localeCompare(a.zmiana) : nr(a) === 3 ? b.od.localeCompare(a.od) : a.od.localeCompare(b.od)) || (a.id < b.id ? -1 : 1));
}
// Jednorazowo: odhaczenia i dopiski z tygodni oraz z dawnych „wybranych dni” przechodzą na listy.
// Id są stałe, więc dwa telefony robiące to osobno dostaną te same listy.
const PRZENIESIONE = 'm:listy';
export function przeniesListy(stan, dzis) {
  if (stan.znane.includes(PRZENIESIONE)) return false;
  const slady = l => Object.keys(l.kupione).length || l.dopisane.length || l.usuniete.length, kopia = l => structuredClone({ kupione: l.kupione, dopisane: l.dopisane, usuniete: l.usuniete });
  for (const [d, t] of Object.entries(stan.tygodnie)) {
    const trwa = d === poniedzialek(dzis) && t.dni.some(x => Object.keys(POSILKI).some(m => x[m]?.przepis));
    if ((slady(t) || trwa) && !stan.listy.some(l => l.id === 't-' + d)) stan.listy.push({ id: 't-' + d, rodzaj: 'menu', nazwa: '', od: d, doDnia: przesun(d, 6), zmiana: d, ...kopia(t) });
  }
  const z = stan.zakres;
  if (z && slady(z)) stan.listy.push({ id: `z-${z.od}-${z.doDnia}`, rodzaj: 'menu', nazwa: '', od: z.od, doDnia: z.doDnia, zmiana: z.od, ...kopia(z) });
  delete stan.zakres;
  stan.znane.push(PRZENIESIONE);
  return true;
}
function sumuj(stan, pary, dodane = []) {
  const suma = new Map();
  const dolicz = (id, ilosc) => { const dotad = suma.get(id) ?? null; suma.set(id, ilosc === null ? dotad : (dotad ?? 0) + ilosc); };
  for (const [tydzien, d] of pary) if (!d.pusty) for (const m in POSILKI) {
    const porcje = porcjeDnia(stan, tydzien, d);
    const p = d[m]?.przepis && znajdz(stan, d[m].przepis);
    if (p) for (const s of p.skladniki) dolicz(s.produkt, s.ilosc === null ? null : s.ilosc / p.porcje * porcje);
  }
  for (const d of dodane) dolicz(d.produkt, d.ilosc);
  return [...suma].map(([id, v]) => {
    const p = produkt(stan, id);
    return { id, ...p, ilosc: v === null ? null : wGore(v, p.jednostka) };
  }).sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
}
export function pogrupuj(lista) {
  const nr = d => { const i = DZIALY.indexOf(d); return i < 0 ? DZIALY.length : i; };
  const dzialy = [...new Set(lista.filter(p => !p.wDomu).map(p => p.dzial))].sort((a, b) => nr(a) - nr(b) || a.localeCompare(b, 'pl'));
  const grupy = dzialy.map(d => ({ nazwa: d, pozycje: lista.filter(p => !p.wDomu && p.dzial === d) }));
  const dom = lista.filter(p => p.wDomu);
  if (dom.length) grupy.push({ nazwa: 'Sprawdź, czy jest w domu', pozycje: dom });
  return grupy;
}
// Pozycja jest kupiona, dopóki potrzebna ilość nie przekroczy tej, przy której ją odhaczono.
export const czyKupione = (tydzien, p) => Object.hasOwn(tydzien.kupione, p.id) && tydzien.kupione[p.id] >= (p.ilosc ?? 0);

export const naLiscie = (tydzien, lista) => lista.filter(p => !tydzien.usuniete.includes(p.id));

// ---- Liczby ----
// Ilość do gotowania po przeliczeniu: pełne gramy, sztuki do połówek (mniejsze zostają dokładne)
export const doGotowania = (v, j) => (j === 'g' || j === 'ml') ? (v >= 10 ? Math.round(v) : v) : (v >= 0.5 ? Math.round(v * 2) / 2 : v);
// Dopisek może mieć ilość („Kawa 2”); bez niej liczy się jak jedna sztuka, ale nic nie pokazujemy
export const ileDopisku = d => Number.isFinite(d.ilosc) && d.ilosc > 0 && typeof d.jednostka === 'string' ? { ilosc: d.ilosc, jednostka: d.jednostka } : {};
export const iloscDopisku = d => zapisIlosci(ileDopisku(d).ilosc ?? null, d.jednostka);
export const liczba = v => v.toLocaleString('pl', { maximumFractionDigits: 2, useGrouping: false });
export function zapisIlosci(v, j) {
  if (v === null) return '';
  if ((j === 'g' || j === 'ml') && v >= 1000) return `${liczba(v / 1000)} ${j === 'g' ? 'kg' : 'l'}`;
  return `${liczba(v)} ${j}`;
}
// "1,5" -> 1.5; puste -> null (do smaku); coś innego -> NaN
export function czytajIlosc(tekst) {
  const t = String(tekst ?? '').trim().replace(',', '.');
  if (!t) return null;
  const v = /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  return v > 0 ? v : NaN;
}

// ---- Sztuki i gramy, kalorie ze składników ----
// waga: ile gramów ma jedna sztuka albo kromka. Ilości zapisujemy zawsze w jednostce produktu, druga jest tylko do wpisywania i pokazywania.
const setne = v => Math.round(v * 100) / 100;
export const drugaJednostka = p => !p?.waga || p.jednostka === 'ml' ? '' : p.jednostka === 'g' ? p.sztuka ?? 'szt.' : 'g';
// ilość wpisana w jednostce jm -> w jednostce produktu
export const naJednostke = (v, jm, p) => v === null || !jm || jm === p.jednostka || jm !== drugaJednostka(p) ? v : p.jednostka === 'g' ? setne(v * p.waga) : Math.round(v / p.waga * 1000) / 1000;
export function drugaMiara(v, p) {
  const j = drugaJednostka(p);
  if (v === null || !j) return '';
  const x = j === 'g' ? v * p.waga : v / p.waga, w = j !== 'g' ? Math.round(x * 2) / 2 : x >= 100 ? Math.round(x / 10) * 10 : Math.round(x);
  return w ? 'ok. ' + zapisIlosci(w, j) : '';
}
// Kalorie jednej porcji. kcal produktu: w 100 g lub 100 ml, a dla sztuk i kromek w jednej.
// brak: id produktów z ilością, ale bez kalorii; bezIlosci: nazwy bez podanej ilości. Przypraw nie liczymy.
export function policzKalorie(stan, skladniki, porcje) {
  let suma = 0; const brak = [], bezIlosci = [];
  for (const s of skladniki) {
    const p = s.produkt && produkt(stan, s.produkt);
    if (!p || (p.dzial === 'Przyprawy' && !Number.isFinite(p.kcal))) continue;
    const v = naJednostke(typeof s.ilosc === 'number' ? s.ilosc : czytajIlosc(s.ilosc), s.jm, p);
    if (v === null || Number.isNaN(v)) bezIlosci.push(p.nazwa);
    else if (!Number.isFinite(p.kcal)) brak.push(s.produkt);
    else suma += p.kcal * v / (p.jednostka === 'g' || p.jednostka === 'ml' ? 100 : 1);
  }
  return { kcal: Math.round(suma / porcje), brak: [...new Set(brak)], bezIlosci: [...new Set(bezIlosci)] };
}
// Dane z okna produktu: waga i kalorie tak, jak je wpisano (na: '100' albo '1'). Zwraca {blad} albo {waga, sztuka, kcal}.
export function czytajProdukt({ jednostka, waga, sztuka, kcal, na }) {
  const w = jednostka === 'ml' ? null : czytajIlosc(waga), zero = /^0([.,]0+)?$/.test(String(kcal).trim()), k = zero ? 0 : czytajIlosc(kcal);
  if (Number.isNaN(w)) return { blad: 'Waga musi być liczbą większą od zera, np. 30.' };
  if (Number.isNaN(k)) return { blad: 'Kalorie muszą być liczbą, np. 250. Możesz zostawić puste pole.' };
  const masa = jednostka === 'g' || jednostka === 'ml', przelicz = k && jednostka !== 'ml' && (na === '100') !== masa;
  if (przelicz && !w) return { blad: 'Żeby przeliczyć kalorie, podaj, ile gramów waży jedna sztuka.' };
  return { waga: w, kcal: k === null ? null : !przelicz ? k : setne(masa ? k / w * 100 : k * w / 100), ...(jednostka === 'g' && w ? { sztuka } : {}) };
}

// ---- Przepis z formularza ----
// Puste kalorie liczymy ze składników, o ile znamy kalorie wszystkich, które mają ilość
export function sprawdzPrzepis(szkic, stan = nowyStan()) {
  const bledy = [];
  const skladniki = szkic.skladniki.filter(s => s.produkt || String(s.ilosc).trim());
  if (!szkic.nazwa.trim()) bledy.push('Wpisz nazwę przepisu.');
  if (!szkic.posilki.length) bledy.push('Zaznacz co najmniej jeden posiłek.');
  if (!skladniki.length) bledy.push('Dodaj co najmniej jeden składnik.');
  if (skladniki.some(s => !s.produkt)) bledy.push('Przy jednej z ilości nie wybrano produktu.');
  if (skladniki.some(s => Number.isNaN(czytajIlosc(s.ilosc)))) bledy.push('Ilość musi być liczbą większą od zera, np. 250 albo 0,5. Puste pole oznacza „do smaku”.');
  const kcal = czytajIlosc(szkic.kcal);
  if (Number.isNaN(kcal)) bledy.push('Kalorie muszą być liczbą większą od zera. Możesz zostawić puste pole.');
  if (bledy.length) return { bledy };
  const policzone = policzKalorie(stan, skladniki, szkic.porcje);
  return { bledy, przepis: {
    id: szkic.id, nazwa: szkic.nazwa.trim(), posilki: Object.keys(KATEGORIE).filter(m => szkic.posilki.includes(m)),
    poziom: szkic.poziom, porcje: szkic.porcje, opis: szkic.opis.trim(),
    kcal: kcal === null ? null : Math.max(1, Math.round(kcal)), ...(kcal !== null && szkic.kcalSzacunek ? { kcalSzacunek: true } : {}),
    ...(szkic.zrodlo ? { zrodlo: { ...szkic.zrodlo, nazwa: szkic.zrodlo.nazwa.trim() } } : {}),
    ...Object.fromEntries(DODATKOWE.filter(k => szkic[k] !== undefined).map(k => [k, szkic[k]])),
    skladniki: skladniki.map(s => ({ produkt: s.produkt, ilosc: naJednostke(czytajIlosc(s.ilosc), s.jm, produkt(stan, s.produkt)) })),
    ...(kcal === null && !policzone.brak.length && policzone.kcal ? { kcal: policzone.kcal, kcalSzacunek: true, wartosci: 'wyliczone' } : {}),
  } };
}

// ---- Kontrola danych z pliku lub pamięci telefonu. Rzuca błąd, gdy coś się nie zgadza. ----
export function sprawdzBaze(b, wszystkieProdukty = true) {
  const ok = (w, co) => { if (!w) throw new Error(co); };
  const tekst = v => typeof v === 'string' && v.trim() !== '';
  const calk = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  ok(b && typeof b.produkty === 'object' && b.produkty && Array.isArray(b.przepisy), 'To nie jest plik z bazą przepisów.');
  for (const [id, p] of Object.entries(b.produkty))
    ok(tekst(p?.nazwa) && JEDNOSTKI.includes(p.jednostka) && tekst(p.dzial) && typeof p.wDomu === 'boolean' && (p.alergeny === undefined || (Array.isArray(p.alergeny) && p.alergeny.every(a => ALERGENY.includes(a))))
      && (p.waga == null || (Number.isFinite(p.waga) && p.waga > 0)) && (p.kcal == null || (Number.isFinite(p.kcal) && p.kcal >= 0)) && (p.sztuka == null || ['szt.', 'kromki'].includes(p.sztuka)), `Błędny produkt: ${id}`);
  const ids = new Set();
  for (const p of b.przepisy) {
    ok(tekst(p?.id) && tekst(p.nazwa) && !ids.has(p.id), `Błędny lub powtórzony przepis: ${p?.nazwa ?? p?.id}`);
    ids.add(p.id);
    ok(Array.isArray(p.posilki) && p.posilki.length && p.posilki.every(m => Object.hasOwn(KATEGORIE, m)), `Błędne posiłki: ${p.nazwa}`);
    ok(calk(p.poziom, 1, 3) && calk(p.porcje, 1, 50) && typeof p.opis === 'string', `Błędny poziom, porcje lub opis: ${p.nazwa}`);
    ok(p.kcal === undefined || p.kcal === null || (Number.isFinite(p.kcal) && p.kcal > 0), `Błędne kalorie: ${p.nazwa}`);
    const z = p.zrodlo;
    ok(z === undefined || (z && typeof z.nazwa === 'string' && (z.miejsce === undefined || typeof z.miejsce === 'string') && (z.link === undefined || /^https:\/\//.test(z.link))), `Błędne źródło: ${p.nazwa}`);
    for (const k of ['krotkiOpis', 'kategoria', 'podkategoria', 'zamienniki']) ok(p[k] === undefined || tekst(p[k]), `Błędne pole ${k}: ${p.nazwa}`);
    const min = v => v === undefined || calk(v, 1, 2880), gramy = v => Number.isFinite(v) && v >= 0;
    ok(p.czas === undefined || (p.czas && min(p.czas.razem) && min(p.czas.przygotowanie) && min(p.czas.gotowanie)), `Błędny czas: ${p.nazwa}`);
    ok(p.temperatura === undefined || calk(p.temperatura, 50, 300), `Błędna temperatura: ${p.nazwa}`);
    ok(p.makro === undefined || (p.makro && gramy(p.makro.bialko) && gramy(p.makro.tluszcze) && gramy(p.makro.weglowodany)), `Błędne makroskładniki: ${p.nazwa}`);
    ok(p.wartosci === undefined || Object.hasOwn(WARTOSCI, p.wartosci), `Błędne pochodzenie wartości: ${p.nazwa}`);
    ok(Array.isArray(p.skladniki) && p.skladniki.length, `Brak składników: ${p.nazwa}`);
    for (const s of p.skladniki)
      ok(tekst(s?.produkt) && (!wszystkieProdukty || Object.hasOwn(b.produkty, s.produkt)) && (s.ilosc === null || (Number.isFinite(s.ilosc) && s.ilosc > 0)), `Błędny składnik „${s?.produkt}”: ${p.nazwa}`);
  }
  return b;
}
export function sprawdzStan(s) {
  sprawdzBaze(s, false);
  const ok = w => { if (!w) throw new Error('Plan tygodnia w danych jest uszkodzony.'); };
  if (s.wersja !== WERSJA) throw new Error('Dane pochodzą z innej wersji aplikacji.');
  s.osoby ??= []; // dane sprzed wprowadzenia kalorii
  ok(Array.isArray(s.osoby) && s.osoby.every(o => typeof o?.id === 'string' && typeof o.nazwa === 'string' && (o.kcal === null || (Number.isFinite(o.kcal) && o.kcal > 0))));
  ok(Array.isArray(s.znane) && s.tygodnie && typeof s.tygodnie === 'object');
  const okLista = l => { okPola(l); for (const d of l.dopisane) if (!ileDopisku(d).ilosc) { delete d.ilosc; delete d.jednostka; } };
  const okPola = l => ok(l.kupione && typeof l.kupione === 'object' && Array.isArray(l.dopisane) && l.dopisane.every(d => typeof d?.id === 'string' && typeof d.nazwa === 'string') && Array.isArray(l.usuniete) && l.usuniete.every(id => typeof id === 'string'));
  s.ukryte ??= []; // dane sprzed wprowadzenia ukrywania
  s.ulubione ??= []; // dane sprzed wprowadzenia ulubionych
  for (const k of ['ukryte', 'ulubione']) ok(Array.isArray(s[k]) && s[k].every(id => typeof id === 'string'));
  // podpowiedzi to tylko wygoda, więc zły wpis po prostu znika
  s.slowa = Object.fromEntries(Object.entries(s.slowa && typeof s.slowa === 'object' ? s.slowa : {}).filter(([k, w]) => k && typeof w?.nazwa === 'string' && Number.isInteger(w.ile) && w.ile >= 0 && typeof w.dzien === 'string').map(([k, w]) => [k, { nazwa: w.nazwa, ile: w.ile, dzien: w.dzien, ukryte: +w.ukryte || 0 }]));
  if (s.zakres) { ok(!sprawdzZakres(String(s.zakres.od), String(s.zakres.doDnia))); okLista(s.zakres); } else delete s.zakres; // dawne „wybrane dni”
  s.listy ??= []; // dane sprzed wprowadzenia list
  const dzien = d => /^\d{4}-\d\d-\d\d$/.test(d);
  ok(Array.isArray(s.listy));
  const okDodane = d => d === undefined || (d && typeof d === 'object' && !Array.isArray(d) && Object.values(d).every(x => typeof x?.produkt === 'string' && (x.ilosc === null || (Number.isFinite(x.ilosc) && x.ilosc >= 0))));
  const okCala = l => {
    if (l?.pilne !== undefined && (!l.pilne || typeof l.pilne !== 'object' || Array.isArray(l.pilne) || !Object.values(l.pilne).every(x => x === true))) delete l.pilne; // to tylko oznaczenie, więc zły wpis znika
    ok(l?.poprawki === undefined || (l.poprawki && typeof l.poprawki === 'object' && !Array.isArray(l.poprawki) && Object.values(l.poprawki).every(Number.isFinite)));
    ok(typeof l?.id === 'string' && /^[\w-]+$/.test(l.id) && typeof l.nazwa === 'string' && dzien(l.zmiana) && (l.przywrocona === undefined || dzien(l.przywrocona)) && (l.archiwum === undefined || dzien(l.archiwum)) && (l.kolor === undefined || typeof l.kolor === 'string') && (l.wlepka === undefined || typeof l.wlepka === 'string') && (l.napis === undefined || typeof l.napis === 'string') && (l.polaczone === undefined || (Array.isArray(l.polaczone) && l.polaczone.every(n => typeof n === 'string'))) && (l.autor === undefined || typeof l.autor === 'string') && (l.miejsce === undefined || Number.isInteger(l.miejsce)));
    ok(l.zamrozone === undefined || (Array.isArray(l.zamrozone) && l.zamrozone.every(p => p && ['id', 'nazwa', 'jednostka', 'dzial'].every(k => typeof p[k] === 'string') && (p.ilosc === null || (Number.isFinite(p.ilosc) && p.ilosc >= 0)))));
    ok(l.rodzaj === 'dodatkowa' || (l.rodzaj === 'menu' && !sprawdzZakres(String(l.od), String(l.doDnia))));
    okLista(l); ok(okDodane(l.dodane));
  };
  for (const l of s.listy) {
    okCala(l);
    // zły zapis sprzed połączenia zabiera tylko możliwość rozłączenia
    if (l.sklad !== undefined) try { ok(Array.isArray(l.sklad?.listy) && l.sklad.listy.length && Array.isArray(l.sklad.ids) && l.sklad.ids.every(id => typeof id === 'string')); l.sklad.listy.forEach(okCala); } catch { delete l.sklad; }
  }
  for (const [data, t] of Object.entries(s.tygodnie)) {
    ok(/^\d{4}-\d\d-\d\d$/.test(data) && Number.isInteger(t?.porcje) && t.porcje > 0 && Array.isArray(t.dni) && t.dni.length === 7);
    t.usuniete ??= []; // dane sprzed wprowadzenia usuwania
    okLista(t);
    for (const d of t.dni) if (d) d.pusty ??= false;
    for (const d of t.dni) for (const m in POSILKI) ok(d && (d[m] === null || (d[m] && (d[m].przepis === null || typeof d[m].przepis === 'string'))));
  }
  return s;
}
