// Animacje: sama ozdoba. Dane i ekran zmieniają się od razu, a tu tylko coś po nich przelatuje, więc niczego nie wolno od nich uzależniać.
// Ruch robi przeglądarka (element.animate), bez liczników czasu. Ograniczenie ruchu w telefonie albo ustawienie „Animacje” (data-bez-ruchu) wyłącza wszystko.
const wolno = () => !document.hidden && !('bezRuchu' in document.documentElement.dataset) && !matchMedia('(prefers-reduced-motion:reduce)').matches && !!Element.prototype.animate;
const los = (a, b) => a + Math.random() * (b - a);
const potem = (anim, f) => anim.finished.then(f, f); // także gdy ekran narysował się od nowa
// Warstwa nad ekranem, przezroczysta dla palca; każdy element sprząta po sobie
function scena() {
  let s = document.getElementById('scena');
  if (!s) { s = document.createElement('div'); s.id = 'scena'; s.setAttribute('aria-hidden', 'true'); document.body.append(s); }
  return s;
}
function dodaj(html, x, y) {
  const e = document.createElement('div');
  e.innerHTML = html; e.style.cssText = `left:${x}px;top:${y}px`; scena().append(e);
  return e;
}
export const posprzataj = () => document.getElementById('scena')?.replaceChildren(); // „Cofnij”: nic nie może lecieć dalej
let palec = [innerWidth / 2, innerHeight / 2]; // ostatnie dotknięte miejsce
document.addEventListener('pointerdown', e => { palec = [e.clientX, e.clientY]; }, true);

// Losowanie jak na automacie: nazwy przewijają się i zatrzymują dzień po dniu. zmienione: przyciski dań z nową nazwą, nazwy: z czego losujemy
export function automat(zmienione, nazwy) {
  if (!wolno() || !nazwy.length) return;
  const widac = zmienione.filter(b => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  widac.forEach((b, i) => {
    const okienko = document.createElement('span'), tasma = document.createElement('span'), ile = 5 + i;
    okienko.className = 'automat'; okienko.setAttribute('aria-hidden', 'true'); okienko.style.background = getComputedStyle(b).backgroundColor;
    // nazwy są w atrybucie, żeby czytnik ekranu i wyszukiwanie widziały tylko prawdziwą
    for (let n = 0; n <= ile; n++) { const w = document.createElement('span'); w.dataset.t = n === ile ? b.firstChild.textContent : nazwy[Math.floor(Math.random() * nazwy.length)]; tasma.append(w); }
    okienko.append(tasma); b.append(okienko);
    potem(tasma.animate([{ transform: 'none' }, { transform: `translateY(-${ile * 100}%)` }], { duration: Math.min(1100, 420 + i * 60), easing: 'cubic-bezier(.2,.5,.3,1)', fill: 'forwards' }), () => okienko.remove());
  });
}

const OLOWEK = '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M2 28l2-7L22 3l5 5L9 26z" fill="#f2b62b" stroke="#7a5410" stroke-linejoin="round"/><path d="M2 28l2-7 5 5z" fill="#f6d9b0"/><path d="M2 28l1-3 2 2z" fill="#33261f"/><path d="M19 6l3-3 5 5-3 3z" fill="#e58a8a"/></svg>';
// Ołówek przekreśla nazwę produktu
export function przekresl(napis) {
  if (!wolno() || !napis) return;
  const kreska = document.createElement('em'), czas = { duration: 320, easing: 'ease-in-out' };
  kreska.className = 'kreska'; kreska.append(...napis.childNodes); napis.append(kreska);
  const r = kreska.getClientRects()[0];
  napis.animate([{ textDecorationColor: 'transparent' }, { textDecorationColor: 'transparent' }], czas);
  potem(kreska.animate([{ backgroundSize: '0% 2px' }, { backgroundSize: '100% 2px' }], czas), () => kreska.replaceWith(...kreska.childNodes));
  if (!r) return;
  const o = dodaj(OLOWEK, r.left, r.top + r.height / 2 - 28);
  potem(o.animate([{ transform: 'none' }, { transform: `translate(${r.width / 2}px,-3px) rotate(6deg)` }, { transform: `translate(${r.width}px,0)` }], czas), () => o.remove());
}

// Wszystko kupione: ptaszek rysuje się sam, a z góry lecą listki i pomidorki
export function komplet() {
  if (!wolno()) return;
  const p = dodaj('<svg width="130" height="130" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="11" fill="#2f7d32"/><path pathLength="1" d="M6.500 12.500l4 4 7.500-8.500" stroke="#fff" stroke-width="2.600" stroke-dasharray="1"/></svg>', innerWidth / 2 - 65, innerHeight * .36 - 65);
  p.querySelector('path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, delay: 160, easing: 'ease-out', fill: 'backwards' });
  potem(p.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .14 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: 'none', opacity: 1, offset: .78 }, { transform: 'scale(.9)', opacity: 0 }], 1500), () => p.remove());
  for (let i = 0; i < 26; i++) {
    const e = dodaj(i % 3 ? '🌿' : '🍅', los(0, innerWidth - 24), -40), bok = los(-50, 50), obrot = los(-500, 500);
    e.style.fontSize = los(16, 28) + 'px';
    potem(e.animate([{ transform: 'none' }, { transform: `translate(${bok}px,${innerHeight * .5}px) rotate(${obrot / 2}deg)`, offset: .5 }, { transform: `translate(${-bok / 2}px,${innerHeight + 80}px) rotate(${obrot}deg)` }], { duration: los(1400, 2400), delay: los(0, 500), easing: 'ease-in', fill: 'backwards' }), () => e.remove());
  }
}

// Nowa lista przypina się do pozostałych
export function przypnij(kafelek) {
  if (!wolno() || !kafelek) return;
  kafelek.animate([{ transform: 'translateY(-70px) rotate(-7deg) scale(1.12)', opacity: 0 }, { transform: 'translateY(6px) rotate(1.500deg) scale(.97)', opacity: 1, offset: .55 }, { transform: 'translateY(-5px) rotate(-.8deg)', offset: .78 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}

// Zmiana tygodnia: stary wyjeżdża w bok, a nowy wjeżdża za nim; przyciski u góry stoją w miejscu, tylko data przesuwa się lekko.
// Najpierw chwyć ekran, potem (już z nowym tygodniem) podaj kierunek.
// dx: o ile palec zdążył już przesunąć stary tydzień
const trescTygodnia = ekran => [...ekran.children].filter(e => e.id !== 'narzedzia' && !e.matches('.stary-tydzien'));
export function przesunTydzien(ekran, dx = 0) {
  const tresc = () => trescTygodnia(ekran);
  if (!wolno()) return () => { };
  const klony = tresc().map(e => e.cloneNode(true));
  for (const k of klony) k.style.transform = '';
  return dalej => {
    const nowe = tresc();
    if (!nowe.length) return;
    const stary = document.createElement('div'), znak = dalej ? 1 : -1, ruch = { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' };
    stary.className = 'stary-tydzien'; stary.inert = true; stary.setAttribute('aria-hidden', 'true'); stary.append(...klony);
    for (const e of stary.querySelectorAll('*')) for (const { name } of [...e.attributes]) if (name === 'id' || name === 'name' || name.startsWith('data-')) e.removeAttribute(name);
    ekran.classList.add('slizg'); // przed liczeniem miejsca, bo zmienia punkt odniesienia
    stary.style.top = nowe[0].offsetTop - parseFloat(getComputedStyle(nowe[0]).marginTop) + 'px';
    ekran.append(stary);
    const obok = `translate3d(calc(${znak * 100}% + ${znak * 24 + dx}px),0,0)`, przed = `translate3d(calc(${-znak * 100}% - ${znak * 24}px),0,0)`;
    for (const e of nowe) e.animate([{ transform: obok }, { transform: 'translate3d(0,0,0)' }], ruch);
    ekran.querySelector('.daty b')?.animate([{ transform: `translate3d(${znak * 28}px,0,0)`, opacity: 0 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], ruch);
    potem(stary.animate([{ transform: `translate3d(${dx}px,0,0)` }, { transform: przed }], { ...ruch, fill: 'forwards' }), () => { stary.remove(); if (!ekran.querySelector('.stary-tydzien')) ekran.classList.remove('slizg'); });
  };
}

// Tydzień idzie za palcem, a puszczony za wcześnie wraca na miejsce
export function ciagnijTydzien(ekran, dx) {
  if (!wolno()) return;
  ekran.classList.add('slizg');
  for (const e of trescTygodnia(ekran)) e.style.transform = `translate3d(${dx}px,0,0)`;
}
export function puscTydzien(ekran) {
  const koniec = () => { if (!ekran.querySelector('.stary-tydzien')) ekran.classList.remove('slizg'); };
  const ruchy = trescTygodnia(ekran).filter(e => e.style.transform).map(e => {
    const z = e.style.transform; e.style.transform = '';
    return wolno() ? e.animate([{ transform: z }, { transform: 'translate3d(0,0,0)' }], { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' }).finished : 0;
  });
  Promise.allSettled(ruchy).then(koniec);
}

// Lista gniecie się w kulkę i wpada do archiwum. Najpierw chwyć kafelek, potem (już po zmianie ekranu) podaj cel.
export function zgniec(kafelek) {
  if (!wolno() || !kafelek) return () => { };
  const r = kafelek.getBoundingClientRect(), klon = kafelek.cloneNode(true);
  klon.removeAttribute('data-otworz-liste'); klon.classList.remove('nowa', 'trzymany'); klon.tabIndex = -1;
  return cel => {
    const e = dodaj('', r.left, r.top), c = cel?.getBoundingClientRect();
    e.className = 'kulka'; e.style.width = r.width + 'px'; e.style.height = r.height + 'px'; e.append(klon);
    const x = (c ? c.left + c.width / 2 : innerWidth / 2) - r.left - r.width / 2, y = Math.min(c ? c.top + c.height / 2 : innerHeight, innerHeight - 90) - r.top - r.height / 2;
    const kulka = 'polygon(22% 24%,40% 12%,61% 16%,80% 27%,88% 50%,76% 74%,58% 88%,37% 84%,17% 72%,12% 47%)';
    potem(e.animate([
      { transform: 'none', clipPath: 'polygon(0 0,33% 0,66% 0,100% 0,100% 50%,100% 100%,66% 100%,33% 100%,0 100%,0 50%)' },
      { transform: 'scale(.72) rotate(-14deg)', clipPath: 'polygon(9% 5%,35% 10%,62% 3%,92% 14%,94% 50%,90% 90%,64% 95%,36% 90%,8% 88%,4% 49%)', offset: .25 },
      { transform: 'scale(.4) rotate(40deg)', clipPath: kulka, offset: .48 },
      { transform: `translate(${x * .5}px,${Math.min(0, y) - 60}px) scale(.36) rotate(160deg)`, clipPath: kulka, opacity: 1, offset: .74, easing: 'ease-in' },
      { transform: `translate(${x}px,${y}px) scale(.1) rotate(320deg)`, clipPath: kulka, opacity: .5 },
    ], 850), () => {
      e.remove();
      if (cel?.isConnected) cel.animate([{ transform: 'none' }, { transform: 'scale(.97)' }, { transform: 'scale(1.02)' }, { transform: 'none' }], 220);
    });
  };
}

// Gryffindor: różdżka w miejscu dotknięcia sypie iskrami
export function rozdzka() {
  if (!wolno()) return;
  const [x, y] = palec, r = dodaj('<svg width="90" height="90" viewBox="0 0 90 90"><path d="M4 4l58 58" stroke="#5b3517" stroke-width="5" stroke-linecap="round"/><path d="M58 58l24 24" stroke="#2e1808" stroke-width="9" stroke-linecap="round"/><path d="M57 63l6-6" stroke="#d3a625" stroke-width="3"/></svg>', x, y);
  potem(r.animate([{ transform: 'rotate(25deg)', opacity: 0 }, { transform: 'rotate(-22deg)', opacity: 1, offset: .3 }, { transform: 'rotate(8deg)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 0 }], { duration: 900, easing: 'ease-in-out' }), () => r.remove());
  for (let i = 0; i < 34; i++) {
    const e = dodaj('<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg>', x - 9, y - 9), kat = los(0, Math.PI * 2), d = los(50, 230), s = los(.4, 1.2);
    e.style.color = ['#ffd34d', '#fff3c4', '#ff9d2e'][i % 3];
    potem(e.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: `translate(${Math.cos(kat) * d * .8}px,${Math.sin(kat) * d * .8}px) scale(${s}) rotate(90deg)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(kat) * d}px,${Math.sin(kat) * d + 70}px) scale(0) rotate(220deg)`, opacity: 0 }], { duration: los(600, 1300), delay: 150 + los(0, 250), easing: 'ease-out', fill: 'backwards' }), () => e.remove());
  }
}

// Papugi faliste: papużka przelatuje przez nagłówek
const PAPUZKA = '<svg width="46" height="34" viewBox="0 0 46 34"><path d="M15 20L0 27l3-6z" fill="#1f6fb5"/><path d="M10 20c2-8 12-12 20-11 5 .5 8 4 7 8-1 6-9 9-16 8-5-.7-8-2.500-11-5z" fill="#8fe04a" stroke="#24520a"/><path d="M29 9c1-5 11-6 13 0 1 4-1 8-5 9-5 0-8-4-8-9z" fill="#ffe84a" stroke="#24520a"/><path d="M42 9l4 3-5 2z" fill="#d98b2b"/><circle cx="38" cy="9" r="1.300" fill="#1a1a1a"/><circle cx="35" cy="14" r="1.200" fill="#3b62c4"/><path class="skrzydlo" d="M15 18C16 8 12 2 6 0c10 0 20 7 21 17z" fill="#5fae24" stroke="#24520a"/></svg>';
export function papuzka() {
  const h = document.querySelector('header');
  if (!wolno() || !h || document.querySelector('#scena .papuzka')) return;
  const wys = Math.max(6, Math.min(h.getBoundingClientRect().bottom - 46, 30)), e = dodaj(PAPUZKA, -50, wys), d = innerWidth + 110;
  e.className = 'papuzka';
  e.querySelector('.skrzydlo').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(-.6)' }], { duration: 130, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  potem(e.animate([0, .2, .4, .6, .8, 1].map((t, i) => ({ transform: `translate(${d * t}px,${i % 2 ? -9 : 7}px) rotate(${i % 2 ? 5 : -5}deg)`, easing: 'ease-in-out' })), 4200), () => e.remove());
}
