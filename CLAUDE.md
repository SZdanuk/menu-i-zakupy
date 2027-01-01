# Menu i zakupy

Aplikacja na telefon: z własnej bazy przepisów układa menu na tydzień, a z menu listę zakupów.
Język interfejsu: polski. Musi dobrze działać na iPhonie (Safari).

## Stan na 1 stycznia 2027

- Etap 1 działa na danych przykładowych: dodawanie i edycja przepisów i produktów, ręczne menu, losowanie, lista zakupów, kolejne tygodnie, kopia zapasowa, działanie bez zasięgu.
- W `dane/przepisy.json` jest 15 prawdziwych przepisów (12 z książki, 3 z domowego zeszytu) i 12 przykładowych (`przyklad: true`). Kolejne dojdą ze zdjęć i notatek.
- Przepisy z książek: składniki i ilości dokładnie, przygotowanie krótko własnymi słowami (repozytorium jest publiczne). Przyprawy bez ilości, a łyżeczki podaj w opisie.
- Etap 2 (wspólna baza Firebase) jest napisany i sprawdzony na emulatorze dwoma „telefonami”. Nie działa, dopóki w `firebase-config.js` jest `null`: użytkownik musi założyć projekt Firebase.
- Ustawienia, w tej kolejności: osoby i cele kcal, działanie przycisku „Losuj tydzień” (od razu / pyta / przytrzymanie 2 s; osobno na telefonie), wspólna baza, kopia zapasowa, a kolory (20 zestawów, osobno na każdym telefonie) zawsze na samym dole.
- Stały adres: GitHub Pages z gałęzi `main`, https://szdanuk.github.io/menu-i-zakupy/ (włącza użytkownik). Repozytorium jest publiczne.
- `prototyp.html` to pierwotny prototyp, zostaje tylko do wglądu.

## Pliki i polecenia

- `logika.js`: zasady bez interfejsu (losowanie, lista, daty, kontrola danych). `app.js`: widoki, zdarzenia, zapis w localStorage.
- `synchronizacja.js`: zamiana stanu na dokumenty i liczenie różnic, bez sieci. `chmura.js`: logowanie i Firestore. `firebase/`: biblioteka trzymana lokalnie, żeby działała bez zasięgu.
- Wspólna baza: jedna kolekcja `dom`, wysyłane są tylko różnice. Ekran zawsze pracuje na danych z telefonu. Zmieniając model danych, popraw też `synchronizacja.js` i `sprawdzStan`.
- Logowanie e-mailem i hasłem; konta zakłada się tylko w konsoli Firebase. Dostęp daje lista UID w regułach (wzór: `firestore.rules`). Prawdziwych UID, e-maili i haseł nie wpisuj do repozytorium.
- `kolory.js`: zestawy kolorów; test pilnuje kontrastu.
- `dane/przepisy.json`: produkty i przepisy na start. Nowe przepisy z pliku same dochodzą w telefonie, usunięte nie wracają, a zmiany z telefonu nie są nadpisywane (poprawka w pliku przepisu już wczytanego nie dotrze do telefonu).
- `sw.js`: działanie bez zasięgu. Po każdej zmianie plików uruchom `npm run wersja`, inaczej telefony zostaną przy starej wersji (pilnuje tego test). Nowy plik aplikacji dopisz do listy w `narzedzia/wersja.js`.
- `testy/przegladarka/uruchom.sh`: testy w przeglądarce, w tym dwa telefony na emulatorze Firebase (opis w pliku). Liczby przepisów w `calosc.cjs` popraw po dodaniu nowych.
- `npm test`: testy logiki. `npm start`: podgląd na http://localhost:8000. Bez zależności i bez budowania.

## Wymagania od użytkowników

- Przepisy, obiady i listy zakupów już istnieją i są używane na bieżąco. Aplikacja ma z nich korzystać.
- Lista zakupów powstaje na podstawie przepisów.
- Baza przepisów z podziałem na śniadanie, obiad i kolację. Każdy przepis ma składniki.
- Dwie opcje układania menu: ręcznie albo losowo.
- Dalszy etap: inne dania w dni pracy, inne w dni bez pracy (coś mniej skomplikowanego), oraz różnica między weekendem a dniami roboczymi.

## Propozycje przyjęte w prototypie (można zmienić)

- Trzy zakładki: Tydzień, Przepisy, Zakupy.
- Tydzień to 7 dni po 3 posiłki. Dzień ma przełącznik Praca / Wolne: pon.-pt. domyślnie Praca, weekend Wolne.
- W dzień pracy losowane są tylko dania szybkie, w wolny dowolne.
- Danie wybrane ręcznie nie zmienia się przy losowaniu całego tygodnia. Jeden posiłek można wylosować ponownie.
- Jedna liczba porcji dla całego tygodnia.
- Każdy produkt ma jedną stałą jednostkę, żeby ilości dało się sumować.
- Produkty zwykle dostępne w domu trafiają do osobnej grupy "Sprawdź, czy jest w domu".

## Model danych

- Produkt: id, nazwa, jednostka (g, ml, szt., kromki), dział sklepu, czy zwykle jest w domu.
- Przepis: id, nazwa, posiłki (jeden lub więcej; `i` = „Inne”, np. przetwory, poza losowaniem), poziom (1 szybkie, 2 normalne, 3 pracochłonne), liczba porcji, składniki (produkt + ilość; brak ilości = "do smaku"), opis przygotowania, kcal na porcję (może brakować; `kcalSzacunek: true` = nasz szacunek).
- Osoba: imię, dzienny cel kcal (bez celu = zwykła porcja).
- Dzień planu: data, praca/wolne, pusty (bez losowania i zakupów, dania zapamiętane), a dla każdego posiłku: przepis i czy wybrany ręcznie.
- Pozycja dopisana ręcznie: nazwa, czy odhaczona. Osobno dla każdego tygodnia.
- Kupiony produkt: zapisana jest ilość z chwili odhaczenia. Gdy potrzeba więcej, produkt wraca na listę.

## Zasady działania

Losowanie jednego posiłku:
1. Weź przepisy pasujące do posiłku. W dzień pracy tylko poziom 1.
2. Pomiń danie, które jest tam teraz, o ile zostaje inne.
3. Unikaj tego samego dania dwa razy jednego dnia, a potem wybierz spośród najrzadziej użytych w tygodniu.

Losować można cały tydzień albo dowolny zakres dat z kalendarza (do 62 dni). Dania ręczne i puste dni zostają.

Powtórki są możliwe, gdy przepisów jest mniej niż dni.

Kalorie:
1. Gdy w Ustawieniach są osoby, zastępują liczbę porcji. Bez osób działa liczba porcji na tydzień.
2. Dzień przeliczamy tylko, gdy ma 3 dania i wszystkie mają kcal: porcja osoby = cel / suma kcal dnia, w granicach 0,7-1,5. Resztę różnicy pokazujemy.
3. Na ekranie przepisu z planu ilości są przeliczone: pełne gramy, sztuki do połówek. Lista zakupów liczy z wartości dokładnych.

Lista zakupów:
1. Dla każdego zaplanowanego posiłku: ilość / porcje przepisu * potrzebne porcje.
2. Zsumuj po produkcie i dopiero wtedy zaokrąglij w górę.
3. Pomiń produkty usunięte ręcznie z listy w tym tygodniu (można je przywrócić).
4. Pogrupuj według działów.

Wybrane dni z kalendarza są wspólne dla losowania i listy zakupów (`zakres` w stanie, synchronizowany). Lista na zakres ma własne odhaczenia, dopiski i usunięcia; zmiana dat na zachodzące je zachowuje. Bez zakresu albo gdy minął, lista obejmuje oglądany tydzień.

## Etapy

1. Prawdziwe przepisy, dodawanie i edycja, ręczne menu, lista zakupów.
2. Wspólna baza dla dwóch telefonów, lista odhaczana na obu.
3. Losowanie i reguły dni pracy oraz weekendu (wstępna wersja jest w prototypie).
4. Opcjonalnie: gotowanie na dwa dni, ulubione dania.

## Ustalone 1 stycznia 2027

- Przepisy są w notatkach lub dokumentach oraz na zdjęciach i kartkach.
- Dwie osoby na dwóch telefonach: tak, przez Firebase w darmowym planie.
- Lista zakupów musi działać bez zasięgu.
- Domyślnie 3 porcje, tyle samo dla każdego posiłku.

## Czeka na użytkownika

- **Firebase:** fragment `firebaseConfig` z konsoli. Po otrzymaniu: wklej do `firebase-config.js`, `npm run wersja`, testy, wysyłka. Użytkownik sam zakłada dwa konta, bazę Firestore (`europe-central2`) i wkleja reguły z UID.
- **GitHub Pages:** nie wiadomo, czy włączone (Settings > Pages > `main`, `/ (root)`).
- **Zeszyt, założenia do potwierdzenia:** paszteciki (8 porcji, 2 opakowania ciasta), gyros (4 porcje, filet 500 g), ogórki w occie (8 łyżek oliwy). Kalorie pasztecików i gyrosa to szacunek.
- **Spaghetti z tuńczykiem:** kalorie szacunkowe, brak dołu strony na zdjęciu.
- **Więcej szybkich obiadów:** z prawdziwych przepisów szybkie jest tylko spaghetti z tuńczykiem. Przykładowe użytkownik usunie sam, przyciskiem w Przepisach.
- **Safari na iPhonie:** nic nie było tam sprawdzane; zwłaszcza przytrzymanie przycisku, kalendarz i działanie bez zasięgu.

Podgląd na claude.ai (prywatny, bez offline i wspólnej bazy): artefakt `325a5902-0e56-4730-b06a-6b7f20b62a8b`, aktualizowany po zmianach.

## Praca z użytkownikiem

- Pisz po polsku, prosto. Zmiany wysyłaj od razu na `main`, bez pull requestów.

## Do ustalenia

- Czy potwierdzacie regułę: w dzień pracy dania szybkie, w wolny dowolne? (przed etapem 3)

## Wskazówki techniczne (propozycja)

- Zacznij od aplikacji webowej dodawanej do ekranu początkowego (PWA). Nie wymaga App Store.
- Losowanie i sumowanie składników trzymaj w osobnych funkcjach bez interfejsu i pokryj testami.
- Przepisy trzymaj w pliku JSON w repozytorium, dopóki nie ma wspólnej bazy.
- Przy wspólnej bazie potrzebne jest logowanie i serwer. Wybór usługi uzgodnij, podając koszt.
- Nie umieszczaj haseł ani kluczy w repozytorium. Wyjątek: `firebase-config.js`, te ustawienia są z założenia jawne.
