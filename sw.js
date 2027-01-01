// Działanie bez zasięgu: cała aplikacja leży w pamięci telefonu i z niej się otwiera.
// Dwie poniższe linie uzupełnia: npm run wersja
const WERSJA = 'b155c57e6ac7';
const PLIKI = ["./","index.html","styl.css","app.js","logika.js","kolory.js","ikony.js","notatniki.js","dzwieki.js","synchronizacja.js","chmura.js","firebase-config.js","aktualizacja.js","firebase/firebase-app.js","firebase/firebase-auth.js","firebase/firebase-firestore.js","manifest.webmanifest","dane/przepisy.json","czcionki/figtree-latin-wght-normal.woff2","czcionki/figtree-latin-ext-wght-normal.woff2","ikony/180.png","ikony/192.png","ikony/512.png"];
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
  e.respondWith(caches.open(SCHOWEK).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
