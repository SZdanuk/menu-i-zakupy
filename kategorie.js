// Kategorie list zakupów: żółta wlepka na notatniku. Rozpoznawanie po nazwie rzeczy, najpierw reguły, potem słowa z listy w slowa.js.
import { bezOgonkow, kluczSlowa, naLiscie, produktyListy } from './logika.js';
import { SLOWA_KATEGORII } from './slowa.js';

export const KATEGORIE = {
  spozywcze: ['spożywcze', '🛒'], drogeria: ['drogeria', '🧴'], chemia: ['chemia', '🧽'], apteka: ['apteka', '💊'], budowlane: ['budowlane', '🔨'],
  sportowe: ['sportowe', '⚽'], zwierzeta: ['dla zwierząt', '🐾'], dziecko: ['dla dziecka', '🍼'], ogrod: ['ogród', '🌱'],
};
const NAJMNIEJ = 3, WIEKSZOSC = .8;
// Początki słów, kolejność ma znaczenie: „Krem na odparzenia” to rzecz dla dziecka, a „Farba do włosów” to drogeria
const REGULY = [
  ['dziecko', 'pieluch|pampers|niemowl|smoczek|smoczk|sliniak|odparz|modyfikowan|gryzak|grzechot|dla dzieci|dla dziecka|butelka dla'],
  ['zwierzeta', 'dla psa|dla kota|dla ps|dla kot|karma|zwirek|kuwet|smycz|obroza|dla chomik|dla krolik|dla rybek|dla ptak|akwari'],
  ['spozywcze', 'lopatka|deska ser|trawa cytr|korzen|pasta jaj|pasta pomid|guma do zu|krem czek|mlotki|paluszki|lisc laur|liscie laur|ziola|nasiona chia|pestki|miesk'],
  ['drogeria', 'do wlosow|do zebow|do ciala|do twarzy|do rak|do golenia|do kapieli|do soczew|plukania ust|szampon|mydl|dezodor|perfum|tusz do rzes|podklad do|lakier do paz|zmywacz|papier toal|recznik papier|reczniki papier|chusteczk|prezerwat|podpask|tampon'],
  ['chemia', 'do prania|do plukania|do zmywarki|do naczyn|do podlog|do szyb|do okien|do wc|do toalet|do czyszcz|do mycia|do mebli|do udraz|na smieci|odkurzacz|odplam|odkamien|wybielacz|zmywak|domestos|ariel|vanish|persil|lenor|cif |calgon|ludwik'],
  ['apteka', 'tabletk|lek |leki |leku |syrop na|krople do|masc |bandaz|plaster|plastry|witamin|ibuprom|apap|paracetam|ibuprofen|aspiryn|termometr|strzykawk|opatrun|gaza |na gardlo|na kaszel|na katar|przeciwbol|elektrolit|probioty|magnez|suplement'],
  ['ogrod', 'nawoz|doniczk|ziemia|sadzonk|nasion|konewk|sekator|grabie|lopata|kosiark|trawnik|trawa|kora |agrowlokn|cebulki kwiat|waz ogrod|rekawice ogrod|iglak|krzew|torf|oprysk'],
  ['sportowe', 'pilka do|pilka noz|pilka siat|pilka kosz|hantl|mata do cw|mata do jogi|rakiet|lotki|skakank|narty|rower|detka|kask|dres |legginsy sport|buty do bieg|buty sport|bidon|karimat|spiwor|namiot|bialko serwat|kreatyn|okulary do plyw|czepek|stroj kapiel|rolk|lyzwy|getry|ochraniacz|guma do cwicz|gumy do cwicz|kijki'],
  ['budowlane', 'farba|farby|pedzel|pedzl|walek mal|wkret|gwozdz|gwozdzie|srub|kolk|mlotek|wiertl|wiertark|cement|gips|zapraw|klej do plyt|klej do gresu|plytk|fuga|fugi|silikon|pianka mont|deska|deski|papier scier|tynk |grunt |gladz|szpachl|tasma malar|tasma izol|folia malar|rura |uszczelk|kabel|kable|gniazdk|wlacznik|panele|listw|styropian|kran |bateria umywal|bateria kuch|zawias|klodk|zamek do|uchwyt|nakretk|podkladk|lakier do drew|impregnat|cegl|pustak|kleszcze|kombinerk|srubokret|poziomic'],
].map(([k, w]) => [k, new RegExp(` (?:${w})`)]);
const nazwa = t => ' ' + bezOgonkow(t).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const DOKLADNIE = new Map(), PIERWSZE = new Map();
for (const [k, slowa] of Object.entries(SLOWA_KATEGORII)) for (const s of slowa) {
  DOKLADNIE.set(kluczSlowa(s), k);
  const p = nazwa(s).split(' ')[1]; if (p.length > 2) { const ile = PIERWSZE.get(p) ?? {}; ile[k] = (ile[k] ?? 0) + 1; PIERWSZE.set(p, ile); }
}
const RDZEN = 5, RDZENIE = new Map(); // „pomidorki”, „ziemniaków”: wystarczy ten sam początek
for (const [p, ile] of PIERWSZE) if (p.length >= RDZEN) { const r = RDZENIE.get(p.slice(0, RDZEN)) ?? {}; for (const k in ile) r[k] = (r[k] ?? 0) + ile[k]; RDZENIE.set(p.slice(0, RDZEN), r); }
// To samo pierwsze słowo w kilku kategoriach („Mleko”, „Krem”): liczy się najczęstsza
for (const mapa of [PIERWSZE, RDZENIE]) for (const [p, ile] of mapa) mapa.set(p, Object.keys(ile).reduce((a, b) => ile[b] > ile[a] ? b : a));
// Produkty z przepisów to jedzenie. Słownik powstaje od nowa, gdy zmieni się ich liczba.
let zPrzepisow = { ile: -1 };
function jedzenie(stan) {
  const p = Object.values(stan?.produkty ?? {});
  if (zPrzepisow.ile !== p.length) zPrzepisow = { ile: p.length, cale: new Set(p.map(x => kluczSlowa(x.nazwa))), pierwsze: new Set(p.map(x => nazwa(x.nazwa).split(' ')[1].slice(0, RDZEN)).filter(x => x.length > 2)) };
  return zPrzepisow;
}
// '' = nie wiadomo
export function kategoriaRzeczy(tekst, stan) {
  const klucz = kluczSlowa(tekst), d = DOKLADNIE.get(klucz), j = jedzenie(stan); if (d !== undefined) return d;
  if (j.cale.has(klucz)) return 'spozywcze';
  const t = nazwa(tekst), r = REGULY.find(([, w]) => w.test(t)); if (r) return r[0];
  for (const s of t.trim().split(' ')) { const k = PIERWSZE.get(s) || RDZENIE.get(s.slice(0, RDZEN)); if (k) return k; }
  return t.trim().split(' ').some(s => j.pierwsze.has(s.slice(0, RDZEN))) ? 'spozywcze' : '';
}
// Kategoria, do której należy co najmniej 80% rzeczy na liście, a gdy takiej nie ma, lista jest bez wlepki (kupione też się liczą). wlepka na liście: wybór ręczny, 'brak' = bez wlepki
export function kategoriaListy(stan, l, dzis, sama = false) {
  if (!sama && l.wlepka === 'brak') return '';
  if (!sama && Object.hasOwn(KATEGORIE, l.wlepka ?? '')) return l.wlepka;
  const ile = {}, produkty = naLiscie(l, produktyListy(stan, l, dzis)).filter(p => !p.wDomu).length, razem = produkty + l.dopisane.length;
  if (razem < NAJMNIEJ) return '';
  if (produkty) ile.spozywcze = produkty; // produkty z przepisów to zawsze jedzenie
  for (const d of l.dopisane) { const k = kategoriaRzeczy(d.nazwa, stan); if (k) ile[k] = (ile[k] ?? 0) + 1; }
  const dosc = n => n >= razem * WIEKSZOSC - 1e-9, { drogeria = 0, chemia = 0 } = ile;
  // szampon i proszek kupuje się zwykle razem, więc taka mieszana lista dostaje tę z dwóch wlepek, do której pasuje więcej rzeczy
  return Object.keys(ile).find(k => dosc(ile[k])) ?? (dosc(drogeria + chemia) ? chemia > drogeria ? 'chemia' : 'drogeria' : '');
}
