// Przybliżone wartości odżywcze produktów: kcal, białko, tłuszcze, węglowodany przyswajalne.
// Na 100 g (albo 100 ml), a gdy produkt liczy się w sztukach lub kromkach: na jedną.
// Służą do wyliczania przepisów bez podanych kalorii i do sprawdzania gramatur. Przypraw nie liczymy.
const T = `
jajka 78 6.9 5.4 .4|mleko 50 3.4 2 4.9|twarog 133 18.7 4.7 3.7|twarog-chudy 99 19.8 .5 3.5|ser 350 26 27 1|smietana 185 2.5 18 3.6|maslo 740 .7 82 .7|chleb 80 2.5 .6 16|tortilla 185 5 4.5 31|platki 372 13 7 60
makaron 355 12 1.5 72|ryz 350 7 .7 78|maka 345 10.5 1.2 72|passata 33 1.5 .2 5.5|kurczak 102 22 1.5 0|mielone 230 18 17.5 0|schab 130 22 4.5 0|cebula 38 1.2 .3 7|pomidor 27 1.3 .3 4.8|ogorek 25 1.2 .2 4.5
ziemniaki 77 1.9 .1 17|papryka 43 1.8 .6 7|salata 30 2.5 .5 4|banan 107 1.3 .4 25|olej 825 0 92 0|oliwa 884 0 100 0|czosnek 7 .3 0 1.5|cebula-czerwona 38 1.2 .3 7|kolendra 23 2.1 .5 2|limonka 15 .3 .1 3
bazylia 23 3.2 .6 1.5|natka 40 4 .6 5|rukola 25 2.6 .7 2|szpinak 23 2.9 .4 1.5|batat 86 1.6 .1 20|dynia 40 1.3 .3 8|cukinia 17 1.2 .3 2.5|seler-naciowy 16 .8 .2 2|marchewka 28 .7 .2 5.5|pomidorki 20 1 .2 3.5
ryz-czerwony 350 7.5 2.5 72|fasola-czerwona 98 6.9 .6 13|kukurydza 86 2.9 1.2 14.5|maka-gryczana 345 11 3 66|maka-owsiana 385 13 7 63|pomidory-suszone 215 5 14 13|pomidory-krojone 22 1.2 .2 3.5|koncentrat 92 5 .5 16|oliwki 145 1 14.5 2.5|kapary 25 2.4 .9 2
makaron-soczewica 340 25 2 50|spaghetti-pelne 345 13 2.5 63|tunczyk 108 25 .9 0|cheddar 403 25 33 1.3|gorgonzola 353 21 29 1|mozzarella 163 19 9 1.5|feta 265 15 22 2|tofu-bazyliowe 145 14 9 2.5|cukier-trzcinowy 395 0 0 98|olej-kokosowy 885 0 100 0
syrop-klonowy 265 0 0 66|maka-orkiszowa 345 13 2 67|kakao 330 20 13 20|owoce-jagodowe 45 1 .5 8|daktyle 280 2.5 .4 65|skrobia 340 .2 0 84|ricotta 150 9 11 4|miod 320 .3 0 80|mieta 45 3.5 .8 5|maliny 43 1.3 .5 5.5
borowki 57 .7 .3 12|awokado 230 2.8 21 3|maka-ciecierzyca 370 21 6 54|hummus 240 7.5 17 12|tahini 620 20 55 10|kasza-jaglana 350 10.5 3 70|maka-jaglana 355 11 3 72|siemie 300 33 9 5|mleko-ryzowe 50 .2 1 10|krewetki 80 18 .7 .2
pieczarki 22 2.7 .4 1.5|bulka-tarta 358 11 2.5 70|ciasto-francuskie 1050 15 66 95|ogorki-gruntowe 14 .7 .1 2.2|ocet 20 0 0 .5|cukier 400 0 0 100|czosnek-glowki 60 2.5 .2 13|korniszony 4 .2 0 .7|kapusta-pekinska 130 10 2 18|ketchup 105 1.2 .2 24
majonez 700 1.3 76 2.5|truskawki 33 .7 .4 6|spirytus 530 0 0 0|wodka 220 0 0 0|cytryna 25 .7 .2 5|jablka 80 .5 .6 18|jablka-ciasto 50 .4 .4 11|kiwi 45 .8 .4 9|brzoskwinia 55 1 .3 12|siemie-lniane 515 24 42 3
orzechy 640 15 60 12|chia 440 17 31 8|maka-tortowa 348 9.5 1.2 74|cukier-puder 398 0 0 99|mascarpone 400 4.5 41 4|kremowka 287 2.2 30 3.1|ciastka-zbozowe 450 7 17 65|wanilia 5 0 0 1|serek-waniliowy 130 8 5 13|zelatyna 340 85 0 0
kajmak 1650 30 40 290|herbatniki 900 14 30 145|galaretka-malinowa 285 6 0 62|drozdze-instant 350 45 6 25|marmolada 250 .4 0 61|czekolada-gorzka 560 8 37 45|wiorki-kokosowe 660 6 63 10|papryka-zielona 30 1.3 .3 4.5|jogurt 62 4.5 2 6|migdaly 590 21 50 9
indyk 105 23 1.2 0|imbir-swiezy 80 1.8 .8 16|sos-sojowy 60 8 0 6|sezam 585 18 50 10|komosa 368 14 6 57|mleczko-kokosowe 160 1.5 16 3|ananas 52 .5 .1 12|ogorki-kiszone 8 .6 .1 1|fasola-biala 95 6.5 .5 14|koper 40 3 1 4
jarmuz 40 3.3 .8 4|ciecierzyca 125 7 2.5 17|pstrag-wedzony 145 24 5 0|buraki 43 1.8 .1 8|musztarda 140 6 8 8|bulka-zytnia 180 6 1.5 34|miks-ziaren 170 6 2.5 28|pomarancza 80 1.5 .3 17|pestki-dyni 565 28 47 8|dorsz 78 18 .6 0
brukselka 43 3.5 .3 5|makaron-pelny 345 13 2.5 63|losos 205 20 13.5 0|baklazan 65 2.7 .5 8|pietruszka-korzen 50 2.6 .5 7|pomelo 38 .8 0 9|poledwica-wolowa 115 21 3.5 0|brokuly 32 3 .4 3|mandarynki 32 .5 .1 7|cukier-wanilinowy 64 0 0 16
puree-dynia 35 1.2 .3 6.5|mak 500 20 42 10|sucharki 400 11 6 74|margaryna 700 .3 78 .5|dzem 160 .4 0 39|dzem-porzeczkowy 160 .4 0 39|bakalie 320 3 2 72|budyn 135 .3 0 33|kandyzowane 320 .3 .2 79|rum 230 0 0 0
zurawina 46 .4 .1 9|czekolada-biala 550 7 32 58|kremowka-36 340 2 36 3|herbatniki-spod 450 7 15 70|galaretka-przezroczysta 285 6 0 62|galaretka-czerwona 285 6 0 62|tagliatelle 360 13 3 70|grana-padano 390 33 28 0|parmezan 395 34 28 1|rzodkiewki 16 1 .2 2.5
nerkowce 570 18 45 28|maslo-orzechowe 610 26 50 13|kurki 35 2 .5 4|bulion 6 .4 .2 .6|wino-biale 75 0 0 1|rozmaryn 100 3 5 10|szynka-wieprzowa 180 19.5 11.3 0|groszek 75 5 .5 12|karkowka 230 17 18 0|kielbasa 290 16 25 1
kapusta-kiszona 18 1 .2 2.5|boczek 470 13 46 .5|mielone-wolowe 200 20 13.5 0|mielone-wieprzowe 250 17 20 0|wino-czerwone 80 0 0 1|kura 1200 120 80 0|seler-korzen 40 1.5 .3 6|por 65 3 .4 12|kostka-rosolowa 20 1 1 1.5|mix-salat 18 1.4 .2 2
ocet-balsamiczny 90 .5 0 17|platki-kukurydziane 372 7.5 .9 82|granat 150 3 2 28|zupka-chinska 280 6 11 39|halloumi 320 22 25 2|oliwki-zielone 145 1 14.5 2.5|chili-swieze 5 .3 0 .8|soczewica-czerwona 345 24 1.5 55|soczewica-czarna 345 24 1.5 53|mango 130 1.5 .7 28
wolowina-chuda 130 22 4.5 0|pasta-curry-zolta 150 3 8 15|pasta-curry-zielona 130 2 7 13|groszek-mrozony 75 5.5 .5 10|makaron-soba 345 13 1.5 68|pistacje 580 20 47 17|olej-sezamowy 825 0 92 0|ryz-brazowy 350 7.5 2.7 72|slonecznik 590 21 51 12|tofu 125 13 7.5 1.5
szczypiorek 30 3 .7 2|losos-wedzony 170 22 9 .5|bulgur 345 12 1.5 65|szparagi 20 2.2 .1 2|papryka-zolta 40 1.5 .3 7.5|makaron-ryzowy 355 6.5 .7 80|platki-drozdzowe 350 48 5 20|makaron-ciecierzyca 350 20 6 47|orzechy-wloskie 665 15 64 7|fasola-czarna 115 8 .5 17
jogurt-kokosowy 110 1 9 5|poledwiczka-wieprzowa 110 21.5 2.7 0|groszek-cukrowy 40 2.8 .2 5|ocet-ryzowy 30 0 0 6|kalafior 25 1.9 .3 3|czarnuszka 450 18 35 15|kasza-gryczana 345 12.5 3 67|chrzan 80 2.5 1.5 12|kielbaski-roslinne 220 18 14 5
skyr 62 11 0 4|skyr-waniliowy 78 9.5 0 9.5|serek-wiejski 80 11.5 3 2.5|serek-smietankowy 240 6 22 4|twarozek-kremowy 85 9 3.5 3.5|pudding-waniliowy 80 10 1.5 7.5|jogurt-grecki 120 4.5 10 4|maslanka 42 3.3 1 4.7|mozzarella-zwykla 250 18 19 1.5|bagietka 680 23 4 135
bulka-burger 200 6 3.5 35|tortilla-pelna 180 5.5 4.5 27|pinsa 700 21 13 122|muszle-taco 60 .9 2.8 7.8|bulka 160 5 1 32|biszkopty 390 8 4 80|kurczak-udka 125 19 5.5 0|kurczak-nogi 130 12 9 0|indyk-mielony 130 20 5.5 0|wolowina-gulasz 130 21 5 0
kielbasa-biala 270 15 23 1|szynka-parmenska 245 27 15 0|szynka-drobiowa 110 20 3 1|salami 430 21 38 1|pstrag 190 32 6.5 0|owoce-morza 80 15 1 3|anchois 190 26 9 0|fasolka 31 1.8 .2 4.5|kapusta-biala 27 1.4 .2 4.5|kapusta-czerwona 30 1.5 .2 5
kalarepa 45 2.8 .2 6.5|botwinka 90 6 .5 14|salata-rzymska 50 3.5 .9 5|salata-lodowa 55 3.5 .5 8|kielki-mung 30 3 .2 4|sliwki 46 .7 .3 10|wisnie-mrozone 50 1 .3 10|boczniaki 33 3.3 .4 4|gnocchi 155 4 .5 33|makaron-orzo 355 12 1.5 72
lasagne-platy 355 12 1.5 72|makaron-spaghetti 355 12 1.5 72|kasza-peczak 345 9 1.7 70|kasza-jeczmienna 345 9 1.7 70|kasza-manna 350 10 1 73|ryz-risotto 350 7 .6 79|ciecierzyca-sucha 365 20 5.5 50|fasola-sucha 335 22 1.5 48|soczewica-zielona 345 24 1.5 52|krem-pistacjowy 580 10 40 45
erytrol 0 0 0 0|amaretto 290 0 0 30|oreo 475 5 20 69|rodzynki 305 3 .5 70|zurawina-suszona 325 .2 1 78|maslo-migdalowe 620 21 55 10|pesto-czerwone 330 4 32 6|sos-bbq 160 1 .5 37|sos-teriyaki 110 3 0 24|sos-rybny 50 9 0 3
sos-chili-slodki 200 .5 .5 48|sriracha 120 2 1 24|harissa 100 3 5 8|pasta-curry-czerwona 120 3 7 10|pasta-tamaryndowa 240 2 .5 57|ajvar 110 1.5 8 7|zakwas-zurek 25 .8 .2 4.5|napoj-roslinny 42 3 1.8 3|frytki 150 2.5 5 23|warzywa-chinskie 35 2 .4 5
szpinak-mrozony 25 2.9 .4 1.5|galaretka-wisniowa 285 6 0 62|galaretka-truskawkowa 285 6 0 62|smalec 890 0 99 0|trawa-cytrynowa 5 .1 0 1|chleb-tostowy 81 2.5 1.2 15
`;
export const WARTOSCI = Object.fromEntries(T.trim().split(/[|\n]/).map(w => { const [id, ...l] = w.trim().split(/\s+/); return [id, l.map(Number)]; }));
const ZA_100 = ['g', 'ml'];
// [kcal, białko, tłuszcze, węglowodany] na jedną porcję. Składniki bez ilości się nie liczą.
export function policz(przepis, produkty) {
  const s = [0, 0, 0, 0];
  for (const { produkt, ilosc } of przepis.skladniki) {
    const w = WARTOSCI[produkt];
    if (ilosc === null || (!w && produkty[produkt].dzial === 'Przyprawy')) continue;
    if (!w) throw new Error(`Brak wartości odżywczych: ${produkt}`);
    for (let i = 0; i < 4; i++) s[i] += w[i] * ilosc / (ZA_100.includes(produkty[produkt].jednostka) ? 100 : 1);
  }
  return s.map(x => x / przepis.porcje);
}
