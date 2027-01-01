// „Małpka”: klika losowo i pilnuje, żeby nic się nie zepsuło. Uruchom: npm start, potem node testy/przegladarka/malpka.cjs ZIARNO [SEKUNDY]
const {chromium,devices}=require('playwright');
(async()=>{const ziarno=+process.argv[2]||1;let z=ziarno*7919+1;const los=n=>{z=z*48271%2147483647;return z%n};
const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,serviceWorkers:'block'});await c.clock.install({time:new Date(['2027-01-06T10:00','2026-12-30T23:30','2027-03-28T01:30','2028-02-29T12:00'][ziarno%4])});
const p=await c.newPage();p.setDefaultTimeout(5000);const bl=new Map,slad=[];const zgl=x=>{if(!bl.has(x)){bl.set(x,slad.slice(-7).join(' > '))}};
p.on('pageerror',e=>zgl('JS: '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|net::/.test(m.text()))zgl('console: '+m.text().slice(0,200))});p.on('dialog',d=>d.dismiss());
await p.addInitScript(z=>{for(const k of ['losowanie','czyszczenie'])localStorage.setItem('menu-i-zakupy-'+k,'od_razu');localStorage.setItem('menu-i-zakupy-tekst',z%2?'najwiekszy':'zwykly')},ziarno);
await p.goto('http://localhost:8000/');await p.waitForSelector('.dzien');
const T=['<b>x</b>','0','-5','2,5','Żółć & "ser"','1e9',"d'Arc",'  ','999999','½ szt','2027-01-09','🥑🥑','a'.repeat(70)];
const t0=process.hrtime.bigint();let n=0;
while(Number(process.hrtime.bigint()-t0)/1e9<(+process.argv[3]||45)){n++;
 const r=await p.evaluate(({k,w,t})=>{const o=document.getElementById('okno'),kor=o.open?o:document;
  const el=[...kor.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null&&x.type!=='file'&&!x.matches('a[target],[data-logowanie],[data-kopia],[data-pobierz]'));
  if(!el.length){if(o.open)o.close();return 'brak elementów'}
  const x=el[k%el.length],op=(x.id||Object.entries(x.dataset).map(([a,b])=>a+'='+b.slice(0,20)).join()||x.textContent.slice(0,20));
  if(x.matches('select')){x.selectedIndex=w%x.options.length;x.dispatchEvent(new Event('change',{bubbles:true}))}
  else if(x.matches('textarea,input:not([type=checkbox],[type=radio])')){if(x.type==='date')x.value=['2027-01-09','2026-12-31','','2027-02-28'][w%4];else x.value=t;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));if(w%3===0&&x.form)x.form.requestSubmit()}
  else x.click();return op},{k:los(9999),w:los(9999),t:T[los(T.length)]}).catch(e=>'EVAL '+e.message.slice(0,80));
 slad.push(r);if(n%40===0)await p.clock.fastForward(los(3)*3600e3);if(n%90===0){slad.push('RELOAD');await p.reload();await p.waitForSelector('#gora h1').catch(()=>zgl('brak startu'))}
 const s=await p.evaluate(()=>{const w=[];const d=document;if(d.documentElement.scrollWidth>innerWidth+1)w.push('szerszy ekran '+(d.querySelector('#gora h1')?.textContent??'formularz'));const o=d.getElementById('okno');if(o.open&&o.scrollWidth>o.clientWidth+1)w.push('szersze okno '+o.querySelector('h2')?.textContent.slice(0,30));
  const m=/(\bundefined\b|\bNaN\b|\[object|Infinity|Usunięty produkt)/.exec(d.body.innerText);if(m)w.push('tekst '+m[1]+' w '+(o.open?'oknie '+o.querySelector('h2')?.textContent.slice(0,25):d.querySelector('#gora h1')?.textContent));
  const ids=[...d.querySelectorAll('[id]')].map(x=>x.id),dup=ids.find((x,i)=>ids.indexOf(x)!==i);if(dup)w.push('podwójne id '+dup);if(/Nie udało się/.test(d.body.innerText))w.push('komunikat błędu: '+/Nie udało się[^.]*/.exec(d.body.innerText)[0]);if(!d.querySelector('#srodek').innerText.trim())w.push('pusty ekran');return w}).catch(()=>[]);
 s.forEach(zgl);
 if(n%15===0){const e=await p.evaluate(async()=>{const L=await import('./logika.js'),D=await import('./synchronizacja.js');const{wybrany,...s}=JSON.parse(localStorage.getItem('menu-i-zakupy')??'null')??{};if(!s.wersja)return;try{L.sprawdzStan(structuredClone(s))}catch(e){return 'stan: '+e.message}
   const d=JSON.parse(JSON.stringify(D.naDokumenty(s))),k=JSON.parse(JSON.stringify(D.naDokumenty(D.zDokumentow(d))));for(const x in d)if(!D.rowne(d[x],k[x]))return 'synchronizacja gubi: '+x}).catch(e=>'sprawdzanie '+e.message);if(e)zgl(e)}
}
console.log('małpka',ziarno,'kroków',n,'problemów',bl.size);for(const[k,v]of bl)console.log('  *',k,'\n      ',v);await b.close()})()
