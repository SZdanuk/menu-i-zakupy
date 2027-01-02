// Animacje pojawiają się, sprzątają po sobie, niczego nie blokują i znikają przy ograniczeniu ruchu
const {chromium,devices}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),err=[];
const nowa=async(kolor,reducedMotion='no-preference')=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block',reducedMotion}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>err.push(e.message));await p.addInitScript(k=>{localStorage.setItem('menu-i-zakupy-losowanie','od_razu');localStorage.setItem('menu-i-zakupy-kolor',k)},kolor);await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.click('#dalej');return p};
// kliknięcie i od razu, zanim animacja się skończy: ile elementów ozdobnych jest na ekranie
const po=(p,co,czego='#scena>*')=>p.evaluate(([co,czego])=>{document.querySelector(co).click();return document.querySelectorAll(czego).length},[co,czego]);
const pusto=p=>p.waitForFunction(()=>!document.querySelector('#scena>*,.automat,.kreska,.stary-tydzien,.slizg'));
for(const ruch of ['no-preference','reduce']){const tak=ruch!=='reduce',spr=(n,x)=>assert.equal(n>0,tak,x+', ruch: '+ruch),p=await nowa('pomidor',ruch);
spr(await po(p,'#losuj','.automat'),'automat');assert.equal(await p.locator('#w0o').evaluate(e=>e.textContent.trim()===e.firstChild.textContent.trim()),true,'w przycisku jest tylko prawdziwa nazwa');
await p.click('#w0o');assert(await p.locator('#okno[open]').count(),'danie da się otworzyć od razu');await p.click('#okno [data-zamknij]');await pusto(p);
await p.click('[data-zakladka=zakupy]');await p.click('#nowa-lista');await p.fill('#l-nazwa','A');await p.press('#l-nazwa','Enter');await p.click('.notes.nowa');await p.fill('#dopisek','kawa');await p.press('#dopisek','Enter');
spr(await po(p,'[data-dopisane]'),'komplet');assert.equal((await p.locator('.karta label span').first().textContent()),'kawa');await pusto(p);assert.equal(await p.locator('.karta label span').first().evaluate(e=>e.innerHTML),'kawa');
await p.click('#zmien-liste');spr(await po(p,'#okno [data-do-archiwum]','.kulka'),'kulka');assert.equal(await p.locator('#srodek .notes').count(),0);await pusto(p);
// zmiana tygodnia, a potem kilka szybkich pod rząd
await p.click('[data-zakladka=tydzien]');spr(await po(p,'#dalej','.stary-tydzien'),'zmiana tygodnia');assert(await p.evaluate(()=>{const i=[...document.querySelectorAll('[id]')].map(x=>x.id);return new Set(i).size===i.length&&document.documentElement.scrollWidth<=innerWidth}),'bez powtórzonych id i przewijania w bok');await pusto(p);await p.click('#wstecz');await p.evaluate(()=>{for(let i=0;i<6;i++)document.getElementById(i%2?'wstecz':'dalej').click();for(let i=0;i<4;i++)document.getElementById('losuj').click()});await pusto(p);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
const g=await nowa('gryffindor');await g.waitForSelector('#scena .sowa',{state:'attached'});assert.match(await g.evaluate(()=>getComputedStyle(document.querySelector('h1'),'::after').content),/🦉/);assert(await po(g,'#losuj')>20,'iskry');await g.waitForFunction(()=>!document.querySelector('#scena>*'),null,{timeout:9000}); // sowa leci 6 s
const f=await nowa('papugi-faliste');await f.waitForSelector('#scena .papuzka',{state:'attached'});
const v=await nowa('vice-city');assert.equal(await v.evaluate(()=>getComputedStyle(document.querySelector('header')).animationName),'zachod');
// wyłącznik w Ustawieniach działa od razu i zostaje po odświeżeniu
const w=await nowa('epoka-lodowcowa'),snieg=()=>w.evaluate(()=>getComputedStyle(document.getElementById('snieg')).display);assert.equal(await snieg(),'block');
await w.click('#ustawienia');await w.click('#r-ruch');assert(await w.isChecked('#animacje'));await w.uncheck('#animacje');assert.equal(await snieg(),'none');
await w.reload();await w.waitForSelector('#zakladki');await w.click('[data-zakladka=tydzien]');assert.equal(await po(w,'#losuj','.automat,#scena>*'),0,'wyłączone');assert.equal(await po(w,'#dalej','.stary-tydzien'),0);assert.equal(await snieg(),'none');
await w.click('#ustawienia');if(!await w.isVisible('#animacje'))await w.click('#r-ruch');await w.check('#animacje');await w.click('[data-zakladka=tydzien]');assert(await po(w,'#losuj','.automat')>0,'znowu włączone');
// przesuwany stary tydzień zaczyna dokładnie tam, gdzie był
const q=await nowa('pomidor');await pusto(q);const gdzie=await q.evaluate(()=>{const a=document.querySelector('.dzien').getBoundingClientRect().top;document.getElementById('dalej').click();const s=document.querySelector('.stary-tydzien .dzien').getBoundingClientRect().top,n=document.querySelector('.dzien').getBoundingClientRect().top;return[a-s,n]});assert(Math.abs(gdzie[0])<30,'skok o '+gdzie[0]);
assert.deepEqual(err,[]);console.log('ANIM OK');await b.close()})().catch(e=>{console.error('ANIM',e.message);process.exit(1)});
