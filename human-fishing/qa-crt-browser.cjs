'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{
  const file=fs.statSync(p).isDirectory()?path.join(p,'index.html'):p;
  const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.ogg':'audio/ogg','.mp3':'audio/mpeg'}[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(fs.readFileSync(file));
 }catch(e){res.writeHead(404).end();}
});
const out=process.env.HF_QA_ARTIFACTS;if(out)fs.mkdirSync(out,{recursive:true});
const ready=async page=>page.waitForFunction(()=>document.querySelector('#bootOverlay').hidden&&!window.HumanFishingBoot.busy,{},{timeout:45000});
async function verifyBoard(page,label,rotate){
 const info=await page.evaluate(()=>{
  const glass=document.querySelector('#hf-crt-glass'),w=document.querySelector('.wrap'),r=w.getBoundingClientRect(),g=glass.getBoundingClientRect(),s=getComputedStyle(glass),unit=parseFloat(getComputedStyle(w).getPropertyValue('--hf-crt-unit'));
  const scanline=s.backgroundImage.split('repeating-linear-gradient(')[1]?.split('url(')[0]||'';
  const stops=scanline.match(/[0-9.]+px/g)||[];const lineStop=parseFloat(stops[stops.length-1]);
  return{actualPitch:lineStop*(Math.max(r.width,r.height)/1536),unique:document.querySelectorAll('#hf-crt-glass').length,aria:glass.getAttribute('aria-hidden'),direct:glass.parentElement===w,rect:[r.left,r.top,r.width,r.height],glass:[g.left,g.top,g.width,g.height],pointer:s.pointerEvents,filter:s.filter,animations:glass.getAnimations().length,z:s.zIndex,paint:s.contain,background:s.backgroundImage,size:s.backgroundSize,pitch:unit*(Math.max(r.width,r.height)/1536)*3,rotated:w.style.transform.includes('rotate(90deg)'),hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id||'',fullscreen:!!document.fullscreenElement};
 });
 assert.equal(info.unique,1,label);assert.equal(info.aria,'true');assert.equal(info.direct,true);assert.equal(info.pointer,'none');assert.equal(info.filter,'none');assert.equal(info.animations,0);assert.equal(info.paint,'paint');assert.equal(info.z,'2147483647');
 assert.ok(info.rect.every((v,i)=>Math.abs(v-info.glass[i])<1.01),label+' exact board '+JSON.stringify(info));
 assert.ok(Math.abs(info.pitch-3)<.02,label+' fixed scanline pitch');assert.ok(Math.abs(info.actualPitch-3)<.03,label+' actual computed gradient pitch '+info.actualPitch);assert.equal(info.rotated,rotate,label+' actual rotation');
 assert.notEqual(info.hit,'hf-crt-glass');assert.match(info.background,/radial-gradient\(/);assert.match(info.background,/repeating-linear-gradient\(/);assert.match(info.background,/data:image\/png;base64,/);
 assert.match(info.background,/rgba\(169, 158, 174, 0.08\)/);
 const proof={...info,background:info.background.slice(0,370)};
 console.log('CRT actual board',label,JSON.stringify(proof));return info;
}
async function pair(page,label){
 const shot=async suffix=>page.locator('.wrap').screenshot({...(out?{path:path.join(out,'crt-'+label+'-'+suffix+'.png')}:{}),timeout:20000});
 // Only the test toggles the glass, leaving all real UI and art intact.
 const before=await page.evaluate(()=>{const e=document.querySelector('#hf-crt-glass');e.style.visibility='hidden';return e.style.visibility;});assert.equal(before,'hidden');
 const off=await shot('before');
 await page.evaluate(()=>document.querySelector('#hf-crt-glass').style.removeProperty('visibility'));
 const on=await shot('after');
 assert.notDeepEqual(off,on,label+' visible effect');
 return {off,on};
}
async function controlledPixels(page){
 // Controlled bright color behind the very same real overlay verifies actual
 // browser compositing separately from moving fish/animations. Test only.
 await page.evaluate(()=>{const e=document.createElement('div');e.id='crtQAColor';Object.assign(e.style,{position:'absolute',inset:'0',zIndex:'2147483646',pointerEvents:'none',background:'rgb(42,166,215)'});document.querySelector('.wrap').append(e);});
 const r=await pair(page,'color-probe');
 const read=await page.evaluate(async({off,on})=>{
  async function decode(x){const b=await createImageBitmap(await (await fetch('data:image/png;base64,'+x)).blob());const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d');g.drawImage(b,0,0);b.close();return{w:c.width,h:c.height,g};}
  const a=await decode(off),b=await decode(on);
  function metrics(o,x,y,w,h){const p=o.g.getImageData(x,y,w,h).data;let r=0,g=0,b=0,chroma=0;for(let i=0;i<p.length;i+=4){r+=p[i];g+=p[i+1];b+=p[i+2];chroma+=Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2]);}const n=p.length/4;return{r:r/n,g:g/n,b:b/n,chroma:chroma/n,lum:(.2126*r+.7152*g+.0722*b)/n};}
  const cx=Math.floor(a.w/2),cy=Math.floor(a.h/2);
  const before=metrics(a,cx-48,cy-48,96,96),after=metrics(b,cx-48,cy-48,96,96),corner=metrics(b,3,3,36,36);
  const rows=Array.from({length:24},(_,i)=>metrics(b,cx-64,cy-12+i,128,1).lum);
  const buckets=[0,1,2].map(k=>rows.filter((_,i)=>i%3===k).reduce((a,v)=>a+v,0)/8);
  return{before,after,corner,buckets};
 },{off:r.off.toString('base64'),on:r.on.toString('base64')});
 await page.evaluate(()=>document.querySelector('#crtQAColor').remove());
 console.log('CRT actual pixel proof',JSON.stringify(read));
 assert.ok(read.after.chroma<read.before.chroma*.94,'Visible restrained color grading');
 assert.ok(read.corner.lum<read.after.lum*.91,'Visible edge falloff');
 assert.ok(Math.max(...read.buckets)-Math.min(...read.buckets)>3,'3 CSS-pixel periodic scanlines');
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+'/human-fishing/';
 const errors=[];
 const page=await browser.newPage({viewport:{width:1536,height:864}});
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.querySelector('#bootStart').hidden,{},{timeout:60000});
  await verifyBoard(page,'desktop title',false);await pair(page,'desktop-title');await controlledPixels(page);
  await page.click('#bootStart');await ready(page);
  // The production start animation may complete after Chromium's gesture
  // activation expires. Exercise the actual fullscreen API independently
  // of that pre-existing timing with a test-only real user click.
  if(!await page.evaluate(()=>!!document.fullscreenElement)){
   await page.evaluate(()=>{const btn=document.createElement('button');btn.id='crtQaFs';btn.textContent='QA fullscreen';Object.assign(btn.style,{position:'absolute',left:'12px',top:'180px',zIndex:'2147483646'});btn.onclick=async()=>{try{await document.documentElement.requestFullscreen();window.__crtQaFsResult='entered'}catch(e){window.__crtQaFsResult=e.message}finally{btn.remove()}};document.querySelector('.wrap').append(btn)});
   await page.click('#crtQaFs');await page.waitForFunction(()=>!!window.__crtQaFsResult);
   assert.equal(await page.evaluate(()=>window.__crtQaFsResult),'entered','Actual test gesture must enter Chromium fullscreen');
  }
  const full=await verifyBoard(page,'desktop fullscreen gameplay',false);
  assert.ok(full.fullscreen,'Actual fullscreen game');await pair(page,'desktop-fishing');
  for(const [id,label] of [['navGear','gear'],['navGrow','growth'],['navBook','codex'],['navTank','aquarium']]){
   await page.click('#'+id);await ready(page);
   if(await page.locator('#aquaSaleClose').isVisible())await page.click('#aquaSaleClose');
   await verifyBoard(page,'desktop '+label,false);await pair(page,'desktop-'+label);
  }
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
  await page.setViewportSize({width:1100,height:810});
  await verifyBoard(page,'desktop letterbox',false);await pair(page,'desktop-letterbox');
  await page.close();
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36'});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto(url,{waitUntil:'domcontentloaded'});await mobile.waitForFunction(()=>!document.querySelector('#bootStart').hidden,{},{timeout:60000});
  await verifyBoard(mobile,'mobile portrait rotated title',true);await pair(mobile,'mobile-portrait-title');
  await mobile.tap('#bootStart');await ready(mobile);
  let mobileInfo=await mobile.evaluate(()=>document.querySelector('.wrap').style.transform.includes('rotate(90deg)'));
  await verifyBoard(mobile,'mobile live gameplay',mobileInfo);await pair(mobile,'mobile-game');
  await mobile.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();document.documentElement.requestFullscreen=()=>Promise.reject(new Error('QA resize'))});
  await mobile.setViewportSize({width:844,height:390});
  await mobile.waitForFunction(()=>document.querySelector('.wrap').style.transform.includes('rotate(0deg)'));
  await verifyBoard(mobile,'mobile landscape',false);await pair(mobile,'mobile-landscape');
  await mobile.tap('#navGear');await ready(mobile);await verifyBoard(mobile,'mobile gear',false);await pair(mobile,'mobile-gear');
  assert.deepEqual(errors,[]);
  console.log('PASS CRT browser: title, live desktop/fullscreen and mobile rotation, gear/growth/codex/aquarium, letterbox, actual pixel metrics and click-through.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
