// Żółte wlepki z kategorią na notatnikach: same się dobierają, można je zmienić, niczego nie zasłaniają.
const {chromium,devices}=require('playwright'),assert=require('assert');
const D=process.env.ROBOCZY||'/tmp';
(async()=>{const b=await chromium.launch(),err=[];const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));
await p.clock.install({time:new Date('2027-01-04T10:00:00')});await p.goto('http://localhost:8123/');await p.waitForSelector('.dzien');await p.waitForLoadState('networkidle');
const start=async()=>{await p.reload();await p.waitForSelector('.dzien');await p.click('[data-zakladka=zakupy]')};
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('menu-i-zakupy')??'null');const l=(id,nazwa,rzeczy,x={})=>({id,nazwa,rodzaj:'dodatkowa',zmiana:'2027-01-04',kupione:{},dopisane:rzeczy.split(', ').map((n,i)=>({id:id+i,nazwa:n,odhaczona:!!x.koniec})),usuniete:[],autor:'Sebastian'});
s.listy=[l('a','Sobota','Kawa, Mleko, Chleb'),l('b','Remont łazienki na piętrze u rodziców','Gips, Farba biała, Wkręty'),l('c','Apteka','Apap, Plastry, Witamina C',{koniec:1}),l('d','Pies i kot','Karma dla psa, Karma dla kota, Smycz'),l('e','Różne','Kawa, Gips, Hantle'),l('f','Krótka','Kawa, Mleko'),l('g','Zakupy na urodziny Kasi','Kawa, Mleko',{koniec:1})];localStorage.setItem('menu-i-zakupy',JSON.stringify(s))});
const wl=n=>p.locator(`[data-otworz-liste=${n}] .wlepka:not(.wlasna)`),tekst=async n=>await wl(n).count()?(await wl(n).textContent()).replace(/[^\p{L} ]/gu,''):'';
// wlepka nie nachodzi na napisy, pasek, ołówek ani ptaszka i mieści się na ekranie
const nachodzi=()=>p.evaluate(()=>{const zle=[];for(const n of document.querySelectorAll('.zwlepka')){for(const wl of n.querySelectorAll('.wlepka')){const w=wl.getBoundingClientRect();if(w.right>innerWidth||w.left<0)zle.push('ekran');for(const s of['b','small','.ile','.pasek','.pieczatka','.olowek','.new']){const e=n.querySelector(s);if(!e)continue;let l;if(e.matches('svg,.pasek'))l=[e.getBoundingClientRect()];else{const r=document.createRange();r.selectNodeContents(e);l=[...r.getClientRects()]}
// ołówek leży po skosie: liczy się jego gumka w prawym górnym rogu, 3 px luzu
for(const r of l){const luz=3;if(r.left<w.right-luz&&r.right>w.left+luz&&r.top<w.bottom-luz&&r.bottom>w.top+luz)zle.push(n.dataset.otworzListe+' '+s+' '+Math.round(Math.min(w.bottom-r.top,r.bottom-w.top)))}}}}if(document.documentElement.scrollWidth>innerWidth)zle.push('szerokość');return zle});
await start();assert.deepEqual([await tekst('a'),await tekst('b'),await tekst('c'),await tekst('d'),await tekst('e'),await tekst('f')],['spożywcze','budowlane','apteka','dla zwierząt','','']);
await p.screenshot({path:D+'/wlep1.png',fullPage:true});// pieczątka zamiast ołówka
assert.deepEqual(await p.evaluate(()=>['c','a'].map(n=>[!!document.querySelector(`[data-otworz-liste=${n}] .pieczatka`),!!document.querySelector(`[data-otworz-liste=${n}] .olowek`)])),[[true,false],[false,true]]);assert.equal(await p.textContent('.pieczatka'),'Kupione');const w=[await nachodzi()];
// zmiana ręczna, brak i powrót do samoczynnej
await p.locator('[data-otworz-liste=f]').click({button:'right'});await p.click('[data-wlepka-listy]');await p.screenshot({path:D+'/wlep2.png'});await p.click('[data-ustaw-wlepke="f sportowe"]');assert.equal(await tekst('f'),'sportowe');
await p.locator('[data-otworz-liste=a]').click({button:'right'});await p.click('[data-wlepka-listy]');await p.click('[data-ustaw-wlepke="a brak"]');assert.equal(await tekst('a'),'');
await start();assert.equal(await tekst('a'),'');await p.locator('[data-otworz-liste=a]').click({button:'right'});await p.click('[data-wlepka-listy]');assert.equal(await p.getAttribute('[data-ustaw-wlepke="a brak"]','aria-pressed'),'true');await p.click('[data-ustaw-wlepke="a "]');assert.equal(await tekst('a'),'spożywcze');
// własna wlepka: obok kategorii, bez niej, ponowne użycie, odklejanie
const wlasna=n=>p.locator(`[data-otworz-liste=${n}] .wlasna`),otworz=async n=>{await p.locator(`[data-otworz-liste=${n}]`).click({button:'right'});await p.click('[data-wlepka-listy]')};
const przyklej=async(n,t)=>{await otworz(n);await p.fill('#w-napis',t);await p.click('#wlasna-wlepka .glowny')};
await przyklej('a','LIDL');assert.equal(await wlasna('a').textContent(),'LIDL');assert.equal(await tekst('a'),'spożywcze');
const [x,y]=[await wlasna('a').boundingBox(),await wl('a').boundingBox()];assert(x.x+x.width<=y.x+6&&Math.abs(x.y+x.height/2-y.y-y.height/2)<4,'obok siebie '+JSON.stringify([x,y]));
await otworz('e');await p.screenshot({path:D+'/wlep3.png'});await p.click('[data-przyklej="e LIDL"]');assert.equal(await wlasna('e').textContent(),'LIDL');assert.equal(await tekst('e'),'');
await przyklej('d','<b>Zoo</b>');assert.equal(await wlasna('d').textContent(),'<b>Zoo</b>');await przyklej('b','Castorama');await przyklej('c','Dom Zdrowia');await przyklej('g','WWWWWWWWWWWW');
await otworz('e');await p.click('[data-przyklej="e "]');assert.equal(await wlasna('e').count(),0);await start();assert.equal(await wlasna('a').textContent(),'LIDL');await p.screenshot({path:D+'/wlep4.png',fullPage:true});w.push(await nachodzi());
for(const [k,t,sz] of[['pomidor','najwiekszy',390],['pomidor','najwiekszy',320],['kontrast-jasny','',390],['gryffindor','',390]]){await p.setViewportSize({width:sz,height:664});await p.evaluate(([k,t])=>{localStorage.setItem('menu-i-zakupy-kolor',k);localStorage.setItem('menu-i-zakupy-tekst',t)},[k,t]);await start();await p.screenshot({path:`${D}/wlep-${k}-${sz}${t}.png`,fullPage:true});w.push(await nachodzi())}
assert.deepEqual(w,[[],[],[],[],[],[]]);
assert.deepEqual(err,[]);console.log('WLEPKI OK');await b.close()})().catch(e=>{console.error('WLEPKI',e);process.exit(1)});
