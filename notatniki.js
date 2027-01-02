import { mieszaj } from './kolory.js';
// Rysunki kafelków z listami zakupów: kółka notatnika, ołówek, ptaszek i gwiazdka. Kolory i układ są w styl.css (.notes).
const kolko = n => `<svg class="kolko k${n}" width="20" height="26" viewBox="0 0 20 26" fill="none" aria-hidden="true"><circle cx="10" cy="19" r="3" fill="#2b1a14"/><path d="M10 19C3 17 2 3 10 3s7 9 3 13" stroke="#8b93a0" stroke-width="3" stroke-linecap="round"/><path d="M10 19C3 17 2 3 10 3" stroke="#dfe3e8" stroke-linecap="round"/></svg>`;
const OLOWEK = '<svg class="olowek" width="66" height="66" viewBox="0 0 66 66" aria-hidden="true"><g transform="translate(4 62) rotate(-45)"><path d="M0 0L14-7V7z" fill="#f6d9b0"/><path d="M0 0l5-2.500v5z" fill="#33261f"/><path d="M14-7h46v4.700H14z" fill="#ffd95e"/><path d="M14-2.300h46v4.600H14z" fill="#f2b62b"/><path d="M14 2.300h46V7H14z" fill="#cf8d12"/><path d="M60-7h6V7h-6z" fill="#aeb5bf"/><path d="M66-7h6q4 0 4 7t-4 7h-6z" fill="#d8604f"/><path d="M0 0L14-7h58q4 0 4 7t-4 7H14z" fill="none" stroke="#33261f" stroke-width="1.5" stroke-linejoin="round"/></g></svg>';
const PTASZEK = '<svg class="ptaszek" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
const PIECZATKA = '<span class="sr">Wszystko kupione</span><span class="pieczatka" aria-hidden="true">Kupione</span>';
const SPINACZ = '<svg class="spinacz" width="26" height="62" viewBox="0 0 26 62" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M19 16v30a7 7 0 0 1-14 0V12a5 5 0 0 1 10 0v30" stroke="#5d6672" stroke-width="4.500"/><path d="M19 16v30a7 7 0 0 1-14 0V12a5 5 0 0 1 10 0v30" stroke="#dfe4ea" stroke-width="2"/></svg>';
const GWIAZDKA = '<svg class="gwiazdka" width="26" height="26" viewBox="0 0 24 22" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.800L21 11l-6.8 2.200L12 20l-2.2-6.800L3 11l6.8-2.200z"/></svg>';
// Lista z menu to drewniana podkładka z klipsem i papierem w kratkę, a dodatkowa to notatnik na kółkach
const KLIPS = '<span class="klips" aria-hidden="true"></span>', gora = rodzaj => rodzaj === 'dodatkowa' ? kolko(1) + kolko(2) : KLIPS, wyglad = rodzaj => rodzaj === 'dodatkowa' ? ' stary' : ' deska';
export const DREWNO = '#a9713c';
// Okładki do wyboru, wspólne dla obu telefonów. Ciemne, bo bywa na nich jasny tekst (pilnuje tego test).
export const OKLADKI = { czerwony: ['Czerwony', '#a8261d'], pomaranczowy: ['Pomarańczowy', '#a1470c'], zielony: ['Zielony', '#2a6b31'], morski: ['Morski', '#0f6a6f'], niebieski: ['Niebieski', '#235a9f'], fioletowy: ['Fioletowy', '#673b9b'], rozowy: ['Różowy', '#a62a67'], grafitowy: ['Grafitowy', '#475061'] };
const okladka = k => Object.hasOwn(OKLADKI, k ?? '') ? ` data-okladka="${k}" style="--ok:${OKLADKI[k][1]};--grzbiet:${mieszaj(OKLADKI[k][1], '#000000', .45)}"` : '';
// Miniatura do archiwum: stary, przybrudzony notatnik bez ołówka i paska postępu
export function miniatura({ id, tytul, opis, zostalo, razem, rodzaj, kolor }) {
  const gotowa = razem > 0 && !zostalo;
  return `<button class="notes${wyglad(rodzaj)}" data-otworz-liste="${id}"${okladka(kolor)}><span class="kartka"><b>${tytul}</b><small>${opis}</small>${gotowa ? '<span class="sr">Wszystko kupione</span>' : `<span class="ile">${razem ? `Zostało ${zostalo}` : 'Pusta'}</span>`}</span>${gora(rodzaj)}${gotowa ? PTASZEK : ''}</button>`;
}
export const PILNE = '<i class="pilne" aria-hidden="true">!</i>';
// pilne: na liście jest coś pilnego do kupienia; napis: własna wlepka, obok tej z kategorią. tytul, opis i napis muszą być już zabezpieczone (esc)
export function notatnik({ id, tytul, opis, zostalo, razem, rodzaj, teraz, kolor, nowa, przesuwana, wlepka, napis, pilne, zlaczone = 1 }) {
  const gotowa = razem > 0 && !zostalo, procent = razem ? Math.round((razem - zostalo) / razem * 100) : 0;
  return `<button class="notes${teraz ? ' teraz' : ''}${wyglad(rodzaj)}${nowa ? ' nowa' : ''}${przesuwana ? ' przesuwana' : ''}${wlepka || napis ? ' zwlepka' : ''}${zlaczone > 1 ? ` polaczona stos${zlaczone}` : ''}" data-otworz-liste="${id}"${okladka(kolor)}><span class="kartka"><b>${tytul}${pilne ? `${PILNE}<span class="sr">, są pilne zakupy</span>` : ''}</b><small>${opis}</small>${GWIAZDKA}${wlepka || napis ? `<span class="naklejki">${napis ? `<span class="wlepka wlasna">${napis}</span>` : ''}${wlepka ? `<span class="wlepka"><i aria-hidden="true">${wlepka[1]}</i>${wlepka[0]}</span>` : ''}</span>` : ''}${gotowa ? PIECZATKA : `<span class="ile">${razem ? `Zostało ${zostalo} z ${razem}` : 'Pusta'}</span>`}<span class="pasek"><i style="width:${procent}%"></i></span></span>${gora(rodzaj)}${zlaczone > 1 ? SPINACZ : ''}${gotowa ? '' : OLOWEK}${nowa ? '<span class="new">NEW</span>' : ''}</button>`;
}
