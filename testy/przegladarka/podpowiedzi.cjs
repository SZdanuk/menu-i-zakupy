// Podpowiedzi przy dopisywaniu na listę i ilość wpisana razem z nazwą („Kawa 2”).
const {chromium,devices}=require('playwright'),assert=require('assert');
const D=process.env.ROBOCZY||'/tmp';
(async()=>{const b=await chromium.launch(),err=[];const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));
await p.clock.install({time:new Date('2027-01-04T10:00:00')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');
await p.click('[data-zakladka=zakupy]');await p.click('#nowa-lista');await p.fill('#l-nazwa','Sobota');await p.press('#l-nazwa','Enter');await p.click('.notes:has-text("Sobota")');
const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('menu-i-zakupy'))),dop=async()=>(await S()).listy[0].dopisane.map(({id,...d})=>d),pod=()=>p.locator('#podpowiedzi button>span:not(.sr)').allTextContents(),fokus=()=>p.evaluate(()=>document.activeElement.id);
const pisz=async t=>{await p.fill('#dopisek','');await p.locator('#dopisek').pressSequentially(t);await p.clock.runFor(5)},trzymaj=async(l,ms)=>{await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.clock.runFor(ms);await p.mouse.up()};
assert(!await p.isVisible('#podpowiedzi'));
// dotknięcie dodaje, kursor zostaje w polu
await pisz('maslo');assert((await pod()).includes('Masło'));await p.screenshot({path:D+'/pod1.png'});await p.click('#podpowiedzi button:has-text("Masło")');assert.deepEqual(await dop(),[{nazwa:'Masło',odhaczona:false}]);assert.equal(await fokus(),'dopisek');assert.equal(await p.inputValue('#dopisek'),'');assert(!await p.isVisible('#podpowiedzi'));
// już na liście: nic nie dochodzi; przyciski mają co najmniej 44
await pisz('ma');await p.click('#podpowiedzi .jest');assert.match(await p.textContent('#dymek'),/już jest/);assert.equal((await dop()).length,1);assert.equal(await p.inputValue('#dopisek'),'ma');assert.equal(await fokus(),'dopisek');
await p.screenshot({path:D+'/pod2.png'});assert(await p.evaluate(()=>[...document.querySelectorAll('#podpowiedzi button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)&&document.documentElement.scrollWidth<=innerWidth));
assert(await p.evaluate(()=>document.getElementById('dymek').getBoundingClientRect().bottom<=document.querySelector('.dolny').getBoundingClientRect().top),'komunikat nad paskiem');
// ilość: wpisana ręcznie i z podpowiedzią
await pisz('Kawa 2');await p.press('#dopisek','Enter');await pisz('herb 3');await p.click('#podpowiedzi button:has-text("Herbata")');assert.deepEqual((await dop()).slice(1),[{nazwa:'Kawa',ilosc:2,jednostka:'szt.',odhaczona:false},{nazwa:'Herbata',ilosc:3,jednostka:'szt.',odhaczona:false}]);
const kawa=p.locator('.zakup:has-text("Kawa")');assert.match(await kawa.textContent(),/Kawa\s*2 szt\./);await p.screenshot({path:D+'/pod3.png'});
// edycja ilości po przytrzymaniu, także rzeczy bez ilości
await trzymaj(kawa.locator('label'),600);await p.waitForSelector('#m-ilosc');assert.equal(await p.inputValue('#m-ilosc'),'2');await p.screenshot({path:D+'/pod4.png'});await p.click('[data-ilosc="1"]');assert.equal((await dop())[1].ilosc,3);await p.click('#m-mniej');await p.click('#m-mniej');assert(await p.isDisabled('#m-mniej'));await p.fill('#m-ilosc','5');await p.press('#m-ilosc','Enter');assert.equal((await dop())[1].ilosc,5);
await p.click('[data-nazwa-pozycji]');await p.fill('#n-nazwa','Kawa ziarnista');await p.press('#n-nazwa','Enter');assert.deepEqual((await dop())[1],{nazwa:'Kawa ziarnista',ilosc:5,jednostka:'szt.',odhaczona:false});
await trzymaj(p.locator('.zakup:has-text("Masło") label'),600);assert.equal(await p.inputValue('#m-ilosc'),'1');await p.click('[data-ilosc="1"]');assert.equal((await dop())[0].ilosc,2);await p.mouse.click(195,8);
// uczy się z kupionych, a nie z dopisanych
await pisz('Czarcie ziele');await p.press('#dopisek','Enter');await pisz('cz');assert(!(await pod()).includes('Czarcie ziele'));await p.fill('#dopisek','');await p.locator('.zakup:has-text("Czarcie ziele") input').check();await pisz('cz');assert.equal((await pod())[0],'Czarcie ziele');
// przytrzymanie: „Nie podpowiadaj”, bez dodawania
const ile=(await dop()).length;await trzymaj(p.locator('#podpowiedzi button').first(),600);await p.waitForSelector('[data-nie-podpowiadaj]');await p.screenshot({path:D+'/pod5.png'});await p.click('[data-nie-podpowiadaj]');assert.equal((await dop()).length,ile);assert(!(await pod()).includes('Czarcie ziele'));assert.equal(await p.inputValue('#dopisek'),'cz');
await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]');await p.click('.notes');await pisz('cz');assert(!(await pod()).includes('Czarcie ziele'));
// bez opóźnień przy pisaniu
const ms=await p.evaluate(()=>{const f=document.getElementById('dopisek'),t=performance.now();for(let i=0;i<20;i++){f.value='ma'.slice(0,1+i%2);f.dispatchEvent(new Event('input',{bubbles:true}))}return(performance.now()-t)/20});console.log('   jedna litera w ms:',ms.toFixed(1));assert(ms<60);
assert.deepEqual(err,[]);console.log('POD OK');await b.close()})().catch(e=>{console.error('POD',e);process.exit(1)});
