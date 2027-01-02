// Łączenie list, stos ze spinaczem i pytanie o zajętą nazwę.
const {chromium,devices}=require('playwright'),assert=require('assert');
const D=process.env.ROBOCZY||'/tmp';
(async()=>{const b=await chromium.launch(),err=[];const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));
await p.clock.install({time:new Date('2027-01-04T10:00:00')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');
const start=async()=>{await p.reload();await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');await p.click('[data-zakladka=zakupy]')},S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).listy),N=n=>p.locator(`[data-otworz-liste=${n}]`);
const daj=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy')),l=(id,nazwa,r,x={})=>({id,nazwa,rodzaj:'dodatkowa',zmiana:'2027-01-04',kupione:{},dopisane:r.split(', ').map((n,i)=>({id:id+i,nazwa:n,odhaczona:false})),usuniete:[],autor:'Sebastian',...x});
s.listy=[l('a','Sobota','Kawa, Mleko, Chleb'),l('b','Apteka','Apap, Plastry, Kawa'),l('c','Remont łazienki <b>','Gips, Farba biała, Wkręty'),l('m','','Jajka, Ser, Masło',{rodzaj:'menu',od:'2027-01-04',doDnia:'2027-01-10'}),l('m2','','Ryż, Makaron, Sok',{rodzaj:'menu',od:'2027-01-11',doDnia:'2027-01-17'}),l('k','Kasi','Woda, Cola, Lody')];localStorage.setItem('menu-i-zakupy',JSON.stringify(s))});
const polacz=async(x,y)=>{await N(x).click({button:'right'});await p.click('[data-polacz-liste]');await p.click(`[data-polacz-z="${x} ${y}"]`)},tak=()=>p.click('[data-tak]');
await daj();await start();await N('b').click({button:'right'});await p.click('[data-polacz-liste]');await p.clock.runFor(500);await p.screenshot({path:D+'/lacz1.png'});assert.equal(await p.locator('[data-polacz-z]').count(),5);
await p.click('[data-polacz-z="b a"]');await p.clock.runFor(500);await p.screenshot({path:D+'/lacz2.png'});assert.match(await p.textContent('#okno'),/„Apteka” \(rzeczy: 3\) na listę „Sobota”/);await tak();
assert.match(await N('a').textContent(),/2 połączone listy.*Zostało 5 z 5/s);assert.equal(await N('b').count(),0);assert.equal(await N('a').locator('.spinacz').count(),1);
// cofnięcie przywraca obie listy
await p.click('[data-cofnij]');assert.equal(await N('b').count(),1);assert(!/połączone/.test(await N('a').textContent()));assert((await S()).every(l=>!l.polaczone&&!l.archiwum));
await polacz('b','a');await tak();await polacz('c','a');await tak();assert.match(await N('a').textContent(),/3 połączone listy/);
// z menu: kierunek nie ma znaczenia, zostaje lista z menu
await polacz('m','k');assert.match(await p.textContent('#okno'),/„Kasi”.*na listę „4 – 10 sty”/);await tak();assert.match(await N('m').textContent(),/Lista z menu, 4 – 10 sty\+ Kasi/);assert.equal(await N('k').count(),0);
await p.clock.runFor(8000);await p.evaluate(()=>scrollTo(0,0));
const nachodzi=()=>p.evaluate(()=>{const zle=[];for(const n of document.querySelectorAll('.polaczona')){const s=n.querySelector('.spinacz').getBoundingClientRect();for(const q of['b','small']){const r=document.createRange();r.selectNodeContents(n.querySelector(q));for(const t of r.getClientRects())if(t.right>s.left+5&&t.left<s.right&&t.top+3<s.bottom&&t.bottom>s.top)zle.push(n.dataset.otworzListe+' '+q)}}if(document.documentElement.scrollWidth>innerWidth)zle.push('szerokość');return zle});
await p.screenshot({path:D+'/lacz3.png',fullPage:true});const w=[await nachodzi()];
for(const [k,t,sz,cs] of[['pomidor','najwiekszy',320],['kontrast-ciemny','',390],['gryffindor','',390],['pomidor','',390,'dark']]){await p.emulateMedia({colorScheme:cs??'light'});await p.setViewportSize({width:sz,height:664});await p.evaluate(([k,t])=>{localStorage.setItem('menu-i-zakupy-kolor',k);localStorage.setItem('menu-i-zakupy-tekst',t)},[k,t]);await start();await p.screenshot({path:`${D}/lacz-${k}-${sz}${cs??''}.png`,fullPage:true});w.push(await nachodzi())}
assert.deepEqual(w,[[],[],[],[],[]]);await p.emulateMedia({colorScheme:'light'});await p.evaluate(()=>localStorage.setItem('menu-i-zakupy-kolor','pomidor'));await start();
// czwarta lista: stos liczy się jako jedna; z otwartej listy też można połączyć i zostaje się na wspólnej
await N('a').click();assert.equal(await p.textContent('#dolaczone'),'Dołączone: Apteka i Remont łazienki <b>');await p.click('#zmien-liste');await p.click('[data-polacz-liste]');await p.click('[data-polacz-z="a m"]');await tak();assert.match(await p.textContent('#dolaczone'),/^Dołączone: Sobota$/);assert.match(await p.textContent('#gora'),/4 – 10 sty/);await p.screenshot({path:D+'/lacz4.png'});await p.click('#wstecz-lista');
// dwie listy z menu: uprzedza i robi zwykłą
await polacz('m2','m');assert.match(await p.textContent('#okno'),/już jej nie zmienią/);await tak();assert.match(await p.textContent('.notatniki'),/Menu 4 – 10 sty.*połączone listy/s);assert.equal(await p.locator('.notes').count(),1);await p.click('[data-cofnij]');assert.equal(await p.locator('.notes').count(),2);
// jedna lista: nie ma z czym łączyć
await daj();await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy'));s.listy=s.listy.slice(0,1);localStorage.setItem('menu-i-zakupy',JSON.stringify(s))});await start();await N('a').click({button:'right'});assert.equal(await p.locator('[data-polacz-liste]').count(),0);await p.mouse.click(5,5);
// rozłączanie: wszystkie listy wracają, kupione zostaje kupione, nowe zostaje na docelowej, „Cofnij” łączy z powrotem
await daj();await start();await N('b').click({button:'right'});assert.equal(await p.locator('[data-rozlacz-liste]').count(),0);await p.mouse.click(5,5);
await polacz('b','a');await tak();await polacz('c','a');await tak();await N('a').click();await p.fill('#dopisek','Lody');await p.press('#dopisek','Enter');await p.locator('.zakup label',{hasText:'Plastry'}).click();await p.click('#wstecz-lista');
await p.clock.runFor(8000);await N('a').click({button:'right'});await p.clock.runFor(500);await p.screenshot({path:D+'/rozlacz1.png'});assert(await p.evaluate(()=>{const r=document.querySelector('#okno').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));
await p.click('[data-rozlacz-liste]');await p.clock.runFor(500);await p.screenshot({path:D+'/rozlacz2.png'});assert.match(await p.textContent('#okno'),/„Sobota”, „Apteka” i „Remont łazienki <b>”.*na liście „Sobota”/);await tak();
const ile=async n=>(await N(n).textContent()).match(/Zostało \d+ z \d+/)[0];assert.deepEqual([await ile('a'),await ile('b'),await ile('c')],['Zostało 4 z 4','Zostało 2 z 3','Zostało 3 z 3']);assert.equal(await p.locator('.polaczona').count(),0);await p.clock.runFor(500);await p.screenshot({path:D+'/rozlacz3.png'});
await p.click('[data-cofnij]');assert.match(await N('a').textContent(),/3 połączone listy/);assert.equal(await N('b').count(),0);
// z otwartej listy: wraca do kafelków
await N('a').click();await p.click('#zmien-liste');await p.click('[data-rozlacz-liste]');await tak();assert.equal(await N('b').count(),1);
await daj();await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy'));s.listy=s.listy.slice(0,1);localStorage.setItem('menu-i-zakupy',JSON.stringify(s))});await start();
// zajęta nazwa: numer albo inna nazwa
const nowa=async n=>{await p.click('#nowa-lista');await p.fill('#l-nazwa',n);await p.press('#l-nazwa','Enter')},naz=async()=>(await S()).map(l=>l.nazwa);
await nowa('sobota');assert.match(await p.textContent('#okno'),/Masz już listę „sobota”/);await p.clock.runFor(500);await p.screenshot({path:D+'/lacz5.png'});await p.click('[data-z-numerem]');assert.deepEqual(await naz(),['Sobota','sobota (2)']);
await nowa('Sobota');await p.click('[data-inna-nazwa]');assert.equal(await p.inputValue('#i-nazwa'),'Sobota');await p.press('#i-nazwa','Enter');assert.match(await p.textContent('#okno'),/Masz już/);await p.click('[data-inna-nazwa]');await p.fill('#i-nazwa','Niedziela');await p.press('#i-nazwa','Enter');assert.deepEqual(await naz(),['Sobota','sobota (2)','Niedziela']);
// zmiana nazwy: własna nie przeszkadza, cudza pyta
await N('a').click();await p.click('#zmien-liste');await p.press('#l-nazwa','Enter');assert(!await p.locator('#okno[open]').count());await p.click('#zmien-liste');await p.fill('#l-nazwa','Niedziela');await p.press('#l-nazwa','Enter');assert.match(await p.textContent('[data-z-numerem]'),/Zapisz „Niedziela \(2\)”/);await p.click('[data-z-numerem]');assert.deepEqual(await naz(),['Niedziela (2)','sobota (2)','Niedziela']);
// bez nazwy dwa razy w tej samej minucie: numer sam
await p.click('#wstecz-lista');for(let i=0;i<2;i++)await nowa('');const os=(await naz()).slice(-2);assert.equal(os[1],os[0]+' (2)');
// lista z przepisu
const przepis=async()=>{await p.click('[data-zakladka=przepisy]');await p.locator('#srodek .pozycja').first().click();await p.click('#okno [data-do-zakupow]');await p.click('[data-dopisz-do^="+"]')};await przepis();await przepis();assert.match(await p.textContent('#okno'),/Masz już listę/);await p.click('[data-z-numerem]');assert.match((await naz()).at(-1),/ \(2\)$/);assert((await S()).at(-1).dodane);
assert.deepEqual(err,[]);console.log('LACZ OK');await b.close()})().catch(e=>{console.error('LACZ',e);process.exit(1)});
