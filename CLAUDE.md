# Menu i zakupy

Aplikacja na telefon: z własnej bazy przepisów układa menu na tydzień, a z menu listę zakupów.
Język interfejsu: polski. Musi dobrze działać na iPhonie (Safari).

## Stan na 2 stycznia 2027 (wersja 2.8.1)

- Etap 1 działa: dodawanie i edycja przepisów i produktów, ręczne menu, losowanie, lista zakupów, kolejne tygodnie, kopia zapasowa, działanie bez zasięgu.
- W `dane/przepisy.json` jest 259 prawdziwych przepisów i 12 przykładowych (`przyklad: true`). Prawdziwe: 58 ze źródłem „Zeszyt” (głównie zeszyt po babci), 21 z książki „Czas na obiad” Violi Urban, 50 z bloga okiemdietetyka.pl i 130 ze stron dodanych 1 stycznia 2027: Ania Gotuje 44, Dietetycznie Zakręcona 35, Kuchcik Gotuje 20, Jadłonomia 12, Kuchnia Agaty 10, Kwestia Smaku 9. Kolejne dojdą ze zdjęć i notatek.
- Te 130 przepisów ma komplet pól dodatkowych (kategoria, makroskładniki, czas, zamienniki itd.). Starsze 129 nie ma kategorii ani makroskładników: użytkownik prosił, żeby nie ruszać istniejących danych, a na propozycję uzupełnienia odpowiedział 1 stycznia 2027 „nie teraz”.
- Prawo autorskie przy przepisach z blogów (wymaganie użytkownika): bierz tylko fakty, czyli nazwę potrawy, składniki, gramatury i proporcje. Nie kopiuj opisów, tekstów artykułów, zdjęć, grafik ani komentarzy i historii autora. Przygotowanie opisz samodzielnie od zera, a nie przeróbką cudzego tekstu. Źródło inspiracji zapisz w `zrodlo` (link w `zrodlo.link`; to rola `source_url`). Podanie autora i linku nie daje prawa do kopiowania. Gdy nie ma pewności, czy wolno użyć materiału, pomiń go i poszukaj innego źródła.
- Przepisy z książek i stron: składniki i ilości dokładnie, przygotowanie krótko własnymi słowami (repozytorium jest publiczne). Przyprawy bez ilości, a łyżeczki podaj w opisie.
- Etap 2 (wspólna baza Firebase): projekt `menu-i-zakupy`, plan Spark, baza w `europe-central2`, konfiguracja wpisana w `firebase-config.js`. Sprawdzony na emulatorze dwoma „telefonami”; prawdziwa baza odrzuca niezalogowanych. Użytkownik potwierdził, że działa na obu telefonach.
- Ustawienia mają trzy grupy (`.grupa`, uporządkowane na prośbę użytkownika), a w nich zwinięte wiersze z aktualnym wyborem po prawej. „Nasz dom”: osoby i cele kcal, lista produktów, wspólna baza, kopia zapasowa. „Działanie” (osobno na telefonie): losowanie i kasowanie (od razu / pyta / przytrzymanie 1 s, domyślnie przytrzymanie), co pokazywać (przycisk „Dodaj przepis”, domyślnie ukryty; ikonki na liście i „Wyślij” w menu listy, domyślnie włączone), dźwięki (wyłączone / tylko zakupy / wszystkie, domyślnie wyłączone). „Wygląd” (osobno na telefonie): wielkość tekstu, animacje (domyślnie włączone), a na końcu kolory (20 zestawów i zdjęcie w tle). Pod nimi numer wersji z datą i godziną aktualizacji oraz przycisk „Co nowego”. Nowe ustawienie dopisz do pasującej grupy.
- Stały adres: GitHub Pages z gałęzi `main`, https://szdanuk.github.io/menu-i-zakupy/ (włączone). Repozytorium jest publiczne.
- `prototyp.html` to pierwotny prototyp, zostaje tylko do wglądu.

## Następny krok

Nic nie jest w połowie. Sumowanie powtórzonych produktów na liście, okno zmiany dania, okno przepisu, ulubione dania, menu przytrzymanego produktu, drugi dom we wspólnej bazie i numer wersji są zrobione 2 stycznia 2027 (wybór użytkownika). Zostały, w proponowanej kolejności:

1. Wartości odżywcze 129 starszych przepisów (bez nich pomija je filtr „Wysokobiałkowe”): tylko za zgodą użytkownika, wcześniej było „nie teraz”.

**Dom rodzeństwa** (życzenie użytkownika, 2 stycznia 2027): kod gotowy i sprawdzony na emulatorze, a użytkownik opublikował nowe reguły w konsoli Firebase 2 stycznia 2027 (po dwa konta w każdym domu). Zostało potwierdzenie, że rodzeństwo się zalogowało, a pierwszy dom działa jak dotąd. Przepisy dodane w aplikacji są osobne w każdym domu.

Nowe funkcje są wstrzymane do czasu usprawnień. Z porównania z ośmioma podobnymi aplikacjami polecone zostały: tryb gotowania z minutnikami, własna kolejność działów i nazwa dania przy produkcie, gotowanie na dwa dni.

Znane drobiazgi: `dzwieki.cjs` raz nie przeszedł 2 stycznia 2027 (przycisk bez położenia w trakcie rysowania), gdy szedł cały zestaw testów, a 3 kolejne próby osobno były dobre; w symulatorze raz 2 stycznia 2027 lista z wczytanej kopii nie pokazała się na drugim telefonie, a kilkadziesiąt powtórzeń i 315 prób ze zwykłą listą było dobrych, więc przyczyna jest nieznana; `losowanie.cjs` raz nie przeszedł 2 stycznia 2027 (po „Zmień danie” nie pojawiła się lista dań), a 28 kolejnych prób było dobrych, więc przyczyna jest nieznana; `uszkodzone.cjs` raz nie przeszedł 2 stycznia 2027, gdy równolegle szedł cały zestaw testów (treść błędu niezapisana), a 3 kolejne próby bez obciążenia były dobre, więc emulator uruchamiaj osobno; długie słowo w nazwie listy łamie się na miniaturze w archiwum bez łącznika; niektóre rzeczy spoza kuchni (np. folia, waciki, klej) mają ogólną ikonkę 🛒.

Do decyzji użytkownika: usunięcie pięciu starych gałęzi `claude/…` (wszystko z nich jest w `main`), krótkie README z adresem aplikacji i opis repozytorium.

## Pliki i polecenia

- `logika.js`: zasady bez interfejsu (losowanie, lista, daty, kontrola danych). `app.js`: widoki, zdarzenia, zapis w localStorage.
- `synchronizacja.js`: zamiana stanu na dokumenty i liczenie różnic, bez sieci. `chmura.js`: logowanie i Firestore. `firebase/`: biblioteka trzymana lokalnie, żeby działała bez zasięgu.
- Wspólna baza: jedna kolekcja `dom`, wysyłane są tylko różnice. Dokumentów jest ok. 620 i tyle odczytów kosztuje otwarcie aplikacji po dłuższej przerwie; darmowy plan ma 50 tys. odczytów dziennie, więc przy dużym powiększaniu bazy trzeba na to uważać. Ekran zawsze pracuje na danych z telefonu. Gdy danych z telefonu nie da się odczytać, `wczytaj` zapomina też `baza`, bo inaczej różnice wyglądałyby jak skasowanie wszystkiego. Zmieniając model danych, popraw też `synchronizacja.js` i `sprawdzStan`.
- Domy: `DOMY` w `synchronizacja.js` to kolekcje, każda dla osobnego domu (pierwszy `dom`, drugi `domy/drugi/dom`). `chmura.js` po zalogowaniu próbuje ich po kolei, a wpuszczają tylko reguły; wynik pamięta telefon (`menu-i-zakupy-konta`). Nic nie wychodzi, dopóki serwer nie potwierdzi miejsca. Gdy na telefonie zaloguje się konto z innego domu, `wybierzDom` w `app.js` odkłada dane poprzedniego (`menu-i-zakupy-schowek:<dom>`) i przywraca je po powrocie. Trzeci dom: dopisz kolekcję do `DOMY` i do reguł. Pilnuje tego `testy/przegladarka/dwa-domy.cjs`. Znane ograniczenie, wcześniejsze niż domy: zmiana zrobiona bez zasięgu ginie, gdy aplikację zamknie się w tej samej chwili (ułamek sekundy), bo biblioteka zapisuje kolejkę chwilę później.
- Logowanie e-mailem i hasłem; konta zakłada się tylko w konsoli Firebase. Dostęp daje lista UID w regułach (wzór: `firestore.rules`). Prawdziwych UID, e-maili i haseł nie wpisuj do repozytorium.
- Podgląd drugiej osoby: każdy telefon ma w kolekcji `dom` dokument `obecnosc:<id telefonu>` (kto, co teraz edytuje, 10 ostatnich zmian). Nie jest częścią stanu. Zmiany opisuje `opiszZmiany` przy wysyłaniu; więcej niż 3 posiłki naraz to jeden wpis bez dopisków przy daniach.
- Przyciski z `data-tryb` (w `app.js` lista `AKCJE`) działają zależnie od ustawienia. Nowy przycisk losujący albo kasujący dopisz tam.
- `ikony.js`: emoji na liście zakupów, dobierane po nazwie (także dopisków), a gdy się nie uda, po dziale. Kolejność reguł ma znaczenie.
- `dodatki.js`: kod wszystkich niespodzianek, celowo nieczytelny (życzenie użytkownika z 2 stycznia 2027: kod niespodzianek ma być zaciemniony; opisy tutaj, testy i historia zmian mogą je zdradzać, „nie szkodzi”). Nie zmieniaj go ręcznie: `node narzedzia/dodatki.js rozpakuj <plik w scratchpadzie>`, popraw, `node narzedzia/dodatki.js spakuj <ten plik>`, `npm run wersja`. Czytelnej wersji nie zapisuj w repozytorium, a w pozostałych plikach nie pisz o niespodziankach wprost. Są tam: zestawy kolorów `UKRYTE` z ozdobami (style wstawia `start`), ich dźwięki, śnieg, różdżka, papużka, sowa, przebrany piekarnik, Leon i 21:37. Podpisy zdjęć zostały w `zdjecia.js`, bo licencje wymagają autora. Plik uruchamia się przez `new Function`, więc strona z zakazem `unsafe-eval` (CSP) by go zablokowała; GitHub Pages go nie ma.
- Niespodzianka: ikonka Ustawień (piekarnik) przytrzymana 7 s dostaje blond włosy i ciemne okulary, kolejne 7 s to cofa; osobno na telefonie. W zestawie Gryffindor jest wtedy Harrym Potterem (życzenie użytkownika).
- Niespodzianki na liście (życzenia użytkownika): dopisek „Leon” ma ikonkę 🔥, a dopiski dodane o 21:37 są żółte i mają ikonkę kremówki, a „Leon” o tej godzinie płonącą kremówkę (czas z id dopisku; składniki dodane z przepisu nie są dopiskami, więc żółte nie będą).
- `notatniki.js`: rysunki kafelków z listami; kolory i układ w `styl.css` (`.notes`).
- `dzwieki.js`: dźwięki tworzone w telefonie (Web Audio), bez nagrań. Mają być ciepłe i kuchenne: papier, ołówek, młynek do kawy, drewno, szklanka; bez „kosmicznych” pisków (życzenie użytkownika). W `app.js` gra je `zagraj(nazwa, zakupy)`, tylko po działaniu na tym telefonie, nie po zmianach drugiej osoby. Ukryte zestawy kolorów mają własne motywy (klucz = id zestawu); bez melodii z gier i filmów. Nowy ukryty zestaw musi mieć motyw.
- `animacje.js`: ozdoby nad ekranem (`#scena`, przezroczysta dla palca): automat przy losowaniu, ołówek przy odhaczaniu, ptaszek z bazylią i pomidorkami po kupieniu wszystkiego, przypinanie nowej listy, zmiana tygodnia jak w kalendarzu iPhone’a (stary wyjeżdża, nowy wjeżdża, przyciski stoją; obrót kartki użytkownik odrzucił jako mało płynny), kulka lecąca do archiwum, a w tajnych zestawach różdżka i sowa z listem w nagłówku (Gryffindor, życzenie użytkownika), papużka (Papugi faliste) i zachód słońca (Vice City). Dane zmieniają się od razu, nic nie może czekać na animację, a każda sprząta po sobie. Ograniczenie ruchu w telefonie albo ustawienie „Animacje” (`data-bez-ruchu`, także śnieg i przejścia w `styl.css`) wyłącza wszystkie (`testy/przegladarka/animacje.cjs`).
- `zdjecia.js` i `tla/`: zdjęcie w tle do każdego zestawu poza wysokim kontrastem (22 pliki, wszystkie z Wikimedia Commons, z autorem i licencją; część na CC BY i CC BY-SA, więc podpis w Ustawieniach musi zostać). Domyślnie wyłączone (wymaganie użytkownika), włącza się je w Ustawieniach przy kolorach, osobno na telefonie. Plik pobiera się dopiero po włączeniu i `sw.js` trzyma go w osobnym schowku `zdjecia`, więc inne zdjęcie musi mieć inną nazwę pliku. Napisy poza kartami dostają pełne tło w `styl.css` (`[data-zdjecie]`); pilnuje tego `testy/przegladarka/zdjecia.cjs`.
- `kolory.js`: 20 zestawów po trzy kolory (nagłówek, akcent, tło dań); dwa ostatnie to wysoki kontrast dla słabowidzących (jasny i ciemny, niezależnie od trybu telefonu, style pod `data-kontrast`). Test pilnuje kontrastu i zgodności domyślnego zestawu ze `styl.css`. Id usuniętego zestawu dopisz do `DAWNE`. `UKRYTE` to niespodzianki: 7 dotknięć daty aktualizacji w Ustawieniach pokazuje na końcu listy Vice City i Gryffindor, kolejne 7 Epokę lodowcową i Papugi faliste, następne 7 chowa wszystkie. W Epoce lodowcowej pada śnieg na każdym ekranie i nad oknami (`#snieg`; znika przy włączonym w telefonie ograniczeniu ruchu). Vice City ma być stonowane (uwaga użytkownika).
- `dane/przepisy.json`: produkty i przepisy na start. Nowe przepisy z pliku same dochodzą w telefonie. Przepisów z pliku nie da się usunąć w aplikacji, tylko ukryć (`zBazy`); usunięte przed tą zmianą nie wracają. Poprawka w pliku dociera do telefonów, o ile nikt nie zmienił tam tego przepisu; zmienione w telefonie zostają. Aplikacja poznaje to po odciskach dawnych wartości (klucz `poprzednie`), które dopisuje `npm run wersja`, porównując plik z ostatnim commitem: uruchom je przed każdym commitem. Jednostki istniejącego produktu nie wolno zmieniać.
- `narzedzia/wartosci.js`: przybliżone kcal, białko, tłuszcze i węglowodany produktów oraz `policz(przepis, produkty)`. Używane tylko do danych, nie przez aplikację. Przepis z `wartosci: 'wyliczone'` musi się z tym zgadzać (kcal do 5, makro do pełnych gramów; pilnuje tego test). Nowy produkt w takim przepisie dopisz do tabeli.
- `narzedzia/baza.js`: odczyt i zapis `przepisy.json` w stałym układzie (jeden przepis w wierszu) oraz odciski.
- `sw.js`: działanie bez zasięgu. Po każdej zmianie plików uruchom `npm run wersja`, inaczej telefony zostaną przy starej wersji (pilnuje tego test). To samo polecenie wpisuje czas do `aktualizacja.js` (widać go w Ustawieniach). Nowy plik aplikacji dopisz do listy w `narzedzia/wersja.js`.
- `nowosci.js`: numer wersji (od 2.0, zatwierdzony przez użytkownika 2 stycznia 2027) i lista „Co nowego”, prostym językiem, bez niespodzianek i bez wzmianek o drugim domu (życzenie użytkownika). Nowa funkcja podnosi drugą cyfrę (2.1), same poprawki trzecią (2.1.1), duża przebudowa pierwszą. Dopisz wpis przy każdej widocznej zmianie, przed `npm run wersja`.
- `testy/przegladarka/uruchom.sh`: testy w przeglądarce (ok. 15 s), w tym dwa telefony na emulatorze Firebase (opis w pliku). Testy udają poniedziałek albo piątek, bo losowanie i lista pomijają minione dni. Liczby przepisów w `calosc.cjs` popraw po dodaniu nowych. `scenariusze.cjs` sprawdza nietypowe sytuacje (północ, dwie karty, uszkodzone dane), `uszkodzone.cjs` na emulatorze pilnuje, żeby telefon z uszkodzonymi danymi nie skasował wspólnej bazy, a `malpka.cjs` (poza zestawem) klika losowo. Emulator: `npm i firebase-tools@14` poza repozytorium.
- `symulator.html` i `symulator/` (życzenie użytkownika z 2 stycznia 2027): https://szdanuk.github.io/menu-i-zakupy/symulator.html, do ręcznego klikania. Dwa telefony w ramkach uruchamiają prawdziwy `index.html` i `app.js`, a mapa importów podmienia tylko `chmura.js` i `firebase-config.js` na udawane. Zasięg, ponowne uruchomienie, data i wielkość ekranu są do ustawienia, zadania opisuje „Co sprawdzić”. Strona ma ten sam adres co prawdziwa aplikacja, więc `przygotuj` odcina ramki od localStorage, IndexedDB i service workera, a CSP od innych serwerów; wszystko żyje w pamięci strony. Nowy sposób zapisu w aplikacji odetnij też tam, a zmianę funkcji `chmura.js` powtórz w `symulator/chmura.js`. Plików symulatora nie dopisuj do `narzedzia/wersja.js`. O niespodziankach nic tam nie pisz. Pilnuje tego `testy/przegladarka/symulator.cjs`.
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

- Produkt: id, nazwa, jednostka (g, ml, szt., kromki), dział sklepu, czy zwykle jest w domu, `waga` (ile gramów ma jedna sztuka lub kromka), `sztuka` (nazwa sztuki, gdy jednostką są gramy), `kcal` (w 100 g lub 100 ml, a dla sztuk i kromek w jednej; w pliku równe tabeli z `narzedzia/wartosci.js`); `null` w tych polach = skasowane przez człowieka, `alergeny` (lista z 14 unijnych; pusta = żaden, brak pola = nie wiemy). Alergeny przepisu liczą się ze składników.
- Przepis: id, nazwa, posiłki (jeden lub więcej; `i` = „Inne”, np. przetwory, poza losowaniem), poziom (1 szybkie, 2 normalne, 3 pracochłonne), liczba porcji, składniki (produkt + ilość; brak ilości = "do smaku"), opis przygotowania, kcal na porcję (może brakować; `kcalSzacunek: true` = nasz szacunek), źródło (`zrodlo`: nazwa, opcjonalnie miejsce i link https; `wlasne: true` = zmienione w telefonie). Każdy nowy prawdziwy przepis w pliku musi mieć źródło (pilnuje tego test). Pola dodatkowe, bez formularza, zostają przy edycji: `krotkiOpis`, `kategoria` i `podkategoria`, `czas` (minuty: `razem`, `przygotowanie`, `gotowanie`), `temperatura` pieczenia, `zamienniki`, `makro` (gramy na porcję: `bialko`, `tluszcze`, `weglowodany`), `wartosci` (skąd kalorie i makro: `strona`, `przeliczone` ze 100 g, `wyliczone` ze składników). Trudność to `poziom`.
- Osoba: imię, dzienny cel kcal (bez celu = zwykła porcja).
- Dzień planu: data, praca/wolne, pusty (bez losowania i zakupów, dania zapamiętane), a dla każdego posiłku: przepis i czy wybrany ręcznie.
- Ukryte przepisy: `ukryte` (lista id, wspólna dla obu telefonów, dokument `ukryte`). Ukryty przepis nie jest na liście, w wyborze dania ani w losowaniu, ale zostaje w ułożonym już menu. Przepis z pliku można tylko ukryć, dodany w aplikacji ukryć albo usunąć; przykładowe da się usunąć.
- Ulubione (życzenie użytkownika): `ulubione` (lista id, wspólna dla obu telefonów, dokument `ulubione`). Serduszko w oknie przepisu, znak przy nazwie na listach, przycisk „Ulubione” na początku filtrów w Przepisach, pierwsze miejsca w oknie wyboru dania.
- Lista zakupów (`listy`, dokument `lista:<id>`): id, rodzaj (`menu` albo `dodatkowa`), nazwa (może być pusta), `od` i `doDnia` (tylko `menu`), `zmiana`, `przywrocona`, `archiwum` (dzień ręcznego odłożenia), `miejsce` (kolejność po ręcznym przesunięciu; bez niego lista jest na początku), `autor` (imię z Ustawień albo początek e-maila; starsze listy go nie mają), `zamrozone` (produkty z ilościami, tylko lista z menu w archiwum), `kolor` (okładka z `OKLADKI` w `notatniki.js`; brak = zwykła), `wlepka` (ręcznie wybrana kategoria z `kategorie.js` albo `brak`; bez pola dobiera się sama), `napis` (własna wlepka, najwyżej 12 znaków; może brakować), `kupione`, `dopisane`, `usuniete`, `dodane` (produkty z przepisów: `{ id: { produkt, ilosc } }`, ilość dokładna, bez zaokrąglania; może brakować; w bazie ma ten sam kształt), `polaczone` (nazwy list dołączonych, bez własnej; najwyżej 2; może brakować), `sklad` (tylko lista połączona: `listy` to pełne kopie list sprzed połączenia, `ids` to wpisy, które były na niej zaraz po połączeniu; może brakować), `poprawki` (ręczne zmiany ilości: `{ id produktu: różnica }` względem ilości z przepisów; może brakować), `pilne` (`{ wiersz: true }`, wiersz to `k-<id produktu>` albo `d-<id dopisku>`; może brakować).
- Pozycja dopisana ręcznie: nazwa, czy odhaczona, opcjonalnie `ilosc` i `jednostka` (szt., kg, dag, g, l, ml, opak.). Osobno dla każdej listy.
- Słowa do podpowiedzi: `slowa` (`{ klucz: { nazwa, ile, dzien, ukryte } }`, wspólne dla obu telefonów, jeden dokument `slowa`, najwyżej 600). `ile`: razy kupione, `ukryte`: czas „Nie podpowiadaj”.
- Kupiony produkt: zapisana jest ilość z chwili odhaczenia. Gdy potrzeba więcej, produkt wraca na listę.

## Zasady działania

Losowanie jednego posiłku:
1. Weź przepisy pasujące do posiłku. W dzień pracy tylko poziom 1.
2. Pomiń danie, które jest tam teraz, o ile zostaje inne.
3. Unikaj tego samego dania dwa razy jednego dnia, a potem wybierz spośród najrzadziej użytych w tygodniu.
4. Omijaj dania z poprzedniego tygodnia, a z pozostałych wybierz takie, żeby dzień pasował do celów kcal (gdy żadne nie pasuje, jedno z pięciu najbliższych).

Losowanie tygodnia i zakresu dobiera naraz wszystkie wolne posiłki dnia (`losujDzien` w `logika.js`, 80 prób, najniższy koszt: kcal poza celem, 300 za powtórkę w tygodniu, 100 za danie z poprzedniego tygodnia, 10 za danie sprzed dwóch tygodni, 3 za każdy nowy produkt do kupienia, czyli bez produktów „zwykle w domu”, 7 za danie spoza ulubionych, gdy są jakieś ulubione). Ulubione wypadają dzięki temu ok. dwa razy częściej, z celami kcal i bez nich, a lista wydłuża się o 2-4 produkty (symulacja z 2 stycznia 2027; przy 10 zamiast 7 bez celów było to już za często). Przy losowaniu jednego dania ulubione ma dwa losy. Losowanie jednego dania nie patrzy na wspólne produkty. „Pasuje” znaczy: porcje 0,7-1,5 wystarczają, żeby każda osoba z celem trafiła w swój cel. Bez celów działa samo unikanie powtórek. Cele i poprzedni tydzień podaje `wskazowki(stan, tydzień)`. Symulacja z 1 stycznia 2027 (bez kłódek), cele 2000 i 1600: poza celem 1% dni (przed zmianami 58%), ok. 59 produktów do kupienia na tydzień (wcześniej 84); cele 2400 i 1600: 5% dni i ok. 75 produktów. Wyższy koszt produktu albo brak kosztu za dania sprzed dwóch tygodni skraca listę do ok. 54, ale te same dania wracają wtedy co drugi tydzień.

Losować można cały tydzień albo dowolny zakres dat z kalendarza (do 62 dni). Dania ręczne, puste dni i dni, które już minęły, zostają.
Chronione danie (`reczny: true` w planie) ma w Tygodniu kłódkę. Włącza ją wybór ręczny, a przełącza „Nie zmieniaj przy losowaniu” w oknie dania, także dla dań z losowania (decyzja użytkownika).
„Skasuj dania z tygodnia” usuwa wszystkie dania, także ręczne; rodzaj dni i listy zakupów zostają.

Dotknięcie dania w Tygodniu otwiera przepis, a w nim są „Zmień danie” (okno posiłku) i „Usuń danie”; puste miejsce otwiera od razu okno posiłku. „Usuń danie” opróżnia jedną pozycję i działa zależnie od ustawienia kasowania (domyślnie przytrzymanie 1 s); losowanie może ją wypełnić. „Zostaw bez dania” blokuje ją przed losowaniem. W oknie przepisu „Edytuj”, „Ukryj” (albo „Przywróć”) i „Usuń przepis” są pod „Więcej”, zwiniętym przy każdym otwarciu; nowe rzadkie działanie dopisz tam. W oknie posiłku nad listą dań jest tylko szukanie z ✕ (przyklejone u góry) i „Zostaw bez dania” jako pierwszy wiersz; to samo jest w przyciskach pod listą. Kasowanie jest tu tylko dla pozycji „Bez dania”, zwykłe danie usuwa się w oknie przepisu. Źródło, kalorie i pracochłonność są pod nazwą, żeby mieściło się więcej dań (test: co najmniej 6 na iPhonie 13).

Powtórki są możliwe, gdy przepisów jest mniej niż dni.

Przelicznik g/szt.: ilość w przepisie jest zapisana zawsze w jednostce produktu. Gdy produkt ma wagę sztuki, w formularzu można wybrać drugą jednostkę, a przepis i lista zakupów pokazują obie miary.

Kalorie przepisu: puste pole kalorii liczy się ze składników (`policzKalorie`), o ile znane są kalorie wszystkich produktów z ilością. Formularz na żywo pokazuje wynik i to, czego nie policzył. Kalorie wpisane ręcznie mają pierwszeństwo; `wyliczone` liczą się od nowa po zmianie składników albo porcji.

Kalorie:
1. Gdy w Ustawieniach są osoby, zastępują liczbę porcji. Bez osób działa liczba porcji na tydzień.
2. Dzień przeliczamy tylko, gdy ma 3 dania i wszystkie mają kcal: porcja osoby = cel / suma kcal dnia, w granicach 0,7-1,5. Resztę różnicy pokazujemy.
3. Na ekranie przepisu z planu ilości są przeliczone: pełne gramy, sztuki do połówek. Lista zakupów liczy z wartości dokładnych.

Listy zakupów (osobne, nie dzielone tygodniami; wygląd według artefaktu `69374970-55b2-4995-8c45-ae4a9bbe1b74`):
- Zakładka Zakupy pokazuje kafelki-notatniki (`notatniki.js`: lista z menu to drewniana podkładka z klipsem i papierem w kratkę, `.deska`, wybrana przez użytkownika, z klipsem w kolorze zestawu, gdy lista trwa; dodatkowa to notatnik, `.stary`: gruba okładka, kartka w linie, jasna także w trybie ciemnym (uwaga użytkownika), dwa kółka, ołówek; gdy wszystko kupione, zamiast ołówka jest pieczątka „KUPIONE”, życzenie użytkownika, a w archiwum ptaszek), w Gryffindorze księgi czarów. Lista dodatkowa ma w każdym zestawie kolor starego, pożółkłego zeszytu.
- „Lista z menu” ma daty i liczy się na bieżąco z menu, więc zmiana dania zmienia listę, a odhaczenia zostają. Lista dodatkowa (w danych `dodatkowa`, na ekranie „Lista zakupów”, życzenie użytkownika) nie ma dat, są na niej dopiski i produkty dodane z przepisów. Podtytuł listy z menu to „Lista z menu” (życzenie użytkownika), a po nim zawsze zakres dni, nie „ten tydzień” (życzenie użytkownika). Bez własnej nazwy tytułem listy z menu są daty, a dodatkowa dostaje przy zapisie nazwę „Lista zakupów” z datą i godziną.
- „Nowa lista” to przycisk z plusem na dole z prawej, pod kciukiem (wybór użytkownika z trzech wariantów, 2 stycznia 2027); stoi w miejscu, „Cofnij” pokazuje się nad nim, a przy przesuwaniu kafelków i w archiwum go nie ma.
- Listy nie powstają same: „Nowa lista” w Zakupach tworzy tylko listę dodatkową, a lista z menu powstaje tylko w Tygodniu (decyzja użytkownika): „Utwórz listę zakupów” w Tygodniu (napis jest zawsze ten sam, decyzja użytkownika; w minionym tygodniu przycisku nie ma) albo okno wybranych dni. Przed utworzeniem listy z menu aplikacja pyta, podając daty i liczbę produktów (życzenie użytkownika). Każdy przepis ma „Dodaj do listy zakupów”: pyta, na którą trwającą listę, a gdy nie ma żadnej, czy utworzyć nową (dodatkową, z nazwą przepisu). Składniki trafiają tam do pola `dodane` (`skladnikiNaListe`, `dodajNaListe`), na tyle porcji, ile pokazuje okno przepisu, i sumują się z produktami z menu i z innych przepisów; produkt usunięty wcześniej z listy wtedy wraca, a kupiony wraca, gdy potrzeba go więcej. Składniki dodane przed 2 stycznia 2027 zostały dopiskami i się nie sumują, tak samo rzeczy wpisane ręcznie; lista z menu, która ma już to danie, jest oznaczona. Po utworzeniu listy aplikacja zostaje przy kafelkach, a nowy ma znacznik „NEW” (osobno na telefonie, klucz `menu-i-zakupy-nowe-listy`), który znika po wejściu do listy. Gdy dni są już na innej liście, aplikacja ostrzega. Daty i nazwę zmienia ołówek w nagłówku listy, tam też jest usuwanie.
- Trwająca lista liczy się od dziś, miniona w całości. Archiwum: miesiąc po ostatnim dniu, a dodatkowa miesiąc po ostatniej zmianie (`zmiana`); „Przywróć” liczy miesiąc od nowa. Lista z menu w archiwum jest zamrożona (`zamrozListy`): zmiany menu i przepisów jej nie ruszają, a po przywróceniu znowu liczy się z menu. Nic nie usuwa się samo. Archiwum jest wyliczane, nic się nie przenosi; wyjątkiem jest lista odłożona ręcznie (pole `archiwum`).
- Przytrzymanie listy (0,5 s, także prawy przycisk myszy) otwiera menu przy kafelku: „Wyślij”, „Zmień kolor”, „Zmień wlepkę”, „Połącz z inną”, „Przesuń” (przeciąganie albo dotknięcie miejsca docelowego; kolejność wspólna dla obu telefonów), „Przenieś do archiwum”, „Usuń listę” (pyta). Archiwum to miniatury (`miniatura` w `notatniki.js`, `.miniatury`) pogrupowane miesiącami, wyglądające jak stare, przybrudzone notatniki (życzenie użytkownika), każdy ze śladem po kubku z kawą i pognieciony (własne tekstury w `papier/`, tworzy je `narzedzia/papier.py`), bez plam w wysokim kontraście; otwarta lista z archiwum ma na górze „Przywróć” i „Przywróć jako nową listę”. W archiwum menu ma „Wyślij”, „Przywróć”, „Przywróć jako nową listę” (wymaga nazwy; robi listę dodatkową z tymi samymi pozycjami, nieodhaczonymi, produkty jako `dodane`, `kopiaPozycji`, a stara zostaje w archiwum) i „Usuń całkowicie”. „Wyślij” (`tekstListy` w `logika.js`) robi plik txt: do kupienia według działów, na dole kupione; ikonki zależą od ustawienia ikonek. Kolor jest wspólny dla obu telefonów i zmienia tylko okładkę.
- `przeniesListy` przeniosło jednorazowo dawne odhaczenia z tygodni i „wybranych dni” (znacznik `m:listy` w `znane`, stałe id `t-<data>`). Pola `kupione`, `dopisane`, `usuniete` w tygodniu i `zakres` zostały tylko dla starych danych.

Produkty na liście:
1. Dla każdego zaplanowanego posiłku: ilość / porcje przepisu * potrzebne porcje.
2. Dolicz produkty dodane z przepisów (`dodane`), zsumuj po produkcie i dopiero wtedy zaokrąglij w górę.
3. Pomiń produkty usunięte ręcznie z tej listy (można je przywrócić).
4. Pogrupuj według działów.

Odhaczone produkty i dopiski zostają skreślone na swoim miejscu, także te odhaczone na drugim telefonie, a na dół do zwiniętej grupy „Kupione” schodzą dopiero po ponownym wejściu do listy (życzenie użytkownika; `naMiejscu` w `app.js`), a ✕ przy produktach widać dopiero po otwarciu śmietnika obok przełącznika „Lista” / „Kafelki” (życzenie użytkownika; zamknięty = kasowanie zablokowane, po wyjściu z listy zamyka się sam). Przytrzymanie produktu (0,5 s, także prawy przycisk myszy; życzenie użytkownika) otwiera menu (`menuPozycji`): ilość z „−” i „+” (`krokIlosci`: gramy i mililitry do okrągłych 50, a do 100 co 10; sztuki i kromki co 1) albo wpisana, najwyżej 99999 (`MAX_ILOSC`, z własnym komunikatem), „Przywróć” ilość z przepisów i „Usuń z listy”; dopisek ma też „Zmień nazwę”, a produkt „do smaku” i zamrożona lista z archiwum samo usuwanie. Zmiana dotyczy tylko tej listy i jest różnicą, więc nowe danie w menu dolicza swoje. Zmieniona ilość ma przygaszony kolor zestawu (`--zmieniona`, `.zmieniona`), a w wysokim kontraście podkreślenie. Pilnuje tego `testy/przegladarka/pozycja.cjs`. Licznik „Do kupienia” jest w nagłówku, a dopisywanie na stałym pasku na dole (`.dolny`, nad klawiaturą dzięki `--klawiatura`). Licznik „Do kupienia” pomija produkty z grupy „Sprawdź, czy jest w domu”. Na dole każdej listy jest „Wyczyść listę” (życzenie użytkownika; przytrzymanie 1 s, zależnie od ustawienia kasowania, z „Cofnij”). Na liście z menu produkty z menu trafiają wtedy do „Usunięte z listy”, gdzie jest też „Przywróć wszystkie”; nowe danie w menu nie przywraca usuniętych produktów. Pilnuje tego `testy/przegladarka/wyczysc.cjs`. Zwijane części robi `zwijka` w `app.js`.

Łączenie list (życzenie użytkownika, 2 stycznia 2027; `polaczListy` w `logika.js`): „Połącz z inną” w menu listy, wybór drugiej, pytanie, „Cofnij”. Wszystko trafia na wskazaną listę, a dołączona idzie do archiwum bez zmian. Zwykła z listą z menu: zawsze zostaje lista z menu i dalej liczy się z menu. Dwie listy z menu: powstaje nowa zwykła, wspólne dni liczą się raz, obie idą do archiwum. Te same rzeczy się sumują (dopiski także g z kg), a gdy coś jest kupione tylko na jednej, do kupienia zostaje reszta. Stos pokazuje najwyżej 3 listy, a dołączenie czwartej liczy się jako dwie (decyzja użytkownika, `MAX_STOS`). Wygląd wybrał użytkownik: stos notatników ze spinaczem, a pod podkładką z menu zwykły notatnik; okładki pod spodem to cienie (`.polaczona`, `.stos3`).

Rozłączanie list (życzenie użytkownika, 2 stycznia 2027; `rozlaczListe` w `logika.js`): „Rozłącz listy” w menu połączonej listy, pytanie, „Cofnij”. Wracają naraz wszystkie listy ze stosu, także gdy były łączone po kolei i na kafelku widać mniej. Nazwy, kolory, wlepki, ilości i usunięte rzeczy są jak przed połączeniem, lista z menu znowu liczy się z menu; kupione i odznaczone później przechodzi na właściwe listy, a rzeczy dodane po połączeniu zostają na liście, do której dołączano (przy dwóch z menu: na wskazanej). Lista wyjęta wcześniej z archiwum zostaje nietknięta. Listy połączone przed wersją 2.7 nie mają `sklad`, więc nie mają tej opcji. Pilnują tego `testy/rozlaczanie.test.js` i `testy/przegladarka/laczenie.cjs`.

Zajęta nazwa listy (życzenie użytkownika): przy tworzeniu i zmianie nazwy `zWolnaNazwa` pyta, czy dodać numer („Sobota (2)”), czy wpisać inną; porównuje z trwającymi listami, bez archiwum i bez wielkości liter. Nazwa z datą i godziną numeruje się sama. Obu rzeczy pilnuje `testy/przegladarka/laczenie.cjs`.

Żółta wlepka z kategorią na notatniku (pomysł użytkownika, 2 stycznia 2027; wariant B z lekkim kątem według jego obrazka; `kategorie.js`): spożywcze, drogeria, chemia (domowa, osobno od 2.6, prośba użytkownika; lista mieszana z drogerią dostaje tę z dwóch, do której pasuje więcej rzeczy), apteka, budowlane, sportowe, dla zwierząt, dla dziecka, ogród. Pojawia się od 3 rzeczy, gdy co najmniej 80% pasuje do jednej kategorii (próg użytkownika, wcześniej 2/3), a gdy żadna tyle nie ma, wlepki nie ma (użytkownik wycofał się z wlepki „różne”); kupione też się liczą, nierozpoznane liczą się do całości. Ręcznie: przytrzymanie listy, „Zmień wlepkę” (wspólne dla obu telefonów). Nie może zasłaniać napisów ani ołówka (wymaganie użytkownika), dlatego stoi w układzie kartki. W archiwum jej nie ma. Własna wlepka (życzenie użytkownika, np. „LIDL”; pole `napis`): jedna na listę, niebieska, obok kategorii, a gdy się nie mieści, nad nią; w tym samym oknie wpisuje się napis albo dotyka użytego na innej liście. Przy łączeniu zostaje ta z listy docelowej, a gdy jej nie ma, przechodzi z dołączonej. Słowa w `slowa.js` są podzielone na te same kategorie. Pilnuje tego `testy/przegladarka/wlepki.cjs`.

Przełącznik „Lista” / „Kafelki” na górze otwartej listy (życzenie użytkownika, 2 stycznia 2027; osobno na telefonie, klucz `menu-i-zakupy-uklad`, domyślnie lista): te same pozycje w siatce `.kafle`, z dużą ikonką; dotknięcie odhacza, przytrzymanie otwiera menu. Pilnuje tego `testy/przegladarka/kafle.cjs`.

Podpowiedzi przy dopisywaniu (pomysł użytkownika, 2 stycznia 2027; `podpowiedzi` w `logika.js`): pasek nad polem, dotknięcie dodaje, rzecz już czekająca na liście ma ptaszek i się nie dodaje. Kolejność: nazwy zaczynające się od wpisanych liter, wśród nich najczęściej kupowane, potem najkrótsze. Źródła: kupione rzeczy (`slowa`; uczy odhaczenie, a nie wpisanie, żeby nie zapamiętywać pomyłek), produkty z przepisów i startowa baza `slowa.js` (ok. 590 nazw bez marek). Przytrzymanie ma „Nie podpowiadaj”; słowo wraca, gdy ktoś wpisze je ponownie i kupi. „Kawa 2” zapisuje się jako Kawa, 2 szt. (życzenie użytkownika; `rozbijDopisek`, także „1,5 kg”, „2 x”), a liczby należące do nazwy („Mleko 3,2%”, „Omega 3”, „Śmietana 18”) zostają. Ilość dopisku zmienia się po przytrzymaniu, jak produktu. Pilnuje tego `testy/przegladarka/podpowiedzi.cjs`.

„Pilne!” (życzenie użytkownika, 2 stycznia 2027; wariant A wybrany z dwóch): opcja w menu przytrzymanego produktu, przy włączonej „Już nie pilne”. Pogrubia nazwę i dodaje czerwony wykrzyknik w obu widokach listy, a na kafelku listy przy jej nazwie, dopóki zostało coś pilnego do kupienia (`maPilne`). Kolejność się nie zmienia. Po odhaczeniu znak znika, ale zapis zostaje, więc cofnięte odhaczenie go przywraca. Wspólne dla obu telefonów, przechodzi przy łączeniu i rozłączaniu list, kasuje je „Wyczyść listę”, a w archiwum go nie widać. Pilnuje tego `testy/przegladarka/pilne.cjs`.

Kalendarz w Tygodniu służy do losowania na wybrane dni i do zrobienia z nich listy; dni nie są zapamiętywane.

Wyszukiwarka przepisów szuka w nazwie, źródle, kategorii i składnikach, bez polskich znaków i z inną końcówką słowa. „Wysokobiałkowe” znajduje dania z co najmniej 20 g białka i 20% energii z białka. W Przepisach filtr posiłku oraz pod przyciskiem „Filtry” pracochłonność, wysokobiałkowe i źródło mają wielokrotny wybór (wybory nie są zapamiętywane po zamknięciu): w grupie wystarczy jedno pasujące zaznaczenie, a grupy i szukanie działają razem. „Wyczyść filtry” kasuje wszystkie.

Składnik przepisu wybiera się w oknie z wyszukiwarką (`oknoSkladnika`, `szukajProduktow`): najpierw nazwy zaczynające się od wpisanej frazy, „Dodaj nowy” (z wpisaną nazwą) i „Anuluj” są nad listą i pod nią, a po wyborze kursor przechodzi do ilości. Lista „Produkty” też ma szukanie.

Zasady ergonomii (wprowadzone po analizie z 1 stycznia 2027 na prośbę użytkownika; wersja sprzed nich to commit `1d9077a`, gdyby chciał je cofnąć). Pilnuje ich `testy/przegladarka/ergonomia.cjs`:
- Po losowaniu, kasowaniu, archiwizowaniu i usuwaniu pasek na dole ma przez 7 s „Cofnij”. Takie działanie opakuj w `zCofaniem(tekst, zrob)`; cofa tylko zmienione tygodnie i listy, a następna zmiana kasuje tę możliwość.
- Przesunięcie palcem w bok w Tygodniu zmienia tydzień (życzenie użytkownika): treść idzie za palcem, za krótki ruch ją cofa. Nie działa przy samej krawędzi ekranu (gest „wstecz” telefonu) ani po powiększeniu ekranu palcami. Pilnuje tego `testy/przegladarka/gest.cjs`.
- Nad datami tygodnia jest rok i numer tygodnia (`numerTygodnia`, ISO; na przełomie roku oba lata).
- Po północy `sprawdzDzien` przestawia „dziś” i tydzień także w aplikacji, która leżała w tle (czeka na zamknięcie okna).
- W bieżącym tygodniu dzisiejszy dzień jest pierwszy, a minione są zwinięte na dole.
- Opcje listy (`opcjeListy`) są pod przytrzymaniem kafelka i pod ołówkiem w otwartej liście.
- Przyciski mają co najmniej 44 × 44, a litery co najmniej 14. Rozmiary liter w `styl.css` zapisuj jako `calc(Npx*var(--t))`, inaczej nie powiększą się z ustawieniem.

Gdy telefon pobierze nową wersję aplikacji, pokazuje pasek „Jest nowa wersja aplikacji” z przyciskiem „Odśwież”.

Wygląd „jak aplikacja”: niski nagłówek z samym tytułem i dolny pasek z ikonami stoją w miejscu, treść jest w kartach (`.karta`), okna wysuwają się od dołu, a okna z szukaniem stoją u góry (klawiatura). Dotknięcie obok okna działa jak „Anuluj”. Formularz przepisu ma „Anuluj” także w nagłówku, a o porzucenie zmian pyta tylko, gdy coś zmieniono. Listę produktów otwiera się z Ustawień, a edytuje także z okna wyboru składnika.

## Etapy

1. Prawdziwe przepisy, dodawanie i edycja, ręczne menu, lista zakupów.
2. Wspólna baza dla dwóch telefonów, lista odhaczana na obu.
3. Losowanie i reguły dni pracy oraz weekendu (działa; reguła czeka na potwierdzenie, patrz „Do ustalenia”).
4. Opcjonalnie: gotowanie na dwa dni, ulubione dania.

## Dźwięki: czekają na ocenę użytkownika

Użytkownik uznał obecne, syntezowane dźwięki za kiepskie (wcześniej: „za kosmiczne”, mają się kojarzyć z kuchnią). Mają być domyślnie wyłączone. 1 stycznia 2027 dostał do odsłuchu prywatny artefakt „Paczka dźwięków” `1d492402-707e-48bd-9d28-18a8c660e622` z prawdziwymi nagraniami CC0 (58 sztuk, w stronie jako dane base64; pochodzą z paczek npm `game-sound-effects` 0.2.6 i `sfx-brain-kit` 1.0.1) i wkleja wybór w rozmowie. Potem trzeba zastąpić nimi `dzwieki.js`: pliki MP3 mają ok. 1-25 kB, dopisać je do listy w `narzedzia/wersja.js`, a źródła zapisać.

## Ustalone 1 stycznia 2027

- Przepisy są w notatkach lub dokumentach oraz na zdjęciach i kartkach.
- Dwie osoby na dwóch telefonach: tak, przez Firebase w darmowym planie.
- Lista zakupów musi działać bez zasięgu.
- Domyślnie 2 porcje, tyle samo dla każdego posiłku.

## Czeka na użytkownika

- **Zeszyt, braki:** brak czasu i temperatury pieczenia przy pierniczkach z dżemem i babeczkach kokosowych. Babka i szarpaniec mają zostać bez uzupełnień (decyzja użytkownika).
- **Tag `v1.0`** (pierwsza wersja działająca na serwerze, commit `47f871e`): sesja w chmurze nie może wysyłać tagów, zakłada go użytkownik na GitHubie.
- **Zeszyt, założenia do potwierdzenia:** paszteciki (8 porcji, 2 opakowania ciasta), gyros (4 porcje, filet 500 g), ogórki w occie (8 łyżek oliwy). Kalorie pasztecików i gyrosa to szacunek.
- **Zeszyt, ostatnie 14 przepisów:** odczytane liczby potwierdzone przez użytkownika. Liczby porcji i część gramów to założenia, opisane w przepisach. Braki: czas duszenia bigosu, temperatura pieczenia buraków, kiedy dodać groszek.
- **Zeszyt, kolejne 6 przepisów:** sałatka z kurczakiem nie ma w zeszycie żadnych ilości ani przygotowania (wszystko założone, użytkownik potwierdził). Porcje pozostałych to założenia, opisane w przepisach.
- **Spaghetti ze szpinakiem i indykiem (zeszyt):** niedodane, bo to samo danie jest już z Okiem Dietetyka (`spaghetti-awokado-indyk`).
- **Smoothie ze szpinakiem (4 wersje):** dodane jako śniadania, 1 porcja i kalorie to założenie.
- **Gofry z drukowanej książki (6 przepisów, `gofry-*`, s. 164-174):** mają źródło „Zeszyt”, to inna książka niż „Czas na obiad” (te same numery stron), tytuł do podania.
- **Wpisy z bloga okiemdietetyka.pl (19, dodane 1 stycznia 2027):** „garść”, „szklanka” itp. przeliczone na gramy (opisane w przepisach); kalorie z wpisu, a gdy ich brak, szacunek. Na blogu zostały jeszcze desery, śniadania, koktajle i dania z rzadkich składników.
- **Pomidorowe curry z ciecierzycy i kalafiora („Czas na obiad”, s. 101):** wpisane ok. 350 kcal (szacunek, decyzja użytkownika). Książka podaje 431, te same wartości co przy quinotto (s. 97), pewnie błąd w druku.
- **Węgierskie leczo z soczewicą („Czas na obiad”):** brak dołu strony na zdjęciu, więc brak numeru strony, a kalorie to szacunek.
- **Przepisy ze stron (130, dodane 1 stycznia 2027):** liczba porcji bywa założeniem, gdy strona jej nie podaje (jest to napisane w przepisie). Kalorie: 35 ze strony, 28 przeliczonych z wartości na 100 g, 67 wyliczonych ze składników.
- **Strony pominięte:** `mojegotowanie.pl` i `systemformy.pl` (regulaminy zabraniają kopiowania i wykorzystywania treści), `dietoterapia.com` (domena na sprzedaż, bez przepisów). Nie pobieraj z nich bez zgody właściciela. Na kwestiasmaku.com obowiązuje przerwa 10 s między stronami (`robots.txt`).
- **Naleśniki gryczane ze szpinakiem i serami („Czas na obiad”, s. 151):** ze składników wychodzi ok. 690 kcal na porcję, a wpisane jest 472 z książki. Czy w książce są 2 porcje, czy 3?
- **Przykładowe przepisy:** użytkownik usunie je sam, przyciskiem w Przepisach. Szybkich obiadów z prawdziwych przepisów jest już 71.
- **Safari na iPhonie:** nic nie było tam sprawdzane (także klawiatura w oknach z szukaniem, kafelki list i płynność śniegu); zwłaszcza przytrzymanie przycisku, kalendarz i działanie bez zasięgu.

Podgląd na claude.ai (prywatny, bez offline i wspólnej bazy): artefakt `325a5902-0e56-4730-b06a-6b7f20b62a8b`; zmian z 2 stycznia 2027 jeszcze tam nie ma.

Prezentacja z obsługi aplikacji (prywatna, 22 slajdy ze zrzutami, stan na 1 stycznia 2027, celowo bez niespodzianek): artefakt `cb380fd2-97e9-474b-bd07-b5d27f2e564b`. Po większej zmianie wyglądu jej zrzuty będą nieaktualne. Starsza, 14 slajdów (`0ef19016-a072-4d61-81ed-d3772f2b76c8`), jest już nieaktualna.

Podsumowanie 1 stycznia 2027 (prywatny dokument: przebieg dnia, decyzje, błędy, pytania do użytkownika, tekst do nowego czatu): `6bb99d13-d127-4877-a762-c7b1eb1dc368`.

## Pomysły z analizy (czekają na decyzję użytkownika)

Numery z rozmowy z 1 stycznia 2027; punkty 1-7 są zrobione. Liczby pochodzą z symulacji na bazie sprzed dodania 130 przepisów ze stron, więc przed pracą trzeba je policzyć od nowa.

5. Krótsza lista zakupów dzięki wspólnym składnikom: zrobione (bez obiadów na dwa dni i powtarzania śniadań).
6. Losowanie pilnuje kalorii: zrobione.
7. Mniej powtórek z poprzedniego tygodnia: zrobione.
8. Przekąska lub deser jako czwarty posiłek.
9. Tydzień: dzisiejszy dzień na górze, dotknięcie dania otwiera przepis: zrobione.
10. Zakupy: informacja, do którego dania jest produkt (kupione na dole i licznik są zrobione).
11. Cofanie losowania i kasowania: zrobione.
12. Zdjęcie w tle do każdego zestawu kolorów: zrobione.

## Praca z użytkownikiem

- Pisz po polsku, prosto. Zmiany wysyłaj od razu na `main`, bez pull requestów.
- Decyzja użytkownika z 1 stycznia 2027: zanim dojdą nowe funkcje, najpierw usprawniamy to, co jest.

## Do ustalenia

- Czy potwierdzacie regułę: w dzień pracy dania szybkie, w wolny dowolne? (przed etapem 3)

## Wskazówki techniczne (propozycja)

- Zacznij od aplikacji webowej dodawanej do ekranu początkowego (PWA). Nie wymaga App Store.
- Losowanie i sumowanie składników trzymaj w osobnych funkcjach bez interfejsu i pokryj testami.
- Przepisy trzymaj w pliku JSON w repozytorium, dopóki nie ma wspólnej bazy.
- Przy wspólnej bazie potrzebne jest logowanie i serwer. Wybór usługi uzgodnij, podając koszt.
- Nie umieszczaj haseł ani kluczy w repozytorium. Wyjątek: `firebase-config.js`, te ustawienia są z założenia jawne.
