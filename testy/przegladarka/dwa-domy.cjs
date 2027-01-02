// Dwa domy w jednej bazie nie widzą swoich danych, także na wspólnym telefonie. Emulator Firebase, uruchamia go uruchom.sh.
const {chromium,devices}=require('playwright'),assert=require('assert');
const API='http://127.0.0.1:8080/v1/projects/demo-menu/databases/(default)/documents/';
(async()=>{const konta={};for(const u of ['a','d','e']){await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-menu/accounts',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId:'uid-'+u,email:u+'@test.pl',password:'haslo123'})})).text();
konta[u]=(await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u+'@test.pl',password:'haslo123',returnSecureToken:true})})).json()).idToken}
// same reguły: każdy tylko u siebie, odczyt i zapis
const proba=async(u,m,zapis)=>(await fetch(API+m+(zapis?'/proba':'?pageSize=1'),{method:zapis?'PATCH':'GET',headers:{Authorization:'Bearer '+konta[u],'Content-Type':'application/json'},...(zapis?{body:'{"fields":{}}'}:{})})).status;
for(const z of[false,true])for(const[u,m,ok]of[['a','dom',1],['a','domy/drugi/dom',0],['d','domy/drugi/dom',1],['d','dom',0],['e','dom',0],['e','domy/drugi/dom',1],['d','domy/trzeci/dom',0]])assert.equal(await proba(u,m,z),ok?200:403,`${u} ${m} zapis:${z}`);
for(const m of['dom','domy/drugi/dom'])await fetch(API+m+'/proba',{method:'DELETE',headers:{Authorization:'Bearer owner'}});
const ids=async m=>{const w=new Map();let t='';do{const r=await(await fetch(API+m+'?pageSize=300'+(t&&'&pageToken='+t),{headers:{Authorization:'Bearer owner'}})).json();for(const d of r.documents??[])w.set(d.name.split('/').pop(),JSON.stringify(d.fields));t=r.nextPageToken??''}while(t);return w};
const bez=w=>JSON.stringify([...w].filter(([k])=>!k.startsWith('obecnosc:')).sort());
console.log('1 reguły rozdzielają domy');
const b=await chromium.launch(),err=[];
const tel=async()=>{const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});await c.route('**/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:"export const konfiguracja={apiKey:'x',projectId:'demo-menu',emulator:true};"}));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));await p.goto('http://localhost:8124/');await p.waitForSelector('.dzien');return p};
const ust=async p=>{await p.click('[data-zakladka=tydzien]');await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`)};
const login=async(p,u)=>{await ust(p);await p.click('[data-logowanie]');await p.fill('#g-email',u+'@test.pl');await p.fill('#g-haslo','haslo123');await p.click('#g-zaloguj')};
const wyloguj=async p=>{await ust(p);await p.click('[data-wyloguj]');await p.click('[data-tak]');await p.waitForSelector('[data-logowanie]',{state:'attached'})};
const stan=p=>p.waitForFunction(()=>document.getElementById('chmura')?.textContent.includes('aktualna'),null,{timeout:45000});
const spokoj=async m=>{let x=-1,y=(await ids(m)).size;while(x!==y||!y){await new Promise(r=>setTimeout(r,1200));x=y;y=(await ids(m)).size}};
const lista=async(p,n)=>{await p.click('[data-zakladka=zakupy]');await p.click('#nowa-lista');await p.fill('#l-nazwa',n);await p.press('#l-nazwa','Enter');await p.waitForSelector(`.notes:has-text("${n}")`)};
const listy=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).listy.map(l=>l.nazwa).sort());
// pierwszy dom na wspólnym telefonie
const W=await tel();await login(W,'a');await stan(W);await lista(W,'Nasz dom');await ust(W);await stan(W);await spokoj('dom');await wyloguj(W);
const nasze=await ids('dom');assert([...nasze.values()].some(x=>x.includes('Nasz dom')));
// telefon połączony starszą wersją nie ma zapisanego domu: to pierwszy dom
await W.evaluate(()=>{localStorage.removeItem('menu-i-zakupy-dom');localStorage.removeItem('menu-i-zakupy-konta')});await W.reload();await W.waitForSelector('.dzien');assert.equal(await W.evaluate(()=>localStorage.getItem('menu-i-zakupy-dom')),'dom');
// zmiana zrobiona po wylogowaniu: nie może trafić do drugiego domu ani przepaść
await lista(W,'Niewysłana');
await login(W,'d');await W.waitForFunction(()=>localStorage.getItem('menu-i-zakupy-dom')==='domy/drugi/dom');await stan(W);await spokoj('domy/drugi/dom');
assert.deepEqual(await listy(W),[],'drugi dom zaczyna bez list');
const ich=await ids('domy/drugi/dom');assert(ich.size>500,'drugi dom dostał przepisy: '+ich.size);assert(![...ich.values()].some(x=>/Nasz dom|Niewysłana/.test(x)),'nic z pierwszego domu');
assert.equal(bez(await ids('dom')),bez(nasze),'pierwszy dom bez zmian');console.log('2 wspólny telefon nie miesza danych');
// drugi telefon rodzeństwa: wspólna lista na żywo
await lista(W,'Rodzeństwo');const E=await tel();await login(E,'e');await ust(E).catch(()=>{});await stan(E);await E.click('[data-zakladka=zakupy]');await E.waitForSelector('.notes:has-text("Rodzeństwo")');await lista(E,'Od E');await W.waitForSelector('.notes:has-text("Od E")');assert.equal(bez(await ids('dom')),bez(nasze));console.log('3 drugi dom ma wspólne listy');
// ponowne otwarcie bez zasięgu: konto pamięta swój dom
await W.route('**/127.0.0.1:8080/**',r=>r.abort());await W.reload();await W.waitForSelector('.dzien');await W.waitForTimeout(1500);assert.deepEqual(await listy(W),['Od E','Rodzeństwo']);await lista(W,'Bez zasięgu');await W.waitForTimeout(500);await W.unroute('**/127.0.0.1:8080/**');await W.reload();await E.waitForSelector('.notes:has-text("Bez zasięgu")',{timeout:30000});console.log('4 bez zasięgu');
// powrót do pierwszego domu: dane i niewysłana zmiana wracają
await W.waitForSelector('.dzien');await wyloguj(W);await login(W,'a');await W.waitForFunction(()=>JSON.parse(localStorage.getItem('menu-i-zakupy')).listy.some(l=>l.nazwa==='Niewysłana'));await stan(W);await spokoj('dom');
const l=await listy(W);assert(l.includes('Nasz dom')&&l.includes('Niewysłana')&&!l.some(x=>/Rodz|Od E|Bez zas/.test(x)),l.join());
const po=await ids('dom');for(const k of nasze.keys())assert(po.has(k),'zniknęło '+k);assert([...po.values()].some(x=>x.includes('Niewysłana')));assert(![...po.values()].some(x=>/Rodzeństwo|Od E/.test(x)));console.log('5 powrót do pierwszego domu');
assert.deepEqual(err,[]);console.log('DOMY OK');await b.close();process.exit(0)})().catch(e=>{console.error('DOMY',e);process.exit(1)});
