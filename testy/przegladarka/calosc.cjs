const {chromium,devices}=require('playwright'),assert=require('assert');const D=(process.env.ROBOCZY||'/tmp')+'/';
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,defaultBrowserType:undefined});
const p=await c.newPage();p.setDefaultTimeout(5000);await c.clock.install({time:new Date('2027-01-04T10:00:00')});const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
const U='http://localhost:8126/';await p.addInitScript(()=>{for(const k of ['losowanie','czyszczenie'])localStorage.getItem('menu-i-zakupy-'+k)??localStorage.setItem('menu-i-zakupy-'+k,'od_razu')});await p.goto(U);await p.waitForSelector('.dzien');
const szer=async n=>{const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(w<=0,n+' za szeroko '+w)};
// ręczny wybór
await p.click('#w0o');await p.screenshot({path:D+'1.png'});await p.click('[data-ustaw="0oschabowy"]');assert.match(await p.textContent('#w0o'),/Schabowy.*nie zmienia się/s);
await p.click('#losuj');assert.match(await p.textContent('#w0o'),/Schabowy/);await szer('tydzien');await p.screenshot({path:D+'2.png'});
// nowy przepis z nowym produktem
await p.click('[data-zakladka=przepisy]');await p.screenshot({path:D+'3.png'});assert.equal(await p.locator('[data-nowy]').count(),0);await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await p.check('#dodawanie');await p.reload();await p.waitForSelector('#dodawanie:checked').catch(()=>{});await p.click('[data-zakladka=przepisy]');await p.click('[data-nowy]');
await p.click('#formularz .glowny');assert.match(await p.textContent('#bledy'),/nazwę/);
await p.fill('#e-nazwa','Zupa <b>koperkowa</b>');await p.check('[name=posilek][value=o]');
await p.click('#sp0');assert.equal(await p.evaluate(()=>document.activeElement.id),'szukaj-skladnik');const wyniki=()=>p.locator('[data-wez-produkt]');
assert(await wyniki().count()>100);assert.equal(await p.locator('#okno [data-nowy-produkt]').count(),2);assert.equal(await p.locator('#okno [data-zamknij]').count(),2);await p.screenshot({path:D+'4c.png'});await p.fill('#szukaj-skladnik','ziemn');assert.match(await wyniki().first().textContent(),/^Ziemniaki/);await p.screenshot({path:D+'4a.png'});await p.fill('#szukaj-skladnik','');await p.evaluate(()=>document.getElementById('okno').scrollTop=400);await p.screenshot({path:D+'4b.png'});
await p.fill('#szukaj-skladnik','Koperek <i>');assert.equal(await wyniki().count(),0);await p.click('[data-nowy-produkt]');assert.equal(await p.inputValue('#p-nazwa'),'Koperek <i>');await p.fill('#p-nazwa','Koperek');await p.selectOption('#p-jednostka','szt.');await p.screenshot({path:D+'4.png'});await p.click('[form=produkt]');
assert.match(await p.textContent('#sp0'),/Koperek/);assert.equal(await p.evaluate(()=>document.activeElement.id),'si0');await p.fill('#si0','1,5');
await p.click('#e-dodaj');await p.fill('#szukaj-skladnik','ziemniaki');await p.click('[data-wez-produkt=ziemniaki]');assert.match(await p.textContent('#sp1'),/Ziemniaki/);await p.fill('#si1','500');await p.fill('#e-opis','Ugotuj.\nPodaj.');await szer('edycja');
await p.reload();await p.waitForSelector('#formularz');assert.equal(await p.inputValue('#si0'),'1,5');await p.screenshot({path:D+'5.png',fullPage:true});
await p.click('#formularz .glowny');await p.fill('#szukaj','Koperkowa');assert.equal(await p.locator('.pozycja:visible').count(),1);
await p.click('.pozycja:visible');assert.match(await p.textContent('#okno'),/Koperek: 1,5 szt/);await p.screenshot({path:D+'6.png'});
await p.click('[data-wiecej]');await p.click('[data-zmien-przepis]');await p.click('#e-wiecej');await p.click('#formularz .glowny');await p.fill('#szukaj','');
// usuń przykładowe -> zostaje 1
await p.click('[data-zakladka=tydzien]');await p.click('#w1o');await p.click('[data-zmien-danie]');await p.click('#okno [data-ustaw^="1ozupa"]');
// zakupy
await p.click('#lista-tygodnia');await p.click('#okno [data-mimo-to]');await p.click('.notes.nowa');await p.fill('#dopisek','kawa');await p.press('#dopisek','Enter');await p.fill('#dopisek','herbata');await p.press('#dopisek','Enter');await p.click('#edytuj');await p.click('[aria-label="Usuń z listy: herbata"]');await p.click('#edytuj');assert(!/herbata/.test(await p.textContent('#srodek')));
await p.click('#edytuj');await p.click('[data-usun-z-listy=cebula]');assert.equal(await p.locator('[data-kupione=cebula]').count(),0);await p.screenshot({path:D+'9.png',fullPage:true});await p.reload();await p.click('[data-zakladka=zakupy]');await p.click('.notes');await p.click('#r-usuniete');await p.click('[data-przywroc=cebula]');assert.equal(await p.locator('[data-kupione=cebula]').count(),1);
await p.check('#srodek [data-kupione=ziemniaki]');await szer('zakupy');await p.screenshot({path:D+'7.png',fullPage:true});

await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);await p.reload();await p.waitForSelector('.dzien');
await c.setOffline(true);require('child_process').execSync('kill $(cat '+D+'pid)');await p.reload();await p.waitForSelector('.dzien');
await p.click('[data-zakladka=zakupy]');await p.click('.notes');assert(await p.isChecked('[data-kupione=ziemniaki]'));assert.match(await p.textContent('#srodek'),/kawa/);
await p.click('[data-zakladka=tydzien]');for(let i=0;i<5;i++)await p.click('#wiecej');await p.click('[data-zakladka=zakupy]');assert(!await p.isChecked('[data-kupione=ziemniaki]'));
await p.click('[data-wyczysc]');await p.click('[data-tak]');assert(!/kawa/.test(await p.textContent('#srodek')));
await p.click('[data-zakladka=przepisy]');
await p.evaluate(()=>{navigator.canShare=undefined});await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);await p.click('[data-kolor=morze]');await szer('ustawienia');assert.match(await p.textContent('#aktualizacja'),/Wersja \d+\.\d+.* · \d+ \S+ 20\d\d.*\d\d:\d\d/);await p.screenshot({path:D+'10.png',fullPage:true});const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-eksport]')]);await d.saveAs(D+'kopia.json');
await p.click('[data-zakladka=przepisy]');await p.click('[data-usun-przyklady]');await p.click('[data-tak]');assert.equal(await p.locator('#srodek .pozycja').count(),260);
await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=przepisy]');assert.equal(await p.locator('#srodek .pozycja').count(),260);
await p.click('#ustawienia');await p.evaluate(`document.querySelectorAll('[data-rozwin][aria-expanded=false]').forEach(b=>b.click())`);assert.equal(await p.getAttribute('[data-kolor=morze]','aria-pressed'),'true');await p.setInputFiles('#plik',D+'kopia.json');await p.click('[data-tak]');await p.click('[data-zakladka=przepisy]');assert.equal(await p.locator('#srodek .pozycja').count(),272);
await p.emulateMedia({colorScheme:'dark'});await p.setViewportSize({width:360,height:700});await p.click('[data-zakladka=tydzien]');await szer('360');await p.screenshot({path:D+'8.png'});
await p.click('[data-zakladka=przepisy]');await p.fill('#szukaj','okiem diet');assert.equal(await p.locator('.pozycja:visible').count(),50);await szer('zrodla');await p.screenshot({path:D+'13.png'});
await p.click('[data-przepis=dorsz-z-cukinia]');assert.match(await p.textContent('#zrodlo'),/Okiem Dietetyka.*czwartek, obiad/);assert.match(await p.getAttribute('#zrodlo a','href'),/^https:\/\/okiemdietetyka/);await p.locator('#zrodlo').scrollIntoViewIfNeeded();await p.screenshot({path:D+'14.png'});
await p.click('[data-wiecej]');await p.click('[data-zmien-przepis]');await p.fill('#e-zrodlo','Od babci');await p.click('#formularz .glowny');await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=przepisy]');assert.match(await p.textContent('[data-przepis=dorsz-z-cukinia]'),/Od babci/);
await p.click('[data-przepis=papryki-meksykanskie]');await p.screenshot({path:D+'12.png'});
// ukrywanie: przepisu z bazy nie da się usunąć, własny tak
const jest=id=>p.locator(`#srodek [data-przepis^="${id}"]`).count();
assert.equal(await p.locator('[data-usun-przepis]').count(),0);await p.click('[data-wiecej]');await p.click('#okno [data-ukryj]');assert.equal(await jest('papryki-meksykanskie'),0);assert.match(await p.textContent('#dymek'),/ukryty/);
await p.click('[data-przepis^="zupa-b-koperkowa"]');await p.screenshot({path:D+'15.png'});assert.equal(await p.locator('[data-usun-przepis]').count(),1);await p.click('[data-wiecej]');await p.click('#okno [data-ukryj]');assert.equal(await jest('zupa-b'),0);
await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=przepisy]');assert.equal(await jest('papryki-meksykanskie'),0);
await p.click('#ukryte');assert.equal(await p.locator('#okno .zakup').count(),2);await p.screenshot({path:D+'16.png'});await szer('ukryte');await p.click('[data-odkryj=papryki-meksykanskie]');assert.equal(await p.locator('#okno .zakup').count(),1);assert.equal(await jest('papryki-meksykanskie'),1);
await p.click('#okno [data-przepis^="zupa-b"]');await p.click('[data-wiecej]');await p.click('[data-usun-przepis]');await p.click('[data-tak]');assert.equal(await p.locator('#ukryte').count(),0);assert.equal(await jest('zupa-b'),0);
console.log('OK, błędy:',err);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
