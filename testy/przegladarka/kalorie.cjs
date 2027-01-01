const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();await c.clock.install({time:new Date('2027-01-04T10:00:00')});p.setDefaultTimeout(5000);const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto('http://localhost:8123/');await p.click('[data-zakladka=tydzien]');await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);
for(const [n,k] of [['Ala','1800'],['Olek','2600']]){await p.click('#srodek [data-osoba=""]');await p.fill('#o-nazwa',n);await p.fill('#o-kcal','5');await p.click('[form=osoba]');assert.match(await p.textContent('#o-blad'),/500/);await p.fill('#o-kcal',k);await p.click('[form=osoba]')}
await p.screenshot({path:D+'k1.png'});await p.click('[data-zakladka=tydzien]');
await p.click('#w0o');await p.click('[data-ustaw="0opizza-z-batatu"]');assert.match(await p.textContent('.kalorie'),/wszystkie 3/);
await p.click('#w0s');await p.click('[data-ustaw="0sowsianka"]');await p.click('#w0k');await p.click('[data-ustaw="0komlet"]');
await p.screenshot({path:D+'k2.png'});await p.click('#w0o');await p.click('[data-pokaz]');await p.screenshot({path:D+'k3.png'});await p.click('[data-zmien-przepis]');assert.equal(await p.inputValue('#e-kcal'),'544');await p.fill('#e-kcal','600');await p.click('#formularz .glowny');
await p.click('[data-zakladka=tydzien]');await p.click('#lista-tygodnia');await p.click('.notes.nowa');await p.screenshot({path:D+'k4.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.click('[data-zakladka=tydzien]');await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);for(let i=0;i<2;i++){await p.click('#srodek .pozycja');await p.click('[data-usun-osobe]')}await p.click('[data-zakladka=tydzien]');assert(await p.isVisible('#wiecej'));
assert.deepEqual(err,[]);console.log('KCAL OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
