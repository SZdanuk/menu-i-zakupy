// Połączenie ze wspólną bazą (Firebase). Zmiany zrobione bez zasięgu czekają w telefonie i wysyłają się później.
import { initializeApp } from './firebase/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator } from './firebase/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, writeBatch, deleteField, connectFirestoreEmulator } from './firebase/firebase-firestore.js';
import { USUN, OBECNOSC } from './synchronizacja.js';

const BLEDY = {
  'auth/invalid-credential': 'Zły e-mail lub hasło.',  'auth/wrong-password': 'Zły e-mail lub hasło.', 'auth/user-not-found': 'Zły e-mail lub hasło.',
  'auth/invalid-email': 'Zły e-mail lub hasło.', 'auth/missing-password': 'Wpisz hasło.',
  'auth/network-request-failed': 'Brak internetu. Spróbuj ponownie.', 'auth/too-many-requests': 'Za dużo prób. Odczekaj chwilę.',
  'permission-denied': 'To konto nie ma dostępu do wspólnej bazy. Sprawdź reguły w Firebase.',
  'resource-exhausted': 'Wyczerpany darmowy limit na dziś. Zmiany zostają w telefonie.',
};
export const opisBledu = e => BLEDY[e?.code] ?? `Wspólna baza: nieoczekiwany błąd (${e?.code ?? e}).`;
const pola = d => d === USUN ? deleteField() : d !== null && typeof d === 'object' && !Array.isArray(d) ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, pola(v)])) : d;

// zdarzenia: konto(email | null), dokumenty(mapa, zSerwera), stan({czekaja, zSerwera}), blad(tekst)
export function start(konfiguracja, zdarzenia) {
  const app = initializeApp(konfiguracja);
  const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (konfiguracja.emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  let koniec = null;
  onAuthStateChanged(auth, u => {
    koniec?.(); koniec = null;
    zdarzenia.konto(u?.email ?? null);
    if (u) koniec = onSnapshot(collection(db, 'dom'), { includeMetadataChanges: true }, s => {
      const zSerwera = !s.metadata.fromCache;
      zdarzenia.dokumenty(Object.fromEntries(s.docs.map(d => [d.id, d.data()])), zSerwera);
      // sama informacja, że ktoś coś edytuje, to nie są czekające zmiany
      const wToku = s.docs.filter(d => d.metadata.hasPendingWrites), tylkoObecnosc = wToku.length > 0 && wToku.every(d => d.id.startsWith(OBECNOSC));
      zdarzenia.stan({ czekaja: s.metadata.hasPendingWrites && !tylkoObecnosc, zSerwera });
    }, e => zdarzenia.blad(opisBledu(e)));
  });
  return {
    zaloguj: (email, haslo) => signInWithEmailAndPassword(auth, email, haslo),
    wyloguj: () => signOut(auth),
    wyslij(zmiany) {
      for (let i = 0; i < zmiany.length; i += 400) {
        const b = writeBatch(db);
        for (const z of zmiany.slice(i, i + 400)) {
          const r = doc(db, 'dom', z.id);
          if (z.rodzaj === 'usun') b.delete(r); else if (z.rodzaj === 'calosc') b.set(r, z.dane); else b.set(r, pola(z.dane), { merge: true });
        }
        b.commit().catch(e => zdarzenia.blad(opisBledu(e))); // bez zasięgu obietnica po prostu czeka
      }
    },
  };
}
