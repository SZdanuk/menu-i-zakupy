import * as L from './logika.js';
import * as K from './kolory.js';
import { ikona as ikonaNazwy, INNE } from './ikony.js';
import { SLOWA } from './slowa.js';
import { KATEGORIE, kategoriaListy, kategoriaRzeczy } from './kategorie.js';
import N from './dodatki.js';
import { notatnik, miniatura, OKLADKI, DREWNO, PILNE } from './notatniki.js';
import { ZDJECIA } from './zdjecia.js';
import * as G from './dzwieki.js';
import * as A from './animacje.js';
import * as D from './synchronizacja.js';
import { konfiguracja } from './firebase-config.js';
import { AKTUALIZACJA } from './aktualizacja.js';
import { NUMER, NOWOSCI } from './nowosci.js';

const KLUCZ = 'menu-i-zakupy', KLUCZ_ANIMACJI = 'menu-i-zakupy-animacje', KLUCZ_SZKICU = 'menu-i-zakupy-szkic', KLUCZ_BAZY = 'menu-i-zakupy-baza', KLUCZ_DOMU = 'menu-i-zakupy-dom', KLUCZ_SCHOWKA = 'menu-i-zakupy-schowek:', KLUCZ_KOLORU = 'menu-i-zakupy-kolor', KLUCZ_LOSOWANIA = 'menu-i-zakupy-losowanie', KLUCZ_CZYSZCZENIA = 'menu-i-zakupy-czyszczenie', KLUCZ_TELEFONU = 'menu-i-zakupy-telefon', KLUCZ_DODAWANIA = 'menu-i-zakupy-dodawanie', KLUCZ_IKONEK = 'menu-i-zakupy-ikonki', KLUCZ_WYSYLANIA = 'menu-i-zakupy-wysylanie', KLUCZ_DZWIEKOW = 'menu-i-zakupy-dzwieki', KLUCZ_NOWYCH = 'menu-i-zakupy-nowe-listy', KLUCZ_ZDJECIA = 'menu-i-zakupy-zdjecie', KLUCZ_TEKSTU = 'menu-i-zakupy-tekst', KLUCZ_WARIANTU = N.klucze[0], KLUCZ_POZIOMU = N.klucze[1];
const DNI = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dzis = () => L.dataIso(new Date());
const skrot = nazwa => nazwa.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
const noweId = nazwa => skrot(nazwa) + '-' + Math.random().toString(36).slice(2, 7);
const probna = !!window.claude; // podgląd na claude.ai: bez pobierania plików i działania offline

let S = L.nowyStan();
let szkic = null;           // edytowany przepis; zapisywany, żeby nie przepadł po przełączeniu aplikacji
let widok = { zakladka: 'tydzien', edycjaListy: false, lista: '', archiwum: false, przesuwana: '', tydzien: L.poniedzialek(dzis()), posilki: [], zrodla: [], poziomy: [], bialko: false, ulubione: false, fraza: '', komunikat: '' };

// ---- Kolory ----
let kolor = K.DOMYSLNY, poziom = 0, stukniecia = 0;
try { const s = localStorage.getItem(KLUCZ_POZIOMU); poziom = s === 'tak' ? 1 : Math.min(K.POZIOMY, +s || 0); } catch { }
try { kolor = localStorage.getItem(KLUCZ_KOLORU) ?? kolor; } catch { }
let zdjecie = false; // zdjęcie w tle, osobno na każdym telefonie; plik pobiera się dopiero po włączeniu
try { zdjecie = localStorage.getItem(KLUCZ_ZDJECIA) === 'tak'; } catch { }
function pokazZdjecie() {
  const z = zdjecie && ZDJECIA[kolor], st = document.documentElement;
  if (z) { st.style.setProperty('--zdjecie', `url("${new URL('tla/' + z.plik, document.baseURI).href}")`); st.dataset.zdjecie = ''; }
  else { st.style.removeProperty('--zdjecie'); delete st.dataset.zdjecie; }
}
function pokoloruj(id) {
  kolor = K.ktory(id);
  document.documentElement.dataset.zestaw = kolor;
  document.documentElement.dataset.kontrast = K.wysokiKontrast(kolor);
  $('kolory').textContent = kolor === K.DOMYSLNY ? '' : K.css(kolor); // domyślny jest w styl.css
  document.querySelector('meta[name=theme-color]').content = K.glowny(kolor);
  pokazZdjecie();
}
N.start();
pokoloruj(kolor);

// ---- Działanie przycisków losowania i kasowania (osobno na każdym telefonie) ----
const TRYBY = { od_razu: 'Działa od razu', pytaj: 'Najpierw pyta', przytrzymaj: 'Przytrzymaj 1 sekundę' }, CZAS_TRZYMANIA = 1000;
const KLUCZE_TRYBU = { losowanie: KLUCZ_LOSOWANIA, czyszczenie: KLUCZ_CZYSZCZENIA };
const tryby = { losowanie: 'przytrzymaj', czyszczenie: 'przytrzymaj' };
try { for (const k in tryby) { const t = localStorage.getItem(KLUCZE_TRYBU[k]); if (Object.hasOwn(TRYBY, t)) tryby[k] = t; } } catch { }
let dodawanie = false; // przycisk „Dodaj przepis” jest ukryty, dopóki ktoś nie włączy go w Ustawieniach
try { dodawanie = localStorage.getItem(KLUCZ_DODAWANIA) === 'tak'; } catch { }
let animacje = true; // ruch na ekranie, osobno na każdym telefonie
try { animacje = localStorage.getItem(KLUCZ_ANIMACJI) !== 'nie'; } catch { }
const ustawRuch = () => document.documentElement.toggleAttribute('data-bez-ruchu', !animacje);
ustawRuch();
let ikonki = true; // emoji na liście zakupów, osobno na każdym telefonie
try { ikonki = localStorage.getItem(KLUCZ_IKONEK) !== 'nie'; } catch { }
let wysylanie = true; // „Wyślij” w menu przytrzymanej listy, osobno na każdym telefonie
try { wysylanie = localStorage.getItem(KLUCZ_WYSYLANIA) !== 'nie'; } catch { }
const DZWIEKI = { nie: 'Wyłączone', zakupy: 'Tylko zakupy', wszystkie: 'Wszystkie' };
let dzwieki = 'nie'; // osobno na każdym telefonie
try { const d = localStorage.getItem(KLUCZ_DZWIEKOW); if (Object.hasOwn(DZWIEKI, d)) dzwieki = d; } catch { }
const zagraj = (nazwa, zakupy = false) => { if (dzwieki === 'wszystkie' || (zakupy && dzwieki === 'zakupy')) G.graj(nazwa); };
const WIELKOSCI = { zwykly: ['Zwykły', 1], wiekszy: ['Większy', 1.15], najwiekszy: ['Największy', 1.3] };
let wielkosc = 'zwykly'; // tekst w całej aplikacji, osobno na każdym telefonie
try { const w = localStorage.getItem(KLUCZ_TEKSTU); if (Object.hasOwn(WIELKOSCI, w)) wielkosc = w; } catch { }
const ustawTekst = () => document.documentElement.style.setProperty('--t', WIELKOSCI[wielkosc][1]);
ustawTekst();
// Rzecz bez własnej ikonki dostaje ikonkę swojej kategorii, np. 🔨
const ikona = (nazwa, dzial) => { const i = ikonaNazwy(nazwa, dzial); return i === INNE ? KATEGORIE[kategoriaRzeczy(nazwa, S)]?.[1] ?? i : i; };
// Produkty na otwartej liście: wiersze albo kafelki, osobno na telefonie
const KLUCZ_UKLADU = 'menu-i-zakupy-uklad';
let kafle = false;
try { kafle = localStorage.getItem(KLUCZ_UKLADU) === 'kafle'; } catch { }
const podpowiedz = k => tryby[k] === 'przytrzymaj' ? '<small>przytrzymaj 1 s</small>' : '';

// ---- Zapis w telefonie ----
function zapisz(opisz = true) {
  zapiszWTelefonie();
  wyslij(opisz);
}
const NIEZAPISANE = 'Nie udało się zapisać zmian w telefonie. Nie zamykaj aplikacji, zrób kopię zapasową w Ustawieniach.';
function zapiszWTelefonie() {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify({ ...S, wybrany: widok.tydzien }));
    if (szkic) localStorage.setItem(KLUCZ_SZKICU, JSON.stringify(szkic)); else localStorage.removeItem(KLUCZ_SZKICU);
    if (widok.komunikat === NIEZAPISANE) widok.komunikat = '';
  } catch { widok.komunikat = NIEZAPISANE; }
}
function wczytaj() {
  let tekst = null;
  try { tekst = localStorage.getItem(KLUCZ); } catch { }
  if (!tekst) return;
  let dobre = true;
  try {
    const { wybrany, ...dane } = JSON.parse(tekst);
    S = L.sprawdzStan(dane);
    if (/^\d{4}-\d\d-\d\d$/.test(wybrany) && wybrany > widok.tydzien) widok.tydzien = L.poniedzialek(wybrany);
  } catch (e) {
    try { localStorage.setItem(KLUCZ + '-uszkodzone', tekst); } catch { }
    widok.komunikat = 'Nie udało się odczytać zapisanych danych. Ich kopia została w telefonie.';
    console.error(e); dobre = false;
  }
  // Bez dobrych danych nie wolno liczyć różnic: brak wszystkiego wyglądałby jak skasowanie i wyczyścił wspólną bazę
  if (!dobre) { try { localStorage.removeItem(KLUCZ_BAZY); } catch { } }
  else try { baza = konfiguracja && JSON.parse(localStorage.getItem(KLUCZ_BAZY)); } catch { }
  try { dom = localStorage.getItem(KLUCZ_DOMU) ?? ''; } catch { }
  if (!dom && baza) { dom = D.DOMY[0]; try { localStorage.setItem(KLUCZ_DOMU, dom); } catch { } } // telefon połączony, zanim były osobne domy
  try { szkic = JSON.parse(localStorage.getItem(KLUCZ_SZKICU)); } catch { }
}

// ---- Wspólna baza ----
let chmura = null;      // połączenie; null, gdy nieskonfigurowana
let konto = null;       // e-mail zalogowanej osoby
let gotowa = false;     // przyszły już dane, można wysyłać różnice
let plik = null;        // przepisy z repozytorium, czekają na dane z serwera
let baza = null;        // stan wspólnej bazy, względem którego liczymy różnice
let dom = '';           // miejsce we wspólnej bazie, z którego są dane w telefonie; puste: telefon nie był połączony
let opisChmury = '', tekstPliku = '';
// Konto z innego domu: dane poprzedniego odkładamy w telefonie, żeby się nie wymieszały, a po powrocie wracają razem z niewysłanymi zmianami.
function wybierzDom(nowy) {
  if (dom === nowy) return true;
  if (!dom) { dom = nowy; try { localStorage.setItem(KLUCZ_DOMU, dom); } catch { } return true; } // pierwsze połączenie: dane z telefonu dołączą do wspólnych
  let schowek = null;
  try { localStorage.setItem(KLUCZ_SCHOWKA + dom, JSON.stringify({ stan: S, baza, szkic })); }
  catch { stanChmury('W telefonie brakuje miejsca, żeby odłożyć dane poprzedniego domu. Nie łączę, nic się nie zmieniło.'); return false; }
  try { const x = JSON.parse(localStorage.getItem(KLUCZ_SCHOWKA + nowy)); if (x) schowek = { ...x, stan: L.sprawdzStan(x.stan) }; } catch (e) { console.error(e); }
  for (const k of [KLUCZ, KLUCZ_BAZY, KLUCZ_SZKICU, KLUCZ_SCHOWKA + nowy]) localStorage.removeItem(k);
  try { localStorage.setItem(KLUCZ_DOMU, nowy); } catch { }
  dom = nowy; S = schowek?.stan ?? L.nowyStan(); szkic = schowek?.szkic ?? null; baza = null;
  if (schowek?.baza) zapamietajBaze(schowek.baza);
  plik = tekstPliku ? L.sprawdzBaze(JSON.parse(tekstPliku)) : null;
  telefon.zmiany = []; zapiszTelefon(); // opisy zmian są z tamtego domu
  Object.assign(widok, { lista: '', archiwum: false, przesuwana: '', edycjaListy: false, fraza: '' });
  if ($('okno').open) $('okno').close();
  zapiszWTelefonie(); rysuj(); dymek('Zmieniony dom. Poprzednie dane są odłożone w telefonie.');
  return true;
}
function zapamietajBaze(b) { baza = b; try { localStorage.setItem(KLUCZ_BAZY, JSON.stringify(b)); } catch { } }
// opisz: zmianę zrobiła osoba, więc druga ma ją zobaczyć (a nie np. nowe przepisy z pliku)
function wyslij(opisz = true) {
  if (!gotowa) return;
  const nowe = D.naDokumenty(S), zmiany = D.roznice(baza, nowe);
  if (!zmiany.length) return;
  const opis = opisz && D.opiszZmiany(zmiany, baza, nowe);
  if (opis) { telefon.zmiany = D.dopiszZmiane(telefon.zmiany, { t: Date.now(), ...opis }); zapiszTelefon(); nadaj(true); }
  chmura.wyslij(zmiany); zapamietajBaze(nowe);
}

// Kto co teraz edytuje i co ostatnio zmienił
let telefon = { id: '', nazwa: '', zmiany: [] }; // ten telefon
try { const t = JSON.parse(localStorage.getItem(KLUCZ_TELEFONU)); if (t?.id && Array.isArray(t.zmiany)) telefon = t; } catch { }
telefon.id ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const mojeImie = () => telefon.nazwa || konto?.split('@')[0] || '';
const nowaLista = dane => L.nowaLista({ ...dane, ...(mojeImie() ? { autor: mojeImie() } : {}) }, dzis());
function zapiszTelefon() { try { localStorage.setItem(KLUCZ_TELEFONU, JSON.stringify(telefon)); } catch { } }
zapiszTelefon();
let inne = [], polaczona = false, nadane = { co: null, kiedy: 0 }, wybor = ''; // wybor: posiłek w otwartym oknie wyboru
function coRobie() {
  if (document.hidden) return null;
  if (szkic) return { o: szkic.id ? `zmienia przepis „${L.znajdz(S, szkic.id)?.nazwa ?? szkic.nazwa}”` : 'dodaje przepis', g: [] };
  if (wybor && $('okno').open) return { o: `wybiera danie: ${D.opisPosilku(widok.tydzien, wybor[0], wybor[1])}`, g: [`${widok.tydzien}/${wybor}`] };
  return null;
}
function nadaj(wymus = false) {
  if (!gotowa || !konto || (!polaczona && !wymus)) return; // bez zasięgu czekają tylko prawdziwe zmiany
  const teraz = coRobie(), co = JSON.stringify(teraz);
  if (!wymus && co === JSON.stringify(nadane.co)) return;
  nadane = { co: teraz, kiedy: Date.now() };
  chmura.wyslij([{ id: D.OBECNOSC + telefon.id, rodzaj: 'calosc', dane: { nazwa: mojeImie(), kiedy: nadane.kiedy, teraz: teraz && { t: nadane.kiedy, ...teraz }, zmiany: telefon.zmiany } }]);
}
setInterval(() => {
  if (nadane.co && !document.hidden && polaczona && Date.now() - nadane.kiedy > 45e3) nadaj(true);
  pokazObecnosc();
}, 15e3);
// Zmienia tylko teksty, bez rysowania ekranu od nowa
function pokazObecnosc() {
  const p = D.podglad(konto ? inne : [], telefon.zmiany, Date.now()), b = $('obecnosc');
  if (b) {
    const a = p.aktywni[0], z = p.zmiany[0], tekst = a ? `${a.nazwa} teraz ${a.teraz.o}` : z ? `${z.nazwa}, ${D.kiedyBylo(z.t, Date.now())}: ${z.o}` : '';
    b.hidden = !tekst; b.classList.toggle('teraz', !!a);
    if (b.textContent !== tekst) b.textContent = tekst;
  }
  for (const k of document.querySelectorAll('[data-kto]')) { const t = p.posilki[`${widok.tydzien}/${k.dataset.kto}`] ?? ''; if (k.textContent !== t) k.textContent = t; }
}
// Dawne listy z tygodni i zamrażanie tych, które trafiły do archiwum
const uporzadkujListy = () => { const a = L.przeniesListy(S, dzis()), b = L.zamrozListy(S, dzis()); return a || b; };
function dolaczListy() { if (uporzadkujListy()) { zapisz(false); if (!szkic) rysuj(); } }
function dolaczPlik() {
  const przeniesione = uporzadkujListy();
  if (!plik && !przeniesione) return;
  if (plik) L.dolacz(S, plik);
  plik = null; zapisz(false);
  if (przeniesione && !szkic) rysuj();
}
function odbierz(dok, zSerwera) {
  const pusta = !dok.znane;
  inne = D.inneTelefony(dok, telefon.id); pokazObecnosc();
  if ((pusta || !baza) && !zSerwera) return; // pusta pamięć podręczna nic nie mówi o wspólnej bazie
  let nowy;
  try { nowy = L.sprawdzStan(D.zDokumentow(dok)); }
  catch (e) { console.error(e); stanChmury('Wspólna baza ma dane, których ta wersja nie rozumie. Zamknij i otwórz aplikację.'); return; }
  if (pusta || !baza) { // pierwsze połączenie tego telefonu albo nowa baza
    try { localStorage.setItem(KLUCZ + '-przed-polaczeniem', JSON.stringify(S)); } catch { }
    baza = D.naDokumenty(nowy); L.przeniesListy(nowy, dzis()); S = D.polacz(S, nowy); gotowa = true;
    wyslij(false); zapamietajBaze(D.naDokumenty(S));
  } else {
    if (!gotowa) {
      gotowa = true;
      // zmiany zrobione, zanim połączenie wstało; po wysłaniu baza odezwie się ponownie z kompletem
      if (D.roznice(baza, D.naDokumenty(S)).length) { wyslij(); return; }
    }
    const b = D.naDokumenty(nowy);
    if (D.rowne(b, D.naDokumenty(S))) { if (zSerwera) dolaczPlik(); return; }
    S = nowy; zapamietajBaze(b);
  }
  if (zSerwera) dolaczPlik();
  zapiszWTelefonie();
  if (!szkic) rysuj();
}
function stanChmury(tekst) { opisChmury = tekst; if ($('chmura')) $('chmura').textContent = tekst; }
async function polaczChmure() {
  if (!konfiguracja || probna) return;
  try {
    chmura = (await import('./chmura.js')).start(konfiguracja, {
      konto(email) { konto = email; gotowa = false; polaczona = false; inne = []; nadane = { co: null, kiedy: 0 }; opisChmury = email ? 'Łączę ze wspólną bazą…' : 'Zaloguj się w Ustawieniach, żeby mieć wspólną listę.'; if (!szkic) rysuj(); },
      dom: wybierzDom, odciety() { gotowa = false; polaczona = false; },
      dokumenty: odbierz,
      stan({ czekaja, zSerwera }) { polaczona = zSerwera; if (zSerwera) nadaj(); stanChmury(!zSerwera ? 'Brak połączenia. Zmiany wyślą się później.' : czekaja ? 'Wysyłam zmiany…' : 'Wspólna lista jest aktualna.'); },
      blad: stanChmury,
    });
  } catch (e) { console.error(e); stanChmury('Nie udało się uruchomić wspólnej bazy. Dane zapisują się w tym telefonie.'); }
}

// Aplikacja leży w tle całymi dniami: po północy trzeba od nowa ustalić, co jest „dziś”. Otwarte okno może dotyczyć dnia z tego tygodnia, więc czekamy, aż się zamknie.
let dzienEkranu = dzis();
function sprawdzDzien() {
  const d = dzis();
  if (d === dzienEkranu || document.hidden || $('okno').open) return;
  if (widok.tydzien === L.poniedzialek(dzienEkranu)) widok.tydzien = L.poniedzialek(d);
  dzienEkranu = d;
  if (uporzadkujListy()) zapisz(false);
  if (!szkic) rysuj();
}
document.addEventListener('visibilitychange', sprawdzDzien); setInterval(sprawdzDzien, 15e3);
// Druga karta tej samej przeglądarki: bierzemy jej zmiany, żeby ich nie nadpisać. Przy wspólnej bazie robi to serwer.
window.addEventListener('storage', e => {
  if (e.key !== KLUCZ || !e.newValue || konto || szkic) return;
  try { const { wybrany, ...dane } = JSON.parse(e.newValue); S = L.sprawdzStan(dane); rysuj(); } catch (b) { console.error(b); }
});

// Tydzień powstaje w danych dopiero przy pierwszej zmianie
const tydzien = () => S.tygodnie[widok.tydzien] ?? L.nowyTydzien();
const doZmiany = () => S.tygodnie[widok.tydzien] ??= L.nowyTydzien();
// Otwarta lista zakupów; zmiana zapisuje też dzień, bo od niego liczy się archiwum list dodatkowych
const otwartaLista = () => S.listy.find(l => l.id === widok.lista);
const listaDoZmiany = () => { const l = otwartaLista(); if (l) l.zmiana = dzis(); return l; };
const czynneListy = () => L.ulozListy(S.listy.filter(l => !L.wArchiwum(l, dzis())), dzis());
// Minionych dni już nie kupujemy ani nie losujemy. Tydzień, który minął w całości, pokazujemy bez zmian.
const odDzis = data => data > dzis() ? data : dzis();
const zostaloDni = () => L.dniOd(widok.tydzien, dzis());
const policzListe = () => L.produktyListy(S, otwartaLista(), dzis());

let naMiejscu = { lista: '', ids: new Set() }; // pozycje pokazane jako niekupione od wejścia do listy
let ciagniety = null, trzymanie = null, odlozone = false; // przytrzymany przycisk i rysowanie, które na niego czeka

// ---- Widoki ----
const data = (s, o = { day: 'numeric', month: 'short' }) => L.naDate(s).toLocaleDateString('pl', o);
const ZNAK = { pilne: 'M12 4v10M12 19.500h.01', rozlacz: 'M10 17l-1 1a4 4 0 0 1-6-6l3-3M14 7l1-1a4 4 0 0 1 6 6l-3 3M5 5l2.500 2.500M19 19l-2.500-2.500', polacz: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1.500 1.500M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1.500-1.500', wlepka: 'M5 4h14v10l-5 6H5zM14 20v-6h5', lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', kafle: 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z', ptaszek: 'M5 12.5l4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14', serce: 'M12 20C5.500 15.500 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 18.500 15.500 12 20z', oko: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', ukryj: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M4 20L20 4', zmien: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', koszyk: 'M3 4h2.5L8 15h10l2-8H6.500M9.500 19.500h.01M16.500 19.500h.01', wstecz: 'M15 5l-7 7 7 7', dalej: 'M9 5l7 7-7 7', kalendarz: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4', losuj: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', usun: 'M6 6l12 12M18 6L6 18', wyslij: 'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1', kolor: 'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z', przesun: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', klodka: 'M6 11h12v9H6zM8.5 11V7.500a3.500 3.500 0 0 1 7 0V11', dodaj: 'M6 3h9l4 4v14H6zM12.5 10v7M9 13.500h7', archiwum: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4', kosz: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', koszOtwarty: 'M6 10l1 11h10l1-11zM10 14v3.500M14 14v3.500M3.500 7.500L18.500 3M8.300 6l-.8-2.700L13.200 1.600l.8 2.700', ustawienia: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 8.5h16M7.5 5.8h.01M11 5.8h.01M16.5 5.8h.01M7.5 12h9v5.5h-9z' };
const znak = n => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ZNAK[n]}"/></svg>`;
let wariant = false;
try { wariant = localStorage.getItem(KLUCZ_WARIANTU) === 'tak'; } catch { }
function zmianaTygodnia() {
  const teraz = L.poniedzialek(dzis()), t = widok.tydzien;
  const opis = { [teraz]: 'Ten tydzień', [L.przesun(teraz, 7)]: 'Następny tydzień', [L.przesun(teraz, -7)]: 'Poprzedni tydzień' }[t] ?? '', { rok, numer } = L.numerTygodnia(t);
  return `<div class="rzad daty"><button class="kw" id="wstecz" data-tydzien="-7" aria-label="Poprzedni tydzień">${znak('wstecz')}</button><b><small>${rok}, tydzień ${numer}</small>${data(t)} – ${data(L.przesun(t, 6))}<small>${opis}</small></b><button class="kw" id="dalej" data-tydzien="7" aria-label="Następny tydzień">${znak('dalej')}</button></div>`;
}
const kcal = p => `${p.kcalSzacunek ? 'ok. ' : ''}${p.kcal} kcal`;
const ilePorcji = t => S.osoby.length ? `Osoby: ${S.osoby.length}` : `Porcje: ${t.porcje}`;
function kalorieDnia(d) {
  const k = L.kcalDnia(S, d), cele = S.osoby.some(o => o.kcal);
  if (!k.zaplanowane || (!k.suma && !cele)) return '';
  let t = k.suma ? `Razem ${k.suma} kcal na zwykłą porcję.` : '';
  if (k.bezKcal.length) t += ` Brak kalorii: ${k.bezKcal.join(', ')}.`;
  if (cele && !k.pelny) t += k.zaplanowane < 3 ? ' Przeliczę porcje, gdy wybierzesz wszystkie 3 posiłki.' : ' Bez nich nie przeliczę porcji.';
  const osoby = cele && k.pelny ? L.porcjeOsob(S, d).filter(o => o.osoba.kcal).map(o => `<br><b>${esc(o.osoba.nazwa)}</b>: ${L.liczba(o.porcja)} porcji, ${Math.round(k.suma * o.porcja)} z ${o.osoba.kcal} kcal${Math.abs(o.roznica) > 20 ? ` <span class="blad">(${o.roznica > 0 ? 'brakuje' : 'za dużo o'} ${Math.abs(o.roznica)})</span>` : ''}`).join('') : '';
  return `<p class="szary kalorie">${esc(t.trim())}${osoby}</p>`;
}
const zrodlo = p => p.przyklad ? 'Przykładowy' : p.zrodlo?.nazwa ?? '', BEZ_ZRODLA = 'Bez podanego źródła';
const ulubiony = p => S.ulubione.includes(p.id), serce = p => ulubiony(p) ? `<i class="serce">${znak('serce')}<span class="sr">, ulubione</span></i>` : '';
const wiersz = (p, atrybut) => `<button class="pozycja" ${atrybut} data-nazwa="${esc(L.tekstPrzepisu(S, p))}"><span>${esc(p.nazwa)}${serce(p)}${zrodlo(p) ? `<small class="zrodlo">${esc(zrodlo(p))}</small>` : ''}</span><span class="szary">${p.kcal ? kcal(p) + ', ' : ''}${L.POZIOMY[p.poziom].toLowerCase()}</span></button>`;
const poNazwie = l => [...l].sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
const szukajka = (id, v = '', opis = 'Szukaj przepisu po nazwie lub składniku', krotko = 'Szukaj: nazwa lub składnik') => `<input class="szukaj" id="${id}" type="search" data-szukaj aria-label="${opis}" placeholder="${krotko}" autocomplete="off" value="${esc(v)}">`;

// Przy produkcie ze znaną wagą sztuki ilość można wpisać w gramach albo w sztukach
function jednostkaSkladnika(s, i) {
  const p = S.produkty[s.produkt], druga = L.drugaJednostka(p);
  return druga ? `<select id="sj${i}" data-sj="${i}" aria-label="Jednostka ${i + 1}">${[p.jednostka, druga].map(j => `<option ${j === (s.jm ?? p.jednostka) ? 'selected' : ''}>${esc(j)}</option>`).join('')}</select>` : `<span class="szary">${esc(p?.jednostka ?? '')}</span>`;
}
function policzone() {
  const { kcal, brak, bezIlosci } = L.policzKalorie(S, szkic.skladniki, szkic.porcje);
  if (!kcal && !brak.length && !bezIlosci.length) return '';
  return `<p>${kcal ? `<b>Ze składników: ok. ${kcal} kcal na porcję.</b>` : ''}${brak.length ? ' Nie policzone, bo brakuje kalorii:' : !kcal || String(szkic.kcal ?? '').trim() ? '' : ' Zapiszę tę wartość, jeśli pole kalorii zostanie puste.'}</p>
    ${brak.length ? `<div class="rzad">${brak.map(id => `<button type="button" data-uzupelnij="${esc(id)}">Uzupełnij: ${esc(L.produkt(S, id).nazwa)}</button>`).join('')}</div>` : ''}${bezIlosci.length ? `<p>Bez podanej ilości, więc nie policzone: ${esc(bezIlosci.join(', '))}.</p>` : ''}`;
}
// Kalorie policzone ze składników przestają się zgadzać, gdy zmienią się składniki albo porcje. Puste pole policzy się od nowa.
function skladnikiZmienione() {
  if (szkic.wartosci !== 'wyliczone') return;
  delete szkic.wartosci; delete szkic.makro; szkic.kcal = ''; szkic.kcalSzacunek = false;
  if ($('e-kcal')) $('e-kcal').value = '';
}

// Zwijana część ekranu. Treść jest zawsze w dokumencie, tylko ukryta; co rozwinięte, pamiętamy do zamknięcia aplikacji.
const rozwiniete = new Set();
const zwijka = (id, tytul, tresc, opis = '') => `<div class="karta zwijana"><button id="r-${id}" class="zwijka" data-rozwin="${id}" aria-expanded="${rozwiniete.has(id)}"><span>${tytul}</span>${opis ? `<span class="szary">${opis}</span>` : ''}${znak('dalej')}</button><div class="tresc" ${rozwiniete.has(id) ? '' : 'hidden'}>${tresc}</div></div>`;

const listaTygodnia = () => L.przesun(widok.tydzien, 6) >= dzis() ? `<div class="rzad"><button id="lista-tygodnia" data-lista-tygodnia>${znak('koszyk')}Utwórz listę zakupów</button></div>` : '';
const podpis = l => l.autor ? `<br>${esc(l.autor)}` : ''; // na kafelku autor jest w osobnym wierszu
const opisListy = l => rodzajListy(l) + (l.autor ? ` · ${l.autor}` : '');
const rodzajListy = l => l.rodzaj === 'menu' ? `Lista z menu, ${L.opisDni(l.od, l.doDnia)}` : 'Lista zakupów';
const spis = nazwy => nazwy.length < 2 ? nazwy.join('') : `${nazwy.slice(0, -1).join(', ')} i ${nazwy.at(-1)}`;
// Na kafelku połączonej listy: „+ Sobota” przy liście z menu, a przy zwykłej „2 połączone listy”
const opisKafelka = l => { const n = L.ileZlaczonych(l); return esc(n > 1 && l.rodzaj !== 'menu' ? `${n} połączone listy` : rodzajListy(l)) + (n > 1 && l.rodzaj === 'menu' ? `<br>+ ${n === 2 ? esc(l.polaczone[0]) : `${n - 1} listy`}` : ''); };
const stanChmuryHtml = () => konfiguracja && !probna ? `<p id="chmura" role="status">${esc(opisChmury)}</p>` : '';
const wsteczDoList = id => `<button class="kw cofnij" id="${id}" data-wstecz aria-label="Wróć">${znak('wstecz')}</button>`;
function opisZdjecia() {
  const z = ZDJECIA[kolor];
  if (!z) return '<p class="szary">W zestawach z wysokim kontrastem tło zostaje gładkie.</p>';
  return zdjecie ? `<p class="szary" id="autor-zdjecia">Zdjęcie: <a href="${esc(z.strona)}" target="_blank" rel="noopener">${esc(z.tytul)}</a>, ${esc(z.autor)}, ${z.licencjaUrl ? `<a href="${esc(z.licencjaUrl)}" target="_blank" rel="noopener">${esc(z.licencja)}</a>` : esc(z.licencja)}, przycięte.</p>` : '';
}
// W bieżącym tygodniu dzisiejszy dzień jest pierwszy, a minione są zwinięte na dole
function zDzisiajNaGorze(dni) {
  const ile = widok.tydzien === L.poniedzialek(dzis()) ? dni.length - zostaloDni().length : 0;
  return dni.slice(ile).join('') + (ile ? `<div class="minione">${zwijka('minione', 'Minione dni', dni.slice(0, ile).join(''), String(ile))}</div>` : '');
}
function kafelki() {
  const listy = czynneListy(), stare = S.listy.length - listy.length, p = listy.find(l => l.id === widok.przesuwana);
  if (!p) widok.przesuwana = '';
  return ['<h1 tabindex="-1">Zakupy</h1>' + stanChmuryHtml() + (p ? `<div class="rzad stan"><b>Przeciągnij „${esc(L.nazwaListy(p))}” w nowe miejsce albo dotknij kafelka, na którego miejsce ma trafić.</b><button class="glowny" id="koniec-przesuwania" data-koniec-przesuwania>Gotowe</button></div>` : `<button class="glowny" id="nowa-lista" data-nowa-lista>${znak('plus')}Nowa lista</button>`),
  (listy.length ? `<div class="notatniki">${listy.map(l => notatnik({ id: l.id, tytul: esc(L.nazwaListy(l)), opis: opisKafelka(l) + podpis(l), zlaczone: L.ileZlaczonych(l), ...L.postep(S, l, dzis()), rodzaj: l.rodzaj, kolor: l.kolor, wlepka: KATEGORIE[kategoriaListy(S, l, dzis())], napis: l.napis && esc(l.napis), pilne: L.maPilne(S, l, dzis()), nowa: noweListy.includes(l.id), przesuwana: l === p, teraz: l.rodzaj === 'menu' && l.od <= dzis() && l.doDnia >= dzis() })).join('')}</div><p class="szary" style="margin-top:22px">Przytrzymaj listę, żeby zobaczyć więcej opcji.</p>`
    : '<p class="pusto szary">Nie ma jeszcze żadnej listy. Dotknij „Nowa lista”, a listę z menu utwórz w zakładce Tydzień.</p>')
    + (stare ? `<div class="karta zwijana" style="margin-top:28px"><button class="zwijka" id="archiwum" data-archiwum><span>Archiwum</span><span class="szary">${stare}</span>${znak('dalej')}</button></div>` : '')];
}
function archiwum() { // miniatury pogrupowane miesiącami, od najnowszych
  const dzien = l => l.doDnia ?? l.zmiana, grupy = new Map();
  for (const l of S.listy.filter(l => L.wArchiwum(l, dzis())).sort((a, b) => dzien(b).localeCompare(dzien(a)))) { const m = dzien(l).slice(0, 7); grupy.set(m, [...(grupy.get(m) ?? []), l]); }
  const opis = l => l.rodzaj !== 'menu' ? data(l.zmiana) : l.nazwa ? L.opisDni(l.od, l.doDnia) : 'Lista z menu';
  return ['<h1 tabindex="-1">Archiwum</h1>', `<p class="szary" style="margin-top:12px">${grupy.size ? 'Dotknij, żeby otworzyć. Przytrzymaj, żeby przywrócić albo usunąć.' : 'Lista z menu trafia tu sama miesiąc po ostatnim dniu zakupów, a pozostałe miesiąc po ostatniej zmianie. Możesz ją też przenieść od razu: przytrzymaj ją w Zakupach.'}</p>
    ${[...grupy].map(([m, listy]) => `<h2 class="miesiac">${data(m + '-01', { month: 'long', year: 'numeric' })}</h2><div class="miniatury">${listy.map(l => miniatura({ id: l.id, tytul: esc(L.nazwaListy(l)), opis: esc(opis(l)) + podpis(l), ...L.postep(S, l, dzis()), rodzaj: l.rodzaj, kolor: l.kolor })).join('')}</div>`).join('') || '<p class="pusto szary">Archiwum jest puste.</p>'}`, { lewo: wsteczDoList('wstecz-archiwum') }];
}

const WIDOKI = {
  tydzien() {
    const t = tydzien();
    return [`<h1 tabindex="-1">Menu na tydzień</h1>${zmianaTygodnia()}
      <div class="rzad"><button class="glowny" id="losuj" data-losuj-tydzien data-tryb="losowanie">Losuj tydzień${podpowiedz('losowanie')}</button><button class="kw" id="zakres" data-zakres aria-label="Wybierz dni z kalendarza">${znak('kalendarz')}</button>
      ${S.osoby.length ? `<div class="licznik"><b>${ilePorcji(t)}</b></div>` : `<div class="licznik"><button class="kw" id="mniej" data-porcje="-1" aria-label="Mniej porcji">−</button><b>${ilePorcji(t)}</b><button class="kw" id="wiecej" data-porcje="1" aria-label="Więcej porcji">+</button></div>`}</div>${listaTygodnia()}`,
    zDzisiajNaGorze(t.dni.map((d, i) => {
      const dzien = L.przesun(widok.tydzien, i);
      return `<section class="dzien"><div><h2>${DNI[i]} <small>${data(dzien)}${dzien === dzis() ? ', dziś' : ''}</small></h2>
        <select id="typ${i}" data-typ="${i}" class="${d.pusty || d.praca ? '' : 'wolne'}" aria-label="${DNI[i]}: rodzaj dnia">${['Praca', 'Wolne', 'Pusty'].map((n, k) => `<option ${k === (d.pusty ? 2 : d.praca ? 0 : 1) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        ${d.pusty ? '<p class="szary">Nic nie planujemy na ten dzień.</p>' : Object.entries(L.POSILKI).map(([m, n]) => {
          const p = L.znajdz(S, d[m]?.przepis), r = d[m]?.reczny; // dotknięcie dania otwiera przepis, a tam można je zmienić albo usunąć
          return `<div class="posilek"><span class="szary">${n}</span><button id="w${i}${m}" data-wybierz="${i}${m}" class="${r ? 'reczny' : ''}${p || r ? '' : ' puste'}">${p ? esc(p.nazwa) : r ? 'Bez dania' : 'Wybierz danie'}${r ? `<i class="klodka">${znak('klodka')}<span class="sr">, nie zmienia się przy losowaniu</span></i>` : ''}<small class="kto" data-kto="${i}${m}"></small></button>
            <button class="kw" id="l${i}${m}" data-losuj="${i}${m}" data-tryb="losowanie" aria-label="Losuj: ${DNI[i]}, ${n}">${znak('losuj')}</button></div>`;
        }).join('') + kalorieDnia(d)}</section>`;
    })) + (t.dni.some(d => Object.keys(L.POSILKI).some(m => d[m])) ? `<div class="rzad" style="margin-top:20px"><button id="wyczysc-tydzien" data-wyczysc-tydzien data-tryb="czyszczenie">Skasuj dania z tygodnia${podpowiedz('czyszczenie')}</button></div>` : '')];
  },

  przepisy() {
    // W jednej grupie wystarczy, że pasuje którekolwiek zaznaczenie; grupy działają razem. Liczby przy opcjach uwzględniają pozostałe grupy.
    const { posilki, zrodla, poziomy, bialko } = widok, naz = p => zrodlo(p) || BEZ_ZRODLA;
    const GRUPY = { posilki: p => !posilki.length || p.posilki.some(m => posilki.includes(m)), zrodla: p => !zrodla.length || zrodla.includes(naz(p)), poziomy: p => !poziomy.length || poziomy.includes(String(p.poziom)), bialko: p => !bialko || L.wysokobialkowy(p), ulubione: p => !widok.ulubione || ulubiony(p) };
    const wszystkie = L.widoczne(S), pasujace = (bez = '') => wszystkie.filter(p => Object.keys(GRUPY).every(g => g === bez || GRUPY[g](p)));
    const ukryte = L.ukryte(S).length, lista = poNazwie(pasujace()), przyklady = S.przepisy.filter(p => p.przyklad).length;
    const doZrodel = pasujace('zrodla'), doPoziomow = pasujace('poziomy'), doBialka = pasujace('bialko'), nazwy = [...new Set([...doZrodel.map(naz), ...zrodla])].sort((a, b) => a.localeCompare(b, 'pl')); // wybrane źródło zostaje na liście także z zerem
    const wPanelu = zrodla.length + poziomy.length + (bialko ? 1 : 0), filtry = rozwiniete.has('filtry');
    const pole = (nazwa, id, wartosc, tak, tekst, ile) => `<label><input type="checkbox" name="${nazwa}" id="${id}" value="${esc(wartosc)}" ${tak ? 'checked' : ''}>${esc(tekst)} (${ile})</label>`;
    return [`<h1 tabindex="-1">Przepisy</h1><div class="szukanie">${szukajka('szukaj', widok.fraza)}<button id="filtry" data-filtry aria-expanded="${filtry}" class="${wPanelu ? 'glowny' : ''}">Filtry${wPanelu ? ` (${wPanelu})` : ''}</button></div>
      <div id="panel" ${filtry ? '' : 'hidden'}>
        <fieldset id="poziomy" class="pole"><legend>Ile pracy</legend><div class="wybory">${pole('fpoziom', 'fp-wszystkie', '', !poziomy.length, 'Wszystkie', doPoziomow.length)}${Object.entries(L.POZIOMY).map(([k, n]) => pole('fpoziom', 'fp' + k, k, poziomy.includes(k), n, doPoziomow.filter(p => String(p.poziom) === k).length)).join('')}</div></fieldset>
        <fieldset class="pole"><legend>Białko</legend><div class="wybory">${pole('bialko', 'bialko', 'tak', bialko, 'Wysokobiałkowe', doBialka.filter(L.wysokobialkowy).length)}</div><p class="szary" style="margin-top:6px">Co najmniej 20 g białka w porcji i 20% energii z białka. Przepisy bez podanego białka (${doBialka.filter(p => !p.makro).length}) się tu nie pokażą.</p></fieldset>
        <fieldset id="zrodla" class="pole"><legend>Źródła</legend><div class="wybory">${pole('zrodlo', 'zr-wszystkie', '', !zrodla.length, 'Wszystkie', doZrodel.length)}${nazwy.map((n, i) => pole('zrodlo', 'zr' + i, n, zrodla.includes(n), n, doZrodel.filter(p => naz(p) === n).length)).join('')}</div></fieldset>
      </div>
      <div class="rzad chipy"><button id="f-ulubione" data-filtr-ulubione aria-pressed="${widok.ulubione}" class="${widok.ulubione ? 'glowny' : ''}">${znak('serce')}Ulubione</button>${[['', 'Wszystkie'], ...Object.entries(L.KATEGORIE)].map(([k, n]) => { const tak = k ? posilki.includes(k) : !posilki.length && !widok.ulubione; return `<button id="f${k}" data-filtr="${k}" aria-pressed="${tak}" class="${tak ? 'glowny' : ''}">${n}</button>`; }).join('')}</div>
      ${wPanelu || posilki.length || widok.ulubione ? `<div class="podtytul"><p class="szary" role="status">Pasuje przepisów: <span id="pasuje">${lista.length}</span></p><button data-wyczysc-filtry>Wyczyść filtry</button></div>` : ''}`,
    `${dodawanie ? '<div class="rzad" style="margin-top:10px"><button class="glowny" data-nowy>Dodaj przepis</button></div>' : ''}
      <div class="karta">${lista.map(p => wiersz(p, `data-przepis="${esc(p.id)}"`)).join('')}</div><p class="pusto szary" id="brak" ${lista.length ? 'hidden' : ''}>${widok.ulubione && !S.ulubione.length ? 'Nie ma jeszcze ulubionych. Otwórz przepis i dotknij serduszka.' : 'Brak przepisów.'}</p>
      <div class="stopka">${ukryte ? `<p class="szary">Ukryte przepisy: ${ukryte}. Nie są losowane.</p><div class="rzad" style="margin:10px 0 24px"><button id="ukryte" data-ukryte>Pokaż ukryte</button></div>` : ''}${przyklady ? `<p class="szary">Przykładowe przepisy: ${przyklady}. Usuń je, gdy dodasz własne.</p><div class="rzad" style="margin:10px 0 24px"><button data-usun-przyklady>Usuń przykładowe</button></div>` : ''}</div>`];
  },

  zakupy() {
    const t = otwartaLista();
    if (!t) return widok.archiwum ? archiwum() : kafelki();
    const odlozona = L.wArchiwum(t, dzis()), menu = t.rodzaj === 'menu', lista = policzListe(), widoczne = L.naLiscie(t, lista), usuniete = lista.filter(p => !widoczne.includes(p));
    const poz = (id, atr, nazwa, ilosc, tak, usun, druga = '', dzial = '', klasa = '', inna = false, pilne = !tak && !odlozona && L.czyPilne(t, id)) => `<div class="zakup${pilne ? ' pilny' : ''}"><label class="pozycja" data-menu-pozycji><input type="checkbox" id="${esc(id)}" ${atr} ${tak ? 'checked' : ''}>${ikonki ? `<i class="ikona" aria-hidden="true">${klasa ? N.rysunek(nazwa) : ikona(nazwa, dzial)}</i>` : ''}<span${klasa ? ` class="${klasa}"` : ''}>${esc(nazwa)}${pilne ? `${PILNE}<span class="sr">, pilne</span>` : ''}</span><b${inna ? ' class="zmieniona"' : ''}>${esc(ilosc)}${druga ? `<small>${esc(druga)}</small>` : ''}</b></label>${widok.edycjaListy ? `<button class="kw" ${usun} aria-label="Usuń z listy: ${esc(nazwa)}">${znak('usun')}</button>` : ''}</div>`;
    const pozD = d => poz('d-' + d.id, `data-dopisane="${esc(d.id)}"`, d.nazwa, L.iloscDopisku(d), d.odhaczona, `data-usun-dopisane="${esc(d.id)}"`, '', '', N.klasa(d.id)), pozP = p => poz('k-' + p.id, `data-kupione="${esc(p.id)}"`, p.nazwa, L.zapisIlosci(p.ilosc, p.jednostka), L.czyKupione(t, p), `data-usun-z-listy="${esc(p.id)}"`, L.drugaMiara(p.ilosc, p), p.dzial, '', p.zPrzepisow !== undefined);
    // kupione w trakcie oglądania zostają skreślone na miejscu, a na dół schodzą przy następnym wejściu; produkty „sprawdź, czy jest w domu” nie liczą się do licznika
    if (naMiejscu.lista !== t.id) naMiejscu = { lista: t.id, ids: new Set() };
    for (const p of widoczne) if (!L.czyKupione(t, p)) naMiejscu.ids.add(p.id);
    for (const d of t.dopisane) if (!d.odhaczona) naMiejscu.ids.add('d-' + d.id);
    const produkty = naDole => widoczne.filter(p => naMiejscu.ids.has(p.id) !== naDole), dopisane = naDole => t.dopisane.filter(d => naMiejscu.ids.has('d-' + d.id) !== naDole);
    const doKupienia = t.dopisane.filter(d => !d.odhaczona).length + widoczne.filter(p => !p.wDomu && !L.czyKupione(t, p)).length, ileKupionych = dopisane(true).length + produkty(true).length;
    const odKiedy = menu && t.od < dzis() && t.doDnia >= dzis() ? ', liczone od dziś' : '';
    const sa = widoczne.length || t.dopisane.length, klasa = kafle ? 'kafle' : 'karta';
    return [`<h1 tabindex="-1"><span>${esc(L.nazwaListy(t))}${sa ? `<small class="licz">${doKupienia ? `Do kupienia: ${doKupienia}` : 'Wszystko kupione'}</small>` : ''}</span></h1><div class="podtytul"><div><p class="szary">${esc(rodzajListy(t))}${odKiedy}${t.autor ? ` · ${esc(t.autor)}` : ''}</p>${t.polaczone?.length ? `<p class="szary" id="dolaczone">Dołączone: ${esc(spis(t.polaczone))}</p>` : ''}${stanChmuryHtml()}</div></div>${sa ? `<div class="rzad uklad"><div class="dwa" role="group" aria-label="Wygląd listy">${[['lista', 'Lista'], ['kafle', 'Kafelki']].map(([k, n]) => `<button id="u-${k}" data-uklad="${k}" aria-pressed="${(k === 'kafle') === kafle}">${znak(k)}${n}</button>`).join('')}</div><button class="kw" id="edytuj" data-edytuj-liste aria-pressed="${widok.edycjaListy}" aria-label="Kasowanie produktów">${znak(widok.edycjaListy ? 'koszOtwarty' : 'kosz')}</button></div>` : ''}${L.wArchiwum(t, dzis()) ? `<div class="rzad"><button data-przywroc-liste="${t.id}">Przywróć</button><button data-przywroc-jako-nowa="${t.id}">Przywróć jako nową listę</button></div>` : ''}`,
    `<div class="naliscie"><form id="dopisz" class="dolny"><div id="podpowiedzi" role="group" aria-label="Podpowiedzi" hidden></div><input id="dopisek" aria-label="Dopisz produkt" placeholder="Dopisz, np. kawa 2" maxlength="60" autocomplete="off" enterkeyhint="done"><button class="glowny">Dodaj</button></form>
      ${dopisane(false).length ? `<h2>Dopisane</h2><div class="${klasa}">${dopisane(false).map(pozD).join('')}</div>` : ''}
      ${L.pogrupuj(produkty(false)).map(g => `<h2>${esc(g.nazwa)}</h2><div class="${klasa}">${g.pozycje.map(pozP).join('')}</div>`).join('')}
      ${lista.length || t.dopisane.length ? '' : `<p class="pusto szary">${menu ? 'W te dni nie ma jeszcze dań. Wybierz je w zakładce Tydzień, a produkty pojawią się tutaj.' : 'Lista jest pusta. Dopisz pierwszy produkt.'}</p>`}
      ${menu && lista.length && !sa ? '<p class="pusto szary">Lista jest pusta. Produkty z menu są niżej, w „Usunięte z listy”.</p>' : ''}
      <div class="stopka">${ileKupionych ? zwijka('kupione', `Kupione (${ileKupionych})`, `<div class="${kafle ? 'kafle' : ''}">${dopisane(true).map(pozD).join('') + produkty(true).map(pozP).join('')}</div>`) : ''}
      ${usuniete.length ? zwijka('usuniete', `Usunięte z listy (${usuniete.length})`, (usuniete.length > 1 ? '<div class="rzad"><button data-przywroc-wszystkie>Przywróć wszystkie</button></div>' : '') + usuniete.map(p => `<div class="zakup"><span class="szary">${esc(p.nazwa)}</span><button data-przywroc="${esc(p.id)}" aria-label="Przywróć: ${esc(p.nazwa)}">Przywróć</button></div>`).join('')) : ''}
      ${sa ? '<p class="szary" style="margin-top:16px">Przytrzymaj produkt, żeby zobaczyć więcej opcji.</p>' : ''}
      ${sa || !menu && lista.length ? `<div class="rzad" style="margin-top:20px"><button id="wyczysc-liste" data-wyczysc-liste data-tryb="czyszczenie">Wyczyść listę${podpowiedz('czyszczenie')}</button></div>` : ''}</div></div>`,
    { lewo: wsteczDoList('wstecz-lista'), prawo: `<button class="kw ustaw" id="zmien-liste" data-zmien-liste aria-label="Opcje listy">${znak('zmien')}</button>` }];
  },

  ustawienia() {
    // trzy grupy: wspólne dla domu, działanie i wygląd; każdy wiersz pokazuje po prawej aktualny wybór
    const grupa = (nazwa, opis, wiersze) => `<h2>${nazwa}</h2>${opis ? `<p class="szary">${opis}</p>` : ''}<div class="grupa">${wiersze.join('')}</div>`, tylkoTu = 'Dotyczy tylko tego telefonu.';
    const ile = S.osoby.length, osoby = ile ? S.osoby.map(o => o.nazwa).join(', ') : 'Brak';
    return ['<h1 tabindex="-1">Ustawienia</h1>',
    `${probna ? '<p class="szary" style="margin-top:12px">To wersja próbna. Przepisy i plan zapisują się tylko w tej przeglądarce.</p>' : ''}${grupa('Nasz dom', '', [
      zwijka('osoby', 'Osoby i kalorie', `<p class="szary">${S.osoby.length ? 'Porcje na każdy dzień przeliczają się do celu osoby. Działa to w dni, w które wszystkie 3 posiłki mają podane kalorie.' : 'Dodaj osoby i ich dzienny cel kalorii, a aplikacja przeliczy gramy i listę zakupów. Bez osób działa zwykła liczba porcji.'}</p>
      ${S.osoby.map(o => `<button class="pozycja" data-osoba="${esc(o.id)}"><span>${esc(o.nazwa)}</span><span class="szary">${o.kcal ? o.kcal + ' kcal dziennie' : 'zwykła porcja'}</span></button>`).join('')}
      <div class="rzad" style="margin-top:10px"><button class="glowny" data-osoba="">Dodaj osobę</button></div>`, `<span class="wartosc">${esc(osoby)}</span>`),
      `<div class="karta zwijana"><button id="u-produkty" class="zwijka" data-produkty><span>Lista produktów</span><span class="szary">${Object.keys(S.produkty).length}</span>${znak('dalej')}</button></div>`,
      konfiguracja && !probna ? zwijka('baza', 'Wspólna baza', `<p class="szary">${konto ? esc(konto) : 'Zaloguj się, żeby mieć te same przepisy, menu i listę na dwóch telefonach.'}</p><p class="szary" id="chmura" role="status">${konto ? esc(opisChmury) : ''}</p>
      ${konto ? `<label class="pole" style="margin-bottom:16px"><span>Twoje imię, które zobaczy druga osoba</span><input id="imie" maxlength="20" autocomplete="off" placeholder="${esc(konto.split('@')[0])}" value="${esc(telefon.nazwa)}"></label>` : ''}<div class="rzad" style="margin-top:10px">${konto ? '<button data-wyloguj>Wyloguj</button>' : '<button class="glowny" data-logowanie>Zaloguj się</button>'}</div>`, konto ? 'Zalogowano' : 'Zaloguj się') : '',
      probna ? '' : zwijka('kopia', 'Kopia zapasowa', `<p class="szary">${konto ? 'Przepisy i plan są we wspólnej bazie.' : 'Przepisy i plan są zapisane tylko w tym telefonie.'} Co jakiś czas zapisz kopię w Plikach.</p>
      <div class="rzad" style="margin-top:10px"><button data-eksport>Zapisz kopię</button><button data-import>Wczytaj kopię</button><input type="file" id="plik" accept=".json,application/json" hidden></div>`),
    ])}${grupa('Działanie', tylkoTu, [
      zwijka('przyciski', 'Losowanie i kasowanie', [['losowanie', 'Przyciski losowania', 'Cały tydzień, jeden posiłek i wybrane dni.'], ['czyszczenie', 'Przyciski kasowania', '„Usuń danie”, „Skasuj dania z tygodnia” i „Wyczyść listę”.']].map(([t, n, o]) => `<h3>${n}</h3><p class="szary">${o}</p><div class="wybory">${Object.entries(TRYBY).map(([k, n]) => `<label><input type="radio" name="${t}" value="${k}" ${k === tryby[t] ? 'checked' : ''}>${n}</label>`).join('')}</div>`).join('')),
      zwijka('pokazuj', 'Co pokazywać', `<div class="wybory"><label><input type="checkbox" id="dodawanie" ${dodawanie ? 'checked' : ''}>Przycisk „Dodaj przepis”</label><label><input type="checkbox" id="ikonki" ${ikonki ? 'checked' : ''}>Ikonki na liście zakupów</label>${probna ? '' : `<label><input type="checkbox" id="wysylanie" ${wysylanie ? 'checked' : ''}>„Wyślij” w menu listy zakupów</label>`}</div>`),
      zwijka('dzwieki', 'Dźwięki', `<p class="szary">„Tylko zakupy” to odhaczanie, komplet, archiwum i usuwanie listy. „Wszystkie” to także losowanie, kasowanie dań i przytrzymanie przycisku.</p><div class="wybory">${Object.entries(DZWIEKI).map(([k, n]) => `<label><input type="radio" name="dzwieki" id="dz-${k}" value="${k}" ${k === dzwieki ? 'checked' : ''}>${n}</label>`).join('')}</div>`, DZWIEKI[dzwieki]),
    ])}${grupa('Wygląd', tylkoTu, [
      zwijka('tekst', 'Wielkość tekstu', `<div class="wybory">${Object.entries(WIELKOSCI).map(([k, [n]]) => `<label><input type="radio" name="wielkosc" id="tk-${k}" value="${k}" ${k === wielkosc ? 'checked' : ''}>${n}</label>`).join('')}</div>`, WIELKOSCI[wielkosc][0]),
      zwijka('ruch', 'Animacje', `<p class="szary">Losowanie jak na automacie, ołówek na liście, przesuwanie tygodni i inne ozdoby.</p><div class="wybory"><label><input type="checkbox" id="animacje" ${animacje ? 'checked' : ''}>Pokazuj animacje</label></div>`, animacje ? 'Włączone' : 'Wyłączone'),
      zwijka('kolory', 'Kolory', `<div class="wybory" style="margin-bottom:10px"><label><input type="checkbox" id="zdjecie" ${zdjecie ? 'checked' : ''}>Zdjęcie w tle</label></div>${opisZdjecia()}<div class="kolory">${Object.entries(K.naLiscie(poziom, kolor)).map(([id, [n, a, b, c]]) => `<button id="kolor-${id}" data-kolor="${id}" aria-pressed="${id === kolor}"><i style="background:linear-gradient(135deg,${a} 42%,${b} 42% 68%,${c} 68%)"></i>${n}</button>`).join('')}</div>`, K.nazwa(kolor)),
    ])}
      <p class="szary" id="aktualizacja" style="margin-top:24px">Wersja ${NUMER} · ${new Date(AKTUALIZACJA).toLocaleString('pl', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p><div class="rzad" style="margin-top:0"><button id="co-nowego" data-co-nowego>Co nowego</button></div>`];
  },

  edycja() {
    return [`<h1 tabindex="-1">${szkic.id ? 'Zmień przepis' : 'Nowy przepis'}</h1>`,
    `<form id="formularz" novalidate>
      <label class="pole"><span>Nazwa</span><input id="e-nazwa" maxlength="80" autocomplete="off" value="${esc(szkic.nazwa)}"></label>
      <fieldset class="pole"><legend>Posiłek</legend><p class="szary" style="margin-bottom:10px">„Inne” to np. przetwory. Nie są losowane.</p><div class="wybory">${Object.entries(L.KATEGORIE).map(([m, n]) => `<label><input type="checkbox" name="posilek" value="${m}" ${szkic.posilki.includes(m) ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
      <fieldset class="pole"><legend>Ile pracy</legend><div class="wybory">${Object.entries(L.POZIOMY).map(([k, n]) => `<label><input type="radio" name="poziom" value="${k}" ${szkic.poziom === +k ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
      <div class="pole"><span>Ilości podane na tyle porcji</span><div class="licznik"><button type="button" class="kw" id="e-mniej" data-e-porcje="-1" aria-label="Mniej porcji">−</button><b>${szkic.porcje}</b><button type="button" class="kw" id="e-wiecej" data-e-porcje="1" aria-label="Więcej porcji">+</button></div></div>
      <label class="pole"><span>Kalorie na jedną porcję (kcal)</span><input id="e-kcal" inputmode="numeric" autocomplete="off" placeholder="Policzę ze składników" value="${esc(szkic.kcal ?? '')}"></label>
      <fieldset class="pole"><legend>Składniki</legend><p class="szary" style="margin-bottom:10px">Puste pole ilości oznacza „do smaku”.</p>
      ${szkic.skladniki.map((s, i) => `<div class="skladnik"><button type="button" id="sp${i}" class="produkt" data-skladnik="${i}">${s.produkt ? esc(L.produkt(S, s.produkt).nazwa) : '<span class="szary">Wybierz produkt</span>'}</button><input id="si${i}" data-si="${i}" inputmode="decimal" autocomplete="off" aria-label="Ilość ${i + 1}" value="${esc(s.ilosc)}">${jednostkaSkladnika(s, i)}<button type="button" class="kw" data-usun-skladnik="${i}" aria-label="Usuń składnik ${i + 1}">${znak('usun')}</button></div>`).join('')}
      <button type="button" id="e-dodaj" data-dodaj-skladnik>Dodaj składnik</button><div id="policzone" class="szary" role="status">${policzone()}</div></fieldset>
      <label class="pole"><span>Przygotowanie</span><textarea id="e-opis" rows="6">${esc(szkic.opis)}</textarea></label>
      <label class="pole"><span>Skąd jest przepis</span><input id="e-zrodlo" maxlength="80" autocomplete="off" placeholder="Np. zeszyt, książka, strona" value="${esc(szkic.zrodlo?.nazwa ?? '')}"></label>
      <p class="blad pole" id="bledy" role="alert"></p>
      <div class="rzad pole"><button class="glowny">Zapisz przepis</button><button type="button" data-anuluj>Anuluj</button></div></form>`];
  },
};

function rysuj(fokus) {
  if (trzymanie || ciagniety) { odlozone = true; return; } // zmiana z drugiego telefonu nie może podmienić trzymanego przycisku
  const chipy = document.querySelector('.chipy')?.scrollLeft;
  const dopisek = $('dopisek')?.value; // zmiana z drugiego telefonu nie może skasować wpisywanego tekstu
  const aktywny = fokus ?? document.activeElement?.id;
  const [g, s, bok] = (szkic ? WIDOKI.edycja : WIDOKI[widok.zakladka])();
  const koniec = g.indexOf('</h1>') + 5, narzedzia = g.slice(koniec); // na górze zostaje sam tytuł, przyciski przewijają się z treścią
  $('gora').innerHTML = (bok?.lewo ?? '') + g.slice(0, koniec) + (szkic ? '<button class="anuluj" id="anuluj-gora" data-anuluj>Anuluj</button>' : widok.zakladka === 'ustawienia' ? '' : `${bok?.prawo ?? `<button class="kw ustaw" id="ustawienia" data-ustawienia aria-label="Ustawienia">${wariant ? N.znak(kolor) : znak('ustawienia')}</button>`}<button id="obecnosc" data-ostatnie hidden></button>`);
  $('srodek').innerHTML = (widok.komunikat ? `<p class="blad" role="alert" style="margin-top:12px">${esc(widok.komunikat)}</p>` : '') + (narzedzia ? `<div id="narzedzia">${narzedzia}</div>` : '') + s;
  $('srodek').dataset.widok = szkic ? 'edycja' : widok.zakladka;
  $('zakladki').hidden = !!szkic;
  for (const b of $('zakladki').children) b.dataset.zakladka === widok.zakladka ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if ($('szukaj')) szukaj($('szukaj'));
  const chip = document.querySelector('.chipy .glowny');
  if (chipy !== undefined && $('fs')) $('fs').parentElement.scrollLeft = chipy; // przy zaznaczaniu kilku pasek nie skacze
  else if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - chip.parentElement.offsetLeft - 80; // wybrany filtr ma być widoczny
  if (dopisek && $('dopisek')) { $('dopisek').value = dopisek; pokazPodpowiedzi(); }
  if (aktywny) $(aktywny)?.focus({ preventScroll: true });
  if (!szkic) document.documentElement.style.setProperty('--nav', $('zakladki').offsetHeight + 'px');
  pokazObecnosc(); nadaj();
}
// Podpowiedzi nad polem „Dopisz”: dotknięcie dodaje, przytrzymanie pozwala wyrzucić słowo
function pokazPodpowiedzi() {
  const p = $('podpowiedzi'), t = otwartaLista(); if (!p || !t) return;
  const l = L.podpowiedzi(S, SLOWA, $('dopisek').value, t, dzis());
  p.hidden = !l.length; p.scrollLeft = 0;
  p.innerHTML = l.map(({ nazwa, jest }) => `<button type="button" data-podpowiedz="${esc(nazwa)}"${jest ? ' class="jest"' : ''}>${ikonki ? `<i class="ikona" aria-hidden="true">${ikona(nazwa)}</i>` : ''}<span>${esc(nazwa)}</span>${jest ? `${znak('ptaszek')}<span class="sr">, już na liście</span>` : ''}</button>`).join('');
}
function dopisz(nazwa) { // z podpowiedzi przychodzi nazwa, a ilość jest w polu: „kaw 2”
  const wpis = L.rozbijDopisek($('dopisek').value); $('dopisek').value = '';
  if ((nazwa ?? wpis.nazwa) && otwartaLista()) { listaDoZmiany().dopisane.push({ id: Date.now().toString(36), ...wpis, ...(nazwa ? { nazwa } : {}), odhaczona: false }); zmien('dopisek'); }
}
const zmien = fokus => { if (cofniecie && !cofniecie.swieze) dymek(''); zapisz(); rysuj(fokus); };
function naGore() { scrollTo(0, 0); $('gora').querySelector('h1').focus({ preventScroll: true }); }
function szukaj(pole) {
  const ekran = pole.closest('dialog, main'), wiersze = [...ekran.querySelectorAll('[data-nazwa]')];
  for (const w of wiersze) w.hidden = !L.pasuje(w.dataset.nazwa, pole.value);
  const brak = ekran.querySelector('#brak');
  if (brak) brak.hidden = wiersze.some(w => !w.hidden);
  if (pole.id === 'szukaj-okno') ekran.scrollTop = 0; // wyniki od początku
  if (pole.id === 'szukaj' && $('pasuje')) $('pasuje').textContent = wiersze.filter(w => !w.hidden).length;
}

// ---- Okna ----
let poPotwierdzeniu = null;
function okno(html, przyciski = '<button data-zamknij>Zamknij</button>', klasa = '') {
  wybor = ''; $('okno').className = klasa;
  $('okno').innerHTML = html + `<div class="rzad">${przyciski}</div>`;
  if (!$('okno').open) { $('okno').showModal(); N.nadOknem(kolor); }
  $('okno').scrollTop = 0;
}
function potwierdz(pytanie, przycisk, akcja) {
  poPotwierdzeniu = akcja;
  okno(`<h2>${esc(pytanie)}</h2>`, `<button class="glowny" data-tak>${esc(przycisk)}</button><button data-zamknij>Anuluj</button>`);
}
const minuty = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} godz.${m % 60 ? ` ${m % 60} min` : ''}`;
function szczegoly(p) {
  const w = [], c = p.czas, m = p.makro;
  if (p.kategoria) w.push(['Kategoria', [p.kategoria, p.podkategoria].filter(Boolean).join(', ')]);
  if (c) {
    const czesci = [c.przygotowanie && `przygotowanie ${minuty(c.przygotowanie)}`, c.gotowanie && `gotowanie ${minuty(c.gotowanie)}`].filter(Boolean).join(', ');
    if (c.razem || czesci) w.push(['Czas', c.razem ? minuty(c.razem) + (czesci ? ` (${czesci})` : '') : czesci]);
  }
  if (p.temperatura) w.push(['Pieczenie', `${p.temperatura}°C`]);
  if (m) w.push(['W jednej porcji', `białko ${L.liczba(m.bialko)} g, tłuszcze ${L.liczba(m.tluszcze)} g, węglowodany ${L.liczba(m.weglowodany)} g`]);
  if (p.wartosci) w.push([m ? 'Kalorie i makroskładniki' : 'Kalorie', L.WARTOSCI[p.wartosci]]);
  return w.length ? `<dl class="szczegoly">${w.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : '';
}
function opisAlergenow(p) {
  const { lista, nieznane } = L.alergeny(S, p);
  return `<p class="szary" id="alergeny" style="margin-top:12px">Alergeny w składnikach: ${esc(lista.join(', ') || 'żaden z 14 głównych')}.${nieznane.length ? ` Brak danych: ${esc(nieznane.join(', '))}.` : ''} Przy gotowych produktach sprawdź etykietę.</p>`;
}
// dzien: przepis otwarty z planu, ilości przeliczone na domowników
function oknoPrzepisu(p, dzien, gdzie = '') {
  const porcje = dzien ? L.porcjeDnia(S, tydzien(), dzien) : p.porcje, ile = (v, j) => L.zapisIlosci(dzien ? L.doGotowania(v, j) : v, j);
  const osoby = dzien ? L.porcjeOsob(S, dzien) : [];
  const opcja = (klucz, ikonka, nazwa, klasa = '') => `<button class="pozycja ${klasa}" data-${klucz}="${esc(p.id)}">${znak(ikonka)}<span>${nazwa}</span></button>`;
  okno(`${gdzie ? `<p class="szary">${DNI[gdzie[0]]}, ${L.POSILKI[gdzie[1]].toLowerCase()}</p>` : ''}<div class="tytul"><h2 tabindex="-1" autofocus>${esc(p.nazwa)}</h2><button class="kw" data-ulubione="${esc(p.id)}" aria-pressed="${ulubiony(p)}" aria-label="Ulubione">${znak('serce')}</button></div>${gdzie ? `<div class="rzad"><button class="glowny" data-zmien-danie="${gdzie}">Zmień danie</button><button data-oproznij="${gdzie}" data-tryb="czyszczenie">Usuń danie${podpowiedz('czyszczenie')}</button></div><div class="wybory" style="margin-top:10px"><label><input type="checkbox" id="blokada" data-blokada="${gdzie}" ${dzien[gdzie[1]].reczny ? 'checked' : ''}>Nie zmieniaj przy losowaniu</label></div>` : ''}<p class="szary" style="margin-top:10px">${L.POZIOMY[p.poziom]}. ${p.posilki.map(m => L.KATEGORIE[m]).join(', ')}. Porcje: ${L.liczba(porcje)}${p.kcal ? `. Jedna porcja: ${kcal(p)}` : '. Kalorie: nieznane'}</p>${p.krotkiOpis ? `<p style="margin-top:10px">${esc(p.krotkiOpis)}</p>` : ''}${szczegoly(p)}
    ${osoby.length > 1 || osoby.some(o => o.osoba.kcal) ? `<p style="margin-top:10px">${osoby.map(o => `<b>${esc(o.osoba.nazwa)}</b>: ${Math.round(o.porcja / porcje * 100)}% całości${p.kcal ? `, ${Math.round(p.kcal * o.porcja)} kcal` : ''}`).join('<br>')}</p>` : ''}
    <ul>${p.skladniki.map(s => { const pr = L.produkt(S, s.produkt); return `<li>${esc(pr.nazwa)}: ${s.ilosc === null ? 'do smaku' : esc(ile(s.ilosc / p.porcje * porcje, pr.jednostka)) + (L.drugaMiara(s.ilosc / p.porcje * porcje, pr) && ` <span class="szary">(${L.drugaMiara(s.ilosc / p.porcje * porcje, pr)})</span>`)}</li>`; }).join('')}</ul>${p.opis ? `<p class="opis">${esc(p.opis)}</p>` : ''}${p.zamienniki ? `<p class="opis" style="margin-top:12px"><b>Zamienniki:</b> ${esc(p.zamienniki)}</p>` : ''}${opisAlergenow(p)}${zrodlo(p) ? `<p class="szary" id="zrodlo" style="margin-top:12px">Źródło: ${p.zrodlo?.link ? `<a href="${esc(p.zrodlo.link)}" target="_blank" rel="noopener noreferrer">${esc(zrodlo(p))}</a>` : esc(zrodlo(p))}${p.zrodlo?.miejsce ? `, ${esc(p.zrodlo.miejsce)}` : ''}</p>` : ''}
    <div class="rzad"><button class="glowny" data-do-zakupow="${porcje} ${esc(p.id)}">Dodaj do listy zakupów</button><button data-zamknij>Zamknij</button></div>
    <div class="opcje wiecej"><button class="zwijka" data-wiecej aria-expanded="false"><span>Więcej</span>${znak('dalej')}</button><div hidden>${opcja('zmien-przepis', 'zmien', 'Edytuj przepis')}${S.ukryte.includes(p.id) ? opcja('odkryj', 'oko', 'Przywróć przepis') : opcja('ukryj', 'ukryj', 'Ukryj przepis')}${L.zBazy(S, p) ? '' : opcja('usun-przepis', 'kosz', 'Usuń przepis', 'blad')}</div></div>`, '');
}
function oknoUkrytych() {
  okno(`<h2>Ukryte przepisy</h2>${poNazwie(L.ukryte(S)).map(p => `<div class="zakup"><button class="pozycja" data-przepis="${esc(p.id)}"><span>${esc(p.nazwa)}</span></button><button class="przywroc" data-odkryj="${esc(p.id)}" data-z-listy aria-label="Przywróć: ${esc(p.nazwa)}">Przywróć</button></div>`).join('')}`);
}
// Nad listą jest tylko szukanie i zamykanie (zostają u góry przy przewijaniu), żeby zmieściło się jak najwięcej dań. Danie usuwa się w oknie przepisu, przez które się tu wchodzi.
function oknoWyboru(gdzie) {
  const i = +gdzie[0], m = gdzie[1], t = tydzien(), jest = t.dni[i][m], p = L.znajdz(S, jest?.przepis), lista = poNazwie(L.widoczne(S).filter(x => x.posilki.includes(m))).sort((a, b) => ulubiony(b) - ulubiony(a)); // ulubione na początku
  const opis = x => [zrodlo(x), x.kcal ? kcal(x) : '', L.POZIOMY[x.poziom].toLowerCase()].filter(Boolean).join(' · ');
  const danie = x => `<button class="pozycja" data-ustaw="${gdzie}${esc(x.id)}" data-nazwa="${esc(L.tekstPrzepisu(S, x))}"><span>${esc(x.nazwa)}${serce(x)}</span><span class="szary">${esc(opis(x))}</span></button>`;
  const bez = klasa => jest && !p ? `<button data-oproznij="${gdzie}" data-tryb="czyszczenie">Usuń danie${podpowiedz('czyszczenie')}</button>` : `<button class="${klasa}" data-ustaw="${gdzie}">Zostaw bez dania</button>`;
  okno(`<h2 tabindex="-1" autofocus>${DNI[i]}, ${L.POSILKI[m].toLowerCase()}</h2>${p ? `<p class="szary">Teraz: ${esc(p.nazwa)}</p>` : ''}
    ${lista.length ? `<div class="szukanie">${szukajka('szukaj-okno')}<button class="kw" data-zamknij aria-label="Zamknij">${znak('usun')}</button></div>${bez('pozycja')}${lista.map(danie).join('')}<p class="pusto szary" id="brak" hidden>Nie ma takiego dania.</p>` : '<p class="pusto szary">Brak przepisów na ten posiłek.</p>'}`,
    `${bez('')}<button data-zamknij>Zamknij</button>`, 'dania');
  wybor = gdzie; nadaj();
}
function oknoProduktow() {
  const przyciski = '<button class="glowny" data-produkt="">Dodaj nowy produkt</button><button data-zamknij>Zamknij</button>'; // nad listą i pod nią
  okno(`<h2 tabindex="-1" autofocus>Produkty</h2><div class="rzad">${przyciski}</div>${szukajka('szukaj-produkt', '', 'Szukaj produktu', 'Szukaj produktu')}${poNazwie(Object.entries(S.produkty).map(([id, p]) => ({ id, ...p }))).map(p => `<button class="pozycja" data-produkt="${esc(p.id)}" data-nazwa="${esc(L.bezOgonkow(p.nazwa).replace(/[^a-z0-9]+/g, ' '))}"><span>${esc(p.nazwa)}</span><span class="szary">${esc(p.dzial)}</span></button>`).join('')}`,
    przyciski);
}
// Wybór składnika do przepisu. Numer równy długości listy oznacza nowy wiersz.
function oknoSkladnika(i, fraza = '') {
  okno(`<h2>Wybierz produkt</h2><input class="szukaj" id="szukaj-skladnik" type="search" enterkeyhint="done" autofocus aria-label="Szukaj produktu" placeholder="Wpisz nazwę produktu" autocomplete="off" autocorrect="off" value="${esc(fraza)}"><div id="znalezione" data-wiersz="${i}"></div>`, '');
  znajdzSkladnik(fraza);
}
function znajdzSkladnik(fraza) {
  const lista = L.szukajProduktow(S, fraza), nazwa = fraza.trim(), jest = lista.some(p => p.nazwa.toLowerCase() === nazwa.toLowerCase());
  const przyciski = `<div class="rzad"><button data-nowy-produkt="${jest ? '' : esc(nazwa)}">${nazwa && !jest ? `Dodaj nowy: ${esc(nazwa)}` : 'Dodaj nowy produkt'}</button><button data-zamknij>Anuluj</button></div>`; // nad listą i pod nią
  const wiersze = lista.map(p => `<div class="zakup"><button class="pozycja" data-wez-produkt="${esc(p.id)}"><span>${esc(p.nazwa)}</span><span class="szary">${esc(p.dzial)}</span></button><button class="kw" data-popraw-produkt="${esc(p.id)}" aria-label="Zmień produkt: ${esc(p.nazwa)}">${znak('zmien')}</button></div>`).join('');
  $('znalezione').innerHTML = przyciski + (wiersze ? wiersze + przyciski : '<p class="szary" style="margin-top:16px">Nie ma takiego produktu.</p>');
  $('okno').scrollTop = 0;
}
function wstawSkladnik(i, produkt) {
  szkic.skladniki[i] = { ilosc: szkic.skladniki[i]?.ilosc ?? '', produkt };
  skladnikiZmienione();
  $('okno').close(); zmien('si' + i); $('si' + i)?.scrollIntoView({ block: 'center' });
}
// Produkt w oknie, wiersz przepisu, do którego trafi nowy, i funkcja otwierająca to, z czego przyszliśmy
let edytowany = { id: '', skladnik: null, powrot: oknoProduktow };
function oknoProduktu(id, { skladnik = null, nazwa = '', powrot = oknoProduktow } = {}) {
  edytowany = { id, skladnik, powrot };
  const p = S.produkty[id] ?? { nazwa, jednostka: 'g', dzial: L.DZIALY[0], wDomu: false }, uzyty = id ? L.gdzieUzyty(S, id).length : 0, naListach = !!id && L.naListach(S, id), wSzkicu = !!id && !!szkic && szkic.skladniki.some(s => s.produkt === id);
  const dzialy = L.DZIALY.includes(p.dzial) ? L.DZIALY : [...L.DZIALY, p.dzial], op = (l, w) => l.map(x => `<option ${x === w ? 'selected' : ''}>${esc(x)}</option>`).join('');
  okno(`<h2>${id ? 'Zmień produkt' : 'Nowy produkt'}</h2><form id="produkt" novalidate>
    <label class="pole"><span>Nazwa</span><input id="p-nazwa" maxlength="60" autocomplete="off" value="${esc(p.nazwa)}"></label>
    <label class="pole"><span>Jednostka</span><select id="p-jednostka" ${uzyty || naListach || wSzkicu ? 'disabled' : ''}>${op(L.JEDNOSTKI, p.jednostka)}</select></label>
    ${uzyty ? `<p class="szary">Jednostki nie można zmienić, bo produkt jest w przepisach (${uzyty}).</p>` : naListach ? '<p class="szary">Jednostki nie można zmienić, bo produkt jest na liście zakupów.</p>' : ''}
    <div class="pole" id="p-waga-pole"><label for="p-waga">Ile gramów waży jedna sztuka lub kromka</label><div class="para"><input id="p-waga" inputmode="decimal" autocomplete="off" placeholder="Np. 30" value="${p.waga ? L.liczba(p.waga) : ''}"><select id="p-sztuka" aria-label="Jak to nazwać">${op(['szt.', 'kromki'], p.sztuka ?? 'szt.')}</select></div><p class="szary">Z tą wagą ilość w przepisie wpiszesz w gramach albo w sztukach.</p></div>
    <div class="pole"><label for="p-kcal">Kalorie (kcal)</label><div class="para"><input id="p-kcal" inputmode="decimal" autocomplete="off" placeholder="Możesz zostawić puste" value="${Number.isFinite(p.kcal) ? L.liczba(p.kcal) : ''}"><select id="p-kcal-na" aria-label="Kalorie podane na"></select></div></div>
    <label class="pole"><span>Dział sklepu</span><select id="p-dzial">${op(dzialy, p.dzial)}</select></label>
    <div class="pole wybory"><label><input type="checkbox" id="p-dom" ${p.wDomu ? 'checked' : ''}>Zwykle jest w domu</label></div>
    <p class="blad pole" id="p-blad" role="alert"></p></form>`,
    `<button class="glowny" form="produkt">Zapisz produkt</button>${id && !uzyty && !naListach && !szkic ? '<button data-usun-produkt>Usuń</button>' : ''}<button data-powrot>Anuluj</button>`);
  polaProduktu(Number.isFinite(p.kcal) && !['g', 'ml'].includes(p.jednostka) ? '1' : '100');
}
function polaProduktu(na = $('p-kcal-na').value) {
  const j = $('p-jednostka').value;
  $('p-waga-pole').hidden = j === 'ml'; $('p-sztuka').hidden = j !== 'g';
  $('p-kcal-na').innerHTML = j === 'ml' ? '<option value="100">w 100 ml</option>' : `<option value="100">w 100 g</option><option value="1" ${na === '1' ? 'selected' : ''}>w jednej ${j === 'kromki' ? 'kromce' : 'sztuce'}</option>`;
}

let osoba = ''; // id osoby w oknie, puste: nowa
function oknoOsoby(id) {
  osoba = id;
  const o = S.osoby.find(x => x.id === id) ?? { nazwa: '', kcal: null };
  okno(`<h2>${id ? 'Zmień osobę' : 'Nowa osoba'}</h2><form id="osoba" novalidate>
    <label class="pole"><span>Imię</span><input id="o-nazwa" maxlength="30" autocomplete="off" value="${esc(o.nazwa)}"></label>
    <label class="pole"><span>Cel na dzień (kcal)</span><input id="o-kcal" inputmode="numeric" autocomplete="off" placeholder="Puste: zwykła porcja" value="${o.kcal ?? ''}"></label>
    <p class="blad pole" id="o-blad" role="alert"></p></form>`,
    `<button class="glowny" form="osoba">Zapisz osobę</button>${id ? '<button data-usun-osobe>Usuń</button>' : ''}<button data-zamknij>Anuluj</button>`);
}

// ---- Kopia zapasowa ----
const eksport = () => wyslijPlik(`menu-i-zakupy-${dzis()}.json`, JSON.stringify(S, null, 1), 'application/json');
async function wyslijPlik(nazwa, tekst, type) { // arkusz udostępniania, a gdy go nie ma, zwykłe pobranie
  const plik = new File([tekst], nazwa, { type });
  if (navigator.canShare?.({ files: [plik] })) {
    try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(plik); a.download = nazwa; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function wczytajKopie(plik) {
  try {
    const nowy = L.sprawdzStan(JSON.parse(await plik.text()));
    potwierdz(`Zastąpić wszystko danymi z kopii?${konto ? ' Zmieni się to na obu telefonach.' : ''} Przepisów w kopii: ${nowy.przepisy.length}, teraz: ${S.przepisy.length}.`, 'Zastąp', () => { S = nowy; widok.lista = ''; L.przeniesListy(S, dzis()); });
  } catch (e) { okno(`<h2>Nie udało się wczytać kopii</h2><p>${esc(e instanceof SyntaxError ? 'To nie jest plik z kopią.' : e.message)}</p>`); }
}

// ---- Zdarzenia ----
let szkicNaStart = ''; // po ponownym otwarciu aplikacji pusty, więc wtedy zawsze pytamy
function edytuj(p) {
  szkic = p ? { ...structuredClone(p), skladniki: p.skladniki.map(s => ({ produkt: s.produkt, ilosc: s.ilosc === null ? '' : String(s.ilosc).replace('.', ',') })), kcal: p.kcal ?? '' }
    : { id: '', nazwa: '', posilki: [...widok.posilki], poziom: 1, porcje: L.PORCJE, opis: '', kcal: '', skladniki: [{ produkt: '', ilosc: '' }, { produkt: '', ilosc: '' }, { produkt: '', ilosc: '' }] };
  szkicNaStart = JSON.stringify(szkic);
  zmien(); naGore();
}
const doWyboru = () => { const skladnik = +$('znalezione').dataset.wiersz, fraza = $('szukaj-skladnik').value; return { skladnik, powrot: () => oknoSkladnika(skladnik, fraza) }; };
const przelacz = (lista, v) => lista.includes(v) ? lista.filter(x => x !== v) : [...lista, v];
const KLIK = {
  wiecej(v, e) { // rzadsze działania w oknie przepisu; za każdym razem zwinięte
    const b = e.target.closest('button'), tak = b.nextElementSibling.hidden;
    b.setAttribute('aria-expanded', tak); b.nextElementSibling.hidden = !tak;
    if (tak) $('okno').scrollTop = $('okno').scrollHeight;
  },
  rozwin(v, e) { // bez rysowania od nowa, żeby ekran nie skakał
    const b = e.target.closest('button'), otworz = !rozwiniete.has(v);
    if (otworz) rozwiniete.add(v); else rozwiniete.delete(v);
    b.setAttribute('aria-expanded', otworz); b.nextElementSibling.hidden = !otworz;
  },
  filtry() { if (rozwiniete.has('filtry')) rozwiniete.delete('filtry'); else rozwiniete.add('filtry'); rysuj(); },
  wyczyscFiltry() { Object.assign(widok, { posilki: [], zrodla: [], poziomy: [], bialko: false, ulubione: false }); rysuj('filtry'); },
  edytujListe() { widok.edycjaListy = !widok.edycjaListy; rysuj(); },
  zakladka(v) { // dotknięcie Zakupów, gdy już w nich jesteśmy, wraca do kafelków
    if (v === 'zakupy' && widok.zakladka === v) { widok.lista = ''; widok.archiwum = false; }
    widok.komunikat = ''; naMiejscu.lista = ''; widok.przesuwana = ''; widok.edycjaListy = false; widok.zakladka = v; zmien(); naGore(); },
  ustawienia() { KLIK.zakladka('ustawienia'); },
  osoba: oknoOsoby,
  usunOsobe() { S.osoby = S.osoby.filter(o => o.id !== osoba); $('okno').close(); zmien(); },
  kolor(v) { pokoloruj(v); try { localStorage.setItem(KLUCZ_KOLORU, kolor); } catch { } rysuj(); if (Object.hasOwn(K.UKRYTE, kolor)) zagraj(kolor); przelot(); },
  tydzien(v) { zmienTydzien(+v); },
  ostatnie() {
    const { zmiany } = D.podglad(inne, telefon.zmiany, Date.now());
    okno(`<h2>Ostatnie zmiany</h2>${zmiany.map(z => `<p class="wpis">${esc(z.o)}<br><span class="szary">${esc(z.nazwa)}, ${D.kiedyBylo(z.t, Date.now())}</span></p>`).join('') || '<p class="szary">Nic nowego.</p>'}`);
  },
  zakres() {
    const d = dzis(), od = d > widok.tydzien && d <= L.przesun(widok.tydzien, 6) ? d : widok.tydzien;
    okno(`<h2>Wybrane dni</h2><p class="szary">Losowanie nie zmienia dań z kłódką, pustych dni ani dni, które już minęły.</p><form id="daty" novalidate>
      ${polaDat(od, L.przesun(widok.tydzien, 6))}</form>`, `<button class="glowny" type="button" data-losuj-dni data-tryb="losowanie">Losuj dania${podpowiedz('losowanie')}</button><button form="daty">Utwórz listę zakupów</button><button data-zamknij>Anuluj</button>`);
  },
  listaTygodnia() {
    zrobListe({ rodzaj: 'menu', od: odDzis(widok.tydzien), doDnia: L.przesun(widok.tydzien, 6) });
  },
  coNowego() {
    okno(`<h2 tabindex="-1" autofocus>Co nowego</h2>${NOWOSCI.map(([nr, data, zmiany]) => `<h3>Wersja ${nr} <span class="szary">${L.naDate(data).toLocaleDateString('pl', { day: 'numeric', month: 'long', year: 'numeric' })}</span></h3><ul>${zmiany.map(z => `<li>${esc(z)}</li>`).join('')}</ul>`).join('')}`);
  },
  nowaLista() { oknoListy({ rodzaj: 'dodatkowa', nazwa: '' }); }, // lista z menu powstaje tylko w Tygodniu
  zmienListe() { const l = otwartaLista(); if (l) oknoListy(l, l.id); },
  usunListe() {
    const l = S.listy.find(x => x.id === zmienianaLista); if (!l) return $('okno').close();
    potwierdz(L.wArchiwum(l, dzis()) ? `Usunąć całkowicie listę „${L.nazwaListy(l)}”?${konto ? ' Zniknie z archiwum na obu telefonach.' : ''} Cofnąć to można tylko przez kilka sekund.` : `Usunąć listę „${L.nazwaListy(l)}”?${konto ? ' Zniknie na obu telefonach.' : ''}`, 'Usuń listę', () => { zCofaniem('Lista usunięta.', () => { S.listy = S.listy.filter(x => x.id !== l.id); }); widok.lista = ''; zagraj('kosz', true); });
  },
  otworzListe(v) { // w trakcie przesuwania dotknięcie wskazuje nowe miejsce
    if (!widok.przesuwana) return pokazListe(v);
    const ids = idKafelkow(), z = ids.indexOf(widok.przesuwana), na = ids.indexOf(v);
    if (z < 0 || na < 0 || z === na) return;
    ids.splice(na, 0, ...ids.splice(z, 1)); zapiszKolejnosc(ids);
  },
  przywrocJakoNowa(v) { // stara lista zostaje w archiwum, a nowa dostaje te same pozycje, nieodhaczone
    const l = S.listy.find(x => x.id === v); if (!l) return $('okno').close();
    oknoListy({ rodzaj: 'dodatkowa', nazwa: '' }); wzorListy = v;
    $('okno').querySelector('h2').textContent = 'Nowa lista z archiwum'; $('l-nazwa').placeholder = 'Np. święta';
    $('okno').querySelector('#lista .szary').textContent = `Dostanie produkty z listy „${L.nazwaListy(l)}”, nieodhaczone. Stara lista zostanie w archiwum.`;
  },
  przesunListe(v) { $('okno').close(); widok.lista = ''; widok.archiwum = false; widok.przesuwana = v; rysuj(); },
  koniecPrzesuwania() { widok.przesuwana = ''; rysuj('nowa-lista'); },
  mimoTo() { utworzListe(nowaDoZrobienia); },
  przywrocListe(v) { const l = S.listy.find(x => x.id === v); $('okno').close(); if (l) L.zArchiwum(S, l, dzis()); if (widok.lista) widok.archiwum = false; zmien(); dymek('Lista wróciła do Zakupów.'); },
  wyslijListe(v) {
    const l = S.listy.find(x => x.id === v); $('okno').close();
    if (!l) return;
    if (!L.naLiscie(l, L.produktyListy(S, l, dzis())).length && !l.dopisane.length) return dymek('Ta lista jest pusta.');
    // znacznik na początku: bez niego podgląd pliku na iPhonie potrafi zepsuć polskie znaki
    wyslijPlik(`zakupy-${skrot(L.nazwaListy(l)) || 'lista'}.txt`, '\uFEFF' + L.tekstListy(S, l, dzis(), { opis: opisListy(l), ikona: ikonki ? ikona : null, znaczek: N.tekst }), 'text/plain');
  },
  kolorListy(v) {
    const l = S.listy.find(x => x.id === v); if (!l) return $('okno').close();
    const wybrany = Object.hasOwn(OKLADKI, l.kolor ?? '') ? l.kolor : '';
    okno(`<h2 tabindex="-1" autofocus>Kolor listy</h2><p class="szary">${esc(L.nazwaListy(l))}${konto ? '. Zmieni się na obu telefonach.' : ''}</p><div class="kolory">${[['', ['Zwykły', l.rodzaj === 'dodatkowa' ? '#8a6a3f' : DREWNO]], ...Object.entries(OKLADKI)].map(([k, [n, c]]) => `<button data-ustaw-kolor-listy="${l.id} ${k}" aria-pressed="${k === wybrany}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`, '<button data-zamknij>Anuluj</button>');
  },
  ustawKolorListy(v) {
    const [id, k] = v.split(' '), l = S.listy.find(x => x.id === id);
    if (l) { if (k) l.kolor = k; else delete l.kolor; }
    $('okno').close(); zmien();
  },
  polaczListe(v) {
    const l = S.listy.find(x => x.id === v), inne = czynneListy().filter(x => x !== l); if (!l || !inne.length) return $('okno').close();
    okno(`<h2 tabindex="-1" autofocus>Połącz z inną listą</h2><p class="szary">Z którą listą połączyć „${esc(L.nazwaListy(l))}”?</p><div class="opcje">${inne.map(x => `<button class="pozycja" data-polacz-z="${l.id} ${x.id}"><span>${esc(L.nazwaListy(x))}<small class="zrodlo">${opisKafelka(x).replace('<br>', ' ')}</small></span></button>`).join('')}</div>`, '<button data-zamknij>Anuluj</button>');
  },
  polaczZ(v) {
    const [a, b] = v.split(' ').map(id => S.listy.find(x => x.id === id)); if (!a || !b) return $('okno').close();
    const { cel, zrodlo } = L.kierunekLaczenia(a, b), [c, z] = [cel, zrodlo].map(L.nazwaListy), obie = zrodlo.rodzaj === 'menu' && cel.rodzaj === 'menu', ile = L.postep(S, zrodlo, dzis()).razem;
    potwierdz(obie ? `Połączyć „${z}” i „${c}”? Powstanie jedna zwykła lista, a późniejsze zmiany w menu już jej nie zmienią. Obie listy z menu trafią do archiwum.`
      : `Przenieść wszystko z listy „${z}” (rzeczy: ${ile}) na listę „${c}”? „${z}” trafi do archiwum.`, 'Połącz', () => {
      const jedna = S.listy.find(x => x.id === a.id), druga = S.listy.find(x => x.id === b.id); if (!jedna || !druga) return;
      zCofaniem('Listy połączone.', () => {
        const w = L.polaczListy(S, jedna, druga, dzis()); zapamietajNowe(noweListy.filter(x => x !== w.id && x !== jedna.id && x !== druga.id));
        if (widok.lista) { widok.lista = w.id; naMiejscu.lista = ''; }
      });
      zagraj('archiwum', true);
    });
  },
  rozlaczListe(v) {
    const l = S.listy.find(x => x.id === v), { listy, dom } = l ? L.poRozlaczeniu(S, l, dzis()) : {}; if (!dom) return $('okno').close();
    potwierdz(`Rozłączyć listy? Wrócą takie jak przed połączeniem: ${spis(listy.map(x => `„${L.nazwaListy(x)}”`))}. Kupione rzeczy zostaną kupione, a dodane po połączeniu będą na liście „${L.nazwaListy(dom)}”.`, 'Rozłącz', () => {
      const teraz = S.listy.find(x => x.id === v); if (!teraz) return;
      zCofaniem('Listy rozłączone.', () => { L.rozlaczListe(S, teraz, dzis()); widok.lista = ''; });
      zagraj('archiwum', true);
    });
  },
  wlepkaListy(v) {
    const l = S.listy.find(x => x.id === v); if (!l) return $('okno').close();
    const sama = KATEGORIE[kategoriaListy(S, l, dzis(), true)], wybrana = l.wlepka === 'brak' || Object.hasOwn(KATEGORIE, l.wlepka ?? '') ? l.wlepka : '', uzyte = L.uzyteNapisy(S.listy, l.napis);
    okno(`<h2 tabindex="-1" autofocus>Wlepki na liście</h2><p class="szary">${esc(L.nazwaListy(l))}${konto ? '. Zmieni się na obu telefonach.' : ''}</p>
      <form id="wlasna-wlepka" data-id="${l.id}" novalidate><label class="pole"><span>Własna wlepka</span><span class="rzad" style="flex-wrap:nowrap"><input id="w-napis" style="flex:1;min-width:0" maxlength="${L.MAX_NAPIS}" autocomplete="off" enterkeyhint="done" placeholder="Np. LIDL" value="${esc(l.napis ?? '')}"><button class="glowny">Przyklej</button></span></label></form>
      ${uzyte.length || l.napis ? `<div class="rzad" style="margin-top:10px">${uzyte.map(n => `<button data-przyklej="${l.id} ${esc(n)}">${esc(n)}</button>`).join('')}${l.napis ? `<button class="blad" data-przyklej="${l.id} ">Odklej „${esc(l.napis)}”</button>` : ''}</div>` : ''}
      <h3 style="margin-top:20px">Kategoria</h3><div class="kolory wlepki">${[['', [`Sama się dobiera (${sama ? sama[0] : 'teraz brak'})`, '✨']], ...Object.entries(KATEGORIE), ['brak', ['Bez wlepki', '✕']]].map(([k, [n, i]]) => `<button data-ustaw-wlepke="${l.id} ${k}" aria-pressed="${k === wybrana}"><span aria-hidden="true">${i}</span>${n}</button>`).join('')}</div>`, '<button data-zamknij>Anuluj</button>');
  },
  przyklej(v) { // własna wlepka; pusty napis ją odkleja
    const i = v.indexOf(' '), l = S.listy.find(x => x.id === v.slice(0, i)), napis = L.czytajNapis(v.slice(i + 1));
    if (l) { if (napis) l.napis = napis; else delete l.napis; }
    $('okno').close(); zmien();
  },
  ustawWlepke(v) {
    const [id, k] = v.split(' '), l = S.listy.find(x => x.id === id);
    if (l) { if (k) l.wlepka = k; else delete l.wlepka; }
    $('okno').close(); zmien();
  },
  doArchiwum(v) { const l = S.listy.find(x => x.id === v); $('okno').close(); if (l) { if (widok.lista) { widok.lista = ''; rysuj(); } const wrzuc = A.zgniec(document.querySelector(`.notes[data-otworz-liste="${v}"]`)); zCofaniem('Lista jest w archiwum.', () => { L.doArchiwum(S, l, dzis()); zmien(); }); wrzuc($('archiwum')); zagraj('archiwum', true); } },
  skasujListe(v) { zmienianaLista = v; KLIK.usunListe(); },
  archiwum() { widok.przesuwana = ''; widok.archiwum = true; rysuj(); naGore(); },
  wstecz() { if (widok.lista) widok.lista = ''; else widok.archiwum = false; widok.edycjaListy = false; rysuj(); naGore(); },
  porcje(v) { const t = doZmiany(); t.porcje = Math.min(12, Math.max(1, t.porcje + +v)); zmien(); },
  wybierz(v) { if (L.znajdz(S, tydzien().dni[v[0]][v[1]]?.przepis)) KLIK.pokaz(v); else oknoWyboru(v); },
  zmienDanie: oknoWyboru,
  ustaw(v) { doZmiany().dni[v[0]][v[1]] = { przepis: v.slice(2) || null, reczny: true }; $('okno').close(); zmien('w' + v.slice(0, 2)); },
  pokaz(v) { const d = tydzien().dni[v[0]], p = L.znajdz(S, d[v[1]]?.przepis); if (p) oknoPrzepisu(p, d, v); },
  filtr(v) { widok.posilki = v ? przelacz(widok.posilki, v) : []; if (!v) widok.ulubione = false; rysuj(); },
  filtrUlubione() { widok.ulubione = !widok.ulubione; rysuj('f-ulubione'); },
  ulubione(v, e) { // okno zostaje otwarte
    const b = e.target.closest('button'), tak = !S.ulubione.includes(v);
    L.ustawUlubione(S, v, tak); b.setAttribute('aria-pressed', tak); zmien();
  },
  przepis(v) { const p = L.znajdz(S, v); if (p) oknoPrzepisu(p); },
  nowy() { edytuj(null); },
  zmienPrzepis(v) { $('okno').close(); const p = L.znajdz(S, v); if (p) edytuj(p); },
  ukryj(v) { L.ukryj(S, v); $('okno').close(); zmien(); dymek('Przepis ukryty. Przywrócisz go na dole zakładki Przepisy.'); },
  odkryj(v, e) {
    L.ukryj(S, v, false); zmien(); dymek('Przepis przywrócony.');
    if (e.target.closest('[data-z-listy]') && L.ukryte(S).length) oknoUkrytych(); else $('okno').close();
  },
  ukryte: oknoUkrytych,
  usunPrzepis(v) {
    if (!L.znajdz(S, v)) return $('okno').close();
    const n = L.ileRazyWPlanie(S, v);
    potwierdz(`Usunąć przepis „${L.znajdz(S, v).nazwa}”?${n ? ` Zniknie też z planu (wpisów: ${n}).` : ''}`, 'Usuń przepis', () => L.usunPrzepisy(S, [v]));
  },
  usunPrzyklady() { potwierdz('Usunąć wszystkie przykładowe przepisy? Znikną też z planu.', 'Usuń przykładowe', () => L.usunPrzepisy(S, S.przepisy.filter(p => p.przyklad).map(p => p.id))); },
  produkty: oknoProduktow,
  produkt(v) { oknoProduktu(v); },
  usunProdukt() { delete S.produkty[edytowany.id]; zmien(); edytowany.powrot(); },
  powrot() { edytowany.powrot(); },
  ePorcje(v) { szkic.porcje = Math.min(50, Math.max(1, szkic.porcje + +v)); skladnikiZmienione(); zmien(); },
  skladnik(v) { oknoSkladnika(+v); },
  dodajSkladnik() { const i = szkic.skladniki.findIndex(s => !s.produkt && !s.ilosc.trim()); oknoSkladnika(i < 0 ? szkic.skladniki.length : i); },
  wezProdukt(v) { wstawSkladnik(+$('znalezione').dataset.wiersz, v); },
  nowyProdukt(v) { const { skladnik, powrot } = doWyboru(); oknoProduktu('', { skladnik, powrot, nazwa: v }); },
  poprawProdukt(v) { oknoProduktu(v, { powrot: doWyboru().powrot }); },
  uzupelnij(v) { oknoProduktu(v, { powrot: () => $('okno').close() }); },
  usunSkladnik(v) { szkic.skladniki.splice(v, 1); skladnikiZmienione(); zmien('e-dodaj'); },
  anuluj() { // pyta tylko wtedy, gdy jest co stracić
    const wyjdz = () => { szkic = null; widok.zakladka = 'przepisy'; };
    if (JSON.stringify(szkic) === szkicNaStart) { wyjdz(); zmien(); naGore(); } else potwierdz('Porzucić zmiany w przepisie?', 'Porzuć zmiany', wyjdz);
  },
  doZakupow(v) { // v: porcje i id przepisu; pyta, na którą listę, a gdy nie ma żadnej, czy utworzyć nową
    const [porcje, id] = v.split(' '), p = L.znajdz(S, id), listy = czynneListy();
    if (!p) return;
    const ile = `<p class="szary">${esc(p.nazwa)}. Porcje: ${L.liczba(+porcje)}</p>`, nowa = (nazwa, klasa = '') => `<button class="${klasa}" data-dopisz-do="+ ${esc(v)}">${nazwa}</button>`;
    if (!listy.length) return okno(`<h2 tabindex="-1" autofocus>Utworzyć listę zakupów?</h2>${ile}<p style="margin-top:12px">Nie ma jeszcze żadnej listy. Nowa dostanie nazwę przepisu i jego składniki.</p>`, nowa('Utwórz listę', 'glowny') + '<button data-zamknij>Anuluj</button>');
    const juz = l => L.daniaListy(S, l, dzis()).includes(p.id) ? '<br><b>To danie już tu jest z menu</b>' : '';
    okno(`<h2 tabindex="-1" autofocus>Na którą listę?</h2>${ile}${listy.map(l => `<button class="pozycja" data-dopisz-do="${l.id} ${esc(v)}"><span>${esc(L.nazwaListy(l))}<br><span class="szary">${esc(opisListy(l))}</span>${juz(l)}</span></button>`).join('')}`, nowa('Nowa lista') + '<button data-zamknij>Anuluj</button>');
  },
  dopiszDo(v) {
    const [idListy, porcje, idPrzepisu] = v.split(' '), nowa = idListy === '+', p = L.znajdz(S, idPrzepisu);
    const l = nowa ? nowaLista({ rodzaj: 'dodatkowa', nazwa: p?.nazwa ?? '' }) : S.listy.find(x => x.id === idListy);
    if (!p || !l) return $('okno').close();
    const zrob = () => zCofaniem(nowa ? 'Lista utworzona.' : 'Składniki dodane do listy.', () => {
      if (nowa) S.listy.push(l);
      l.zmiana = dzis(); L.dodajNaListe(l, L.skladnikiNaListe(S, p, +porcje, Date.now().toString(36)));
      if (nowa) pokazNowa(l.id); else pokazListe(l.id);
    });
    if (nowa) zWolnaNazwa(l.nazwa, n => { l.nazwa = n; zrob(); }); else zrob();
  },
  zNumerem() { const z = zajeta; zajeta = null; if (z) z.zrob(z.numer); },
  innaNazwa() {
    if (!zajeta) return $('okno').close();
    okno(`<h2>Wpisz inną nazwę</h2><form id="inna-nazwa" novalidate><label class="pole"><span>Nazwa</span><input id="i-nazwa" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(zajeta.nazwa)}"></label></form>`, `<button class="glowny" form="inna-nazwa">${zajeta.id ? 'Zapisz' : 'Utwórz listę'}</button><button data-zamknij>Anuluj</button>`);
    $('i-nazwa').focus(); $('i-nazwa').select();
  },
  usunDopisane(v) { const t = listaDoZmiany(); if (!t) return rysuj(); zCofaniem('Usunięte z listy.', () => { t.dopisane = t.dopisane.filter(d => d.id !== v); zmien('edytuj'); }); },
  usunZListy(v) { const t = listaDoZmiany(); if (t) zCofaniem('Usunięte z listy.', () => { t.usuniete.push(v); zmien(); }); },
  ilosc(v) { const p = produktZMenu(); if (p) zmienIlosc(p, L.krokIlosci(p.ilosc, p.jednostka, v === '1')); },
  iloscPrzepisow() { const p = produktZMenu(); if (p) zmienIlosc(p, p.zPrzepisow ?? p.ilosc); },
  usunPozycje(v) { $('okno').close(); KLIK[v[0] === 'd' ? 'usunDopisane' : 'usunZListy'](v.slice(2)); },
  pilne(v) { const t = listaDoZmiany(); $('okno').close(); if (t) { L.ustawPilne(t, v, !L.czyPilne(t, v)); zmien(); } },
  nazwaPozycji(v) {
    const d = otwartaLista()?.dopisane.find(x => x.id === v); if (!d) return $('okno').close();
    okno(`<h2>Zmień nazwę</h2><form id="nazwa-pozycji" data-id="${esc(v)}" novalidate><label class="pole"><span>Nazwa</span><input id="n-nazwa" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(d.nazwa)}"></label></form>`, '<button class="glowny" form="nazwa-pozycji">Zapisz</button><button data-zamknij>Anuluj</button>');
  },
  cofnij() {
    A.posprzataj();
    if (!cofniecie) return;
    const { przed, tygodnie, listy } = cofniecie;
    for (const k of tygodnie) if (przed.tygodnie[k]) S.tygodnie[k] = przed.tygodnie[k]; else delete S.tygodnie[k];
    S.listy = [...S.listy.filter(l => !listy.includes(l.id)), ...przed.listy.filter(l => listy.includes(l.id))];
    zmien(); dymek('Cofnięte.');
  },
  przywroc(v) { const t = listaDoZmiany(); if (!t) return rysuj(); t.usuniete = t.usuniete.filter(id => id !== v); zmien(); },
  przywrocWszystkie() { const t = listaDoZmiany(); if (t) zCofaniem('Przywrócone na listę.', () => { t.usuniete = []; zmien(); }); },
  logowanie() {
    okno(`<h2>Wspólna baza</h2><form id="logowanie" novalidate>
      <label class="pole"><span>E-mail</span><input id="g-email" type="email" autocomplete="username" autocapitalize="none"></label>
      <label class="pole"><span>Hasło</span><input id="g-haslo" type="password" autocomplete="current-password"></label>
      <p class="blad pole" id="g-blad" role="alert"></p></form>`, '<button class="glowny" id="g-zaloguj" form="logowanie">Zaloguj się</button><button data-zamknij>Anuluj</button>');
  },
  wyloguj() { potwierdz('Wylogować się? Zmiany z tego telefonu przestaną trafiać do wspólnej bazy.', 'Wyloguj', () => chmura.wyloguj()); },
  podpowiedz(v, e) { if (e.target.closest('.jest')) { dymek(`„${v}” już jest na liście.`); $('dopisek').focus({ preventScroll: true }); } else dopisz(v); },
  uklad(v) { kafle = v === 'kafle'; try { localStorage.setItem(KLUCZ_UKLADU, v); } catch { } rysuj('u-' + v); },
  niePodpowiadaj(v) { L.niePodpowiadaj(S, v, dzis(), Date.now()); $('okno').close(); zmien('dopisek'); },
  eksport, import() { $('plik').click(); },
  tak() { const a = poPotwierdzeniu; poPotwierdzeniu = null; $('okno').close(); a?.(); zmien(); },
  zamknij() { $('okno').close(); },
  odswiez() { location.reload(); },
  ukryjNowa() { $('nowa').hidden = true; },
};
// ---- Losowanie i kasowanie: od razu, po pytaniu albo po przytrzymaniu ----
let daty = null; // dni z okna kalendarza
function czytajDaty() {
  daty = { od: $('z-od').value, doDnia: $('z-do').value };
  const blad = L.sprawdzZakres(daty.od, daty.doDnia) || (daty.doDnia < dzis() ? 'Te dni już minęły.' : '');
  $('z-blad').textContent = blad;
  return !blad;
}
// Listy utworzone na tym telefonie, do których nikt jeszcze nie wszedł: znacznik NEW na kafelku
let noweListy = [];
try { const n = JSON.parse(localStorage.getItem(KLUCZ_NOWYCH)); if (Array.isArray(n)) noweListy = n; } catch { }
function zapamietajNowe(n) { noweListy = n.filter(id => S.listy.some(l => l.id === id)); try { localStorage.setItem(KLUCZ_NOWYCH, JSON.stringify(noweListy)); } catch { } }
function pokazNowa(id) { // po utworzeniu listy zostajemy przy kafelkach
  zapamietajNowe([...noweListy, id]);
  widok.lista = ''; widok.archiwum = false; widok.przesuwana = ''; widok.edycjaListy = false; widok.zakladka = 'zakupy'; $('okno').close(); zmien(); naGore();
  const kafelek = document.querySelector(`.notes[data-otworz-liste="${id}"]`);
  kafelek?.scrollIntoView({ block: 'nearest' }); A.przypnij(kafelek);
}
function pokazListe(id) {
  if (noweListy.includes(id)) zapamietajNowe(noweListy.filter(x => x !== id));
  naMiejscu.lista = ''; widok.lista = id; widok.przesuwana = ''; widok.edycjaListy = false; widok.zakladka = 'zakupy'; $('okno').close(); zmien(); naGore();
}
const polaDat = (od, doDnia) => `<label class="pole"><span>Od</span><input id="z-od" type="date" value="${od}"></label>
      <label class="pole"><span>Do</span><input id="z-do" type="date" value="${doDnia}"></label>
      <p class="blad pole" id="z-blad" role="alert"></p>`;
// Opcje listy: te same pod przytrzymaniem kafelka i pod ołówkiem w otwartej liście
function opcjeListy(l) {
  const w = L.wArchiwum(l, dzis()), poz = (klucz, ikonka, nazwa, klasa = '') => `<button class="pozycja ${klasa}" data-${klucz}="${l.id}">${znak(ikonka)}<span>${nazwa}</span></button>`;
  return `<div class="opcje">${wysylanie && !probna ? poz('wyslij-liste', 'wyslij', 'Wyślij') : ''}${w ? poz('przywroc-liste', 'archiwum', 'Przywróć') + poz('przywroc-jako-nowa', 'dodaj', 'Przywróć jako nową listę') : poz('kolor-listy', 'kolor', 'Zmień kolor') + poz('wlepka-listy', 'wlepka', 'Zmień wlepkę') + (czynneListy().length > 1 ? poz('przesun-liste', 'przesun', 'Przesuń') + poz('polacz-liste', 'polacz', 'Połącz z inną') : '') + (L.poRozlaczeniu(S, l, dzis()).dom ? poz('rozlacz-liste', 'rozlacz', 'Rozłącz listy') : '') + poz('do-archiwum', 'archiwum', 'Przenieś do archiwum')}${poz('skasuj-liste', 'kosz', w ? 'Usuń całkowicie' : 'Usuń listę', 'blad')}</div>`;
}
// Menu przytrzymanej listy: małe okno przy kafelku
function menuListy(id) {
  const l = S.listy.find(x => x.id === id), b = [...document.querySelectorAll('#srodek [data-otworz-liste]')].find(x => x.dataset.otworzListe === id);
  if (!l || !b) return;
  okno(`<h2 tabindex="-1" autofocus>${esc(L.nazwaListy(l))}</h2>${opcjeListy(l)}`, '', 'przy-liscie');
  ustawPrzy(b.getBoundingClientRect());
}
// Ustawia małe okno pod elementem albo nad nim; zapas: miejsce na wiersz, który może się jeszcze pojawić
function ustawPrzy(r, zapas = 0) {
  const o = $('okno'), wys = o.offsetHeight + zapas, miejsce = (x, ile, rozmiar) => Math.max(12, Math.min(x, ile - rozmiar - 12));
  o.style.setProperty('--wys', wys + 'px');
  o.style.setProperty('--x', miejsce(r.left, innerWidth, o.offsetWidth) + 'px');
  o.style.setProperty('--y', miejsce(r.bottom + 8 + wys + 12 <= innerHeight ? r.bottom + 8 : r.top - wys - 8, innerHeight, wys) + 'px');
}
function menuPodpowiedzi(nazwa, r) {
  okno(`<h2 tabindex="-1" autofocus>${esc(nazwa)}</h2><div class="opcje"><button class="pozycja" data-nie-podpowiadaj="${esc(nazwa)}">${znak('ukryj')}<span>Nie podpowiadaj</span></button></div><p class="szary">Wróci, gdy znowu to wpiszesz i kupisz.</p>`, '', 'przy-liscie');
  ustawPrzy(r);
}
// Menu przytrzymanego produktu albo dopisku. Przy każdej zmianie ilości podmieniają się tylko liczby, więc przyciski zostają pod palcem.
let pozycjaMenu = '';
const dopisekZMenu = d => ({ dopisek: d.id, ilosc: d.ilosc ?? 1, jednostka: d.jednostka ?? 'szt.' });
const produktZMenu = () => { const t = otwartaLista(), d = t?.dopisane.find(x => 'd-' + x.id === pozycjaMenu); if (d) return dopisekZMenu(d); const p = t && policzListe().find(x => 'k-' + x.id === pozycjaMenu); if (!p) $('okno').close(); return p; };
function menuPozycji(id) {
  const t = otwartaLista(), r = $(id)?.closest('.zakup').getBoundingClientRect(); if (!t || !r) return;
  const d = id[0] === 'd' && t.dopisane.find(x => 'd-' + x.id === id), p = !d && policzListe().find(x => 'k-' + x.id === id); if (!d && !p) return;
  pozycjaMenu = id;
  const q = d ? dopisekZMenu(d) : p, ile = d || (p.ilosc !== null && !t.zamrozone), opcja = (klucz, v, ikonka, nazwa, klasa = '') => `<button class="pozycja ${klasa}" data-${klucz}="${esc(v)}">${znak(ikonka)}<span>${nazwa}</span></button>`;
  okno(`<h2 tabindex="-1" autofocus>${esc((d || p).nazwa)}</h2>${ile ? `<p class="szary" id="m-opis"${d ? ' hidden' : ''}></p>
    <form id="m-formularz" class="ilosc" novalidate><button type="button" class="kw" id="m-mniej" data-ilosc="-1" aria-label="Mniej">−</button><label><input id="m-ilosc" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Ilość"><span>${esc(q.jednostka)}</span></label><button type="button" class="kw" id="m-wiecej" data-ilosc="1" aria-label="Więcej">+</button></form><p class="blad" id="m-blad" role="alert"></p>` : ''}
    <div class="opcje">${d ? opcja('nazwa-pozycji', d.id, 'zmien', 'Zmień nazwę') : ''}${(d ? d.odhaczona : L.czyKupione(t, p)) || L.wArchiwum(t, dzis()) ? '' : opcja('pilne', id, 'pilne', L.czyPilne(t, id) ? 'Już nie pilne' : 'Pilne!')}${opcja('usun-pozycje', id, 'kosz', 'Usuń z listy', 'blad')}${ile && p ? opcja('ilosc-przepisow', '', 'archiwum', '') : ''}</div>`, '', 'przy-liscie');
  if (ile) pokazIlosc(q);
  ustawPrzy(r, ile && p && p.zPrzepisow === undefined ? 50 : 0);
}
function pokazIlosc(p) {
  const z = L.zapisIlosci(p.zPrzepisow ?? p.ilosc, p.jednostka), druga = L.drugaMiara(p.ilosc, p), wroc = document.querySelector('[data-ilosc-przepisow]');
  $('m-opis').textContent = `Z przepisów: ${z}${druga ? ` · teraz ${druga}` : ''}`;
  $('m-ilosc').value = L.liczba(p.ilosc); $('m-ilosc').classList.toggle('zmieniona', p.zPrzepisow !== undefined);
  $('m-mniej').disabled = p.ilosc <= L.najmniej(p.jednostka); $('m-wiecej').disabled = p.ilosc >= L.MAX_ILOSC; $('m-blad').textContent = '';
  if (wroc) { wroc.hidden = p.zPrzepisow === undefined; wroc.querySelector('span').textContent = `Przywróć ${z}`; }
}
function zmienIlosc(p, ile) {
  const l = listaDoZmiany();
  if (p.dopisek) Object.assign(l.dopisane.find(d => d.id === p.dopisek), { ilosc: ile, jednostka: p.jednostka }); else L.ustawIlosc(l, p, ile);
  zmien();
  const q = produktZMenu(); if (q) pokazIlosc(q);
}
let wzorListy = ''; // lista z archiwum, z której powstaje nowa
let zmienianaLista = '', nowaDoZrobienia = null; // id listy w oknie (puste: nowa) i lista, która czeka na potwierdzenie powtórki
function oknoListy(l, id = '') {
  zmienianaLista = id; wzorListy = '';
  okno(`<h2${id ? ' tabindex="-1" autofocus' : ''}>${id ? 'Zmień listę' : 'Nowa lista'}</h2><form id="lista" novalidate>
    ${l.rodzaj === 'menu' ? polaDat(l.od, l.doDnia) : ''}
    <label class="pole"><span>Nazwa</span><input id="l-nazwa" maxlength="40" autocomplete="off" value="${esc(l.nazwa)}"></label><p class="blad" style="margin-top:8px" id="l-blad" role="alert"></p>${id ? '' : '<p class="szary" style="margin-top:12px">Listę ze składnikami dań utworzysz w zakładce Tydzień.</p>'}</form><div class="rzad"><button class="glowny" form="lista">${id ? 'Zapisz' : 'Utwórz listę'}</button><button data-zamknij>Anuluj</button></div>${id ? `<h3>Więcej</h3>${opcjeListy(l)}` : ''}`,
    '');
  podpowiedzNazwe();
}
const rodzajWOknie = () => S.listy.find(l => l.id === zmienianaLista)?.rodzaj ?? 'dodatkowa';
function podpowiedzNazwe() {
  const menu = rodzajWOknie() === 'menu', od = $('z-od')?.value, doDnia = $('z-do')?.value;
  $('l-nazwa').placeholder = !menu ? nazwaZGodzina() : od && doDnia && od <= doDnia ? L.opisDni(od, doDnia) : '';
}
function utworzListe(dane) { const l = nowaLista(dane); S.listy.push(l); pokazNowa(l.id); }
function zrobListe(dane) { // listę z menu potwierdza się w oknie; ostrzega, gdy któryś z tych dni jest już na innej liście
  const jest = dane.rodzaj === 'menu' ? L.listyNaDni(S, dane.od, dane.doDnia, dzis()) : [];
  if (dane.rodzaj !== 'menu') return utworzListe(dane);
  nowaDoZrobienia = dane;
  if (!jest.length) {
    const produkty = L.produktyListy(S, nowaLista(dane), dzis()), ile = produkty.length, wDomu = produkty.filter(p => p.wDomu).length; // te same liczby co potem na liście
    return okno(`<h2 tabindex="-1" autofocus>Utworzyć listę zakupów?</h2><p class="szary">Z menu na ${L.opisDni(dane.od, dane.doDnia)}. ${ile ? `Do kupienia: ${ile - wDomu}.${wDomu ? ` Do sprawdzenia w domu: ${wDomu}.` : ''}` : 'W te dni nie ma jeszcze dań, więc lista będzie pusta. Wypełni się, gdy je wybierzesz.'}</p>`, '<button class="glowny" data-mimo-to>Utwórz listę</button><button data-zamknij>Anuluj</button>');
  }
  okno(`<h2>Te dni są już na liście</h2><p>Druga lista na te same dni może sprawić, że kupicie coś dwa razy.</p><div class="rzad">${jest.map(l => `<button class="glowny" data-otworz-liste="${l.id}">Otwórz: ${esc(L.nazwaListy(l))}</button>`).join('')}</div>`, '<button data-mimo-to>Utwórz mimo to</button><button data-zamknij>Anuluj</button>');
}
// Gdy trwająca lista ma już taką nazwę, aplikacja pyta: kolejny numer czy inna nazwa. zrob dostaje wybraną nazwę; id: lista, której nazwę zmieniamy
let zajeta = null;
function zWolnaNazwa(nazwa, zrob, id = '') {
  const inne = czynneListy().filter(l => l.id !== id);
  if (!nazwa || !L.nazwaZajeta(inne, nazwa)) return zrob(nazwa);
  zajeta = { nazwa, zrob, id, numer: L.wolnaNazwa(inne, nazwa) };
  okno(`<h2 tabindex="-1" autofocus>Masz już listę „${esc(nazwa)}”</h2><p class="szary">Możesz dodać do nazwy numer albo wpisać inną.</p>`, `<button class="glowny" data-z-numerem>${id ? 'Zapisz' : 'Utwórz'} „${esc(zajeta.numer)}”</button><button data-inna-nazwa>Zmień nazwę</button><button data-zamknij>Anuluj</button>`);
}
// Lista dodatkowa bez własnej nazwy dostaje datę i godzinę
const nazwaZGodzina = () => `Lista zakupów ${data(dzis())}, ${new Date().toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' })}`; // osobno, bo iPhone dokłada między nimi „o”
function zapiszListe() {
  const rodzaj = rodzajWOknie(), nazwa = $('l-nazwa').value.trim() || (rodzaj === 'menu' ? '' : nazwaZGodzina()), l = S.listy.find(x => x.id === zmienianaLista);
  if (rodzaj === 'menu') {
    daty = { od: $('z-od').value, doDnia: $('z-do').value };
    const te = l && l.od === daty.od && l.doDnia === daty.doDnia, blad = L.sprawdzZakres(daty.od, daty.doDnia) || (!te && daty.doDnia < dzis() ? 'Te dni już minęły.' : '');
    $('z-blad').textContent = blad;
    if (blad) return;
  }
  const wzor = S.listy.find(x => x.id === wzorListy);
  if (wzorListy && !$('l-nazwa').value.trim()) { $('l-blad').textContent = 'Wpisz nazwę nowej listy.'; $('l-nazwa').focus(); return; }
  if (wzorListy && !wzor) return $('okno').close(); // ktoś ją właśnie usunął
  if (!l && zmienianaLista) return $('okno').close();
  const wpisana = $('l-nazwa').value.trim(), id = l?.id ?? '', dni = rodzaj === 'menu' ? { ...daty } : {};
  // nazwa z datą i godziną numeruje się sama, bo nikt jej nie wpisywał
  if (!wpisana || nazwa === l?.nazwa) return zapiszPodNazwa(wpisana || rodzaj === 'menu' ? nazwa : L.wolnaNazwa(czynneListy().filter(x => x !== l), nazwa), { rodzaj, id, dni, wzor: wzor?.id });
  zWolnaNazwa(nazwa, n => zapiszPodNazwa(n, { rodzaj, id, dni, wzor: wzor?.id }), id);
}
function zapiszPodNazwa(nazwa, { rodzaj, id, dni, wzor: idWzoru }) {
  const wzor = S.listy.find(x => x.id === idWzoru), l = S.listy.find(x => x.id === id);
  if ((idWzoru && !wzor) || (id && !l)) return $('okno').close(); // ktoś ją właśnie usunął
  if (wzor) return utworzListe({ rodzaj, nazwa, ...L.kopiaPozycji(S, wzor, dzis(), Date.now().toString(36)) });
  const dane = { rodzaj, nazwa, ...dni };
  if (!l) return zrobListe(dane);
  if (l.od !== dane.od || l.doDnia !== dane.doDnia) delete l.zamrozone; // inne dni, więc produkty liczymy od nowa
  Object.assign(l, dane, { zmiana: dzis() }); L.zamrozListy(S, dzis()); $('okno').close(); zmien();
}
function wyczyscPozycje() {
  const t = listaDoZmiany(); if (!t) return;
  t.kupione = {}; t.dopisane = []; delete t.pilne; if (t.dodane && !t.zamrozone) t.dodane = {}; if (t.poprawki) { const sa = new Set(policzListe().map(p => p.id)); t.poprawki = Object.fromEntries(Object.entries(t.poprawki).filter(([id]) => sa.has(id))); }
  if (t.rodzaj === 'menu') t.usuniete = [...new Set([...t.usuniete, ...policzListe().map(p => p.id)])]; // produkty z menu liczą się same, więc schodzą do „Usunięte z listy”
}
const AKCJE = {
  losujTydzien: {
    przycisk: 'Losuj', sprawdz() { const sa = zostaloDni().length > 0; if (!sa) dymek('Ten tydzień już minął.'); return sa; },
    pytanie: () => `Wylosować dania ${zostaloDni().length < 7 ? 'od dziś do niedzieli' : 'na cały tydzień'}? Dania z kłódką i puste dni zostaną bez zmian.`,
    zrob() { const dni = zostaloDni(); L.losujTydzien(L.widoczne(S), doZmiany(), Math.random, dni, L.wskazowki(S, widok.tydzien)); zmien(); },
    gotowe: () => zostaloDni().length < 7 ? 'Wylosowane od dziś do niedzieli.' : 'Dania wylosowane.',
  },
  losuj: { przycisk: 'Losuj', gotowe: () => 'Danie wylosowane.', pytanie: v => `Wylosować danie: ${D.opisPosilku(widok.tydzien, v[0], v[1])}?`, zrob(v) { L.losujPosilek(L.widoczne(S), doZmiany(), +v[0], v[1], Math.random, L.wskazowki(S, widok.tydzien)); zmien(); } },
  losujDni: { przycisk: 'Losuj', gotowe: () => 'Dania wylosowane.', sprawdz: czytajDaty, pytanie: () => `Wylosować dania na dni ${data(odDzis(daty.od))} – ${data(daty.doDnia)}? Dania z kłódką i puste dni zostaną bez zmian.`, zrob() { L.losujZakres(S, odDzis(daty.od), daty.doDnia); widok.tydzien = L.poniedzialek(odDzis(daty.od)); $('okno').close(); zmien(); naGore(); } },
  wyczyscListe: { przycisk: 'Wyczyść listę', gotowe: () => 'Lista wyczyszczona.', pytanie: () => `Usunąć wszystko z tej listy?${konto ? ' Zniknie na obu telefonach.' : ''}${otwartaLista()?.rodzaj === 'menu' ? ' Produkty z menu można potem przywrócić.' : ''}`, zrob() { wyczyscPozycje(); zmien(); } },
  // wolna pozycja: losowanie może ją wypełnić
  oproznij: { przycisk: 'Usuń danie', gotowe: () => 'Danie usunięte.', pytanie: v => `Usunąć danie: ${D.opisPosilku(widok.tydzien, v[0], v[1])}?`, zrob(v) { doZmiany().dni[v[0]][v[1]] = null; $('okno').close(); zmien('w' + v); } },
  wyczyscTydzien: { przycisk: 'Skasuj dania', gotowe: () => 'Dania skasowane.', pytanie: () => `Skasować wszystkie dania z tygodnia ${D.opisTygodnia(widok.tydzien)}, także te z kłódką?${konto ? ' Znikną na obu telefonach.' : ''}`, zrob() { L.wyczyscTydzien(doZmiany()); zmien(); naGore(); } },
};
function uruchom(k, v, pytaj) {
  const a = AKCJE[k];
  if (a.sprawdz && !a.sprawdz()) return;
  const zrob = () => { const przed = nazwyDan(); zCofaniem(a.gotowe(), () => a.zrob(v)); if (a.przycisk === 'Losuj') pokazLosowanie(przed); zagraj(a.przycisk !== 'Losuj' ? 'kosz' : k === 'losuj' ? 'losujDanie' : 'losuj'); };
  if (pytaj) potwierdz(a.pytanie(v), a.przycisk, zrob); else zrob();
}
function zmienTydzien(v, dx) { const pokaz = A.przesunTydzien($('srodek'), dx); widok.tydzien = L.przesun(widok.tydzien, v); zmien(); pokaz(v > 0); }
// Przesunięcie palcem w bok w Tygodniu zmienia tydzień. Przy samej krawędzi ekranu działa gest telefonu „wstecz”, a po powiększeniu ekranu palec go przesuwa.
let gest = null;
const powiekszony = () => (window.visualViewport?.scale || 1) > 1.05;
window.visualViewport?.addEventListener('resize', () => document.documentElement.toggleAttribute('data-powiekszony', powiekszony()));
function koniecGestu(zmiana) {
  const g = gest; gest = null;
  if (!g?.bok) return;
  if (zmiana) { zmienTydzien(g.dx < 0 ? 7 : -7, g.dx); return; }
  A.puscTydzien($('srodek'));
}
$('srodek').addEventListener('pointerdown', e => {
  if (gest) { koniecGestu(false); return; } // drugi palec
  if (szkic || widok.zakladka !== 'tydzien' || e.pointerType === 'mouse' || !e.isPrimary || powiekszony() || e.clientX < 24 || e.clientX > innerWidth - 24) return;
  gest = { palec: e.pointerId, x: e.clientX, y: e.clientY, czas: e.timeStamp, dx: 0, bok: false };
});
document.addEventListener('pointermove', e => {
  if (!gest || e.pointerId !== gest.palec) return;
  const dx = e.clientX - gest.x, dy = e.clientY - gest.y;
  if (!gest.bok) {
    if (Math.hypot(dx, dy) < 10) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.3) { gest = null; return; }
    gest.bok = true;
  }
  gest.dx = dx; A.ciagnijTydzien($('srodek'), dx);
});
document.addEventListener('pointerup', e => {
  if (!gest || e.pointerId !== gest.palec) return;
  const ile = Math.abs(gest.dx), szybko = ile / Math.max(1, e.timeStamp - gest.czas) > .4;
  koniecGestu(widok.zakladka === 'tydzien' && (ile > Math.min(110, innerWidth * .28) || szybko && ile > 30));
});
document.addEventListener('pointercancel', e => { if (gest && e.pointerId === gest.palec) koniecGestu(false); });
const przyciskiDan = () => [...document.querySelectorAll('#srodek [data-wybierz]')], nazwyDan = () => new Map(przyciskiDan().map(b => [b.id, b.firstChild.textContent]));
function pokazLosowanie(przed) {
  A.automat(przyciskiDan().filter(b => b.firstChild.textContent !== przed.get(b.id)), L.widoczne(S).filter(p => !p.posilki.includes('i')).map(p => p.nazwa));
  A.dodatki.poLosowaniu(kolor);
}
const przelot = () => A.dodatki.przelot(kolor);
setTimeout(przelot, 2500); setInterval(przelot, 45e3);
for (const k in AKCJE) KLIK[k] = (v, e) => {
  const tryb = tryby[AKCJE[k].przycisk === 'Losuj' ? 'losowanie' : 'czyszczenie'];
  // palcem działa tylko przytrzymanie; klawiatura i czytnik ekranu pytają
  if (tryb === 'przytrzymaj' && e.detail) dymek('Przytrzymaj przycisk przez 1 sekundę.'); else uruchom(k, v, tryb !== 'od_razu');
};
let chowanie;
// Cofanie: przez kilka sekund, tylko tych tygodni i list, które zmieniło to działanie. Każda następna zmiana kasuje tę możliwość.
let cofniecie = null;
const CZAS_COFANIA = 7000;
function zCofaniem(tekst, zrob) {
  const przed = structuredClone({ tygodnie: S.tygodnie, listy: S.listy });
  zrob();
  const tygodnie = [...new Set([...Object.keys(przed.tygodnie), ...Object.keys(S.tygodnie)])].filter(k => !D.rowne(przed.tygodnie[k], S.tygodnie[k]));
  const z = l => JSON.stringify(l ?? null), listy = [...new Set([...przed.listy, ...S.listy].map(l => l.id))].filter(id => z(przed.listy.find(l => l.id === id)) !== z(S.listy.find(l => l.id === id)));
  if (!tygodnie.length && !listy.length) return dymek(tekst);
  clearTimeout(chowanie);
  cofniecie = { przed, tygodnie, listy, swieze: true }; queueMicrotask(() => { if (cofniecie) cofniecie.swieze = false; });
  $('dymek').innerHTML = `<span>${esc(tekst)}</span><button data-cofnij>Cofnij</button>`;
  chowanie = setTimeout(() => dymek(''), CZAS_COFANIA);
}
function dymek(tekst) { cofniecie = null; clearTimeout(chowanie); $('dymek').textContent = tekst; chowanie = setTimeout(() => { $('dymek').textContent = ''; }, 2500); }

document.addEventListener('click', e => {
  if (!e.target.closest('#aktualizacja')) { stukniecia = 0; return; }
  if (++stukniecia < N.ile) return;
  stukniecia = 0; poziom = (poziom + 1) % (K.POZIOMY + 1);
  try { localStorage.setItem(KLUCZ_POZIOMU, poziom); } catch { }
  if (poziom) rozwiniete.add('kolory');
  rysuj(); dymek(N.poziom(poziom));
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) for (const k in b.dataset) if (Object.hasOwn(KLIK, k)) return KLIK[k](b.dataset[k], e);
});
let ucisz = null; // kończy dźwięk trzymanego przycisku
function pusc() {
  ucisz?.(); ucisz = null;
  clearTimeout(trzymanie); trzymanie = null; start = null;
  document.querySelector('.trzymany')?.classList.remove('trzymany');
  if (odlozone) { odlozone = false; rysuj(); }
}
const doTrzymania = e => { const b = e.target.closest('[data-tryb]'); return b && tryby[b.dataset.tryb] === 'przytrzymaj' ? b : null; };
// Przytrzymanie listy albo produktu na liście otwiera menu. Puszczenie palca nie może potem otworzyć listy ani odhaczyć produktu.
const CZAS_MENU = 500, trzymanaLista = e => !widok.przesuwana && e.target.closest('#srodek :is([data-otworz-liste],[data-menu-pozycji],[data-podpowiedz])');
let pominKlik = false, start = null;
function otworzMenu(el) {
  const pozycja = el.querySelector('input')?.id; pusc(); pominKlik = true;
  if ('podpowiedz' in el.dataset) menuPodpowiedzi(el.dataset.podpowiedz, el.getBoundingClientRect()); else if (pozycja) menuPozycji(pozycja); else menuListy(el.dataset.otworzListe);
}
document.addEventListener('click', e => { if (pominKlik && e.detail) { e.preventDefault(); e.stopPropagation(); } pominKlik = false; }, true);
document.addEventListener('pointerdown', e => {
  pominKlik = false;
  const l = trzymanaLista(e);
  if (!l || trzymanie || !e.isPrimary || e.button) return;
  l.classList.add('trzymany'); start = [e.clientX, e.clientY];
  trzymanie = setTimeout(() => otworzMenu(l), CZAS_MENU);
});
// Przesuwanie kafelka: idzie za palcem, a pozostałe robią mu miejsce
const idKafelkow = () => [...document.querySelectorAll('.notatniki .notes')].map(b => b.dataset.otworzListe);
function zapiszKolejnosc(ids) { L.ustawKolejnosc(S, ids); zapisz(false); rysuj(); }
function polozKafelek() {
  const { el, x, y, dx, dy } = ciagniety;
  el.style.translate = ''; const r = el.getBoundingClientRect();
  el.style.translate = `${x - dx - r.left}px ${y - dy - r.top}px`;
}
function zrobMiejsce() {
  const { el, x, y } = ciagniety, pod = document.elementFromPoint(x, y)?.closest('.notatniki .notes'), teraz = performance.now();
  if (!pod || pod === el || teraz - ciagniety.zmiana < 160) return; // krótka przerwa, żeby kafelki nie migotały
  ciagniety.zmiana = teraz;
  const inne = [...el.parentElement.children].filter(k => k !== el), przed = inne.map(k => k.getBoundingClientRect());
  if (el.compareDocumentPosition(pod) & Node.DOCUMENT_POSITION_FOLLOWING) pod.after(el); else pod.before(el);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) inne.forEach((k, i) => { const r = k.getBoundingClientRect(), a = przed[i].left - r.left, b = przed[i].top - r.top; if (a || b) k.animate([{ translate: `${a}px ${b}px` }, { translate: '0 0' }], { duration: 150, easing: 'ease-out' }); });
}
function przewijaj() { // przy górnej i dolnej krawędzi ekran sam się przewija
  if (!ciagniety) return;
  const { y } = ciagniety, gora = document.querySelector('header').getBoundingClientRect().bottom + 50, dol = $('zakladki').getBoundingClientRect().top - 50;
  if (y < gora || y > dol) { scrollBy(0, y < gora ? -7 : 7); polozKafelek(); zrobMiejsce(); polozKafelek(); }
  requestAnimationFrame(przewijaj);
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.notes.przesuwana');
  if (!el || ciagniety || !e.isPrimary || e.button) return;
  const r = el.getBoundingClientRect();
  ciagniety = { el, palec: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, zmiana: 0 };
  el.parentElement.setPointerCapture(e.pointerId); el.classList.add('ciagniety'); requestAnimationFrame(przewijaj);
});
document.addEventListener('pointermove', e => {
  if (!ciagniety || e.pointerId !== ciagniety.palec) return;
  ciagniety.x = e.clientX; ciagniety.y = e.clientY; polozKafelek(); zrobMiejsce(); polozKafelek();
});
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => {
  if (!ciagniety || e.pointerId !== ciagniety.palec) return;
  ciagniety = null; odlozone = false; zapiszKolejnosc(idKafelkow());
});
document.addEventListener('pointermove', e => { if (start && e.isPrimary && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) pusc(); });
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#ustawienia') || trzymanie || !e.isPrimary || e.button) return;
  start = [e.clientX, e.clientY];
  trzymanie = setTimeout(() => {
    pusc(); pominKlik = true; wariant = !wariant;
    try { localStorage.setItem(KLUCZ_WARIANTU, wariant ? 'tak' : 'nie'); } catch { }
    rysuj(); dymek(N.zamiana(wariant, kolor));
  }, N.czas);
});
document.addEventListener('pointerdown', e => {
  const b = doTrzymania(e);
  if (!b || trzymanie || !e.isPrimary || e.button) return;
  const k = Object.keys(AKCJE).find(k => k in b.dataset), v = b.dataset[k];
  b.classList.add('trzymany');
  if (dzwieki === 'wszystkie') ucisz = G.rosnij(CZAS_TRZYMANIA);
  trzymanie = setTimeout(() => { pusc(); uruchom(k, v, false); }, CZAS_TRZYMANIA);
});
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, pusc);
document.addEventListener('visibilitychange', () => { pusc(); nadaj(); if (document.hidden) G.uspij(); });
for (const n of ['pointerup', 'click']) document.addEventListener(n, () => { if (dzwieki !== 'nie') G.obudz(); }, true);
document.addEventListener('contextmenu', e => { // prawy przycisk myszy, klawiatura, a na Androidzie długie dotknięcie
  const l = trzymanaLista(e);
  if (l || doTrzymania(e) || e.target.closest('#ustawienia') || $('okno').matches('.przy-liscie[open]')) e.preventDefault();
  if (l && !$('okno').open) otworzMenu(l);
});
$('okno').addEventListener('close', () => nadaj());
// dotknięcie podpowiedzi nie zabiera kursora z pola, więc klawiatura zostaje
document.addEventListener('mousedown', e => { if (e.target.closest('#podpowiedzi')) e.preventDefault(); });
// Dotknięcie obok okna działa jak „Anuluj”. Liczy się też miejsce naciśnięcia, żeby zaznaczanie tekstu nie zamykało okna.
let nacisnietoObok = false;
const obok = e => { const r = $('okno').getBoundingClientRect(); return e.target === $('okno') && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
$('okno').addEventListener('pointerdown', e => { nacisnietoObok = obok(e); });
$('okno').addEventListener('click', e => { if (nacisnietoObok && obok(e)) $('okno').close(); });
let dawneImie = '';
document.addEventListener('focusin', e => { if (e.target.id === 'imie') dawneImie = mojeImie(); });
document.addEventListener('input', e => {
  const t = e.target;
  if ('szukaj' in t.dataset) { if (t.id === 'szukaj') widok.fraza = t.value; return szukaj(t); }
  if (t.id === 'dopisek') return pokazPodpowiedzi();
  if (t.id === 'szukaj-skladnik') return znajdzSkladnik(t.value);
  if (t.id === 'imie') { telefon.nazwa = t.value.trim(); return zapiszTelefon(); }
  if (!szkic || $('okno').open) return;
  if (t.id === 'e-nazwa') szkic.nazwa = t.value;
  else if (t.id === 'e-kcal') { szkic.kcal = t.value; szkic.kcalSzacunek = false; delete szkic.makro; delete szkic.wartosci; }
  else if (t.id === 'e-opis') szkic.opis = t.value;
  else if (t.id === 'e-zrodlo') szkic.zrodlo = { nazwa: t.value, wlasne: true };
  else if (t.dataset.si) { szkic.skladniki[t.dataset.si].ilosc = t.value; skladnikiZmienione(); }
  else return;
  if (t.dataset.si || t.id === 'e-kcal') $('policzone').innerHTML = policzone();
  zapisz();
});
const zostaloNaLiscie = () => L.postep(S, otwartaLista(), dzis()).zostalo;
function poOdhaczeniu(pole, tak, przed) { // dźwięk i animacja; pole po narysowaniu ekranu jest już nowe
  const koniec = tak && przed && !zostaloNaLiscie();
  zagraj(!tak ? 'cofnij' : koniec ? 'komplet' : 'odhacz', true);
  if (tak) A.przekresl($(pole.id)?.closest('label').querySelector('span'));
  if (koniec) A.komplet();
}
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.kupione) {
    const w = listaDoZmiany(), przed = zostaloNaLiscie();
    const p = policzListe().find(p => p.id === d.kupione);
    if (t.checked) w.kupione[d.kupione] = p.ilosc ?? 0; else delete w.kupione[d.kupione];
    L.policzSlowo(S, p.nazwa, t.checked, dzis());
    zmien(); poOdhaczeniu(t, t.checked, przed);
  } else if (d.dopisane) { const przed = zostaloNaLiscie(); const x = listaDoZmiany().dopisane.find(x => x.id === d.dopisane); x.odhaczona = t.checked; L.policzSlowo(S, x.nazwa, t.checked, dzis(), parseInt(x.id, 36)); zmien(); poOdhaczeniu(t, t.checked, przed); }
  else if (t.id === 'm-ilosc') {
    const p = produktZMenu(), v = L.czytajIlosc(t.value); if (!p) return;
    if (!v || v > L.MAX_ILOSC) { t.value = L.liczba(p.ilosc); $('m-blad').textContent = v > L.MAX_ILOSC ? `Największa ilość to ${L.MAX_ILOSC}.` : 'Wpisz liczbę większą od zera.'; } else zmienIlosc(p, Math.max(.001, v));
  }
  else if (t.name === 'posilek') { szkic.posilki = [...document.querySelectorAll('[name=posilek]:checked')].map(x => x.value); zapisz(); }
  else if (d.blokada) { const x = doZmiany().dni[d.blokada[0]][d.blokada[1]]; if (x?.przepis) { x.reczny = t.checked; zmien(); } } // okno zostaje otwarte
  else if (d.typ) { const x = doZmiany().dni[d.typ]; x.pusty = t.value === 'Pusty'; if (!x.pusty) x.praca = t.value === 'Praca'; zmien(); }
  else if (Object.hasOwn(tryby, t.name)) { tryby[t.name] = t.value; try { localStorage.setItem(KLUCZE_TRYBU[t.name], t.value); } catch { } }
  else if (t.name === 'wielkosc') { wielkosc = t.value; try { localStorage.setItem(KLUCZ_TEKSTU, wielkosc); } catch { } ustawTekst(); rysuj(t.id); }
  else if (t.name === 'dzwieki') { // od razu próbka
    dzwieki = t.value; try { localStorage.setItem(KLUCZ_DZWIEKOW, dzwieki); } catch { }
    rysuj(t.id); zagraj(dzwieki === 'zakupy' ? 'odhacz' : 'komplet', true);
  }
  else if (t.id === 'imie') { // nowe imię także na moich listach
    const nowe = mojeImie(); let sa = false;
    for (const l of S.listy) if (dawneImie && l.autor === dawneImie && nowe !== dawneImie) { l.autor = nowe; sa = true; }
    dawneImie = nowe; if (sa) zapisz(false); nadaj(true);
  }
  else if (t.id === 'animacje') { animacje = t.checked; try { localStorage.setItem(KLUCZ_ANIMACJI, animacje ? 'tak' : 'nie'); } catch { } ustawRuch(); if (!animacje) A.posprzataj(); rysuj('animacje'); }
  else if (t.id === 'ikonki') { ikonki = t.checked; try { localStorage.setItem(KLUCZ_IKONEK, ikonki ? 'tak' : 'nie'); } catch { } }
  else if (t.id === 'zdjecie') { zdjecie = t.checked; try { localStorage.setItem(KLUCZ_ZDJECIA, zdjecie ? 'tak' : 'nie'); } catch { } pokazZdjecie(); rysuj('zdjecie'); }
  else if (t.id === 'wysylanie') { wysylanie = t.checked; try { localStorage.setItem(KLUCZ_WYSYLANIA, wysylanie ? 'tak' : 'nie'); } catch { } }
  else if (t.id === 'dodawanie') { dodawanie = t.checked; try { localStorage.setItem(KLUCZ_DODAWANIA, dodawanie ? 'tak' : 'nie'); } catch { } }
  else if (t.name === 'poziom') { szkic.poziom = +t.value; zapisz(); }
  else if (d.sj) { szkic.skladniki[d.sj].jm = t.value; skladnikiZmienione(); zmien(); }
  else if (t.id === 'p-jednostka') polaProduktu();
  else if (['z-od', 'z-do'].includes(t.id) && $('l-nazwa')) podpowiedzNazwe();
  else if (t.name === 'fpoziom') { widok.poziomy = t.value ? przelacz(widok.poziomy, t.value) : []; rysuj(); }
  else if (t.id === 'bialko') { widok.bialko = t.checked; rysuj(); }
  else if (t.name === 'zrodlo') { widok.zrodla = t.value ? przelacz(widok.zrodla, t.value) : []; rysuj(); }
  else if (t.id === 'plik' && t.files[0]) { wczytajKopie(t.files[0]); t.value = ''; }
});
async function zaloguj() {
  $('g-zaloguj').disabled = true; $('g-blad').textContent = '';
  try { await chmura.zaloguj($('g-email').value.trim(), $('g-haslo').value); $('okno').close(); }
  catch (e) { const { opisBledu } = await import('./chmura.js'); if ($('g-blad')) { $('g-blad').textContent = opisBledu(e); $('g-zaloguj').disabled = false; } }
}
// Enter w szukaniu składnika: jedyny wynik od razu trafia do przepisu, przy kilku tylko chowa się klawiatura.
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.target.id !== 'szukaj-skladnik') return;
  e.preventDefault();
  const w = document.querySelectorAll('[data-wez-produkt]');
  if (w.length === 1) w[0].click(); else e.target.blur();
});
// Klawiatura iPhone'a zasłania dół ekranu, a nie zmienia dvh, więc okna muszą znać widoczną część. Przy powiększeniu palcami nic nie ruszamy.
function zmierz() {
  const v = visualViewport, st = document.documentElement.style;
  if (Math.abs(v.scale - 1) > .01) return;
  st.setProperty('--widac', v.height + 'px');
  st.setProperty('--klawiatura', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px');
}
if (window.visualViewport) { zmierz(); for (const n of ['resize', 'scroll']) visualViewport.addEventListener(n, zmierz); }
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'logowanie') return zaloguj();
  if (e.target.id === 'dopisz') {
    dopisz();
  } else if (e.target.id === 'formularz') {
    const { bledy, przepis } = L.sprawdzPrzepis(szkic, S);
    if (bledy.length) { $('bledy').textContent = bledy.join(' '); $('bledy').scrollIntoView({ block: 'center' }); return; }
    const i = S.przepisy.findIndex(p => p.id === przepis.id);
    if (i < 0) S.przepisy.push({ ...przepis, id: noweId(przepis.nazwa) }); else S.przepisy[i] = przepis;
    szkic = null; widok.zakladka = 'przepisy'; zmien(); naGore();
  } else if (e.target.id === 'daty') {
    if (czytajDaty()) zrobListe({ rodzaj: 'menu', od: odDzis(daty.od), doDnia: daty.doDnia });
  } else if (e.target.id === 'm-formularz') {
    $('m-ilosc').blur(); // zapis robi „change”
  } else if (e.target.id === 'nazwa-pozycji') {
    const { nazwa, ...ile } = L.rozbijDopisek($('n-nazwa').value), d = otwartaLista()?.dopisane.find(x => x.id === e.target.dataset.id);
    if (!nazwa) return $('n-nazwa').focus();
    $('okno').close(); if (d && (d.nazwa !== nazwa || ile.ilosc)) { listaDoZmiany(); Object.assign(d, { nazwa }, ile); zmien(); }
  } else if (e.target.id === 'wlasna-wlepka') {
    KLIK.przyklej(`${e.target.dataset.id} ${$('w-napis').value}`);
  } else if (e.target.id === 'inna-nazwa') {
    const nazwa = $('i-nazwa').value.trim(), z = zajeta;
    if (!nazwa) return $('i-nazwa').focus();
    if (z) zWolnaNazwa(nazwa, z.zrob, z.id); else $('okno').close();
  } else if (e.target.id === 'lista') {
    zapiszListe();
  } else if (e.target.id === 'osoba') {
    const { blad, osoba: nowa } = L.sprawdzOsobe($('o-nazwa').value, $('o-kcal').value);
    if (blad) { $('o-blad').textContent = blad; return; }
    const i = S.osoby.findIndex(o => o.id === osoba);
    if (i < 0) S.osoby.push({ id: Date.now().toString(36), ...nowa }); else S.osoby[i] = { id: osoba, ...nowa };
    $('okno').close(); zmien();
  } else if (e.target.id === 'produkt') {
    const nazwa = $('p-nazwa').value.trim(), { id, skladnik } = edytowany;
    const taki = Object.entries(S.produkty).some(([k, p]) => k !== id && p.nazwa.toLowerCase() === nazwa.toLowerCase());
    if (!nazwa || taki) { $('p-blad').textContent = taki ? 'Taki produkt już jest na liście.' : 'Wpisz nazwę produktu.'; $('p-nazwa').focus(); return; }
    const jednostka = $('p-jednostka').value, { blad, ...liczby } = L.czytajProdukt({ jednostka, waga: $('p-waga').value, sztuka: $('p-sztuka').value, kcal: $('p-kcal').value, na: $('p-kcal-na').value });
    if (blad) { $('p-blad').textContent = blad; return; }
    const nowe = id || noweId(nazwa), stary = S.produkty[nowe];
    S.produkty[nowe] = { nazwa, jednostka, ...liczby, dzial: $('p-dzial').value, wDomu: $('p-dom').checked, ...(stary?.alergeny && stary.nazwa === nazwa ? { alergeny: stary.alergeny } : {}) };
    if (skladnik !== null) wstawSkladnik(skladnik, nowe);
    else { if (szkic?.skladniki.some(s => s.produkt === nowe)) skladnikiZmienione(); zmien(); edytowany.powrot(); }
  }
});

// ---- Start ----
wczytaj();
// Przy wspólnej bazie czekamy na dane z serwera, a bez zasięgu robimy to od razu, żeby lista była pod ręką
if (!baza || !navigator.onLine) { if (uporzadkujListy()) zapisz(false); }
else setTimeout(() => { if (!polaczona) dolaczListy(); }, 8000);
try {
  tekstPliku = await (await fetch('dane/przepisy.json')).text();
  plik = L.sprawdzBaze(JSON.parse(tekstPliku));
  if (!baza) dolaczPlik(); // przy wspólnej bazie dopiero po danych z serwera
}
catch (e) { console.error(e); if (!S.przepisy.length) widok.komunikat = 'Nie udało się wczytać przepisów z pliku.'; }
rysuj();
polaczChmure();
navigator.storage?.persist?.().catch(() => { });
if (!probna && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  let dziala = !!sw.controller, sprawdzono = Date.now(); // dziala: ekran otwarty z pamięci telefonu, więc zmiana oznacza nową wersję
  sw.addEventListener('controllerchange', () => { if (dziala) $('nowa').hidden = false; dziala = true; });
  // aplikacja na ekranie początkowym potrafi leżeć w tle całymi dniami, więc pytamy o nową wersję także po powrocie
  sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - sprawdzono < 6e5) return;
    sprawdzono = Date.now(); r.update().catch(() => { });
  })).catch(console.error);
}
