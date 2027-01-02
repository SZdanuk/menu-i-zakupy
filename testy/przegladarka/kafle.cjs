// Przełącznik „Lista” / „Kafelki” na górze otwartej listy zakupów.
const {chromium,devices}=require('playwright'),assert=require('assert');
const D=process.env.ROBOCZY||'/tmp';
(async()=>{const b=await chromium.launch(),err=[];const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));
await p.clock.install({time:new Date('2027-01-04T10:00:00')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');
{const r=await p.locator('#losuj').boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.clock.runFor(1100);await p.mouse.up();await p.clock.runFor(3000)}
await p.click('#lista-tygodnia');await p.click('#okno .glowny');await p.click('.notes');
for(const n of['Kawa 2','Mąka pszenna pełnoziarnista bezglutenowa','Konstantynopolitańczykowianeczka']){await p.fill('#dopisek',n);await p.press('#dopisek','Enter');await p.clock.runFor(5)}
const ile=()=>p.locator('.naliscie .zakup').count(),n=await ile();assert(n>10);assert.equal(await p.getAttribute('#u-lista','aria-pressed'),'true');await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:D+'/kafle0.png'});
await p.click('#u-kafle');assert.equal(await p.getAttribute('#u-kafle','aria-pressed'),'true');assert.equal(await ile(),n,'te same pozycje');await p.screenshot({path:D+'/kafle1.png'});
// w rzędzie co najmniej 3, nic nie wystaje, napisy mieszczą się w kafelkach
const miary=()=>p.evaluate(()=>{const k=[...document.querySelectorAll('.kafle .zakup')],r=k.map(x=>x.getBoundingClientRect());return{rzad:r.filter(x=>x.top===r[0].top).length,szer:document.documentElement.scrollWidth<=innerWidth,zle:k.filter(x=>x.scrollWidth>x.clientWidth+1||x.scrollHeight>x.clientHeight+1).map(x=>x.textContent)}});
assert.deepEqual(await miary(),{rzad:3,szer:true,zle:[]});
// odhaczanie, menu po przytrzymaniu, usuwanie
const kawa=p.locator('.zakup:has-text("Kawa")').first();await kawa.click();assert(await kawa.locator('input').isChecked());await p.clock.runFor(1000);await p.screenshot({path:D+'/kafle2.png'});await kawa.click();
{const r=await kawa.boundingBox();await p.mouse.move(r.x+50,r.y+50);await p.mouse.down();await p.clock.runFor(600);await p.mouse.up()}await p.waitForSelector('#m-ilosc');await p.click('[data-ilosc="1"]');await p.keyboard.press('Escape');assert.match(await kawa.textContent(),/3 szt\./);assert(!await kawa.locator('input').isChecked());
await p.click('#edytuj');assert(await kawa.locator('.kw').evaluate(x=>x.offsetWidth>=44&&x.offsetHeight>=44));await p.screenshot({path:D+'/kafle3.png'});await kawa.locator('.kw').click();assert.equal(await ile(),n-1);await p.click('#edytuj');
// telefon pamięta; większy tekst i wąski ekran
await p.evaluate(()=>localStorage.setItem('menu-i-zakupy-tekst','najwiekszy'));for(const w of[390,320]){await p.setViewportSize({width:w,height:664});await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]');await p.click('.notes');const m=await miary();assert(m.szer&&m.rzad>=2,JSON.stringify(m));assert.deepEqual(m.zle,[]);await p.screenshot({path:`${D}/kafle-${w}.png`})}
await p.click('#u-lista');assert.equal(await p.locator('.kafle').count(),0);
assert.deepEqual(err,[]);console.log('KAFLE OK');await b.close()})().catch(e=>{console.error('KAFLE',e);process.exit(1)});
