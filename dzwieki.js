// Dźwięki tworzone w telefonie (Web Audio), bez nagrań. Nic nie wie o aplikacji: app.js mówi, co i kiedy zagrać.
// s = { c: kontekst, w: wyjście }, t = początek w sekundach
const szumy = new WeakMap();
function bialy(c) {
  if (!szumy.has(c)) { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; szumy.set(c, b); }
  return szumy.get(c);
}
function obwiednia({ c, w }, t, ile, glos, atak) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(glos, t + atak); g.gain.exponentialRampToValueAtTime(.0001, t + ile);
  g.connect(w); return g;
}
function ton(s, t, hz, ile, { typ = 'sine', glos = .3, doHz = hz, atak = .005 } = {}) {
  const o = s.c.createOscillator();
  o.type = typ; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(doHz, t + ile);
  o.connect(obwiednia(s, t, ile, glos, atak)); o.start(t); o.stop(t + ile + .02); return o;
}
function szum(s, t, hz, ile, { glos = .3, doHz = hz, atak = .005, q = 1, typ = 'bandpass' } = {}) {
  const z = s.c.createBufferSource(), f = s.c.createBiquadFilter();
  z.buffer = bialy(s.c); z.loop = true; f.type = typ; f.Q.value = q;
  f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(doHz, t + ile);
  z.connect(f).connect(obwiednia(s, t, ile, glos, atak)); z.start(t, Math.random() * .9); z.stop(t + ile + .02); return z;
}
// Cegiełki z kuchni. Ciepłe brzmienie (życzenie użytkownika): szumy i stuknięcia, bez elektronicznych pisków.
const los = (a, b) => a + Math.random() * (b - a);
const drewno = (s, t, hz = 420, glos = .5) => { ton(s, t, hz, .09, { doHz: hz * .82, glos, atak: .002 }); ton(s, t, hz * 2.6, .035, { glos: glos * .3, atak: .002 }); szum(s, t, hz * 2, .025, { glos: glos * .6 }); };
const szklanka = (s, t, hz = 1150, glos = .14, ile = .45) => { ton(s, t, hz, ile, { glos, atak: .003 }); ton(s, t, hz * 2.32, ile * .35, { glos: glos * .3, atak: .003 }); };
const marimba = (s, t, hz, ile = .5, glos = .42) => { ton(s, t, hz, ile, { glos, atak: .004 }); ton(s, t, hz * 3.9, ile * .16, { glos: glos * .16, atak: .002 }); szum(s, t, 900, .02, { glos: glos * .35 }); };
// Zgniatany papier: dużo drobnych, nierównych trzasków na cichym szeleście
const papier = (s, t, ile, glos = .55) => {
  szum(s, t, 2300, ile, { glos: glos * .22, doHz: 1500, atak: ile * .25, q: .6 });
  for (let k = 0; k < ile; k += los(.012, .04)) szum(s, t + k, los(1100, 3000), los(.02, .06), { glos: glos * los(.35, 1) * (1 - k / ile * .6), q: 1.2 });
};
// Młynek do kawy na korbkę: niski pomruk i chrupiące ziarna, głośniejsze raz na obrót
const mlynek = (s, t, ile, obroty) => {
  szum(s, t, 260, ile, { glos: 1, atak: .08, q: 1.1 });
  for (let k = 0; k < ile; k += los(.014, .034)) szum(s, t + k, los(550, 1700), los(.02, .05), { glos: (.7 + .8 * Math.sin(k / ile * obroty * Math.PI) ** 2) * los(.5, 1), q: 1.6 });
};

export const DZWIEKI = {
  // ołówek: dwa pociągnięcia ptaszka
  odhacz(s, t) { szum(s, t, 1900, .06, { glos: .75, doHz: 1500, atak: .015, q: .9 }); szum(s, t + .07, 1700, .13, { glos: .9, doHz: 2900, atak: .03, q: .9 }); drewno(s, t + .19, 520, .16); },
  // gumka: tam i z powrotem
  cofnij(s, t) { [0, .1, .2].forEach((k, i) => szum(s, t + k, i % 2 ? 1000 : 800, .1, { glos: .8, doHz: i % 2 ? 750 : 1050, atak: .035, q: .8 })); },
  // drewniane cymbałki i cichy brzęk szklanki
  komplet(s, t) { [[0, 392], [.14, 493.88], [.28, 587.33], [.44, 783.99]].forEach(([k, hz], i) => marimba(s, t + k, hz, i === 3 ? .8 : .4)); marimba(s, t + .44, 392, .8, .25); szklanka(s, t + .62, 1174.66, .1, .6); },
  losuj(s, t) { mlynek(s, t, 1.25, 4); drewno(s, t + 1.32, 380, .55); drewno(s, t + 1.44, 470, .4); },
  losujDanie(s, t) { mlynek(s, t, .5, 2); drewno(s, t + .55, 430, .5); },
  kosz(s, t) { papier(s, t, .5, 1.1); },
  // drewniana szuflada
  archiwum(s, t) { szum(s, t, 420, .32, { doHz: 800, glos: .8, atak: .1, q: .9 }); drewno(s, t + .32, 230, .8); drewno(s, t + .36, 310, .35); },
  // własne motywy ukrytych zestawów, bez melodii z gier i filmów
  'vice-city'(s, t) { [[174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 369.99]].forEach((a, i) => a.forEach((hz, k) => ton(s, t + i * .75 + k * .05, hz * 1.5, .95, { glos: .17, atak: .02 }))); [0, .375, .75, 1.125].forEach(k => papier(s, t + k, .06, .25)); },
  gryffindor(s, t) { papier(s, t, .35, .35); [293.66, 369.99, 440, 493.88, 587.33].forEach((hz, i) => marimba(s, t + .35 + i * .13, hz, .6, .34)); szklanka(s, t + 1.05, 880, .08, .7); },
  // kostki lodu w szklance
  'epoka-lodowcowa'(s, t) { szum(s, t, 400, 1.5, { doHz: 650, glos: .28, atak: .6, q: 1.5 }); [.25, .36, .62, .7, .95, 1.1].forEach(k => { szklanka(s, t + k, los(950, 1500), .15, .3); drewno(s, t + k, los(700, 900), .14); }); },
  'papugi-faliste'(s, t) { [[0, 1700, 2300], [.1, 2250, 1800], [.2, 1750, 2450], [.5, 2000, 2500], [.59, 2400, 1850], [.68, 1900, 2550], [1, 1600, 2200]].forEach(([k, a, b]) => ton(s, t + k, a, .09, { doHz: b, glos: .14, atak: .03 })); drewno(s, t + .36, 600, .25); drewno(s, t + .86, 540, .25); },
};
const GLOSNOSC = .8;
export function wyjscie(c) { const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = GLOSNOSC; f.type = 'lowpass'; f.frequency.value = 4200; f.Q.value = .5; g.connect(f).connect(c.destination); return { c, w: g }; }

let s = null;
// Telefon pozwala grać dopiero po dotknięciu, więc app.js woła to przy każdym, gdy dźwięki są włączone
export function obudz() {
  const Kontekst = window.AudioContext ?? window.webkitAudioContext;
  if (!Kontekst) return;
  try {
    if (!s) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; s = wyjscie(new Kontekst()); } // ambient: milknie w trybie cichym i nie przerywa muzyki
    if (s.c.state !== 'running') s.c.resume().catch(() => { });
  } catch { }
}
export function uspij() { if (s?.c.state === 'running') s.c.suspend().catch(() => { }); }
export function graj(nazwa) {
  obudz();
  if (!s) return;
  const zagraj = () => DZWIEKI[nazwa](s, s.c.currentTime + .01);
  if (s.c.state === 'running') return zagraj();
  const od = Date.now(); // dopiero się budzi; spóźniony dźwięk pomijamy
  s.c.resume().then(() => { if (Date.now() - od < 400) zagraj(); }).catch(() => { });
}
// Młynek, który rozkręca się, dopóki ktoś trzyma przycisk. Zwraca funkcję, która go ucisza.
export function rosnij(ms) {
  obudz();
  if (s?.c.state !== 'running') return () => { };
  const { c, w } = s, t = c.currentTime, ile = ms / 1000, z = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), obrot = c.createOscillator(), sila = c.createGain(), puls = c.createGain();
  z.buffer = bialy(c); z.loop = true; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(900, t + ile);
  obrot.type = 'triangle'; obrot.frequency.setValueAtTime(7, t); obrot.frequency.linearRampToValueAtTime(16, t + ile); sila.gain.value = .45; puls.gain.value = .55; obrot.connect(sila).connect(puls.gain);
  g.gain.setValueAtTime(0, t + .1); g.gain.linearRampToValueAtTime(.5, t + ile); // zwykłe dotknięcie jest bez dźwięku
  z.connect(f).connect(puls).connect(g).connect(w); for (const x of [z, obrot]) { x.start(t); x.stop(t + ile + .3); }
  return () => { const k = c.currentTime; g.gain.cancelScheduledValues(k); g.gain.setTargetAtTime(0, k, .015); for (const x of [z, obrot]) x.stop(k + .1); };
}
