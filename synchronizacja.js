// Zamiana stanu aplikacji na dokumenty wspólnej bazy i z powrotem. Bez sieci. Testy: testy/synchronizacja.test.js
// Zasada: wysyłamy tylko różnice, więc dwie osoby mogą naraz zmieniać różne rzeczy w tym samym tygodniu.
import { ileDopisku, nowyStan, nowyTydzien, nazwaListy, POSILKI, naDate, dataIso, przesun } from './logika.js';

// Miejsca we wspólnej bazie, każde dla osobnego domu. Kto ma dostęp do którego, mówią tylko reguły (firestore.rules).
export const DOMY = ['dom', 'domy/drugi/dom'];
export const USUN = Symbol('usuń pole');
const obiekt = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const naMape = (lista, f) => Object.fromEntries(lista.map(f));

// Danie jest jednym napisem ("r:" ręczne, "l:" wylosowane), żeby zmiany z dwóch telefonów się nie wymieszały
const slot = d => d === null ? null : (d.reczny ? 'r:' : 'l:') + (d.przepis ?? '');
const zSlotu = s => typeof s === 'string' ? { przepis: s.slice(2) || null, reczny: s[0] === 'r' } : null;

const listaNaDok = l => ({
  kupione: { ...l.kupione },
  dopisane: naMape(l.dopisane, d => [d.id, { nazwa: d.nazwa, odhaczona: !!d.odhaczona, ...ileDopisku(d) }]),
  usuniete: naMape(l.usuniete, id => [id, true]),
});
const dokNaListe = dok => ({
  kupione: { ...dok.kupione },
  // wpis bez nazwy: jedna osoba usunęła go, gdy druga odhaczała
  dopisane: Object.entries(dok.dopisane ?? {}).filter(([, d]) => d.nazwa).map(([id, d]) => ({ id, nazwa: d.nazwa, odhaczona: !!d.odhaczona, ...ileDopisku(d) })).sort((a, b) => a.id < b.id ? -1 : 1),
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
    ukryte: { lista: naMape(stan.ukryte, id => [id, true]) },
    ulubione: { lista: naMape(stan.ulubione, id => [id, true]) },
    ...(stan.zakres ? { zakres: { od: stan.zakres.od, doDnia: stan.zakres.doDnia, ...listaNaDok(stan.zakres) } } : {}),
    ...naMape(stan.listy, ({ id, kupione, dopisane, usuniete, ...l }) => ['lista:' + id, { ...l, ...listaNaDok({ kupione, dopisane, usuniete }) }]),
    slowa: { lista: naMape(Object.entries(stan.slowa), ([k, w]) => [k, { ...w }]) },
    osoby: { lista: naMape(stan.osoby, o => [o.id, { nazwa: o.nazwa, kcal: o.kcal }]) },
  };
}
export function zDokumentow(dok) {
  const s = nowyStan();
  for (const [klucz, v] of Object.entries(dok)) {
    const i = klucz.indexOf(':'), id = klucz.slice(i + 1);
    if (klucz === 'znane') s.znane = Object.keys(v.lista ?? {});
    else if (klucz === 'ukryte' || klucz === 'ulubione') s[klucz] = Object.keys(v.lista ?? {});
    else if (klucz === 'slowa') s.slowa = naMape(Object.entries(v.lista ?? {}).filter(([, w]) => w.nazwa), ([k, w]) => [k, { ...w }]); // bez nazwy: ktoś usunął, gdy druga osoba odhaczała
    else if (klucz === 'zakres') { if (v.od && v.doDnia) s.zakres = { od: v.od, doDnia: v.doDnia, ...dokNaListe(v) }; }
    // bez rodzaju: ktoś usunął listę, gdy druga osoba odhaczała na niej bez zasięgu
    else if (klucz.startsWith('lista:')) { if (v.rodzaj) { const { kupione, dopisane, usuniete, ...l } = v; s.listy.push({ id, ...l, ...dokNaListe(v) }); } }
    else if (klucz === 'osoby') s.osoby = Object.entries(v.lista ?? {}).filter(([, o]) => o.nazwa).map(([id, o]) => ({ id, nazwa: o.nazwa, kcal: o.kcal ?? null })).sort((a, b) => a.id < b.id ? -1 : 1);
    else if (klucz.startsWith('produkt:')) s.produkty[id] = { ...v };
    else if (klucz.startsWith('przepis:')) s.przepisy.push(structuredClone(v));
    else if (klucz.startsWith('tydzien:')) s.tygodnie[id] = dokNaTydzien(v);
  }
  s.listy.sort((a, b) => a.id < b.id ? -1 : 1);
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
    // lista zawsze jako pola: dwa telefony mogą przenieść te same dane na tę samą listę
    if (id === 'znane' || id === 'ukryte' || id === 'ulubione' || id === 'slowa' || id === 'osoby' || tydzien || id.startsWith('lista:') || (id === 'zakres' && stare[id])) {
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
  const noweListy = lokalny.listy.filter(l => !s.listy.some(x => x.id === l.id));
  const potrzebne = new Set([...nowe.flatMap(p => p.skladniki.map(x => x.produkt)), ...noweListy.flatMap(l => [l, ...(l.sklad?.listy ?? [])]).flatMap(l => Object.values(l.dodane ?? {}).map(d => d.produkt))]);
  for (const [id, p] of Object.entries(lokalny.produkty)) {
    if (Object.hasOwn(s.produkty, id)) continue;
    if (poNazwie.has(klucz(p))) zamiana[id] = poNazwie.get(klucz(p));
    else if (potrzebne.has(id) || !znane.has('p:' + id)) s.produkty[id] = { ...p };
  }
  for (const p of nowe) s.przepisy.push({ ...structuredClone(p), skladniki: p.skladniki.map(x => ({ ...x, produkt: zamiana[x.produkt] ?? x.produkt })) });
  for (const [d, t] of Object.entries(lokalny.tygodnie)) if (!s.tygodnie[d]) s.tygodnie[d] = structuredClone(t);
  const nowyId = id => zamiana[id] ?? id;
  const noweId = l => {
    for (const d of Object.values(l.dodane ?? {})) d.produkt = nowyId(d.produkt);
    l.kupione = naMape(Object.entries(l.kupione), ([id, v]) => [nowyId(id), v]); l.usuniete = l.usuniete.map(nowyId);
    if (l.poprawki) l.poprawki = naMape(Object.entries(l.poprawki), ([id, v]) => [nowyId(id), v]);
    if (l.pilne) l.pilne = naMape(Object.entries(l.pilne), ([w, v]) => [w.startsWith('k-') ? 'k-' + nowyId(w.slice(2)) : w, v]);
    l.sklad?.listy.forEach(noweId);
  };
  for (const l of structuredClone(noweListy)) { noweId(l); s.listy.push(l); }
  if (!s.osoby.length) s.osoby = structuredClone(lokalny.osoby);
  s.znane = [...new Set([...s.znane, ...lokalny.znane])];
  s.slowa = { ...structuredClone(lokalny.slowa), ...s.slowa };
  for (const k of ['ukryte', 'ulubione']) s[k] = [...new Set([...s[k], ...lokalny[k]])];
  return s;
}

// ---- Co zmieniła druga osoba ----
// Każdy telefon ma we wspólnej bazie dokument "obecnosc:<id>": { nazwa, kiedy, teraz: {o, g} | null, zmiany: [{t, o, g}] }
// o: opis, g: posiłki, których dotyczy ("2027-01-04/0o"), t: czas. Nie jest częścią stanu, zDokumentow go pomija.
export const OBECNOSC = 'obecnosc:', AKTYWNY = 100e3, MAX_ZMIAN = 10, MAX_POSILKOW = 3, DOBA = 864e5;
const DNI = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
const krotka = d => naDate(d).toLocaleDateString('pl', { day: 'numeric', month: 'short' });
export const opisPosilku = (tydzien, i, m) => `${DNI[i]} ${krotka(przesun(tydzien, +i))}, ${POSILKI[m].toLowerCase()}`;
export const opisTygodnia = t => `${krotka(t)} – ${krotka(przesun(t, 6))}`;

// zmiany: wynik roznice(); stare i nowe: dokumenty, z których powstał
export function opiszZmiany(zmiany, stare, nowe) {
  const o = [], g = [], usunietePrzepisy = [], zmienionePrzepisy = [], produkty = [];
  const danie = s => !s ? 'bez dania' : nowe['przepis:' + s.slice(2)]?.nazwa ?? 'bez dania';
  const grupa = (l, jeden, wiele) => { if (l.length) o.push(l.length === 1 ? `${jeden} „${l[0]}”` : `${wiele} (${l.length})`); };
  const zakupy = d => ['kupione', 'dopisane', 'usuniete'].some(k => d?.[k]);
  for (const z of zmiany) {
    const id = z.id.slice(z.id.indexOf(':') + 1);
    if (z.id.startsWith('tydzien:') && z.rodzaj === 'pola') {
      const dni = Object.entries(z.dane.dni ?? {}), dania = dni.flatMap(([i, d]) => Object.keys(POSILKI).filter(m => Object.hasOwn(d, m)).map(m => [i, m, d[m]]));
      if (dania.length && dania.length <= MAX_POSILKOW) for (const [i, m, s] of dania) { o.push(`${opisPosilku(id, i, m)}: ${danie(s)}`); g.push(`${id}/${i}${m}`); }
      else if (dania.length) o.push(`${dania.every(d => !d[2]) ? 'skasowane dania' : 'nowe dania'}, ${opisTygodnia(id)}`);
      for (const [i, d] of dni) if ('praca' in d || 'pusty' in d) o.push(`${DNI[i]} ${krotka(przesun(id, +i))}: ${nowe[z.id].dni[i].pusty ? 'pusty' : nowe[z.id].dni[i].praca ? 'praca' : 'wolne'}`);
      if ('porcje' in z.dane) o.push(`porcje: ${z.dane.porcje}`);
      if (zakupy(z.dane)) o.push('lista zakupów');
    } else if (z.id.startsWith('lista:')) {
      const l = nowe[z.id] ?? stare[z.id];
      o.push(`${z.rodzaj === 'usun' ? 'usunięta lista' : stare[z.id] ? 'lista' : 'nowa lista'} zakupów „${nazwaListy(l)}”`);
    }
    else if (z.id === 'ukryte' || z.id === 'ulubione') {
      const nazwy = tak => Object.entries(z.dane.lista).filter(([p, v]) => (v === true) === tak && nowe['przepis:' + p]).map(([p]) => nowe['przepis:' + p].nazwa);
      if (z.id === 'ulubione') { grupa(nazwy(true), 'ulubione danie', 'ulubione dania'); grupa(nazwy(false), 'już nie ulubione danie', 'już nie ulubione dania'); continue; }
      grupa(nazwy(true), 'ukryty przepis', 'ukryte przepisy'); grupa(nazwy(false), 'przywrócony przepis', 'przywrócone przepisy');
    } else if (z.id === 'osoby') o.push('osoby i kalorie');
    else if (z.id.startsWith('przepis:')) (z.rodzaj === 'usun' ? usunietePrzepisy : zmienionePrzepisy).push((nowe[z.id] ?? stare[z.id]).nazwa);
    else if (z.id.startsWith('produkt:')) produkty.push((nowe[z.id] ?? stare[z.id]).nazwa);
  }
  grupa(zmienionePrzepisy, 'przepis', 'przepisy'); grupa(usunietePrzepisy, 'usunięty przepis', 'usunięte przepisy'); grupa(produkty, 'produkt', 'produkty');
  return o.length ? { o: [...new Set(o)].slice(0, 3).join('; '), g } : null;
}
// Najnowsze na początku. Powtórka (np. kolejne odhaczenie albo ponowne losowanie posiłku) zastępuje poprzedni wpis.
export function dopiszZmiane(zmiany, nowa) {
  const posilki = z => z.g.join();
  return [nowa, ...zmiany.filter(z => z.o !== nowa.o && !(nowa.g.length && posilki(z) === posilki(nowa)))].slice(0, MAX_ZMIAN);
}
// Dokumenty pozostałych telefonów; wszystko sprawdzone, bo mogła je zapisać inna wersja aplikacji
export function inneTelefony(dok, ja) {
  const wpis = z => obiekt(z) && typeof z.o === 'string' && Array.isArray(z.g) ? { t: +z.t || 0, o: z.o, g: z.g } : null;
  return Object.entries(dok).filter(([id]) => id.startsWith(OBECNOSC) && id !== OBECNOSC + ja).map(([, d]) => ({
    nazwa: typeof d.nazwa === 'string' && d.nazwa ? d.nazwa : 'Drugi telefon', kiedy: +d.kiedy || 0, teraz: wpis(d.teraz), zmiany: (Array.isArray(d.zmiany) ? d.zmiany : []).map(wpis).filter(Boolean),
  }));
}
// Co pokazać na ekranie: kto teraz coś robi, ostatnie zmiany i dopiski przy posiłkach
export function podglad(inne, moje, teraz) {
  const aktywni = inne.filter(x => x.teraz && teraz - x.kiedy < AKTYWNY);
  const zmiany = inne.flatMap(x => x.zmiany.map(z => ({ ...z, nazwa: x.nazwa }))).filter(z => teraz - z.t < 7 * DOBA).sort((a, b) => b.t - a.t);
  const posilki = {};
  for (const z of zmiany) if (teraz - z.t < DOBA) for (const g of z.g) if (!posilki[g] && !moje.some(m => m.t > z.t && m.g.includes(g))) posilki[g] = `${z.nazwa}, ${kiedyBylo(z.t, teraz)}`;
  for (const x of aktywni) for (const g of x.teraz.g) posilki[g] = `${x.nazwa} teraz wybiera…`;
  return { aktywni, zmiany, posilki };
}
export function kiedyBylo(t, teraz) {
  const min = Math.floor((teraz - t) / 60e3), d = new Date(t), godz = d.toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' });
  if (min < 1) return 'przed chwilą';
  if (min < 60) return `${min} min temu`;
  const dzien = dataIso(d), dzis = dataIso(new Date(teraz));
  return dzien === dzis ? godz : dzien === przesun(dzis, -1) ? `wczoraj ${godz}` : `${krotka(dzien)}, ${godz}`;
}
