// Uwagi użytkownika z 1 stycznia 2027: edycja produktów, dotknięcie obok okna, g/szt., kalorie ze składników, wygląd aplikacji
const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage(),err=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>err.push(e.message));
const szer=async n=>{const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(w<=0,n+' za szeroko '+w)},otwarte=()=>p.evaluate(()=>document.getElementById('okno').open),foto=n=>p.screenshot({path:D+'u'+n+'.png',animations:'disabled'});
await p.addInitScript(()=>{localStorage.setItem('menu-i-zakupy-dodawanie','tak');localStorage.setItem('menu-i-zakupy-losowanie','od_razu')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');
await p.click('#losuj');await foto(1);
// nagłówek i pasek zostają na ekranie po przewinięciu
await p.evaluate(()=>scrollTo(0,900));const g=await p.locator('header').boundingBox(),n=await p.locator('nav').boundingBox(),h=await p.evaluate(()=>innerHeight);assert(Math.abs(g.y)<1&&g.height<110,'nagłówek '+JSON.stringify(g));assert(Math.abs(n.y+n.height-h)<1);
// nowy przepis z chlebem tostowym
await p.click('[data-zakladka=przepisy]');await foto(2);await p.click('[data-nowy]');await p.fill('#e-nazwa','Tosty');await p.check('[name=posilek][value=s]');
await p.click('#sp0');assert(await otwarte());await p.touchscreen.tap(190,15);assert(!await otwarte(),'dotknięcie obok zamyka');
await p.click('#sp0');await p.fill('#szukaj-skladnik','tostowy');assert.equal(await p.locator('[data-wez-produkt]').count(),1);await foto(3);
// edycja z okna wyboru i powrót do tej samej frazy
await p.click('[data-popraw-produkt]');assert.equal(await p.inputValue('#p-waga'),'30');await p.fill('#p-waga','25');await p.fill('#p-kcal','280');await p.selectOption('#p-kcal-na','100');await foto(4);await p.click('[form=produkt]');
assert.equal(await p.inputValue('#szukaj-skladnik'),'tostowy');await p.click('[data-popraw-produkt]');assert.equal(await p.inputValue('#p-kcal'),'70');await p.click('[data-powrot]');assert.equal(await p.inputValue('#szukaj-skladnik'),'tostowy');
await p.click('[data-wez-produkt]');
// bez ilości: mówi, czego nie policzyło; w kromkach i w gramach liczy tak samo
assert.match(await p.textContent('#policzone'),/Bez podanej ilości.*Chleb tostowy/);
await p.fill('#si0','4');assert.match(await p.textContent('#policzone'),/ok\. 140 kcal/);
await p.selectOption('#sj0','g');await p.fill('#si0','100');assert.match(await p.textContent('#policzone'),/ok\. 140 kcal/);
// własny produkt bez kalorii: przycisk uzupełnienia
await p.click('#e-dodaj');await p.fill('#szukaj-skladnik','Pasta domowa');await p.locator('[data-nowy-produkt]').first().click();await p.click('[form=produkt]');await p.fill('#si1','50');assert.match(await p.textContent('#policzone'),/brakuje kalorii.*Uzupełnij: Pasta domowa/s);await p.locator('#policzone').scrollIntoViewIfNeeded();await foto(5);await szer('formularz');
await p.click('[data-uzupelnij]');await p.fill('#p-kcal','200');await p.click('[form=produkt]');assert(!await otwarte());assert.match(await p.textContent('#policzone'),/ok\. 190 kcal/);
await p.click('#formularz .glowny');await p.fill('#szukaj','Tosty');await p.locator('[data-przepis^=tosty-]').click();const o=await p.textContent('#okno');assert.match(o,/ok\. 190 kcal/);assert.match(o,/Chleb tostowy: 4 kromki \(ok\. 100 g\)/);await foto(6);
// zmiana przepisu przelicza kalorie
await p.click('[data-zmien-przepis]');await p.fill('#si0','2');assert.equal(await p.inputValue('#e-kcal'),'');await p.click('#formularz .glowny');await p.locator('[data-przepis^=tosty-]').click();assert.match(await p.textContent('#okno'),/ok\. 120 kcal/);await p.click('[data-zamknij]');
// kasowanie jednego dania: z menu i z okna posiłku; celowo puste zostaje przy losowaniu, skasowane się wypełnia
await p.click('[data-zakladka=tydzien]');await p.click('#dalej');await p.click('#losuj');const w=id=>p.textContent(id);assert.equal(await p.locator('[data-oproznij]').count(),21);await szer('menu');await foto(12);
const trzymaj=async(s,ms=1200)=>{await p.locator(s).scrollIntoViewIfNeeded();await p.locator(s).hover();await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up()};
await p.click('#x0o');assert.match(await p.textContent('#dymek'),/Przytrzymaj/);await trzymaj('#x0o',400);assert.equal(await p.locator('#x0o').count(),1,'krótkie dotknięcie nic nie kasuje');await trzymaj('#x0o');assert.match(await w('#w0o'),/Wybierz danie/);assert.equal(await p.locator('#x0o').count(),0);assert.equal(await p.locator('[data-oproznij]').count(),20);
await p.click('#w0k');await foto(13);await trzymaj('#okno [data-oproznij]');assert(!await otwarte());assert.match(await w('#w0k'),/Wybierz danie/);await p.click('#w1o');await p.click('#okno [data-ustaw="1o"]');assert.match(await w('#w1o'),/Bez dania/);
await p.click('#losuj');assert.doesNotMatch(await w('#w0o'),/Wybierz danie/);assert.match(await w('#w1o'),/Bez dania/);await p.click('#ustawienia');await p.check('[name=czyszczenie][value=pytaj]');await p.click('[data-zakladka=tydzien]');await p.click('#x1o');assert.match(await p.textContent('#okno'),/Usunąć danie/);await p.click('[data-tak]');assert.match(await w('#w1o'),/Wybierz danie/);await p.click('#wstecz');
// lista zakupów z drugą miarą
await p.click('[data-zakladka=tydzien]');await p.click('#wstecz');await p.click('#dalej');await p.click('#dalej');await p.click('#w0s');await p.fill('#szukaj-okno','Tosty');await foto(7);await p.locator('[data-ustaw^="0stosty-"]').click();await p.click('[data-zakladka=zakupy]');assert.match(await p.textContent('[for],label:has([data-kupione=chleb-tostowy])'),/2 kromki.*ok\. 50 g/);await szer('zakupy');assert.equal(await p.textContent('label:has([data-kupione=chleb-tostowy]) .ikona'),'🍞');await p.fill('#dopisek','Papier toaletowy');await p.press('#dopisek','Enter');assert.equal(await p.textContent('label:has([data-dopisane]) .ikona'),'🧻');await foto(8);
// lista produktów z Ustawień
await p.click('#ustawienia');await p.uncheck('#ikonki');await p.locator('#ikonki').scrollIntoViewIfNeeded();await foto(9);await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]');assert(await p.locator('[data-kupione]').count()>0);assert.equal(await p.locator('.ikona').count(),0);await p.click('#ustawienia');await p.check('#ikonki');await p.click('[data-zakladka=zakupy]');assert(await p.locator('.ikona').count()>0);await p.click('#ustawienia');await p.click('#u-produkty');await p.fill('#szukaj-produkt','pasta dom');assert.equal(await p.locator('#okno .pozycja:visible').count(),1);await p.locator('#okno .pozycja:visible').click();await p.fill('#p-nazwa','Pasta jajeczna');await p.click('[form=produkt]');assert.match(await p.textContent('#okno'),/Pasta jajeczna/);await foto(10);
await p.setViewportSize({width:360,height:640});await p.click('#okno [data-zamknij]');for(const z of ['tydzien','przepisy','zakupy']){await p.click(`[data-zakladka=${z}]`);await szer(z)}
await p.emulateMedia({colorScheme:'dark'});await p.click('[data-zakladka=tydzien]');await foto(11);
// wysoki kontrast: dwa ostatnie zestawy, mieszczą się na ekranie i działają niezależnie od ciemnego trybu telefonu
for(const [id,tlo] of [['kontrast-jasny','rgb(255, 255, 255)'],['kontrast-ciemny','rgb(0, 0, 0)']]){await p.click('#ustawienia');assert.deepEqual((await p.locator('[data-kolor]').evaluateAll(l=>l.map(x=>x.dataset.kolor))).slice(-2),['kontrast-jasny','kontrast-ciemny']);await p.click('#kolor-'+id);await szer(id+' ustawienia');for(const z of ['tydzien','przepisy','zakupy']){await p.click(`[data-zakladka=${z}]`);await szer(id+' '+z);assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),tlo)}}
assert.deepEqual(err,[]);console.log('UWAGI OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
