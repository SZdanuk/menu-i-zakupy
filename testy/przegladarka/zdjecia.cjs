// Zdjęcie w tle: domyślnie wyłączone i niepobierane, po włączeniu zmienia się z zestawem, zostaje bez zasięgu, a napisy są na pełnym tle
const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();p.setDefaultTimeout(5000);const err=[],pobrane=[];p.on('pageerror',e=>err.push(e.message));c.on('request',r=>{if(r.url().includes('/tla/'))pobrane.push(r.url().split('/tla/')[1])});
await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.waitForFunction(()=>navigator.serviceWorker.controller);
const jest=()=>p.evaluate(()=>'zdjecie' in document.documentElement.dataset),tlo=()=>p.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage);
await p.evaluate(()=>{localStorage.setItem('menu-i-zakupy-sekret','2');localStorage.setItem('menu-i-zakupy-losowanie','od_razu')});await p.reload();await p.waitForSelector('.dzien');await p.click('#losuj');await p.click('#ustawienia');await p.click('#r-kolory');
assert(!await p.isChecked('#zdjecie'));await p.click('#kolor-malina');assert(!await jest());assert.deepEqual(pobrane,[]);
await p.check('#zdjecie');assert.match(await tlo(),/tla\/malina\.jpg/);assert.match(await p.textContent('#autor-zdjecia'),/Maliny.*CC0/);
await p.waitForFunction(async()=>(await (await caches.open('zdjecia')).keys()).length===1);assert([...new Set(pobrane)].join()==='malina.jpg',pobrane.join());
await p.click('#kolor-kontrast-jasny');assert(!await jest());await p.click('#kolor-malina');assert(await jest());
// napisy poza kartami mają pod sobą pełny kolor
const gole=()=>p.evaluate(()=>{const w=document.createTreeWalker(document.querySelector('#srodek'),4),zle=[];for(let n;n=w.nextNode();){if(!n.data.trim()||!n.parentElement.checkVisibility())continue;let e=n.parentElement,ok=false;while(e&&e.id!=='srodek'){const k=getComputedStyle(e);if(/rgb\(/.test(k.backgroundColor)||k.backgroundImage!=='none'){ok=true;break}e=e.parentElement}if(!ok)zle.push(n.data.trim().slice(0,40))}return zle});
const czyste=async x=>{const z=await gole();assert(!z.length,x+': '+z.join(' | '))};
const foto=x=>p.screenshot({path:D+x+'.png',animations:'disabled'});
for(const z of['tydzien','przepisy','zakupy']){await p.click(`[data-zakladka=${z}]`);await czyste(z);await foto('tlo-'+z)}
await p.click('[data-zakladka=tydzien]');await p.click('#lista-tygodnia');await p.click('#okno [data-mimo-to]');await czyste('kafelki');await foto('tlo-kafelki');await p.click('.notes.nowa');await czyste('lista');await foto('tlo-lista');await p.click('#wstecz-lista');
await p.click('#ustawienia');await p.evaluate(()=>document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click()));await czyste('ustawienia');await p.check('#dodawanie');await p.click('[data-zakladka=przepisy]');await p.click('[data-nowy]');await czyste('formularz');await foto('tlo-formularz');await p.click('#anuluj-gora');
if(process.env.WSZYSTKIE)for(const s of['light','dark']){await p.emulateMedia({colorScheme:s});for(const k of process.env.WSZYSTKIE.split(',')){await p.evaluate(k=>localStorage.setItem('menu-i-zakupy-kolor',k),k);await p.reload();await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');await foto(`w-${k}-${s}`)}}
// bez zasięgu zdjęcie jest z pamięci, po wyłączeniu znika
else{await c.setOffline(true);await p.reload();await p.waitForSelector('.dzien');assert(await p.evaluate(async()=>(await fetch('tla/malina.jpg')).ok));await c.setOffline(false)}
await p.click('#ustawienia');await p.click('#r-kolory');await p.uncheck('#zdjecie');assert(!await jest());await p.reload();await p.waitForSelector('.dzien');assert(!await jest());
assert.deepEqual(err,[]);console.log('ZDJ OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
