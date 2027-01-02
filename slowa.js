// Startowa baza słów do podpowiedzi przy dopisywaniu na listę zakupów. Nazwy z przepisów i to, co sami kupujecie, dochodzą osobno (podpowiedzi w logika.js).
// Same zwykłe nazwy rzeczy, bez marek. Kolejność bez znaczenia, powtórek pilnuje test.
// Kategorie są do wlepek na listach (kategorie.js); „inne” nie mają wlepki.
const lista = t => t.trim().split(/\s*[,\n]\s*/);
export const SLOWA_KATEGORII = {
  spozywcze: lista(`
Kawa, Herbata, Woda, Sok, Wino, Ser, Jogurt, Kasza, Mięso, Kurczak, Wołowina, Wieprzowina, Warzywa, Owoce, Przyprawy, Słodycze
Woda niegazowana, Woda gazowana, Sok pomarańczowy, Sok jabłkowy, Sok pomidorowy, Sok marchewkowy, Sok z cytryny, Syrop malinowy, Cola, Cola bez cukru, Napój gazowany, Napój energetyczny, Napój izotoniczny, Lemoniada, Tonik, Kompot, Piwo, Piwo bezalkoholowe, Wino musujące, Cydr, Whisky, Gin, Kawa ziarnista, Kawa rozpuszczalna, Kawa w kapsułkach, Kawa bezkofeinowa, Herbata czarna, Herbata zielona, Herbata owocowa, Herbata miętowa, Rumianek, Melisa, Kakao do picia
Chleb żytni, Chleb pszenny, Chleb razowy, Chleb na zakwasie, Chleb bezglutenowy, Chleb chrupki, Bułki, Kajzerki, Bułki do hot dogów, Bułki maślane, Chałka, Rogale, Croissanty, Drożdżówki, Pączki, Pita, Wafle ryżowe, Grzanki, Lawasz, Ciasto na pizzę, Ciasto kruche
Mleko bez laktozy, Mleko owsiane, Mleko migdałowe, Mleko sojowe, Mleko kozie, Kefir, Zsiadłe mleko, Jogurt owocowy, Jogurt pitny, Jogurt wysokobiałkowy, Śmietana, Śmietanka do kawy, Serek wiejski, Serek topiony, Serek kanapkowy, Serek waniliowy, Ser gouda, Ser edamski, Ser biały, Ser kozi, Ser pleśniowy, Ser camembert, Ser brie, Ser wędzony, Oscypek, Ser w plastrach, Ser tarty, Ser mascarpone, Bita śmietana, Deser mleczny, Masło klarowane, Jajka przepiórcze, Drożdże świeże
Szynka, Szynka drobiowa, Polędwica sopocka, Kabanosy, Parówki, Kiełbasa śląska, Kiełbasa na grilla, Kiełbasa krakowska, Pasztet, Kaszanka, Mortadela, Baleron, Boczek wędzony, Smalec ze skwarkami, Galareta mięsna, Kurczak cały, Skrzydełka z kurczaka, Udka z kurczaka, Wątróbka, Żeberka, Golonka, Mięso na gulasz, Mięso na rosół, Porcja rosołowa, Kaczka, Filet z kaczki, Indyk, Stek wołowy, Kości na zupę, Flaki
Ryba, Ryba wędzona, Łosoś, Dorsz, Makrela wędzona, Śledzie, Śledzie w oleju, Śledzie w śmietanie, Tuńczyk w puszce, Sardynki w puszce, Pstrąg, Krewetki, Paluszki rybne, Paluszki krabowe, Kawior
Sałata masłowa, Roszponka, Pomidory malinowe, Ogórek, Ogórki małosolne, Rzodkiewka, Kapusta, Kapusta włoska, Cebula biała, Cebulka dymka, Czosnek, Ziemniaki młode, Dynia, Fasolka zielona, Bób, Kukurydza, Groszek, Koperek, Szczypior, Pietruszka, Seler, Włoszczyzna, Warzywa na zupę, Papryka czerwona, Szparagi, Karczochy, Cykoria, Rabarbar, Chrzan, Imbir, Pieczarki krojone, Borowiki suszone, Zioła w doniczce, Kiełki
Gruszki, Winogrona, Arbuz, Melon, Nektarynki, Morele, Czereśnie, Wiśnie, Porzeczki, Agrest, Jagody, Jeżyny, Borówki, Grejpfruty, Klementynki, Limonki, Figi, Kokos, Papaja, Kaki, Marakuja, Owoce suszone, Morele suszone, Śliwki suszone, Chipsy jabłkowe
Mąka pszenna, Mąka żytnia, Mąka ziemniaczana, Mąka kukurydziana, Kasza gryczana, Kasza kuskus, Ryż basmati, Ryż jaśminowy, Ryż w woreczkach, Makaron świderki, Makaron penne, Makaron nitki, Makaron do rosołu, Makaron do zupy, Makaron bezglutenowy, Makaron kokardki, Płatki śniadaniowe, Płatki jaglane, Musli, Granola, Otręby, Owsianka
Fasola w puszce, Groszek konserwowy, Kukurydza w puszce, Ciecierzyca w puszce, Groch, Soczewica, Ogórki konserwowe, Papryka konserwowa, Buraczki w słoiku, Szczaw w słoiku, Ananas w puszce, Brzoskwinie w puszce, Mleko w proszku, Mleko skondensowane, Zupa w proszku, Zupa instant, Barszcz czerwony, Barszcz biały, Żurek, Sos do spaghetti, Sos pieczeniowy, Sos sałatkowy, Sos czosnkowy, Sos tysiąca wysp, Sos tabasco, Sos ostrygowy, Oliwki, Pesto, Pasta jajeczna, Sałatka warzywna, Surówka, Grzyby marynowane
Olej rzepakowy, Olej słonecznikowy, Olej lniany, Ocet jabłkowy, Ocet winny, Cukier brązowy, Cukier waniliowy, Cukier w kostkach, Słodzik, Stewia, Budyń, Kisiel, Galaretka, Polewa czekoladowa, Posypka do ciast, Barwnik spożywczy, Masa makowa, Andruty, Blaty tortowe, Biszkopty, Płatki migdałowe
Pieprz, Papryka słodka, Papryka ostra, Przyprawa do kurczaka, Przyprawa do mięsa, Przyprawa do grilla, Przyprawa do ziemniaków, Przyprawa do ryb, Przyprawa do zup, Oregano, Bazylia, Kolendra, Curry, Pieprz ziołowy, Czosnek niedźwiedzi, Sól himalajska, Sól morska, Lubczyk, Estragon, Jałowiec, Gorczyca, Goździki, Gałka muszkatołowa cała, Przyprawa pięciu smaków
Czekolada, Czekolada mleczna, Czekolada z orzechami, Batony, Batoniki zbożowe, Batony proteinowe, Cukierki, Żelki, Lizaki, Krówki, Guma do żucia, Miętówki, Bombonierka, Ciastka, Herbatniki, Pierniki, Delicje, Wafelki, Ptasie mleczko, Chałwa, Sezamki, Krem czekoladowy, Dżem truskawkowy, Powidła śliwkowe, Konfitura, Syrop z agawy, Ciasto, Sernik, Szarlotka, Makowiec, Tort, Babka
Chipsy, Paluszki, Krakersy, Precelki, Popcorn, Nachosy, Chrupki kukurydziane, Orzeszki ziemne, Orzeszki solone, Orzechy laskowe, Orzechy brazylijskie, Orzechy pekan, Pistacje, Mieszanka studencka, Słonecznik, Pestki słonecznika łuskane
Lody, Lody na patyku, Lody waniliowe, Lód w kostkach, Pierogi, Pierogi ruskie, Uszka, Kopytka, Pyzy, Kluski śląskie, Krokiety, Naleśniki, Pizza mrożona, Zapiekanki mrożone, Warzywa mrożone, Warzywa na patelnię, Mieszanka warzywna mrożona, Brokuły mrożone, Kalafior mrożony, Fasolka szparagowa mrożona, Truskawki mrożone, Maliny mrożone, Owoce mrożone, Placki ziemniaczane, Nuggetsy, Sushi, Kotlety sojowe, Burgery, Burgery roślinne, Tofu, Tofu wędzone, Tempeh, Seitan
`),
  drogeria: lista(`
Papier toaletowy, Ręczniki papierowe, Chusteczki higieniczne, Chusteczki nawilżane, Serwetki
Mydło w płynie, Mydło w kostce, Żel pod prysznic, Płyn do kąpieli, Szampon, Odżywka do włosów, Maska do włosów, Lakier do włosów, Farba do włosów, Pasta do zębów, Szczoteczka do zębów, Nić dentystyczna, Płyn do płukania ust, Dezodorant, Antyperspirant, Krem do rąk, Krem do twarzy, Balsam do ciała, Krem z filtrem, Płyn micelarny, Waciki, Patyczki do uszu, Maszynki do golenia, Pianka do golenia, Podpaski, Tampony, Wkładki higieniczne, Pomadka ochronna
`),
  chemia: lista(`
Worki na śmieci, Płyn do naczyń, Tabletki do zmywarki, Sól do zmywarki, Nabłyszczacz do zmywarki, Proszek do prania, Płyn do prania, Kapsułki do prania, Płyn do płukania, Odplamiacz, Płyn do podłóg, Płyn do szyb, Płyn do WC, Kostka do WC, Mleczko do czyszczenia, Odkamieniacz, Płyn do łazienki, Środek do udrażniania rur, Wybielacz, Odświeżacz powietrza, Gąbki do naczyń, Zmywaki, Ściereczki, Rękawiczki gumowe, Mop, Szczotka do zamiatania
`),
  apteka: lista(`
Plastry, Witaminy, Witamina C, Witamina D, Magnez, Tabletki przeciwbólowe, Tabletki na gardło, Syrop na kaszel, Krople do nosa, Termometr, Bandaż, Elektrolity, Probiotyk, Maść na stłuczenia, Woda utleniona, Gaza opatrunkowa, Spray do nosa, Środek odkażający
`),
  budowlane: lista(`
Farba do ścian, Pędzel, Wałek malarski, Taśma malarska, Folia malarska, Wkręty, Gwoździe, Śruby, Kołki rozporowe, Wiertła, Młotek, Śrubokręt, Papier ścierny, Gips, Cement, Gładź szpachlowa, Grunt, Klej do płytek, Płytki, Fuga, Silikon, Pianka montażowa, Uszczelki, Listwy, Panele, Deski, Kłódka, Przedłużacz, Taśma izolacyjna, Rękawice robocze, Zaprawa
`),
  sportowe: lista(`
Piłka do nogi, Piłka do kosza, Hantle, Mata do ćwiczeń, Skakanka, Bidon, Gumy do ćwiczeń, Rakieta do tenisa, Rakietki do badmintona, Lotki, Buty do biegania, Skarpety sportowe, Koszulka sportowa, Strój kąpielowy, Czepek, Okulary do pływania, Dętka, Kask, Śpiwór, Karimata, Kijki trekkingowe, Odżywka białkowa, Kreatyna
`),
  zwierzeta: lista(`
Karma dla kota, Karma dla psa, Saszetki dla kota, Przysmaki dla psa, Przysmaki dla kota, Żwirek dla kota, Karma dla ptaków, Smycz, Obroża, Zabawka dla psa
`),
  dziecko: lista(`
Pieluchy, Chusteczki dla dzieci, Mleko modyfikowane, Kaszka dla dzieci, Obiadek w słoiczku, Mus owocowy, Oliwka dla dzieci, Krem na odparzenia, Smoczek, Butelka dla niemowląt, Śliniak
`),
  ogrod: lista(`
Ziemia do kwiatów, Nawóz do kwiatów, Nawóz do trawy, Doniczki, Nasiona, Sadzonki, Cebulki kwiatów, Konewka, Sekator, Grabie, Łopata, Kora, Rękawice ogrodowe, Wąż ogrodowy, Trawa
`),
  '': lista(`
Żarówka, Baterie, Świeczki, Podgrzewacze, Zapałki, Zapalniczka, Taśma klejąca, Klej, Długopis, Zeszyt, Koperty, Torba na prezent, Papier do prezentów, Kartka urodzinowa, Świeczki na tort, Balony, Kwiaty, Talerzyki papierowe, Kubki papierowe, Słomki, Wykałaczki, Patyczki do szaszłyków, Filtry do kawy, Filtr do wody, Węgiel do grilla, Podpałka do grilla, Tacki do grilla, Gumki recepturki, Gazeta, Papier do pieczenia, Folia aluminiowa, Folia spożywcza, Woreczki śniadaniowe, Woreczki do mrożenia
`),
};
export const SLOWA = Object.values(SLOWA_KATEGORII).flat();
