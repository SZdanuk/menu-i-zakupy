// Ikonka (emoji) produktu na liście zakupów, dobrana po nazwie, a gdy nazwa nic nie mówi, po dziale sklepu.
// Wygrywa pierwsza pasująca reguła, więc nazwy złożone („masło orzechowe”) stoją przed prostymi („masło”).
// Wzór to początki słów, a ze spacją na końcu całe słowa; polskie znaki nie mają znaczenia. Używamy emoji sprzed 2022 roku, żeby starsze telefony je miały.
import { bezOgonkow } from './logika.js';

const DZIALY = { 'Warzywa i owoce': '🥬', Pieczywo: '🍞', 'Mięso': '🥩', Ryby: '🐟', 'Nabiał': '🧀', Suche: '🥫', Przyprawy: '🧂', 'Mrożonki': '🧊', Napoje: '🧃' };
const INNE = '🛒';
// Kremówka: dopiski z 21:37 (życzenie użytkownika). Takiego emoji nie ma, więc na ekranie jest rysunek, a w wysłanym pliku tekstowym najbliższe emoji.
const CIASTKO = '<path d="M2.500 20.500h21l-.6 3.500H3.100z" fill="#c98736" stroke="#7a4a16" stroke-linejoin="round"/><path d="M3 9.500h20v11H3z" fill="#fff0b8" stroke="#cfa348"/><path d="M3.500 13q5 1.600 9.500 0t9.500 0M3.500 17q5 1.600 9.500 0t9.500 0" fill="none" stroke="#f0d27a"/><path d="M2 9.500l1-4.500h20l1 4.500q-2.800 1.700-5.500 0-2.800 1.700-5.500 0-2.800 1.700-5.500 0-2.700 1.700-5.500 0z" fill="#d99a45" stroke="#7a4a16" stroke-linejoin="round"/><path d="M4 5q0-2 2.500-1.800Q8 1.500 10.500 2.600 13 1 15.500 2.600 18 1.500 19.500 3.200 22 3 22 5q-1.500 1.400-3 .3-2 1.500-4 .2-2 1.300-4 0-2 1.200-4-.2Q5.500 6.400 4 5z" fill="#fff" stroke="#d8cbb8" stroke-width=".6"/>';
const PLOMIENIE = '<path class="plomien" d="M3.800 11.500C2 8 5.400 6.600 4.800 3c3 1.400 3.400 3.300 3.900 4.500C9.200 5 11.300 3.900 11.700.5c3.500 2.400 4.100 5 4.300 6.900 1-1 1.700-2.400 1.500-4.400 3.700 2 5.700 5.200 4.700 8.500z" fill="#ff8420" stroke="#c43d08" stroke-width=".8" stroke-linejoin="round"/><path class="plomien" d="M7.200 11.500C6.500 9.300 8.100 8.600 8.100 7c1.600.9 1.900 1.900 2.300 2.400.6-1.700 2.200-2.500 2.400-4.800 2.100 1.800 2.300 3.700 2.500 4.800 1-.7 1.500-1.400 1.500-2.500 2 1.400 2.800 3 2.200 4.600z" fill="#ffdc4d"/>';
const rysunek = srodek => `<svg viewBox="0 0 26 26" width="26" height="26" style="width:1.18em;height:1.18em">${srodek}</svg>`;
const czyLeon = nazwa => bezOgonkow(nazwa).trim() === 'leon';
// „Leon” o 21:37 ma kremówkę płonącą, bo o innej porze ma sam ogień
export const kremowka = nazwa => rysunek(czyLeon(nazwa) ? `${PLOMIENIE}<g transform="translate(2.600 9.200) scale(.8 .64)">${CIASTKO}</g>` : CIASTKO);
export const kremowkaTekst = nazwa => czyLeon(nazwa) ? '🔥🍰' : '🍰';
const PRZYPRAWY = [['chili|papryka', '🌶️'], ['czosnek', '🧄'], ['cukier', '🍬'], ['kostka', '🍲'], ['oregano|cząber|kolendra|majeranek|liść|tymianek|zioła|bazylia|rozmaryn', '🌿']];
const REGULY = [
  // nazwy złożone
  ['proszek do piecz', '🧁'],
  ['papier|ręcznik|chustecz|serwet', '🧻'], ['mydł|płyn|proszek|tabletk|kapsułki|zmywak|gąbk', '🧼'], ['szampon|żel ', '🧴'], ['pasta do zęb|szczotecz', '🪥'], ['karma|żwirek', '🐾'], ['kwiat', '💐'],
  ['masło orzech|masło migdał|krem pistac|orzech|migdał|pistacj|bakalie|nerkow', '🥜'], ['olej kokos|wiórki kokos|mleczko kokos|kokos', '🥥'],
  ['krewetk|owoców morza', '🦐'], ['łosoś|pstrąg|dorsz|tuńczyk|anchois|śledź|ryba |ryby ', '🐟'], ['kiełki|trawa', '🌿'], ['serek śmiet|kremowy twar', '🧀'], ['olej sez', '🌻'], ['ocet', '🥣'],
  ['śmietan', '🥛'], ['kremówk|tort |sernik|ciastko', '🍰'],
  ['mleko|maślank|kefir|napój rośl|śmietan|kremów', '🥛'], ['jogurt|skyr|pudding|budyń|serek homo', '🍮'],
  ['kawa|kawy|kawę', '☕'], ['herbat[aęy]', '🍵'], ['sok|soki', '🧃'], ['woda|wody|wodę|cola|pepsi', '🥤'], ['piwo|piwa', '🍺'], ['wino|wina', '🍷'], ['spirytus|wódka|rum |likier|whisky', '🥃'],
  ['zupk|makaron ryż|makaron gry|gnocchi', '🍜'], ['makaron|spaghetti', '🍝'], ['frytki', '🍟'], ['warzywa', '🥦'],
  ['ryż|komosa|kasza', '🍚'], ['mąka|mak |płatki|sezam|siemię|czarnuszka|nasiona|pestki|otręb', '🌾'],
  ['ketchup|passata|koncentrat|suszone pomid|pomid|pesto|ajwar', '🍅'],
  ['galaretk|żelatyn|erytrol|cukier', '🍬'], ['ciastk|herbatnik|biszkopt', '🍪'], ['czekolad|kakao|kajmak', '🍫'], ['lody ', '🍦'], ['dżem|marmolad|konfitur', '🍓'], ['miód|syrop', '🍯'],
  ['chrupk|chips|popcorn', '🍿'], ['soda|drożdże|skrobia', '🧁'],
  ['pasta curry|garam|curry', '🍛'], ['harissa|sriracha|sos chili|chili|papryczk', '🌶️'], ['tahini|hummus|sos|musztard|majonez|bulion|zakwas|tamaryn|pasta z', '🥣'],
  ['fasolka|groszek|szparag', '🌱'], ['fasol|ciecierzyc|soczewic|gotowy miks', '🥫'],
  ['sól |pieprz ', '🧂'],
  // pieczywo
  ['tortill|muszle|taco', '🌮'], ['bagiet', '🥖'], ['bułki do burg', '🍔'], ['bułka tarta|sucharki|bułk|chleb|tost', '🍞'], ['pinsa|pinsy|pizz', '🍕'], ['ciasto franc|rogal|croiss', '🥐'],
  // mięso, ryby, nabiał
  ['boczek|salami', '🥓'], ['kiełbas|parówk', '🌭'], ['szynk|karków|schab|wieprz|polędwicz', '🥓'], ['kurczak|indyk|kura|udk', '🍗'], ['woł|stek|mięso', '🥩'],
  ['jaj', '🥚'], ['masło|margaryn|smalec', '🧈'], ['tofu', '🧀'], ['oliwk|kapary|oliwa', '🫒'], ['olej', '🌻'], ['ser|sera|serek|twar|mozzar|parmez|gorgonz|feta|ricott|mascarp|grana pad|hallo', '🧀'],
  // warzywa i owoce
  ['cebul|szczypior|por |pory ', '🧅'], ['czosn', '🧄'], ['ogór|cukini|korniszon|kabacz', '🥒'], ['ziemniak', '🥔'], ['batat', '🍠'], ['marchew', '🥕'], ['papryk', '🫑'], ['kukurydz', '🌽'], ['bakłażan', '🍆'], ['brokuł|kalafior|brukselk', '🥦'],
  ['pieczark|kurki|boczniak|grzyb', '🍄'], ['dyni|dynia', '🎃'], ['awokado', '🥑'], ['kolendr|bazyli|natka|mięta|koper|rozmaryn|tymianek', '🌿'],
  ['banan', '🍌'], ['jabł', '🍎'], ['grusz', '🍐'], ['cytryn|limonk', '🍋'], ['pomarańcz|mandaryn|pomelo|grejpfr', '🍊'], ['truskaw|malin', '🍓'], ['borówk|jagod|owoce', '🫐'], ['wiśni|czereśn|żurawin|granat', '🍒'],
  ['brzoskw|nektaryn|morel', '🍑'], ['ananas', '🍍'], ['mango', '🥭'], ['kiwi', '🥝'], ['winogron|rodzynk|śliwk|daktyl', '🍇'], ['arbuz', '🍉'], ['melon', '🍈'],
  ['sałat|rukol|szpinak|jarmuż|kapust|botwin|seler|kalarep', '🥬'], ['burak|rzodkiew', '🥕'], ['korzeń pietr|pietruszk', '🥕'], ['imbir|chrzan', '🌿'],
];
const gotowe = l => l.map(([w, i]) => [new RegExp(' (' + bezOgonkow(w) + ')'), i]);
const [przyprawy, reguly] = [PRZYPRAWY, REGULY].map(gotowe);
export function ikona(nazwa, dzial = '') {
  const t = ' ' + bezOgonkow(nazwa).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (czyLeon(nazwa)) return '🔥'; // niespodzianka (życzenie użytkownika)
  return (dzial === 'Przyprawy' ? przyprawy : reguly).find(([w]) => w.test(t))?.[1] ?? DZIALY[dzial] ?? INNE;
}
