// Dźwięki: czy każdy coś wydaje i nie przesterowuje oraz czy aplikacja gra właściwy we właściwym momencie
const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=user-gesture-required']}),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);await c.clock.install({time:new Date('2027-01-04T10:00:00')});const err=[];p.on('pageerror',e=>err.push(e.message));
// podsłuch: nazwy granych dźwięków
await p.route('**/dzwieki.js',async r=>{const o=await r.fetch();await r.fulfill({response:o,body:(await o.text())+`\nwindow.grane=[];for(const k in DZWIEKI){const f=DZWIEKI[k];DZWIEKI[k]=(...a)=>{window.grane.push(k);f(...a)}}`})});
await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');
const miara=await p.evaluate(async()=>{const m=await import('./dzwieki.js'),w={};for(const k in m.DZWIEKI){const c=new OfflineAudioContext(1,44100*3,44100);m.DZWIEKI[k](m.wyjscie(c),.01);const d=(await c.startRendering()).getChannelData(0);let max=0,ost=0;d.forEach((v,i)=>{v=Math.abs(v);if(v>max)max=v;if(v>.002)ost=i});w[k]=[+max.toFixed(2),+(ost/44100).toFixed(2)]}window.grane.length=0;return w});
console.log('głośność i długość:',JSON.stringify(miara));for(const[k,[max,ile]]of Object.entries(miara)){assert(max>.04&&max<.9,k+' głośność '+max);assert(ile>.03&&ile<2.5,k+' długość '+ile)}
const grane=async(...x)=>{await p.waitForFunction(n=>window.grane.length>=n,x.length,{polling:50}).catch(()=>{});assert.deepEqual(await p.evaluate(()=>window.grane.splice(0)),x)};
const ustaw=async k=>{await p.click('#ustawienia');if(await p.getAttribute('#r-dzwieki','aria-expanded')==='false')await p.click('#r-dzwieki');await p.check('#dz-'+k)};
const trzymaj=async(s,ms=1100)=>{await p.locator(s).first().evaluate(e=>e.scrollIntoView({block:'center'}));const r=await p.locator(s).first().boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.clock.runFor(ms);await p.mouse.up()};
// domyślnie cisza
await trzymaj('#losuj');assert((await p.textContent('#w0o')).length>0);await grane();
await ustaw('zakupy');await grane('odhacz');assert.match(await p.textContent('#r-dzwieki'),/Tylko zakupy/);await p.screenshot({path:D+'dz.png'});
await p.click('[data-zakladka=tydzien]');await trzymaj('#losuj');await grane();
await p.click('[data-zakladka=zakupy]');await p.click('#nowa-lista');await p.click('[form=lista]');await p.click('.notes.nowa');for(const x of['sok','kawa']){await p.fill('#dopisek',x);await p.press('#dopisek','Enter');await p.clock.runFor(5)}
const odhacz=()=>p.locator('.karta [data-dopisane]:not(:checked)').first().click();await odhacz();await grane('odhacz');await odhacz();await grane('komplet');await p.locator('.karta [data-dopisane]:checked').first().click();await grane('cofnij');
await p.click('#wstecz-lista');await p.locator('.notes').click({button:'right'});await p.click('[data-do-archiwum]');await grane('archiwum');
await ustaw('wszystkie');await grane('komplet');await p.click('[data-zakladka=tydzien]');await trzymaj('#losuj');await grane('losuj');await trzymaj('#l1o');await grane('losujDanie');await p.click('#w1o');await p.waitForTimeout(350);await trzymaj('#okno [data-oproznij]');await grane('kosz');await trzymaj('#losuj',300);await grane();
// po ponownym otwarciu ustawienie zostaje; motyw ukrytego zestawu
await p.evaluate(()=>localStorage.setItem('menu-i-zakupy-sekret','2'));await p.reload();await p.waitForSelector('.dzien');await p.click('#ustawienia');await p.click('#r-kolory');for(const k of['vice-city','gryffindor','epoka-lodowcowa','papugi-faliste']){await p.click('#kolor-'+k);await grane(k)}await p.click('#kolor-pomidor');await grane();
await p.click('#r-dzwieki');await p.check('#dz-nie');await grane();
assert.deepEqual(err,[]);console.log('DZW OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
