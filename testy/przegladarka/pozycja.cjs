// Menu przytrzymanego produktu na liście: ilość, przywracanie, usuwanie, nazwa dopisku
const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),err=[];
const nowa=async(x={},kolor='pomidor',tekst='')=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block',...x}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>err.push(e.message));await p.clock.install({time:new Date('2027-01-04T10:00:00')});
await p.addInitScript(([k,t])=>{localStorage.setItem('menu-i-zakupy-kolor',k);if(t)localStorage.setItem('menu-i-zakupy-tekst',t)},[kolor,tekst]);await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy')),z=(i,x)=>{const t=s.tygodnie['2027-01-04'].dni[i];t.o={przepis:x,reczny:true}};s.tygodnie['2027-01-04']={porcje:2,kupione:{},dopisane:[],usuniete:[],dni:Array.from({length:7},()=>({praca:true,pusty:false,s:null,o:null,k:null}))};z(0,'schabowy');s.listy=[{id:'l1',rodzaj:'menu',nazwa:'',od:'2027-01-04',doDnia:'2027-01-10',zmiana:'2027-01-04',kupione:{},usuniete:[],dopisane:[{id:'kawa',nazwa:'kawa',odhaczona:false}]}];localStorage.setItem('menu-i-zakupy',JSON.stringify(s))});
await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]');await p.click('.notes');return p};
const wiersz=(p,id)=>p.locator(`label:has(#${id})`),l=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).listy[0]);
const trzymaj=async(p,id)=>{const w=wiersz(p,id);await w.evaluate(e=>e.scrollIntoView({block:'center'}));const r=await w.boundingBox();await p.mouse.move(r.x+60,r.y+r.height/2);await p.mouse.down();await p.clock.runFor(600);await p.mouse.up();await p.evaluate(()=>Promise.all(document.getElementById('okno').getAnimations().map(a=>a.finished)))};
const p=await nowa(),foto=(q,n)=>q.screenshot({path:D+'poz-'+n+'.png',animations:'disabled'}),ile=()=>wiersz(p,'k-schab').locator('b').evaluate(e=>e.firstChild.textContent);
const przed=await ile(),kolor=()=>wiersz(p,'k-schab').locator('b').evaluate(e=>getComputedStyle(e).color),zwykly=await kolor();
await trzymaj(p,'k-schab');assert(await p.locator('#okno.przy-liscie[open]').count(),'menu otwarte');assert(!await p.locator('#k-schab').isChecked(),'przytrzymanie nie odhacza');
assert.match(await p.textContent('#okno'),/Z przepisów: \d+ g/);assert(!await p.isVisible('[data-ilosc-przepisow]'));const baza=+await p.inputValue('#m-ilosc');
// pod palcem nic się nie przesuwa
const gdzie=()=>p.locator('#okno [data-ilosc="1"]').boundingBox(),g0=await gdzie();await p.click('#okno [data-ilosc="1"]');await p.click('#okno [data-ilosc="1"]');assert.deepEqual(await gdzie(),g0);
const po=+await p.inputValue('#m-ilosc');assert(po>baza&&po%50===0,`${baza} -> ${po}`);assert.equal((await l(p)).poprawki.schab,po-baza);assert.notEqual(await kolor(),zwykly,'inny kolor');await foto(p,'zmiana');
// wpisana liczba, także z od razu dotkniętym plusem; zła wartość wraca
await p.fill('#m-ilosc','1000');await p.click('#okno [data-ilosc="1"]');assert.equal(await p.inputValue('#m-ilosc'),'1050');await p.fill('#m-ilosc','0');await p.press('#m-ilosc','Enter');assert.match(await p.textContent('#m-blad'),/większą od zera/);assert.equal(await p.inputValue('#m-ilosc'),'1050');
// za duża liczba ma własny komunikat, a plus zatrzymuje się na największej ilości
await p.fill('#m-ilosc','100000');await p.press('#m-ilosc','Enter');assert.equal(await p.textContent('#m-blad'),'Największa ilość to 99999.');assert.equal(await p.inputValue('#m-ilosc'),'1050');await foto(p,'za-duzo');
await p.fill('#m-ilosc','99998');await p.press('#m-ilosc','Enter');assert.equal(await p.textContent('#m-blad'),'');await p.click('#m-wiecej');assert.equal(await p.inputValue('#m-ilosc'),'99999');assert(await p.isDisabled('#m-wiecej'),'najwięcej 99999');
await p.fill('#m-ilosc','30');await p.press('#m-ilosc','Enter');for(let i=0;i<2;i++)await p.click('#m-mniej');assert(await p.isDisabled('#m-mniej'),'najmniej 10 g');
await p.click('[data-ilosc-przepisow]');assert.equal(+await p.inputValue('#m-ilosc'),baza);assert.deepEqual((await l(p)).poprawki,{});await p.mouse.click(5,5);assert(!await p.locator('#okno[open]').count());assert.equal(await ile(),przed);assert.equal(await kolor(),zwykly);
// zwykłe dotknięcie dalej odhacza, a większa ilość cofa kupione
await wiersz(p,'k-schab').click();assert(await p.locator('#k-schab').isChecked());await trzymaj(p,'k-schab');assert(await p.locator('#k-schab').isChecked());await p.click('#okno [data-ilosc="1"]');assert(!await p.locator('#k-schab').isChecked());
// zmiana zostaje po ponownym otwarciu; usunięcie z cofnięciem
await p.reload();await p.click('[data-zakladka=zakupy]');await p.click('.notes');assert(await p.locator('.zmieniona').count());await trzymaj(p,'k-schab');await p.click('[data-usun-pozycje]');assert.equal(await p.locator('#k-schab').count(),0);await p.click('[data-cofnij]');assert(await p.locator('.zmieniona').count());
// dopisek: ilość (bez wpisanej liczy się jak 1 szt.), nazwa i usuwanie
await trzymaj(p,'d-kawa');assert.equal(await p.inputValue('#m-ilosc'),'1');assert(!await p.locator('[data-ilosc-przepisow]').count());await foto(p,'dopisek');await p.click('[data-nazwa-pozycji]');await p.fill('#n-nazwa','kawa <b>ziarnista');await p.press('#n-nazwa','Enter');assert.match(await wiersz(p,'d-kawa').textContent(),/kawa <b>ziarnista/);
await trzymaj(p,'d-kawa');await p.click('[data-usun-pozycje]');assert.equal(await p.locator('#d-kawa').count(),0);await p.click('[data-cofnij]');assert.equal(await p.locator('#d-kawa').count(),1);
// przewijanie palcem nie otwiera menu; prawy przycisk myszy otwiera
const r=await wiersz(p,'k-schab').boundingBox();await p.mouse.move(r.x+60,r.y+20);await p.mouse.down();await p.mouse.move(r.x+60,r.y+50);await p.clock.runFor(700);await p.mouse.up();assert(!await p.locator('#okno[open]').count());
await wiersz(p,'k-schab').click({button:'right'});assert(await p.locator('#m-ilosc').count());await p.mouse.click(5,5);
// prawdziwy dotyk
const t=await nowa(),cdp=await t.context().newCDPSession(t),q=await wiersz(t,'k-schab').boundingBox(),pt=[{x:q.x+60,y:q.y+20}];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt});await t.clock.runFor(600);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert(await t.locator('#okno.przy-liscie[open]').count(),'menu po dotyku');assert(!await t.locator('#k-schab').isChecked());await t.locator('#okno [data-ilosc="1"]').tap();assert((await l(t)).poprawki.schab>0);
// mały ekran, największy tekst, tryb ciemny i wysoki kontrast: okno w całości widoczne, przyciski co najmniej 44
for(const[n,x,k,w]of[['maly',{...devices['iPhone SE'],deviceScaleFactor:1,colorScheme:'dark'},'noc','najwiekszy'],['kontrast',{},'kontrast-ciemny','']]){const m=await nowa(x,k,w);const ids=await m.locator('.naliscie [data-kupione]').evaluateAll(e=>e.map(x=>x.id));
for(const id of ids){await trzymaj(m,id);const o=await m.locator('#okno').boundingBox(),v=m.viewportSize();assert(o.y>=0&&o.y+o.height<=v.height&&o.x>=0&&o.x+o.width<=v.width,n+' '+id+JSON.stringify(o));
if(await m.locator('#m-ilosc').count()){await m.click('#okno [data-ilosc="1"]');const o2=await m.locator('#okno').boundingBox();assert(o2.y+o2.height<=v.height,n+' po zmianie '+id)}
for(const z of await m.locator('#okno button:visible').all()){const g=await z.boundingBox();assert(g.width>=44&&g.height>=44,n+': '+await z.textContent())}if(id==='k-schab')await foto(m,n);await m.mouse.click(2,2);if(await m.locator('#okno[open]').count())await m.keyboard.press('Escape')}
await foto(m,n+'-lista')}
// numer wersji i „Co nowego”
await p.keyboard.press('Escape');await p.click('[data-zakladka=tydzien]');await p.click('#ustawienia');assert.match(await p.textContent('#aktualizacja'),/^Wersja \d+\.\d+(\.\d+)? · \d+ \S+ 20\d\d/);await p.click('#co-nowego');assert(await p.locator('#okno li').count()>1);await foto(p,'nowosci');
assert.deepEqual(err,[]);console.log('POZ OK');await b.close()})().catch(e=>{console.error('POZ',e.message,e.stack.match(/pozycja.cjs:\d+:\d+/)?.[0]);process.exit(1)});
