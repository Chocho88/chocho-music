import puppeteer from 'puppeteer-core';
const BASE='http://localhost:4181/',sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[];
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:393,height:740,deviceScaleFactor:2,isMobile:true,hasTouch:true});await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
p.on('pageerror',e=>bad.push(e.message+(e.stack||'').slice(0,200)));await p.evaluateOnNewDocument(()=>localStorage.setItem('lang','he'));
await p.goto(BASE,{waitUntil:'networkidle2'});await sleep(1500);let n=0;const shot=async()=>p.screenshot({path:`sc-${n++}.jpg`,type:'jpeg',quality:80});
const st=()=>p.evaluate(()=>{const s=window.__chocho.ST;return{m:s.mode,sc:Math.round(s.sc),max:Math.round(s.max),col:+s.col.toFixed(2),path:location.pathname}});
await p.evaluate(()=>window.__chocho.play(3));await sleep(2500);await shot();
const swipe=async(dy,steps=10)=>{const y0=600;await p.touchscreen.touchStart(200,y0);for(let i=1;i<=steps;i++){await p.touchscreen.touchMove(200,y0-dy*i/steps);await sleep(16)}await p.touchscreen.touchEnd()};
for(const id of ['photos','built','projects','about']){const q=await p.evaluate(id=>{const r=document.querySelector(`.ix[data-id="${id}"] .wd`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},id);await p.touchscreen.tap(...q);await sleep(1900);if(id!=='photos')await shot();await swipe(300);await sleep(1300);await shot();console.log(id,JSON.stringify(await st()));if(id==='about'||id==='built'){await swipe(420);await sleep(1300);await shot();console.log('  more',JSON.stringify(await st()))}for(let k=0;k<6&&(await st()).sc>0;k++){await swipe(-420);await sleep(900)}console.log('  back',JSON.stringify(await st()))}
console.log('bad',bad.join('|')||'none');await b.close();console.log(n)
