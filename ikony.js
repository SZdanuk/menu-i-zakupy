// Ikonka (emoji) produktu na liście zakupów, dobrana po nazwie, a gdy nazwa nic nie mówi, po dziale sklepu.
// Wygrywa pierwsza pasująca reguła, więc nazwy złożone („masło orzechowe”) stoją przed prostymi („masło”).
// Wzór to początki słów, a ze spacją na końcu całe słowa; polskie znaki nie mają znaczenia. Używamy emoji sprzed 2022 roku, żeby starsze telefony je miały.
import { bezOgonkow } from './logika.js';
import N from './dodatki.js';

const DZIALY = { 'Warzywa i owoce': '🥬', Pieczywo: '🍞', 'Mięso': '🥩', Ryby: '🐟', 'Nabiał': '🧀', Suche: '🥫', Przyprawy: '🧂', 'Mrożonki': '🧊', Napoje: '🧃' };
export const INNE = '🛒';
const PRZYPRAWY = [['chili|papryka', '🌶️'], ['czosnek', '🧄'], ['cukier', '🍬'], ['kostka', '🍲'], ['oregano|cząber|kolendra|majeranek|liść|tymianek|zioła|bazylia|rozmaryn', '🌿']];
const REGULY = [
  // nazwy złożone
  ['pieluch|oliwka dla dzi|krem na odparz|mleko modyf|kaszka dla|obiadek', '🍼'], ['tabletki przeciw|tabletki na |witamin|magnez|krople|elektrolit|probiotyk|syrop na ', '💊'], ['plastry|bandaż', '🩹'], ['termometr', '🌡️'], ['maszynki', '🪒'],
  ['krem do |krem z filtr|balsam do|dezodor|antypers|lakier do wł|farba do wł|odżywka do wł|maska do wł|pomadka|pianka do gol|płyn micel', '🧴'], ['worki na|worki do śm', '🗑️'], ['mop |szczotka do zam', '🧹'],
  ['odplam|wybielacz|odkamien|nabłyszcz|kostka do wc|mleczko do czy|odśwież|ścierecz|sól do zmyw', '🧼'], ['saszetki dla|przysmaki dla', '🐾'], ['świeczk|podgrzewacz', '🕯️'], ['bateri', '🔋'], ['żarówk', '💡'], ['balony', '🎈'], ['zeszyt|długopis', '✏️'], ['gazeta', '📰'], ['koperty|kartka ur', '✉️'], ['torba na prez|papier do prez', '🎁'],
  ['papier ścier', '🔨'], ['woda utlen', '💊'], ['ziemia do|nawóz|cebulki kw|nasiona kw|nasiona tr', '🌱'], ['przyprawa do', '🧂'], ['winogron', '🍇'], ['sałata masł', '🥬'], ['kaszanka', '🌭'],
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
  ['kajzerk|chałka|pita |grzank|lawasz', '🍞'], ['drożdżówk|pączki', '🍩'], ['ciasto |babka|szarlotk|makowiec', '🍰'], ['wafelk|delicj|krakers|piernik|precel', '🍪'], ['żelki|lizak|krówki|miętówk|guma do żu|bombonier|chałwa', '🍬'], ['baton|ptasie', '🍫'],
  ['pierogi|uszka|kopytka|pyzy|kluski', '🥟'], ['burger', '🍔'], ['nuggets', '🍗'], ['sushi', '🍣'], ['naleśnik|placki', '🥞'], ['zupa |barszcz|żurek', '🍲'], ['napój|lemoniad|tonik|kompot', '🥤'],
  ['kabanos|pasztet|mortadel|baleron|polędwica|żeberk|golonk|kaczk|wątrób', '🥩'], ['makrel|sardynk|paluszki ryb|kawior', '🐟'], ['orzesz|słonecznik|mieszanka stud', '🥜'], ['musli|granola|owsiank', '🌾'], ['groch', '🥫'],
  ['porzeczk|agrest|jeżyn', '🫐'], ['klementyn', '🍊'], ['roszponk|cykori|szczaw|rabarbar|włoszczyzn|karczoch', '🥬'], ['buraczk', '🥕'], ['oregano|lubczyk|estragon|melisa', '🌿'],
  ['sałat|rukol|szpinak|jarmuż|kapust|botwin|seler|kalarep', '🥬'], ['burak|rzodkiew', '🥕'], ['korzeń pietr|pietruszk', '🥕'], ['imbir|chrzan', '🌿'],
];
const gotowe = l => l.map(([w, i]) => [new RegExp(' (' + bezOgonkow(w) + ')'), i]);
const [przyprawy, reguly] = [PRZYPRAWY, REGULY].map(gotowe);
export function ikona(nazwa, dzial = '') {
  const t = ' ' + bezOgonkow(nazwa).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (N.ikona(nazwa)) return N.ikona(nazwa);
  return (dzial === 'Przyprawy' ? przyprawy : reguly).find(([w]) => w.test(t))?.[1] ?? DZIALY[dzial] ?? INNE;
}
