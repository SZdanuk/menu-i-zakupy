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
const dzwonek = (s, t, hz, ile = .9, glos = .22) => { ton(s, t, hz, ile, { glos }); ton(s, t, hz * 2.76, ile * .5, { glos: glos * .35 }); ton(s, t, hz * 5.4, ile * .2, { glos: glos * .15 }); };
const terkot = (s, t, ile, koniec) => { for (let i = 0; i < ile; i++) { const k = t + koniec * (i / ile) ** 1.7; szum(s, k, 2600, .03, { glos: .7, q: 3 }); ton(s, k, 900, .03, { typ: 'square', glos: .06 }); } };

export const DZWIEKI = {
  odhacz(s, t) { szum(s, t, 3200, .07, { glos: .35, doHz: 5200 }); ton(s, t + .03, 880, .12, { doHz: 1250, glos: .32 }); },
  cofnij(s, t) { szum(s, t, 2600, .06, { glos: .25, doHz: 1600 }); ton(s, t + .02, 620, .13, { doHz: 400, glos: .32 }); },
  komplet(s, t) { [[0, 523.25, .16], [.13, 659.25, .16], [.26, 783.99, .9]].forEach(([k, hz, ile]) => { ton(s, t + k, hz, ile, { typ: 'triangle', glos: .35 }); ton(s, t + k, hz * 2, ile, { glos: .1 }); }); ton(s, t + .26, 523.25, .9, { typ: 'triangle', glos: .18 }); dzwonek(s, t + .34, 1567.98, .9, .1); },
  losuj(s, t) { terkot(s, t, 16, .95); dzwonek(s, t + 1, 1318.51); },
  losujDanie(s, t) { terkot(s, t, 6, .32); dzwonek(s, t + .36, 1318.51, .6, .18); },
  kosz(s, t) { for (let i = 0; i < 11; i++) szum(s, t + i * .035 + Math.random() * .025, 1500 + Math.random() * 3500, .05 + Math.random() * .05, { glos: .5 * (1 - i / 16), q: 1.5 }); },
  archiwum(s, t) { szum(s, t, 500, .28, { doHz: 1300, glos: .45, atak: .08, q: 1.2 }); ton(s, t + .27, 150, .2, { doHz: 60, glos: .7 }); szum(s, t + .27, 900, .05, { glos: .4 }); },
  // własne motywy ukrytych zestawów, bez melodii z gier i filmów
  'vice-city'(s, t) { [[220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23]].forEach((a, i) => { ton(s, t + i * .8, a[0] / 2, .78, { typ: 'sawtooth', glos: .16 }); [0, 1, 2, 3, 2, 1].forEach((n, k) => ton(s, t + i * .8 + k * .13, a[n] * 2, .22, { typ: 'square', glos: .09 })); }); },
  gryffindor(s, t) { [587.33, 739.99, 880, 987.77, 1174.66, 1479.98, 1760].forEach((hz, i) => dzwonek(s, t + i * .1, hz, 1, .15)); },
  'epoka-lodowcowa'(s, t) { szum(s, t, 350, 1.9, { doHz: 900, glos: .5, atak: .8, q: 5 }); szum(s, t + .3, 800, 1.5, { doHz: 420, glos: .3, atak: .6, q: 7 }); [1.15, 1.22, 1.4].forEach(k => { szum(s, t + k, 4200, .05, { glos: .7, q: 2 }); ton(s, t + k, 2400, .12, { doHz: 700, glos: .14 }); }); },
  'papugi-faliste'(s, t) { [[0, 2600, 3900], [.1, 3800, 2900], [.2, 2700, 4200], [.45, 3300, 4300], [.53, 4100, 3000], [.61, 3200, 4400], [.69, 4200, 2800], [.95, 2500, 3700]].forEach(([k, a, b]) => ton(s, t + k, a, .085, { doHz: b, glos: .17, atak: .015 })); },
};
const GLOSNOSC = .8;
export function wyjscie(c) { const g = c.createGain(); g.gain.value = GLOSNOSC; g.connect(c.destination); return { c, w: g }; }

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
// Ton rosnący, dopóki ktoś trzyma przycisk. Zwraca funkcję, która go ucisza.
export function rosnij(ms) {
  obudz();
  if (s?.c.state !== 'running') return () => { };
  const { c, w } = s, t = c.currentTime, ile = ms / 1000, o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(700, t + ile);
  g.gain.setValueAtTime(0, t + .1); g.gain.linearRampToValueAtTime(.22, t + ile); // zwykłe dotknięcie jest bez dźwięku
  o.connect(g).connect(w); o.start(t); o.stop(t + ile + .3);
  return () => { const k = c.currentTime; g.gain.cancelScheduledValues(k); g.gain.setTargetAtTime(0, k, .015); o.stop(k + .1); };
}
