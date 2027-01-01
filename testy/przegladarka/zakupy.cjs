const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();p.setDefaultTimeout(5000);await c.clock.install({time:new Date('2027-01-04T10:00:00')});const err=[];p.on('pageerror',e=>err.push(e.message));
await p.addInitScript(()=>{for(const k of ['losowanie','czyszczenie'])localStorage.getItem('menu-i-zakupy-'+k)??localStorage.setItem('menu-i-zakupy-'+k,'od_razu')});await p.goto('http://localhost:8123/');const d0=await p.evaluate(()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())});const n=k=>new Date(d0+k*864e5).toISOString().slice(0,10);
const poz=()=>p.locator('#srodek [data-kupione]').count();
await p.click('#losuj');await p.click('[data-zakladka=zakupy]');const tyg=await poz();await p.screenshot({path:D+'z1.png'});
await p.click('#zakres');await p.screenshot({path:D+'z2.png'});await p.fill('#z-od',n(-9));await p.fill('#z-do',n(-8));await p.click('[form=daty]');assert.match(await p.textContent('#z-blad'),/minęły/);
await p.fill('#z-od',n(0));await p.fill('#z-do',n(0));await p.click('[form=daty]');assert(await poz()<tyg);assert.match(await p.textContent('#narzedzia'),/Wybrane dni/);
await p.fill('#dopisek','sok');await p.press('#dopisek','Enter');await p.locator('#srodek [data-kupione]').first().check();await p.screenshot({path:D+'z3.png'});
await p.reload();await p.waitForSelector('.dzien');await p.click('#zakres');await p.fill('#z-do',n(9));await p.click('[data-losuj-dni]');await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]');assert.match(await p.textContent('#srodek'),/sok/);await p.screenshot({path:D+'z4.png'});
await p.setViewportSize({width:360,height:664});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.click('[data-zakladka=przepisy]');await p.click('[data-filtr=i]');await p.click('[data-przepis=ogorki-w-occie]');await p.click('[data-do-zakupow]');assert.match(await p.textContent('#srodek'),/Ogórki gruntowe, 2,5 kg/);await p.click('#caly');await p.click('[data-tak]');assert(!/sok/.test(await p.textContent('#srodek')));assert(await p.isVisible('#dalej'));
assert.deepEqual(err,[]);console.log('ZAK OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
