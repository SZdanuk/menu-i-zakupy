const {chromium,devices}=require('playwright'),assert=require('assert');
(async()=>{for(const u of ['a','b','c']){const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-menu/accounts',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId:'uid-'+u,email:u+'@test.pl',password:'haslo123'})});assert(r.ok,await r.text())}
const b=await chromium.launch(),err=[];
const tel=async n=>{const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});await c.route('**/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:"export const konfiguracja={apiKey:'x',projectId:'demo-menu',emulator:true};"}));
const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(n+e.message));await p.goto('http://localhost:8124/');await p.waitForSelector('.dzien');await p.click('#dalej');return p};
const tab=(p,z)=>p.click(`[data-zakladka=${z}]`);
const login=async(p,u,h='haslo123')=>{await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await p.click('[data-logowanie]');await p.fill('#g-email',u+'@test.pl');await p.fill('#g-haslo',h);await p.click('#g-zaloguj')};
const stan=(p,t)=>p.waitForFunction(t=>document.getElementById('chmura')?.textContent.includes(t),t,{timeout:30000}); // pierwsze wysłanie całej bazy trwa kilkanaście sekund
const A=await tel('A'),B=await tel('B');
const lista=async p=>{await tab(p,'zakupy');if(!await p.locator('#dopisek').count())await p.locator('.notes').first().click()};const dodaj=async(p,n)=>{await lista(p);await p.fill('#dopisek',n);await p.press('#dopisek','Enter')};
// obcy
const C=await tel('C');await login(C,'c','zle');await C.waitForFunction(()=>/hasło/.test(document.getElementById('g-blad').textContent));await C.fill('#g-haslo','haslo123');await C.click('#g-zaloguj');await stan(C,'nie ma dostępu');
console.log('1 obce konto odrzucone');
await A.click('#w0o');await A.click('[data-ustaw="0oschabowy"]');await A.click('#lista-tygodnia');await A.click('#okno [data-mimo-to]');await A.click('.notes.nowa');await dodaj(A,'kawa');await tab(A,'tydzien');await login(A,'a');await stan(A,'Wysyłam');await stan(A,'aktualna');
await B.click('#w1o');await B.click('[data-ustaw="1oplacki"]');await login(B,'b');await stan(B,'aktualna');await lista(B);await B.waitForSelector('text=kawa');
assert.match(await B.textContent('#srodek'),/Schab/);console.log('2 drugi telefon dostał dane');
// na żywo + wpisywany tekst
await B.fill('#dopisek','pisz');await lista(A);await A.check('[data-kupione=schab]');await B.waitForFunction(()=>document.querySelector('[data-kupione=schab]')?.checked);assert.equal(await B.inputValue('#dopisek'),'pisz');console.log('3 odhaczenie na żywo');
await B.fill('#dopisek','');await tab(A,'tydzien');
// kto edytuje i co zmienił
await A.click('#ustawienia');await A.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await A.fill('#imie','Ala');await A.press('#imie','Tab');await tab(A,'tydzien');await tab(B,'tydzien');
await A.click('#w3k');await B.waitForFunction(()=>/Ala teraz wybiera danie/.test(document.getElementById('obecnosc').textContent)&&/Ala teraz/.test(document.querySelector('[data-kto="3k"]').textContent));await B.screenshot({path:(process.env.ROBOCZY||'/tmp')+'/o1.png'});
await A.click('[data-ustaw="3komlet"]');await B.waitForFunction(()=>/Ala, przed chwilą: czwartek.*Omlet/.test(document.getElementById('obecnosc').textContent)&&/Omlet/.test(document.getElementById('w3k').textContent)&&document.querySelector('[data-kto="3k"]').textContent==='Ala, przed chwilą');
await B.evaluate(()=>document.getElementById('w3k').scrollIntoView({block:'center'}));await B.screenshot({path:(process.env.ROBOCZY||'/tmp')+'/o2.png'});await B.click('#obecnosc');await B.waitForSelector('.wpis');await B.screenshot({path:(process.env.ROBOCZY||'/tmp')+'/o3.png'});await B.click('#okno [data-zamknij]');
// zmiana z A w trakcie trzymania przycisku na B nie psuje trzymania
const r=await B.locator('#losuj').boundingBox();await B.mouse.move(r.x+20,r.y+20);await B.mouse.down();await A.click('#w4k');await A.click('[data-ustaw="4komlet"]');await B.waitForTimeout(500);await B.mouse.up();await B.waitForFunction(()=>/Omlet/.test(document.getElementById('w4k').textContent));
await tab(A,'przepisy');await A.click('[data-przepis=omlet]');await A.click('[data-wiecej]');await A.click('[data-zmien-przepis]');await B.waitForFunction(()=>/Ala teraz zmienia przepis/.test(document.getElementById('obecnosc').textContent));await A.click('#anuluj-gora');await B.waitForFunction(()=>!/teraz/.test(document.getElementById('obecnosc').textContent));
await A.waitForFunction(()=>!document.querySelector('#okno').open);await lista(A);await lista(B);console.log('3b podgląd drugiej osoby');
// oba offline, różne zmiany, A zamyka aplikację w trybie offline
const cdp=async(p,o)=>p.context().setOffline(o);
await A.route('**/127.0.0.1:8080/**',r=>r.abort());await cdp(A,true);await cdp(B,true);
await dodaj(A,'z-A');await A.check('[data-kupione=ziemniaki]');await dodaj(B,'z-B');await B.click('#edytuj');await B.click('[data-usun-z-listy=jajka]');
await A.waitForTimeout(500);await A.close({runBeforeUnload:false});
await A.context().setOffline(false);const A2=await A.context().newPage();A2.setDefaultTimeout(8000);A2.on('pageerror',e=>err.push('A2'+e.message));await A2.goto('http://localhost:8124/');await lista(A2);assert.match(await A2.textContent('#srodek'),/z-A/);await cdp(B,false);
for(const p of [A2,B])await p.waitForFunction(()=>{const t=document.getElementById('srodek').textContent;return /z-A/.test(t)&&/z-B/.test(t)&&/kawa/.test(t)&&document.querySelector('[data-kupione=ziemniaki]')?.checked&&!document.querySelector('[data-kupione=jajka]')},null,{timeout:25000});
console.log('4 zmiany offline z obu połączone');
// lista dodatkowa od jednej osoby jest od razu na drugim telefonie, a usunięta znika z ekranu
await tab(B,'zakupy');await A2.waitForSelector('#wstecz-lista');await A2.click('#wstecz-lista');assert.equal(await A2.locator('.notes').count(),1,'jedna wspólna lista');await B.click('#nowa-lista');await B.fill('#l-nazwa','Drogeria');await B.click('[form=lista]');await B.click('.notes.nowa');await A2.locator('.notes.stary').click();await A2.fill('#dopisek','mydło');await A2.press('#dopisek','Enter');await B.waitForSelector('text=mydło');assert.match(await A2.textContent('#narzedzia'),/Lista dodatkowa · \S/,'autor na drugim telefonie');
await B.click('#zmien-liste');await B.click('#okno [data-skasuj-liste]');await B.click('[data-tak]');await A2.waitForFunction(()=>document.querySelectorAll('.notes').length===1);console.log('4b listy na obu telefonach');
// usunięcie przepisu
await tab(B,'przepisy');await B.click('[data-przepis=omlet]');await B.click('[data-wiecej]');await B.click('[data-usun-przepis]');await B.click('[data-tak]');await tab(A2,'przepisy');await A2.waitForFunction(()=>!document.querySelector('[data-przepis=omlet]'));
await stan(B,'aktualna').catch(()=>{});await A2.reload();await A2.waitForSelector('.dzien');await A2.waitForTimeout(1500);await tab(A2,'przepisy');assert.equal(await A2.locator('[data-przepis=omlet]').count(),0);console.log('5 usunięty przepis nie wraca');
// ukrycie przepisu działa na obu telefonach i daje się cofnąć
await B.click('[data-przepis=dorsz-z-cukinia]');await B.click('[data-wiecej]');await B.click('#okno [data-ukryj]');await A2.waitForFunction(()=>!document.querySelector('#srodek [data-przepis=dorsz-z-cukinia]')&&/ukryty przepis/.test(document.getElementById('obecnosc').textContent));
await A2.click('#ukryte');await A2.click('[data-odkryj=dorsz-z-cukinia]');await B.waitForSelector('#srodek [data-przepis=dorsz-z-cukinia]');console.log('6 ukrywanie na obu telefonach');
await A2.screenshot({path:(process.env.ROBOCZY||'/tmp')+'/11.png'});
assert.deepEqual(err,[]);console.log('SYNC OK');await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
