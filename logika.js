// Zasady działania aplikacji: bez interfejsu, zapisu i sieci. Testy: testy/logika.test.js

export const POSILKI = { s: 'Śniadanie', o: 'Obiad', k: 'Kolacja' };
// „Inne”: przetwory i dodatki poza menu, nigdy nie są losowane
export const KATEGORIE = { ...POSILKI, i: 'Inne' };
export const POZIOMY = { 1: 'Szybkie', 2: 'Normalne', 3: 'Pracochłonne' };
export const JEDNOSTKI = ['g', 'ml', 'szt.', 'kromki'];
// Kolejność działów na liście zakupów
export const DZIALY = ['Warzywa i owoce', 'Pieczywo', 'Mięso', 'Ryby', 'Nabiał', 'Suche', 'Przyprawy', 'Mrożonki', 'Napoje', 'Inne'];
export const PORCJE = 2;
export const WERSJA = 1;

// ---- Daty: zawsze lokalne, zapis RRRR-MM-DD ----
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const naDate = s => { const [r, m, d] = s.split('-').map(Number); return new Date(r, m - 1, d); };
export const dataIso = iso;
export function przesun(data, dni) { const d = naDate(data); d.setDate(d.getDate() + dni); return iso(d); }
export const poniedzialek = data => przesun(data, -((naDate(data).getDay() + 6) % 7));

// ---- Stan ----
export const nowyStan = () => ({ wersja: WERSJA, produkty: {}, przepisy: [], tygodnie: {}, znane: [], osoby: [], zakres: null });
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

// Dokłada przepisy z pliku. To, co już raz dodano, nie wraca po usunięciu ani nie nadpisuje zmian z telefonu.
export function dolacz(stan, plik) {
  const znane = new Set(stan.znane);
  const nowe = plik.przepisy.filter(p => !znane.has(p.id) && !znajdz(stan, p.id));
  const potrzebne = new Set(nowe.flatMap(p => p.skladniki.map(s => s.produkt)));
  for (const [id, p] of Object.entries(plik.produkty))
    if (!Object.hasOwn(stan.produkty, id) && (potrzebne.has(id) || !znane.has('p:' + id))) stan.produkty[id] = { ...p };
  // przepisy wczytane, zanim aplikacja znała kalorie (po edycji w telefonie kcal jest liczbą albo null)
  for (const p of plik.przepisy) {
    const moj = znajdz(stan, p.id);
    if (moj && moj.kcal === undefined && p.kcal) { moj.kcal = p.kcal; if (p.kcalSzacunek) moj.kcalSzacunek = true; }
    // źródło z pliku, także poprawione; zmienione w telefonie (wlasne) zostaje
    if (moj && p.zrodlo && !moj.zrodlo?.wlasne) moj.zrodlo = { ...p.zrodlo };
    // dopisek z czasów, gdy źródło było w opisie
    if (moj?.zrodlo) moj.opis = moj.opis.replace(/\n\nŹródło: okiemdietetyka\.pl[^\n]*$/, '');
  }
  stan.przepisy.push(...structuredClone(nowe));
  for (const p of plik.przepisy) znane.add(p.id);
  for (const id of Object.keys(plik.produkty)) znane.add('p:' + id);
  stan.znane = [...znane];
  return nowe.length;
}

export function usunPrzepisy(stan, ids) {
  const usun = new Set(ids);
  stan.przepisy = stan.przepisy.filter(p => !usun.has(p.id));
  stan.znane = [...new Set([...stan.znane, ...usun])]; // usunięte nie wracają z pliku ani z drugiego telefonu
  for (const t of Object.values(stan.tygodnie))
    for (const d of t.dni) for (const m in POSILKI) if (d[m] && usun.has(d[m].przepis)) d[m] = null;
}
export const ileRazyWPlanie = (stan, id) =>
  Object.values(stan.tygodnie).reduce((n, t) => n + t.dni.reduce((k, d) => k + Object.keys(POSILKI).filter(m => d[m]?.przepis === id).length, 0), 0);
export const gdzieUzyty = (stan, produkt) => stan.przepisy.filter(p => p.skladniki.some(s => s.produkt === produkt));

// ---- Losowanie ----
// Pusty dzień: nic nie gotujemy. Dania zostają zapamiętane, ale nie liczą się nigdzie, dopóki dzień jest pusty.
export function losujPosilek(przepisy, tydzien, nr, m, los = Math.random) {
  const dzien = tydzien.dni[nr], teraz = dzien[m]?.przepis;
  let pula = przepisy.filter(p => p.posilki.includes(m) && (!dzien.praca || p.poziom === 1));
  if (pula.length > 1) pula = pula.filter(p => p.id !== teraz);
  const wDniu = id => Object.keys(POSILKI).some(x => x !== m && dzien[x]?.przepis === id);
  const bezPowtorki = pula.filter(p => !wDniu(p.id));
  if (bezPowtorki.length) pula = bezPowtorki;
  const uzycia = id => tydzien.dni.reduce((n, d, i) => n + Object.keys(POSILKI).filter(x => !d.pusty && !(i === nr && x === m) && d[x]?.przepis === id).length, 0);
  const min = Math.min(...pula.map(p => uzycia(p.id)));
  pula = pula.filter(p => uzycia(p.id) === min);
  const wybor = pula[Math.floor(los() * pula.length)];
  dzien[m] = wybor ? { przepis: wybor.id, reczny: false } : null;
}
export function losujTydzien(przepisy, tydzien, los = Math.random, ktore = [0, 1, 2, 3, 4, 5, 6]) {
  const numery = ktore.filter(i => !tydzien.dni[i].pusty);
  for (const i of numery) for (const m in POSILKI) if (!tydzien.dni[i][m]?.reczny) tydzien.dni[i][m] = null;
  for (const i of numery) for (const m in POSILKI) if (!tydzien.dni[i][m]?.reczny) losujPosilek(przepisy, tydzien, i, m, los);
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
    const ktore = [0, 1, 2, 3, 4, 5, 6].filter(i => { const d = przesun(t, i); return d >= od && d <= doDnia; });
    losujTydzien(stan.przepisy, stan.tygodnie[t] ??= nowyTydzien(), los, ktore);
  }
}

// ---- Kalorie ----
// Porcje przeliczamy tylko w tych granicach; resztę różnicy pokazujemy.
export const MIN_PORCJA = 0.7, MAX_PORCJA = 1.5;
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
    const porcja = Math.min(MAX_PORCJA, Math.max(MIN_PORCJA, osoba.kcal / suma));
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
export const listaZakupow = (stan, tydzien) => sumuj(stan, tydzien.dni.map(d => [tydzien, d]));
// Dowolny zakres dat; każdy dzień liczy się z liczbą porcji swojego tygodnia
export function listaZakresu(stan, od, doDnia) {
  const pary = [];
  for (let t = poniedzialek(od); t <= doDnia; t = przesun(t, 7))
    stan.tygodnie[t]?.dni.forEach((d, i) => { const x = przesun(t, i); if (x >= od && x <= doDnia) pary.push([stan.tygodnie[t], d]); });
  return sumuj(stan, pary);
}
// Zmiana dat, które zachodzą na poprzednie, zachowuje odhaczenia (produkt i tak wróci, gdy potrzeba go więcej)
export function ustawZakres(stan, od, doDnia) {
  const z = stan.zakres;
  stan.zakres = z && z.od <= doDnia && z.doDnia >= od ? { ...z, od, doDnia } : { od, doDnia, kupione: {}, dopisane: [], usuniete: [] };
}
function sumuj(stan, pary) {
  const suma = new Map();
  for (const [tydzien, d] of pary) if (!d.pusty) for (const m in POSILKI) {
    const porcje = porcjeDnia(stan, tydzien, d);
    const p = d[m]?.przepis && znajdz(stan, d[m].przepis);
    if (p) for (const s of p.skladniki) {
      const porcja = s.ilosc === null ? null : s.ilosc / p.porcje * porcje;
      const dotad = suma.get(s.produkt) ?? null;
      suma.set(s.produkt, porcja === null ? dotad : (dotad ?? 0) + porcja);
    }
  }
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

// ---- Przepis z formularza ----
export function sprawdzPrzepis(szkic) {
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
  return { bledy, przepis: {
    id: szkic.id, nazwa: szkic.nazwa.trim(), posilki: Object.keys(KATEGORIE).filter(m => szkic.posilki.includes(m)),
    poziom: szkic.poziom, porcje: szkic.porcje, opis: szkic.opis.trim(),
    kcal: kcal === null ? null : Math.max(1, Math.round(kcal)), ...(kcal !== null && szkic.kcalSzacunek ? { kcalSzacunek: true } : {}),
    ...(szkic.zrodlo ? { zrodlo: { ...szkic.zrodlo, nazwa: szkic.zrodlo.nazwa.trim() } } : {}),
    skladniki: skladniki.map(s => ({ produkt: s.produkt, ilosc: czytajIlosc(s.ilosc) })),
  } };
}

// ---- Kontrola danych z pliku lub pamięci telefonu. Rzuca błąd, gdy coś się nie zgadza. ----
export function sprawdzBaze(b, wszystkieProdukty = true) {
  const ok = (w, co) => { if (!w) throw new Error(co); };
  const tekst = v => typeof v === 'string' && v.trim() !== '';
  const calk = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  ok(b && typeof b.produkty === 'object' && b.produkty && Array.isArray(b.przepisy), 'To nie jest plik z bazą przepisów.');
  for (const [id, p] of Object.entries(b.produkty))
    ok(tekst(p?.nazwa) && JEDNOSTKI.includes(p.jednostka) && tekst(p.dzial) && typeof p.wDomu === 'boolean', `Błędny produkt: ${id}`);
  const ids = new Set();
  for (const p of b.przepisy) {
    ok(tekst(p?.id) && tekst(p.nazwa) && !ids.has(p.id), `Błędny lub powtórzony przepis: ${p?.nazwa ?? p?.id}`);
    ids.add(p.id);
    ok(Array.isArray(p.posilki) && p.posilki.length && p.posilki.every(m => Object.hasOwn(KATEGORIE, m)), `Błędne posiłki: ${p.nazwa}`);
    ok(calk(p.poziom, 1, 3) && calk(p.porcje, 1, 50) && typeof p.opis === 'string', `Błędny poziom, porcje lub opis: ${p.nazwa}`);
    ok(p.kcal === undefined || p.kcal === null || (Number.isFinite(p.kcal) && p.kcal > 0), `Błędne kalorie: ${p.nazwa}`);
    const z = p.zrodlo;
    ok(z === undefined || (z && typeof z.nazwa === 'string' && (z.miejsce === undefined || typeof z.miejsce === 'string') && (z.link === undefined || /^https:\/\//.test(z.link))), `Błędne źródło: ${p.nazwa}`);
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
  const okLista = l => ok(l.kupione && typeof l.kupione === 'object' && Array.isArray(l.dopisane) && l.dopisane.every(d => typeof d?.id === 'string' && typeof d.nazwa === 'string') && Array.isArray(l.usuniete) && l.usuniete.every(id => typeof id === 'string'));
  s.zakres ??= null;
  if (s.zakres) { ok(!sprawdzZakres(String(s.zakres.od), String(s.zakres.doDnia))); okLista(s.zakres); }
  for (const [data, t] of Object.entries(s.tygodnie)) {
    ok(/^\d{4}-\d\d-\d\d$/.test(data) && Number.isInteger(t?.porcje) && t.porcje > 0 && Array.isArray(t.dni) && t.dni.length === 7);
    t.usuniete ??= []; // dane sprzed wprowadzenia usuwania
    okLista(t);
    for (const d of t.dni) if (d) d.pusty ??= false;
    for (const d of t.dni) for (const m in POSILKI) ok(d && (d[m] === null || (d[m] && (d[m].przepis === null || typeof d[m].przepis === 'string'))));
  }
  return s;
}
