// Symulator: udawana wspólna baza i pamięć udawanych telefonów. Wszystko żyje tylko w otwartej stronie.
export const KASUJ = '\u0000skasuj pole';
const obiekt = d => d !== null && typeof d === 'object' && !Array.isArray(d);
const kopia = d => JSON.parse(JSON.stringify(d));

// Jak w Firestore: pola obiektów łączą się, a listy, zwykłe wartości i puste obiekty zastępują stare
export function scal(stare, nowe) {
  const w = obiekt(stare) ? { ...stare } : {};
  for (const [k, v] of Object.entries(nowe)) {
    if (v === KASUJ) delete w[k];
    else w[k] = obiekt(v) && Object.keys(v).length ? scal(w[k], v) : v;
  }
  return w;
}
export function zastosuj(dokumenty, zmiany) {
  for (const z of zmiany) {
    if (z.rodzaj === 'usun') delete dokumenty[z.id];
    else dokumenty[z.id] = z.rodzaj === 'calosc' ? scal({}, z.dane) : scal(dokumenty[z.id], z.dane);
  }
  return dokumenty;
}

export class Serwer {
  dokumenty = {}; telefony = [];
  telefon(konto) { const t = new Telefon(this, konto); this.telefony.push(t); return t; }
}
class Telefon {
  zasieg = true; polaczony = false; odbiorca = null; kolejka = []; znane = {}; #pokaz = 0; #wyslij = 0;
  pamiec = new Map(); // zastępuje localStorage
  constructor(serwer, konto) { this.serwer = serwer; this.konto = konto; }
  ustawZasieg(jest) { this.zasieg = jest; this.odswiez(); this.#wysylaj(); }
  wyslij(zmiany) { this.kolejka.push(...kopia(zmiany)); this.odswiez(); this.#wysylaj(); }
  odswiez() {
    clearTimeout(this.#pokaz);
    this.#pokaz = setTimeout(() => {
      if (this.zasieg) this.znane = kopia(this.serwer.dokumenty);
      this.odbiorca?.(zastosuj(kopia(this.znane), kopia(this.kolejka)), this.zasieg, this.kolejka.map(z => z.id));
    }, 20);
  }
  #wysylaj() {
    clearTimeout(this.#wyslij);
    if (!this.zasieg || !this.kolejka.length) return;
    this.#wyslij = setTimeout(() => { // chwila drogi przez internet
      zastosuj(this.serwer.dokumenty, this.kolejka.splice(0));
      this.znane = kopia(this.serwer.dokumenty); // od razu, bo zaraz może zniknąć zasięg
      for (const t of this.serwer.telefony) if (t.zasieg) t.odswiez();
    }, 250);
  }
}
