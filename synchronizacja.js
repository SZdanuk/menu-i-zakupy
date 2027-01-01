// Zamiana stanu aplikacji na dokumenty wspólnej bazy i z powrotem. Bez sieci. Testy: testy/synchronizacja.test.js
// Zasada: wysyłamy tylko różnice, więc dwie osoby mogą naraz zmieniać różne rzeczy w tym samym tygodniu.
import { nowyStan, nowyTydzien, POSILKI } from './logika.js';

export const USUN = Symbol('usuń pole');
const obiekt = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const naMape = (lista, f) => Object.fromEntries(lista.map(f));

// Danie jest jednym napisem ("r:" ręczne, "l:" wylosowane), żeby zmiany z dwóch telefonów się nie wymieszały
const slot = d => d === null ? null : (d.reczny ? 'r:' : 'l:') + (d.przepis ?? '');
const zSlotu = s => typeof s === 'string' ? { przepis: s.slice(2) || null, reczny: s[0] === 'r' } : null;

const listaNaDok = l => ({
  kupione: { ...l.kupione },
  dopisane: naMape(l.dopisane, d => [d.id, { nazwa: d.nazwa, odhaczona: !!d.odhaczona }]),
  usuniete: naMape(l.usuniete, id => [id, true]),
});
const dokNaListe = dok => ({
  kupione: { ...dok.kupione },
  // wpis bez nazwy: jedna osoba usunęła go, gdy druga odhaczała
  dopisane: Object.entries(dok.dopisane ?? {}).filter(([, d]) => d.nazwa).map(([id, d]) => ({ id, nazwa: d.nazwa, odhaczona: !!d.odhaczona })).sort((a, b) => a.id < b.id ? -1 : 1),
  usuniete: Object.keys(dok.usuniete ?? {}),
});
const tydzienNaDok = t => ({
  porcje: t.porcje,
  dni: naMape(t.dni, (d, i) => [i, { praca: d.praca, pusty: !!d.pusty, ...naMape(Object.keys(POSILKI), m => [m, slot(d[m])]) }]),
  ...listaNaDok(t),
});
function dokNaTydzien(dok) {
  const t = nowyTydzien();
  t.porcje = dok.porcje ?? t.porcje;
  t.dni.forEach((d, i) => {
    const z = dok.dni?.[i] ?? {};
    if (typeof z.praca === 'boolean') d.praca = z.praca;
    d.pusty = z.pusty === true;
    for (const m in POSILKI) d[m] = zSlotu(z[m]);
  });
  return Object.assign(t, dokNaListe(dok));
}

export function naDokumenty(stan) {
  return {
    ...naMape(Object.entries(stan.produkty), ([id, p]) => ['produkt:' + id, { ...p }]),
    ...naMape(stan.przepisy, p => ['przepis:' + p.id, structuredClone(p)]),
    ...naMape(Object.entries(stan.tygodnie), ([d, t]) => ['tydzien:' + d, tydzienNaDok(t)]),
    znane: { lista: naMape(stan.znane, id => [id, true]) },
    ...(stan.zakres ? { zakres: { od: stan.zakres.od, doDnia: stan.zakres.doDnia, ...listaNaDok(stan.zakres) } } : {}),
    osoby: { lista: naMape(stan.osoby, o => [o.id, { nazwa: o.nazwa, kcal: o.kcal }]) },
  };
}
export function zDokumentow(dok) {
  const s = nowyStan();
  for (const [klucz, v] of Object.entries(dok)) {
    const i = klucz.indexOf(':'), id = klucz.slice(i + 1);
    if (klucz === 'znane') s.znane = Object.keys(v.lista ?? {});
    else if (klucz === 'zakres') s.zakres = v.od && v.doDnia ? { od: v.od, doDnia: v.doDnia, ...dokNaListe(v) } : null;
    else if (klucz === 'osoby') s.osoby = Object.entries(v.lista ?? {}).filter(([, o]) => o.nazwa).map(([id, o]) => ({ id, nazwa: o.nazwa, kcal: o.kcal ?? null })).sort((a, b) => a.id < b.id ? -1 : 1);
    else if (klucz.startsWith('produkt:')) s.produkty[id] = { ...v };
    else if (klucz.startsWith('przepis:')) s.przepisy.push(structuredClone(v));
    else if (klucz.startsWith('tydzien:')) s.tygodnie[id] = dokNaTydzien(v);
  }
  return s;
}

export function rowne(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => rowne(x, b[i]));
  if (!obiekt(a) || !obiekt(b)) return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every(x => Object.hasOwn(b, x) && rowne(a[x], b[x]));
}
function roznicaPol(stare, nowe) {
  const w = {};
  for (const k of Object.keys(nowe)) {
    if (obiekt(nowe[k])) { const r = roznicaPol(obiekt(stare[k]) ? stare[k] : {}, nowe[k]); if (r) w[k] = r; }
    else if (!rowne(stare[k], nowe[k])) w[k] = nowe[k];
  }
  for (const k of Object.keys(stare)) if (!Object.hasOwn(nowe, k)) w[k] = USUN;
  return Object.keys(w).length ? w : null;
}
// [{id, rodzaj: 'usun' | 'calosc' | 'pola', dane}]
export function roznice(stare, nowe) {
  const zmiany = [];
  for (const [id, n] of Object.entries(nowe)) {
    const tydzien = id.startsWith('tydzien:');
    // nowy zakres zapisujemy w całości, żeby nie odziedziczył resztek po usuniętym
    if (id === 'znane' || id === 'osoby' || tydzien || (id === 'zakres' && stare[id])) {
      const dane = roznicaPol(stare[id] ?? (tydzien ? tydzienNaDok(nowyTydzien()) : {}), n);
      if (dane) zmiany.push({ id, rodzaj: 'pola', dane });
    } else if (!rowne(stare[id], n)) zmiany.push({ id, rodzaj: 'calosc', dane: n });
  }
  for (const id of Object.keys(stare)) if (!Object.hasOwn(nowe, id)) zmiany.push({ id, rodzaj: 'usun' });
  return zmiany;
}

// Pierwsze połączenie telefonu, który ma już swoje dane: wspólna baza ma pierwszeństwo, brakujące rzeczy dochodzą.
export function polacz(lokalny, wspolny) {
  const s = structuredClone(wspolny), znane = new Set(s.znane), zamiana = {};
  const klucz = p => p.nazwa.toLowerCase() + '|' + p.jednostka, poNazwie = new Map(Object.entries(s.produkty).map(([id, p]) => [klucz(p), id]));
  const nowe = lokalny.przepisy.filter(p => !znane.has(p.id) && !s.przepisy.some(x => x.id === p.id));
  const potrzebne = new Set(nowe.flatMap(p => p.skladniki.map(x => x.produkt)));
  for (const [id, p] of Object.entries(lokalny.produkty)) {
    if (Object.hasOwn(s.produkty, id)) continue;
    if (poNazwie.has(klucz(p))) zamiana[id] = poNazwie.get(klucz(p));
    else if (potrzebne.has(id) || !znane.has('p:' + id)) s.produkty[id] = { ...p };
  }
  for (const p of nowe) s.przepisy.push({ ...structuredClone(p), skladniki: p.skladniki.map(x => ({ ...x, produkt: zamiana[x.produkt] ?? x.produkt })) });
  for (const [d, t] of Object.entries(lokalny.tygodnie)) if (!s.tygodnie[d]) s.tygodnie[d] = structuredClone(t);
  s.zakres ??= structuredClone(lokalny.zakres);
  if (!s.osoby.length) s.osoby = structuredClone(lokalny.osoby);
  s.znane = [...new Set([...s.znane, ...lokalny.znane])];
  return s;
}
