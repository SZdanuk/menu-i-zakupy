#!/bin/bash
# Testy w przeglądarce (Playwright z Chromium). Zrzuty ekranu trafiają do katalogu ROBOCZY.
# Synchronizacja dwóch telefonów wymaga Javy i firebase-tools@14; podaj FIREBASE=ścieżka/do/firebase
cd "$(dirname "$0")/../.." || exit 1
export ROBOCZY=${ROBOCZY:-$(mktemp -d)}; T=$PWD/testy/przegladarka; W=0
python3 -m http.server 8126 >/dev/null 2>&1 & echo $! > "$ROBOCZY/pid" # ten wyłącza test calosc, żeby sprawdzić działanie bez zasięgu
python3 -m http.server 8123 >/dev/null 2>&1 & P1=$!
python3 -m http.server 8124 >/dev/null 2>&1 & P2=$!
trap 'kill $P1 $P2 $(cat "$ROBOCZY/pid") 2>/dev/null' EXIT
sleep 1
N=(); for t in kalorie losowanie zakupy ergonomia dzwieki zdjecia nowosci calosc uwagi scenariusze animacje gest pozycja symulator wyczysc podpowiedzi kafle wlepki laczenie pilne; do node "$T/$t.cjs" & N+=($!); done
if [ -n "$FIREBASE" ]; then
  cp "$T/firebase.json" "$ROBOCZY/"; sed 's/UID_1/uid-a/;s/UID_2/uid-b/;s/UID_3/uid-d/;s/UID_4/uid-e/' firestore.rules > "$ROBOCZY/test.rules"
  (cd "$ROBOCZY" && "$FIREBASE" emulators:exec --project demo-menu "node $T/dwa-telefony.cjs && node $T/uszkodzone.cjs && node $T/dwa-domy.cjs") & N+=($!)
else echo 'Pominięto dwa-telefony (brak FIREBASE)'; fi
for p in "${N[@]}"; do wait "$p" || W=1; done
echo "Wynik: $W, zrzuty: $ROBOCZY"; exit $W
