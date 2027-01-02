// Symulator (symulator.html): dwa telefony z udawaną bazą, bez śladu w prawdziwych danych tej samej przeglądarki.
const {chromium,devices}=require('playwright'),assert=require('assert');
const D=process.env.ROBOCZY||'/tmp',U='http://localhost:8124/';
(async()=>{const b=await chromium.launch(),err=[],obce=[];
const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();p.setDefaultTimeout(8000);
p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push(m.text())});
c.on('request',r=>{const u=r.url();if(!/^(data|blob|about):/.test(u)&&!u.startsWith(U))obce.push(u)});
await p.goto(U+'manifest.webmanifest');const prawdziwe={'menu-i-zakupy':'PRAWDZIWE','menu-i-zakupy-kolor':'morski','menu-i-zakupy-baza':'{}'};
await p.evaluate(x=>{for(const k in x)localStorage.setItem(k,x[k])},prawdziwe);
await p.goto(U+'symulator.html');
const f=n=>p.frameLocator(`#t${n} iframe`),A=f(1),B=f(2);
const ramka=async n=>(await p.$(`#t${n} iframe`)).contentFrame();
const stan=(n,t)=>p.waitForFunction(([n,t])=>{const s=JSON.parse(document.querySelector(`#t${n} iframe`).contentWindow.localStorage.getItem('menu-i-zakupy')??'null');return s&&JSON.stringify(s.listy).includes(t)},[n,t]);
await A.locator('.dzien').first().waitFor();await B.locator('.dzien').first().waitFor();
await p.waitForFunction(()=>['1','2'].every(n=>JSON.parse(document.querySelector(`#t${n} iframe`).contentWindow.localStorage.getItem('menu-i-zakupy')??'{}').przepisy?.length>200));
await p.waitForTimeout(800);await p.screenshot({path:D+'/symulator.png'});console.log('1 oba telefony działają');
const lista=async(t,n)=>{await t.locator('[data-zakladka=zakupy]').click();await t.locator('#nowa-lista').click();await t.locator('#l-nazwa').fill(n);await t.locator('#l-nazwa').press('Enter')};
await lista(A,'Drogeria');await B.locator('[data-zakladka=zakupy]').click();await B.locator('.notes:has-text("Drogeria")').click();
await A.locator('.notes:has-text("Drogeria")').click();await A.locator('#dopisek').fill('mydło');await A.locator('#dopisek').press('Enter');await B.locator('text=mydło').waitFor();console.log('2 wspólna lista');
// bez zasięgu po obu stronach, z ponownym uruchomieniem
await p.locator('#t1 input').uncheck();await p.locator('#t2 input').uncheck();
await A.locator('#dopisek').fill('z-A');await A.locator('#dopisek').press('Enter');await B.locator('#dopisek').fill('z-B');await B.locator('#dopisek').press('Enter');
await p.waitForTimeout(900);assert(!/z-A/.test(await B.locator('#srodek').textContent()),'bez zasięgu nic nie dochodzi');
await p.click('#t1 button');await A.locator('.dzien').first().waitFor();await A.locator('[data-zakladka=zakupy]').click();await A.locator('.notes:has-text("Drogeria")').click();await A.locator('text=z-A').waitFor();
await p.locator('#t1 input').check();await p.locator('#t2 input').check();await A.locator('text=z-B').waitFor();await B.locator('text=z-A').waitFor();// zasięg znika w chwili wysłania: zmiana ma zostać na ekranie
await p.evaluate(()=>{const t=document.querySelector('#t1 iframe').contentWindow.telefonSymulatora,o=t.odswiez;t.wyslij([{id:'proba',rodzaj:'calosc',dane:{a:1}}]);t.odswiez=function(){o.call(t);if(!t.kolejka.length){t.zasieg=false;delete t.odswiez}}});await p.waitForTimeout(600);
assert.deepEqual(await p.evaluate(()=>{const t=document.querySelector('#t1 iframe').contentWindow.telefonSymulatora,w=[t.zasieg,t.znane.proba?.a];t.wyslij([{id:'proba',rodzaj:'usun'}]);t.ustawZasieg(true);return w}),[false,1]);console.log('3 bez zasięgu nic nie ginie');
// data
for(const t of[A,B])await t.locator('[data-zakladka=tydzien]').click();
await p.fill('#czas','2027-03-03T10:00');await p.locator('#czas').dispatchEvent('change');
const dzis=async n=>(await ramka(n)).evaluate(()=>new Date().toString().slice(0,15));
assert.equal(await dzis(1),'Wed Mar 03 2027');await p.click('[data-dni="7"]');assert.equal(await dzis(2),'Wed Mar 10 2027');
await p.waitForFunction(()=>/marca|mar/.test(document.querySelector('#t1 iframe').contentDocument.body.textContent));
await p.click('#polnoc');assert((await (await ramka(1)).evaluate(()=>new Date().getHours()))===23);await p.click('#teraz');console.log('4 data');
// prawdziwe dane tej przeglądarki nietknięte, nic nie wychodzi na zewnątrz
assert.deepEqual(await p.evaluate(()=>({...localStorage})),prawdziwe);assert.deepEqual(await p.evaluate(async()=>(await indexedDB.databases()).length),0);
assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);assert.deepEqual(obce,[]);
assert.equal(await (await ramka(1)).evaluate(()=>fetch('https://firestore.googleapis.com/').then(()=>'puszczone','zablokowane').catch(()=>'zablokowane')),'zablokowane');
err.splice(0,err.length,...err.filter(e=>!/Content Security Policy|Fetch API cannot load/.test(e)));console.log('5 prawdziwe dane nietknięte');
// na telefonie jeden ekran naraz
const m=await(await b.newContext({...devices['iPhone 13']})).newPage();m.setDefaultTimeout(8000);m.on('pageerror',e=>err.push('m '+e.message));await m.goto(U+'symulator.html');await m.frameLocator('#t1 iframe').locator('.dzien').first().waitFor();await m.waitForTimeout(600);await m.screenshot({path:D+'/symulator-telefon.png'});
assert(await m.locator('#t1').isVisible()&&!await m.locator('#t2').isVisible());await m.click('[data-pokaz="2"]');await m.frameLocator('#t2 iframe').locator('#losuj').waitFor();await m.click('[data-pokaz=panel]');await m.locator('#czas').waitFor();await m.screenshot({path:D+'/symulator-panel.png'});
assert(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(err,[]);console.log('SYMULATOR OK');await b.close();process.exit(0)})().catch(e=>{console.error('SYMULATOR',e);process.exit(1)});
