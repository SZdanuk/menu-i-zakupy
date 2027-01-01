# Menu i zakupy

Aplikacja na telefon: z własnej bazy przepisów układa menu na tydzień, a z menu listę zakupów.
Język interfejsu: polski. Musi dobrze działać na iPhonie (Safari).

## Stan na 1 stycznia 2027

- Etap 1 działa na danych przykładowych: dodawanie i edycja przepisów i produktów, ręczne menu, losowanie, lista zakupów, kolejne tygodnie, kopia zapasowa, działanie bez zasięgu.
- Prawdziwych przepisów jeszcze nie ma. Użytkownik prześle notatki i zdjęcia; trzeba je wpisać do `dane/przepisy.json`.
- Aplikacja nie ma jeszcze stałego adresu w internecie (potrzebny do instalacji na telefonie i działania bez zasięgu).
- `prototyp.html` to pierwotny prototyp, zostaje tylko do wglądu.

## Pliki i polecenia

- `logika.js`: zasady bez interfejsu (losowanie, lista, daty, kontrola danych). `app.js`: widoki, zdarzenia, zapis w localStorage.
- `dane/przepisy.json`: produkty i przepisy na start. Nowe przepisy z pliku same dochodzą w telefonie, usunięte nie wracają, a zmiany z telefonu nie są nadpisywane (poprawka w pliku przepisu już wczytanego nie dotrze do telefonu).
- `sw.js`: działanie bez zasięgu. Po każdej zmianie plików uruchom `npm run wersja`, inaczej telefony zostaną przy starej wersji (pilnuje tego test). Nowy plik aplikacji dopisz do listy w `narzedzia/wersja.js`.
- `npm test`: testy. `npm start`: podgląd na http://localhost:8000. Bez zależności i bez budowania.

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
- Przepis: id, nazwa, posiłki (jeden lub więcej), poziom (1 szybkie, 2 normalne, 3 pracochłonne), liczba porcji, składniki (produkt + ilość; brak ilości = "do smaku"), opis przygotowania.
- Dzień planu: data, praca/wolne, a dla każdego posiłku: przepis i czy wybrany ręcznie.
- Pozycja dopisana ręcznie: nazwa, czy odhaczona. Osobno dla każdego tygodnia.
- Kupiony produkt: zapisana jest ilość z chwili odhaczenia. Gdy potrzeba więcej, produkt wraca na listę.

## Zasady działania

Losowanie jednego posiłku:
1. Weź przepisy pasujące do posiłku. W dzień pracy tylko poziom 1.
2. Pomiń danie, które jest tam teraz, o ile zostaje inne.
3. Unikaj tego samego dania dwa razy jednego dnia, a potem wybierz spośród najrzadziej użytych w tygodniu.

Powtórki są możliwe, gdy przepisów jest mniej niż dni.

Lista zakupów:
1. Dla każdego zaplanowanego posiłku: ilość / porcje przepisu * potrzebne porcje.
2. Zsumuj po produkcie i dopiero wtedy zaokrąglij w górę.
3. Pomiń produkty usunięte ręcznie z listy w tym tygodniu (można je przywrócić).
4. Pogrupuj według działów.

## Etapy

1. Prawdziwe przepisy, dodawanie i edycja, ręczne menu, lista zakupów.
2. Wspólna baza dla dwóch telefonów, lista odhaczana na obu.
3. Losowanie i reguły dni pracy oraz weekendu (wstępna wersja jest w prototypie).
4. Opcjonalnie: gotowanie na dwa dni, ulubione dania.

## Ustalone 1 stycznia 2027

- Przepisy są w notatkach lub dokumentach oraz na zdjęciach i kartkach.
- Dwie osoby na dwóch telefonach: tak, ale później (etap 2).
- Lista zakupów musi działać bez zasięgu.
- Domyślnie 3 porcje, tyle samo dla każdego posiłku.

## Do ustalenia

- Czy potwierdzacie regułę: w dzień pracy dania szybkie, w wolny dowolne? (przed etapem 3)
- Gdzie aplikacja ma mieć stały adres?

## Wskazówki techniczne (propozycja)

- Zacznij od aplikacji webowej dodawanej do ekranu początkowego (PWA). Nie wymaga App Store.
- Losowanie i sumowanie składników trzymaj w osobnych funkcjach bez interfejsu i pokryj testami.
- Przepisy trzymaj w pliku JSON w repozytorium, dopóki nie ma wspólnej bazy.
- Przy wspólnej bazie potrzebne jest logowanie i serwer. Wybór usługi uzgodnij, podając koszt.
- Nie umieszczaj haseł ani kluczy w repozytorium.
