import puppeteer from 'puppeteer-core';
const BASE=process.argv[2],O='/private/tmp/claude-501/s/410339404248/scratchpad/glass/',sleep=ms=>new Promise(r=>setTimeout(r,ms));let n=0,ok=0;const T=(m,v,x='')=>{n++;ok+=!!v;console.log(v?'PASS':'FAIL',m,v?'':x)};const bad=[];
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--mute-audio','--lang=he-IL']});
const vis=(p,sel)=>p.evaluate(s=>{const l=document.querySelector(s);if(!l)return'missing';const r=l.getBoundingClientRect();if(!r.width)return'no size';const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return (e===l||l.contains(e))?'visible':'covered by '+(e&&e.className)},sel);
for(const [nm,vp] of [['phone',{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}],['desk',{width:1440,height:900}]]){
 const c=await b.createBrowserContext(),p=await c.newPage();await p.setViewport(vp);p.on('pageerror',e=>bad.push(e.message));
 await p.evaluateOnNewDocument(()=>{Object.defineProperty(navigator,'language',{get:()=>'he-IL'});localStorage.setItem('hint2',1);localStorage.setItem('door',1)});
 await p.goto(BASE,{waitUntil:'networkidle2',timeout:60000});await sleep(1500);
 T(nm+': Hebrew phone, first visit: English',await p.evaluate(()=>navigator.language.startsWith('he')&&document.documentElement.lang==='en'&&document.querySelector('.ix .sr').textContent==='Player'),await p.evaluate(()=>navigator.language+' '+document.documentElement.lang));
 for(const pg of ['about/','photos/','music/','projects/']){await p.goto(BASE+pg,{waitUntil:'networkidle2',timeout:60000});await sleep(1800);const v=await vis(p,'#lang2');T(nm+' /'+pg+': language button visible',v==='visible',v)}
 await p.goto(BASE+'about/',{waitUntil:'networkidle2'});await sleep(1500);await p.click('#lang2');await sleep(1500);
 T(nm+': press it on About: Hebrew, text changes, button still there',await p.evaluate(()=>document.documentElement.lang==='he'&&document.querySelector('#sheetTitle .sr').textContent!=='About'&&document.querySelector('#lang2').textContent==='EN')&&(await vis(p,'#lang2'))==='visible',await p.evaluate(()=>document.documentElement.lang+' '+document.querySelector('#sheetTitle .sr').textContent));
 await p.screenshot({path:O+'lang2-'+nm+'-about-he.jpg',type:'jpeg',quality:70});
 await p.reload({waitUntil:'networkidle2'});await sleep(1200);T(nm+': remembered after reload',await p.evaluate(()=>document.documentElement.lang==='he'));
 await p.click('#lang2');await sleep(1200);T(nm+': and back to English',await p.evaluate(()=>document.documentElement.lang==='en'&&document.querySelector('#lang2').textContent==='עב'));
 await p.goto(BASE+'photos/',{waitUntil:'networkidle2'});await sleep(1500);await p.screenshot({path:O+'lang2-'+nm+'-photos.jpg',type:'jpeg',quality:70});
 await c.close()}
console.log(ok+' of '+n+' passed; errors: '+JSON.stringify(bad));await b.close();
