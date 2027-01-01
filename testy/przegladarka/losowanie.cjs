const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();p.setDefaultTimeout(5000);const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto('http://localhost:8123/');const puste=()=>p.locator('.posilek button:text-is("Wybierz danie")').count();
const tryb=async t=>{await p.click('#ustawienia');await p.check(`[value=${t}]`);if(t==='pytaj')await p.screenshot({path:D+'l1.png'});await p.click('[data-zakladka=tydzien]')};
await p.selectOption('#typ2','Pusty');assert.equal(await puste(),18);
await tryb('pytaj');await p.click('#losuj');await p.click('#okno [data-zamknij]');assert.equal(await puste(),18);
await tryb('przytrzymaj');const r=await p.locator('#losuj').boundingBox();await p.mouse.move(r.x+20,r.y+20);
await p.mouse.down();await p.waitForTimeout(1000);await p.screenshot({path:D+'l2.png'});await p.mouse.up();await p.waitForTimeout(1300);assert.equal(await puste(),18);
await p.reload();await p.waitForSelector('.dzien');await p.mouse.down();await p.waitForTimeout(2200);await p.mouse.up();assert.equal(await puste(),0);assert.equal(await p.locator('.posilek').count(),18);
await p.focus('#losuj');await p.keyboard.press('Enter');await p.click('[data-tak]');
await p.click('#dalej');await p.click('#zakres');await p.screenshot({path:D+'l3.png'});const od=await p.inputValue('#z-od');const n=k=>{const d=new Date(od+'T12:00Z');d.setUTCDate(d.getUTCDate()+k);return d.toISOString().slice(0,10)};
await p.fill('#z-do',n(-1));await p.click('[form=daty]');assert.match(await p.textContent('#z-blad'),/wcześniejsza/);await p.fill('#z-od',n(5));await p.fill('#z-do',n(8));await p.click('[form=daty]');assert.equal(await puste(),15);await p.click('#dalej');assert.equal(await puste(),15);
await p.click('#wstecz');await p.click('#wstecz');await p.evaluate(()=>document.getElementById('typ2').scrollIntoView({block:'center'}));await p.screenshot({path:D+'l4.png'});
await p.setViewportSize({width:360,height:664});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(err,[]);console.log('LOS OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
