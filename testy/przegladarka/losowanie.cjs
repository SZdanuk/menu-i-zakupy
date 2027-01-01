const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();p.setDefaultTimeout(5000);await c.clock.install({time:new Date('2027-01-04T10:00:00')});const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto('http://localhost:8123/');const puste=()=>p.locator('#srodek>:not(.stary-tydzien) .posilek button:text-is("Wybierz danie")').count();
const tryb=async(t,co='losowanie')=>{await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await p.check(`[name=${co}][value=${t}]`);if(t==='pytaj')await p.screenshot({path:D+'l1.png'});await p.click('[data-zakladka=tydzien]')};
await p.selectOption('#typ2','Pusty');assert.equal(await puste(),18);
await tryb('pytaj');await p.click('#losuj');await p.click('#okno [data-zamknij]');assert.equal(await puste(),18);
await tryb('przytrzymaj');const r=await p.locator('#losuj').boundingBox();await p.mouse.move(r.x+20,r.y+20);
await p.mouse.down();await p.waitForTimeout(600);await p.screenshot({path:D+'l2.png'});await p.mouse.up();assert.match(await p.textContent('#dymek'),/Przytrzymaj/);await p.waitForTimeout(700);assert.equal(await puste(),18);
await p.reload();await p.waitForSelector('.dzien');await p.mouse.down();await p.waitForTimeout(1200);await p.mouse.up();assert.equal(await puste(),0);assert.equal(await p.locator('.posilek').count(),18);
// jeden posiłek: dotknięcie nic nie robi, przytrzymanie losuje
const trzymaj=async s=>{const e=p.locator(s);await e.scrollIntoViewIfNeeded();const r=await e.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(1200);await p.mouse.up()};
const d0=await p.textContent('#w0o');await p.click('#l0o');assert.equal(await p.textContent('#w0o'),d0);await trzymaj('#l0o');assert.notEqual(await p.textContent('#w0o'),d0);
// kasowanie tygodnia: przytrzymanie, pytanie, od razu
await p.click('#w0s');await p.click('[data-zmien-danie]');await p.click('[data-ustaw^="0s"]:not([data-ustaw="0s"])');await p.click('#wyczysc-tydzien');assert.equal(await puste(),0);await p.screenshot({path:D+'l5.png'});
await trzymaj('#wyczysc-tydzien');assert.equal(await puste(),18);assert.equal(await p.locator('#wyczysc-tydzien').count(),0);
await p.evaluate(()=>scrollTo(0,0));await trzymaj('#losuj');await tryb('pytaj','czyszczenie');await p.click('#wyczysc-tydzien');await p.click('#okno [data-zamknij]');assert.equal(await puste(),0);await p.click('#wyczysc-tydzien');await p.click('[data-tak]');assert.equal(await puste(),18);
await trzymaj('#losuj');await tryb('od_razu','czyszczenie');await p.click('#wyczysc-tydzien');assert.equal(await puste(),18);
await p.focus('#losuj');await p.keyboard.press('Enter');await p.click('[data-tak]');
await p.click('#dalej');await p.click('#zakres');await p.screenshot({path:D+'l3.png'});const od=await p.inputValue('#z-od');const n=k=>{const d=new Date(od+'T12:00Z');d.setUTCDate(d.getUTCDate()+k);return d.toISOString().slice(0,10)};
await p.fill('#z-do',n(-1));await trzymaj('[data-losuj-dni]');assert.match(await p.textContent('#z-blad'),/wcześniejsza/);await p.fill('#z-od',n(5));await p.fill('#z-do',n(8));await p.click('[data-losuj-dni]');assert(await p.evaluate(()=>document.getElementById('okno').open));await trzymaj('[data-losuj-dni]');assert.equal(await puste(),15);await p.click('#dalej');assert.equal(await puste(),15);
await p.click('#wstecz');await p.click('#wstecz');await p.evaluate(()=>document.getElementById('typ2').scrollIntoView({block:'center'}));await p.screenshot({path:D+'l4.png'});
await p.setViewportSize({width:360,height:664});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(err,[]);console.log('LOS OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
