// Minione dni, szukanie po składnikach, filtr po źródle, pola nowych przepisów, pasek o nowej wersji i odświeżanie przepisów
const {chromium,devices}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),cp=require('child_process');
const D=(process.env.ROBOCZY||'/tmp')+'/',REPO=path.join(__dirname,'../..'),K=fs.mkdtempSync(path.join(os.tmpdir(),'menu-'));
cp.execSync(`git ls-files -co --exclude-standard | grep -v '^testy/' | tar c -T - | tar x -C '${K}'`,{cwd:REPO,shell:'/bin/bash'});
fs.writeFileSync(K+'/firebase-config.js','export const konfiguracja=null;\n');
const wersja=()=>cp.execSync('node narzedzia/wersja.js',{cwd:K});
const plik=f=>{const d=JSON.parse(fs.readFileSync(K+'/dane/przepisy.json'));f(d);fs.writeFileSync(K+'/dane/przepisy.json',JSON.stringify(d))};
const TYPY={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2'};
const serwer=http.createServer((q,r)=>{const f=path.join(K,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(K)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPY[path.extname(f)]??'text/plain','Cache-Control':'no-store'});r.end(fs.readFileSync(f))});
(async()=>{
plik(d=>{const p=d.przepisy.find(p=>p.id==='bigos');d.przepisy.push({...structuredClone(p),id:'pelny',nazwa:'Zupa próbna',krotkiOpis:'Krótki opis próbny.',kategoria:'Zupy',podkategoria:'kremy',czas:{razem:95,przygotowanie:20,gotowanie:75},temperatura:180,makro:{bialko:12.5,tluszcze:8,weglowodany:30},wartosci:'wyliczone',kcalSzacunek:true,zamienniki:'Zamiast boczku tofu.'})});wersja();
await new Promise(r=>serwer.listen(0,'127.0.0.1',r));const U=`http://localhost:${serwer.address().port}/`;
const b=await chromium.launch(),err=[];
const tel=async(data,sw='block')=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:sw}),p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>err.push(e.message));if(data)await c.clock.install({time:new Date(data)});
await p.addInitScript(()=>{for(const k of ['losowanie','czyszczenie'])localStorage.getItem('menu-i-zakupy-'+k)??localStorage.setItem('menu-i-zakupy-'+k,'od_razu')});await p.goto(U);await p.waitForSelector('.dzien');return p};
const minione=async()=>{ // piątek
const p=await tel('2027-01-08T10:00:00'),puste=()=>p.locator('.posilek button:text-is("Wybierz danie")').count();
await p.click('#losuj');assert.equal(await puste(),12,'poniedziałek-czwartek bez zmian');assert.match(await p.textContent('#dymek'),/od dziś do niedzieli/);
assert(!await p.isVisible('#w0o'),'minione dni są zwinięte');await p.click('#r-minione');await p.click('#w0o');await p.click('[data-ustaw="0oschabowy"]');await p.click('#lista-tygodnia');await p.click('.notes.nowa');assert.match(await p.textContent('#gora h1'),/8 – 10 sty/);const wWeekend=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy')),m=Object.fromEntries(s.przepisy.map(x=>[x.id,x]));return s.tygodnie['2027-01-04'].dni.slice(4).some(d=>['s','o','k'].some(k=>m[d[k]?.przepis]?.skladniki.some(x=>x.produkt==='schab')))}); // losowanie też może dać schab
assert.equal(await p.locator('[data-kupione=schab]').count(),wWeekend?1:0,'poniedziałkowy schab nie jest na liście');await p.screenshot({path:D+'n1.png'});
await p.click('[data-zakladka=tydzien]');await p.click('#dalej');assert.match(await p.textContent('#narzedzia'),/11 sty – 17 sty/);await p.click('#losuj');assert.equal(await puste(),0);
await p.click('#wstecz');await p.click('#wstecz');await p.click('#losuj');assert.match(await p.textContent('#dymek'),/już minął/);assert.equal(await puste(),21);
await p.click('#dalej');await p.click('#zakres');await p.fill('#z-od','2027-01-05');await p.fill('#z-do','2027-01-09');await p.click('[data-losuj-dni]');await p.waitForFunction(()=>!document.getElementById('okno').open);assert.match(await p.textContent('#narzedzia'),/4 sty – 10 sty/);assert.equal(await puste(),11);
await p.click('#zakres');await p.fill('#z-od','2027-01-05');await p.fill('#z-do','2027-01-09');await p.click('[form=daty]');await p.click('[data-mimo-to]');await p.click('.notes.nowa');assert.match(await p.textContent('#gora h1'),/8 – 9 sty/);await p.click('[data-zakladka=tydzien]');
await p.click('#zakres');await p.fill('#z-od','2027-01-05');await p.fill('#z-do','2027-01-06');await p.click('[data-losuj-dni]');assert.match(await p.textContent('#z-blad'),/minęły/);await p.context().close()};
const szukanie=async()=>{
const p=await tel(),ile=()=>p.locator('#srodek .pozycja:visible').count(),szukaj=async f=>{await p.fill('#szukaj',f);return ile()};
await p.click('[data-zakladka=przepisy]');const wszystkie=await ile();
for(const f of ['dynia','dynią','losos','Łosoś','marchewka','ciecierzyca','tunczyk'])assert(await szukaj(f)>1,f);assert.equal(await szukaj('dynia'),await szukaj('dynią'));assert(await szukaj('makaron szpinak')>=1);assert.equal(await szukaj('qwerty'),0);assert(await p.isVisible('#brak'));await p.fill('#szukaj','');
assert(!await p.isVisible('#zrodla'));await p.click('#filtry');await p.selectOption('#zrodla','Zeszyt');const zeszyt=await ile();assert(zeszyt>10&&zeszyt<wszystkie);assert.match(await p.textContent('#zrodla option:checked'),new RegExp(`\\(${zeszyt}\\)`));
await p.click('[data-filtr=s]');const sn=await ile();assert(sn>0&&sn<zeszyt);assert.equal(await p.inputValue('#zrodla'),'Zeszyt');await p.fill('#szukaj','szpinak');const razem=await ile();assert(razem>0&&razem<sn);await p.screenshot({path:D+'n2.png'});
await p.click('#filtry');assert(!await p.isVisible('#zrodla'));await p.fill('#szukaj','');await p.click('[data-filtr=""]');
await p.fill('#szukaj','zupy kremy');await p.click('[data-przepis=pelny]');const t=await p.textContent('#okno');
for(const w of [/Krótki opis próbny/,/Kategoria.*Zupy, kremy/s,/1 godz\. 35 min \(przygotowanie 20 min, gotowanie 1 godz\. 15 min\)/,/180°C/,/białko 12,5 g, tłuszcze 8 g, węglowodany 30 g/,/wyliczone ze składników/,/Zamienniki: Zamiast boczku tofu/,/Alergeny/])assert.match(t,w);await p.screenshot({path:D+'n3.png'});
// edycja nie gubi pól, a wpisane kalorie kasują stare makroskładniki
const zapisany=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).przepisy.find(p=>p.id==='pelny'));
await p.click('[data-zmien-przepis]');await p.fill('#e-nazwa','Zupa moja');await p.click('#formularz .glowny');let z=await zapisany();assert.equal(z.nazwa,'Zupa moja');assert.deepEqual(z.czas,{razem:95,przygotowanie:20,gotowanie:75});assert.equal(z.makro.bialko,12.5);assert.equal(z.wartosci,'wyliczone');
await p.fill('#szukaj','zupa moja');await p.click('[data-przepis=pelny]');await p.click('[data-zmien-przepis]');await p.fill('#e-kcal','300');await p.click('#formularz .glowny');z=await zapisany();assert.equal(z.kcal,300);assert.equal(z.makro,undefined);assert.equal(z.zamienniki,'Zamiast boczku tofu.');
await p.setViewportSize({width:360,height:664});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.context().close()};
const aktualizacja=async()=>{
const p=await tel(null,'allow');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);assert(!await p.isVisible('#nowa'),'pierwsze otwarcie to nie nowa wersja');
const stan=()=>p.evaluate(()=>{const m=Object.fromEntries(JSON.parse(localStorage.getItem('menu-i-zakupy')).przepisy.map(p=>[p.id,p]));return{bigos:m.bigos.kcal,gyros:m.gyros.opis,nowy:!!m['test-nowy'],n:Object.keys(m).length}});
await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await p.check('#dodawanie');await p.click('[data-zakladka=przepisy]');await p.fill('#szukaj','gyros');await p.click('[data-przepis=gyros]');await p.click('[data-zmien-przepis]');await p.fill('#e-opis','Po mojemu.');await p.click('#formularz .glowny');const przed=await stan();
plik(d=>{const s=JSON.parse(JSON.stringify(d)),x=id=>d.przepisy.find(p=>p.id===id);x('bigos').kcal=999;x('gyros').opis='Nowy opis z pliku';d.przepisy.push({...structuredClone(x('bigos')),id:'test-nowy',nazwa:'Test nowy'});fs.writeFileSync(K+'/stara.json',JSON.stringify(s))});
cp.execSync(`node --input-type=module -e "import fs from 'node:fs';import * as B from './narzedzia/baza.js';const b=B.wczytaj();B.zapamietaj(b,JSON.parse(fs.readFileSync('stara.json')));B.zapisz(b)"`,{cwd:K});wersja();
await p.reload();await p.waitForSelector('h1');await p.waitForSelector('#nowa:visible');await p.screenshot({path:D+'n4.png'});assert.equal((await stan()).nowy,false);
await p.click('[data-odswiez]');await p.waitForFunction(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).przepisy.some(p=>p.id==='test-nowy'));const po=await stan();
assert.equal(po.bigos,999,'niezmieniony przepis się odświeża');assert.equal(po.gyros,'Po mojemu.','zmieniony w telefonie zostaje');assert.equal(po.n,przed.n+1);assert(!await p.isVisible('#nowa'));await p.context().close()};
await Promise.all([minione(),szukanie(),aktualizacja()]);
assert.deepEqual(err,[]);console.log('NOWOSCI OK');await b.close();serwer.close();fs.rmSync(K,{recursive:true});process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
