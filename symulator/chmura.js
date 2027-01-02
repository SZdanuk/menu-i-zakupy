// Symulator: zastępuje ../chmura.js. Te same funkcje, ale zamiast Firebase jest udawana baza w pamięci strony (serwer.js).
import { USUN, OBECNOSC, DOMY } from '../synchronizacja.js';
import { KASUJ } from './serwer.js';

export const opisBledu = e => e?.message ?? String(e);
const pola = d => d === USUN ? KASUJ : d !== null && typeof d === 'object' && !Array.isArray(d) ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, pola(v)])) : d;

export function start(_, zdarzenia) {
  const t = window.telefonSymulatora;
  let miejsce = false;
  function konto() {
    miejsce = false; zdarzenia.konto(t.konto);
    if (t.konto) t.odswiez();
  }
  t.odbiorca = (dokumenty, zSerwera, wToku) => {
    if (!t.konto) return;
    if (!miejsce) {
      if (!zSerwera && !t.polaczony) return zdarzenia.stan({ czekaja: false, zSerwera: false });
      if (!zdarzenia.dom(DOMY[0])) return;
      miejsce = true; if (zSerwera) t.polaczony = true;
    }
    zdarzenia.dokumenty(dokumenty, zSerwera);
    zdarzenia.stan({ czekaja: wToku.some(id => !id.startsWith(OBECNOSC)), zSerwera });
  };
  setTimeout(konto);
  return {
    async zaloguj(email) { t.konto = email; konto(); },
    async wyloguj() { t.konto = null; konto(); },
    wyslij(zmiany) { if (miejsce) t.wyslij(zmiany.map(z => z.dane ? { ...z, dane: pola(z.dane) } : z)); },
  };
}
