// Przesuwanie palcem między tygodniami (prawdziwy dotyk przez CDP)
const {chromium,devices}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),err=[];
for(const anim of['tak','nie']){const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>err.push(e.message));
await p.addInitScript(a=>{localStorage.setItem('menu-i-zakupy-losowanie','od_razu');localStorage.setItem('menu-i-zakupy-animacje',a)},anim);await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.click('#dalej');await p.click('#losuj');
const s=await c.newCDPSession(p),t=(type,x,y)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const data=()=>p.locator('.daty b').textContent();
const spokoj=()=>p.waitForFunction(()=>!document.querySelector('.stary-tydzien,.slizg,.automat'));
const ruch=async(x,y,x2,y2,wTrakcie,ms=30)=>{await t('touchStart',x,y);for(let i=1;i<=6;i++){await t('touchMove',x+(x2-x)*i/6,y+(y2-y)*i/6);await p.waitForTimeout(ms)}if(wTrakcie)await wTrakcie();await t('touchEnd')};
await spokoj();const danie=await p.locator('#w0o').boundingBox(),y=danie.y+danie.height/2,start=await data();
// w lewo = następny, zaczynając na daniu; okno dania się nie otwiera, a treść idzie za palcem
await ruch(320,y,100,y+8,async()=>{const x=await p.evaluate(()=>new DOMMatrix(getComputedStyle(document.querySelector('.dzien')).transform).e);assert(anim==='tak'?x<-180:x===0,'za palcem: '+x)});
const nast=await data();assert.notEqual(nast,start,'następny tydzień');assert.equal(await p.locator('#okno[open]').count(),0);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await spokoj();
await ruch(80,y,300,y-8);assert.equal(await data(),start,'z powrotem');await spokoj();
// za krótko i powoli, w pionie, od krawędzi: nic się nie zmienia
await ruch(250,y,205,y,null,60);assert.equal(await data(),start,'za krótko');await spokoj();assert.equal(await p.evaluate(()=>document.querySelector('.dzien').style.transform),'');
await ruch(200,500,170,250);assert.equal(await data(),start,'pion');assert(await p.evaluate(()=>scrollY)>50,'przewijanie w pionie działa');await p.evaluate(()=>scrollTo(0,0));
await ruch(8,y,250,y);assert.equal(await data(),start,'krawędź');
// w innych zakładkach gest nic nie robi
await p.click('[data-zakladka=przepisy]');await ruch(320,400,100,400);await p.click('[data-zakladka=tydzien]');assert.equal(await data(),start,'inna zakładka');
// zwykłe dotknięcie dalej otwiera danie
await p.touchscreen.tap(danie.x+40,y);await p.waitForSelector('#okno[open]')}
assert.deepEqual(err,[]);console.log('GEST OK');await b.close()})().catch(e=>{console.error('GEST',e.message);process.exit(1)});
