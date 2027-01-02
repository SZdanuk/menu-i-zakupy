// „Wyczyść listę” na liście dodatkowej, z domyślnym ustawieniem: dotknięcie nic nie kasuje, przytrzymanie 1 s czyści, a „Cofnij” przywraca.
const {chromium,devices}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),err=[];const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));
await p.clock.install({time:new Date('2027-01-04T10:00:00')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');
await p.click('[data-zakladka=zakupy]');await p.click('#nowa-lista');await p.fill('#l-nazwa','Apteka');await p.press('#l-nazwa','Enter');await p.click('.notes:has-text("Apteka")');assert.equal(await p.locator('#wyczysc-liste').count(),0,'pusta lista bez przycisku');
for(const n of['plastry','witaminy']){await p.fill('#dopisek',n);await p.press('#dopisek','Enter');await p.clock.runFor(5)}await p.locator('.zakup input').first().check();
const stan=()=>p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('menu-i-zakupy')).listy[0];return JSON.stringify([l.nazwa,l.dopisane,l.kupione])}),przed=await stan(),ile=()=>p.locator('.zakup').count();
assert.match(await p.textContent('#wyczysc-liste'),/^Wyczyść listę\s*przytrzymaj 1 s$/);assert.equal(await p.locator('[data-wyczysc]').count(),0);await p.screenshot({path:(process.env.ROBOCZY||'/tmp')+'/wyczysc.png'});
const trzymaj=async ms=>{const r=await p.locator('#wyczysc-liste').boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.clock.runFor(ms);await p.mouse.up()};
await p.click('#wyczysc-liste');assert.match(await p.textContent('#dymek'),/Przytrzymaj/);await trzymaj(700);assert.equal(await ile(),2,'za krótko');assert.equal(await stan(),przed);
await trzymaj(1100);assert.equal(await ile(),0,'wyczyszczona');assert.match(await p.textContent('#gora'),/Apteka/,'lista zostaje');await p.click('[data-cofnij]');assert.equal(await ile(),2);assert.equal(await stan(),przed,'cofnięte');
// klawiatura i czytnik ekranu: najpierw pytanie
await p.focus('#wyczysc-liste');await p.keyboard.press('Enter');assert.match(await p.textContent('#okno'),/Usunąć wszystko z tej listy/);await p.click('[data-tak]');assert.equal(await ile(),0);
assert.deepEqual(err,[]);console.log('WYCZ OK');await b.close()})().catch(e=>{console.error('WYCZ',e);process.exit(1)});
