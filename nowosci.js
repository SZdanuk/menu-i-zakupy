// Numer wersji dla ludzi i lista „Co nowego” w Ustawieniach, najnowsza na początku.
// Nowa funkcja: druga cyfra (2.1). Same poprawki: trzecia (2.1.1). Duża przebudowa: pierwsza.
export const NOWOSCI = [
  ['2.8.1', '2027-01-02', ['Przy za dużej ilości produktu na liście aplikacja podaje teraz największą możliwą, a nie prosi o liczbę większą od zera.']],
  ['2.8', '2027-01-02', ['Produkt na liście zakupów możesz oznaczyć jako pilny: przytrzymaj go i wybierz „Pilne!”. Dostaje pogrubioną nazwę i wykrzyknik, także na kafelku listy, dopóki go nie kupisz.']],
  ['2.7.1', '2027-01-02', [
    'Na liście zakupów zamiast „Edytuj” jest śmietnik. Zamknięty: kasowanie zablokowane. Dotknij, a się otworzy i przy produktach pojawią się krzyżyki do usuwania.',
    '„Wyczyść listę” działa teraz także na liście z menu: po przytrzymaniu usuwa wszystko. Produkty z menu można przywrócić w „Usunięte z listy”, także wszystkie naraz.',
  ]],
  ['2.7', '2027-01-02', [
    'Połączone listy można rozłączyć: przytrzymaj listę i wybierz „Rozłącz listy”. Wracają takie jak przed połączeniem, a to, co już kupione, zostaje kupione.',
    'Dotyczy list połączonych od tej wersji. Przy połączonych wcześniej dołączoną listę znajdziesz w archiwum.',
  ]],
  ['2.6', '2027-01-02', ['Na listę możesz przykleić własną wlepkę, np. „LIDL”. Pojawi się obok kategorii. Przytrzymaj listę i wybierz „Zmień wlepkę”.', 'Nowa kategoria wlepek: „chemia”, czyli środki do prania, zmywania i sprzątania.']],
  ['2.5', '2027-01-02', [
    'Listy można łączyć: przytrzymaj listę i wybierz „Połącz z inną”. Te same rzeczy się sumują, a dołączona lista trafia do archiwum.',
    'Połączone listy wyglądają jak notatniki spięte spinaczem.',
    'Gdy nazwa nowej listy jest już zajęta, aplikacja proponuje numer, np. „Sobota (2)”, albo inną nazwę.',
  ]],
  ['2.4', '2027-01-02', ['Gdy wszystko na liście jest kupione, notatnik dostaje pieczątkę „KUPIONE”.']],
  ['2.3.3', '2027-01-02', ['Podpis listy utworzonej z menu to teraz „Lista z menu”.']],
  ['2.3.2', '2027-01-02', ['Wlepka z kategorią pojawia się dopiero, gdy pasuje do niej co najmniej 80% rzeczy na liście.']],
  ['2.3', '2027-01-02', [
    'Lista zakupów dostaje żółtą wlepkę z kategorią, np. „spożywcze” albo „budowlane”, gdy pasuje do niej większość rzeczy (od 3 na liście).',
    'Inną wlepkę albo jej brak wybierzesz po przytrzymaniu listy: „Zmień wlepkę”.',
    'Podpowiedzi znają też rzeczy budowlane, sportowe i ogrodowe.',
  ]],
  ['2.2', '2027-01-02', ['Na górze listy zakupów wybierasz wygląd: „Lista” albo „Kafelki” z dużymi ikonkami. Telefon zapamiętuje wybór.']],
  ['2.1', '2027-01-02', [
    'Podpowiedzi przy dopisywaniu na listę zakupów: wpisz pierwsze litery i dotknij nazwy. Aplikacja uczy się z tego, co kupujecie.',
    'Przytrzymaj podpowiedź, żeby jej więcej nie pokazywać.',
    'Wpisz „Kawa 2”, a na liście będzie kawa, 2 szt. Ilość zmienisz po przytrzymaniu produktu.',
  ]],
  ['2.0.2', '2027-01-02', ['Na liście zakupów, która nie powstała z menu, jest przycisk „Wyczyść listę”. Działa po przytrzymaniu przez 1 sekundę, a listę można jeszcze przywrócić przyciskiem „Cofnij”.']],
  ['2.0.1', '2027-01-02', [
    'Przycisk „Nowa lista” w Zakupach jest na dole z prawej, pod kciukiem.',
    '„Lista dodatkowa” nazywa się teraz „Lista zakupów”.',
  ]],
  ['2.0', '2027-01-02', [
    'Przytrzymaj produkt na liście zakupów, żeby zmienić ilość, usunąć go albo zmienić nazwę dopisku.',
    'Ulubione dania: serduszko w przepisie, przycisk „Ulubione” w Przepisach i częstsze losowanie.',
    'Składniki dodane z przepisów sumują się z produktami z menu.',
    'Przy wyborze dania mieści się więcej dań na ekranie, a w oknie przepisu rzadsze opcje są pod „Więcej”.',
    'Numer wersji i lista „Co nowego”.',
  ]],
  ['1.0', '2027-01-01', ['Pierwsza wersja: przepisy, menu na tydzień, losowanie i wspólna lista zakupów.']],
];
export const NUMER = NOWOSCI[0][0];
