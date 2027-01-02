// Działanie bez zasięgu: cała aplikacja leży w pamięci telefonu i z niej się otwiera.
// Dwie poniższe linie uzupełnia: npm run wersja
const WERSJA = '67aa7de5b2e1';
const PLIKI = ["./","index.html","styl.css","app.js","logika.js","dodatki.js","kolory.js","ikony.js","slowa.js","kategorie.js","notatniki.js","dzwieki.js","animacje.js","zdjecia.js","synchronizacja.js","chmura.js","firebase-config.js","aktualizacja.js","nowosci.js","firebase/firebase-app.js","firebase/firebase-auth.js","firebase/firebase-firestore.js","manifest.webmanifest","dane/przepisy.json","czcionki/figtree-latin-wght-normal.woff2","czcionki/figtree-latin-ext-wght-normal.woff2","papier/pognieciony-1.webp","papier/pognieciony-2.webp","papier/kubek-1.webp","papier/kubek-2.webp","ikony/180.png","ikony/192.png","ikony/512.png"];
const SCHOWEK = 'menu-' + WERSJA;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SCHOWEK)
    .then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('menu-') && n !== SCHOWEK).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // zdjęcia w tle: pobierane dopiero, gdy ktoś je włączy, i zostają w telefonie także po aktualizacji (inne zdjęcie = inna nazwa pliku)
  if (new URL(e.request.url).pathname.includes('/tla/')) {
    e.respondWith(caches.open('zdjecia').then(async c => {
      const jest = await c.match(e.request);
      if (jest) return jest;
      const r = await fetch(e.request);
      if (r.ok) await c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(SCHOWEK).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
