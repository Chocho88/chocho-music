import puppeteer from 'puppeteer-core';
const BASE=process.argv[2],sleep=ms=>new Promise(r=>setTimeout(r,ms));let n=0,ok=0;const T=(m,v,x='')=>{n++;ok+=!!v;console.log(v?'PASS':'FAIL',m,v?'':x)};
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
for(const [nm,vp,x] of [['desk photos',{width:1440,height:900},.8],['desk anime',{width:1440,height:900},.2],['phone photos',{width:393,height:760,deviceScaleFactor:2,isMobile:true,hasTouch:true},.8]]){
 const c=await b.createBrowserContext(),p=await c.newPage();await p.setViewport(vp);await p.evaluateOnNewDocument(()=>{localStorage.setItem('lang','he');localStorage.setItem('hint2',1)});
 await p.goto(BASE+'player/',{waitUntil:'networkidle2',timeout:60000});await sleep(2500);
 await p.evaluate(x=>{window.__chocho.XY.x=x},x);
 if(await p.evaluate(()=>window.__chocho.audio.paused))await p.evaluate(()=>document.querySelector('#xyGo').click());
 await sleep(4000);const key=()=>p.evaluate(()=>{const X=window.__chocho.XY;return X.x>=.5?X.phShown:String(X.anF)});
 const a=[];for(let i=0;i<8;i++){a.push(await key());await sleep(250)}const moving=new Set(a).size>1;
 await p.evaluate(()=>window.__chocho.audio.pause());await sleep(600);
 const z=[];for(let i=0;i<20;i++){z.push(await key());await sleep(250)}
 T(nm+': moves while playing',moving,JSON.stringify(a));T(nm+': stays still when paused',new Set(z).size===1,JSON.stringify([...new Set(z)]));
 await p.evaluate(()=>window.__chocho.audio.play());await sleep(2500);const r=[];for(let i=0;i<8;i++){r.push(await key());await sleep(250)}T(nm+': moves again after play',new Set(r).size>1);
 await c.close()}
console.log(ok+' of '+n+' passed');await b.close();
