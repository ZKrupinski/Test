// Real browser regression suite; npm install playwright, then node this file.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const gearGrowthQA=require('./qa-gear-growth-browser.cjs');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 let file=p.endsWith(path.sep)?p+'index.html':p;
 try{
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  let data=fs.readFileSync(file);
  if(file===path.join(__dirname,'index.html')){
   data=Buffer.from(data.toString().replace('})();\n</script>',`var introRigFrames=0,introRigAttached=true,introRigOffsets=[];
var originalIntroRig=drawIntroRig;
drawIntroRig=function(now){
 var parked=readyBaitPosition(now);
 introRigAttached=introRigAttached&&Math.abs(bob.x-parked.x)<.001&&
  Math.abs(bob.y-parked.y)<.001;
 if(introRigOffsets.length<5)introRigOffsets.push(introEntrance.offset);
 introRigFrames++;
 return originalIntroRig(now);
};
window.__sceneQA={state:()=>({time,view,zone}),introRig:()=>({
 frames:introRigFrames,attached:introRigAttached,offsets:introRigOffsets,
 ready:introEntrance.visualReady,rod:rodBitmapSprites[selectedGear('rod').id].ready,
 lure:polishedRedLureArt.idle.ready,hook:hangingBaitAtlas.ready
}),baitArt:()=>({
 source:hangingBaitAtlas.src,ready:hangingBaitAtlas.ready,
 frames:Array.from({length:10},(_,tier)=>{
  const a=baitMotionAtlas(tier),g=a.getContext('2d'),d=BAIT_CELL;
  const first=g.getImageData(0,0,d,d).data,second=g.getImageData(0,6*d,d,d).data;
  let anchorChanges=0,bodyChanges=0;
  for(let i=0;i<first.length;i++)if(first[i]!==second[i]){
   if(i<d*4*35)anchorChanges++;else bodyChanges++;
  }
  return{tier,anchorChanges,bodyChanges,w:a.width,h:a.height};
 })
}),evolutionSeed:(unlocked)=>{save.coins=3000;save.up=unlocked?[2,1,3]:[0,0,0];save.catches=unlocked?80:0;
 save.evolution=undefined;save.fever.activations=unlocked?5:0;save.owned={};
 if(unlocked)species.slice(0,12).forEach(sp=>save.owned[sp.id]=1);
 persist();updateStats();},evolution:()=>({coins:save.coins,legacy:save.up,levels:evolutionState().levels,equipped:evolutionState().equipped,cap:evolutionCapacity(),level:evolutionGrowthLevel(),active:[0,1,2].map(evolutionPassive)}),evolutionHigh:()=>{save.coins=3000;save.up=[5,5,5];save.evolution={_version:2,levels:[1,1,1,1,0],equipped:['power','sense','pearl','ink']};persist();updateStats()},own:()=>{save.owned.F001=2;save.owned.F021=1;save.owned.F201=1;},
exhibit:()=>({active:aquariumFishingActive,preserve:aquariumPreserveReturn,
 fish:aquariumFishActors.map(a=>({id:a.sp&&a.sp.id,x:a.x,y:a.y,speed:a.speed})),
 humans:aquariumHumanActors.map(h=>({id:h.id,slot:h.aquariumSlot,
  x:h.x,y:h.y,laneX:h.swimLaneX,laneY:h.swimLaneY,
  anim:h.swimAnimationClock,mode:h.swimMode}))
})};
${gearGrowthQA.bridge}
})();\n</script>`));
  }
  const type={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.ogg':'audio/ogg','.mp3':'audio/mpeg'}[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(data);
 }catch(e){res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1536,height:864}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR:',e.message);});
  page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
  let holdResolve,held=false;
  const holdGate=new Promise(resolve=>{holdResolve=resolve;});
  await page.route('**/F021.png*',async route=>{held=true;await holdGate;await route.continue();});
  await page.goto(`http://127.0.0.1:${server.address().port}/human-fishing/`,{waitUntil:'domcontentloaded'});
  try{await page.waitForFunction(()=>!document.querySelector('#bootStart').hidden||document.querySelector('#bootOverlay').hidden,{},{timeout:45000});}
  catch(e){console.error('BOOT STATE',await page.locator('#bootStatus').textContent(),errors);throw e;}
  console.log('BOOT STATE',await page.locator('#bootStatus').textContent());
  if(!await page.locator('#bootOverlay').evaluate(el=>el.hidden))await page.click('#bootStart');
  console.log('STARTED');
  const ready=async()=>{
   try{await page.waitForFunction(()=>document.querySelector('#bootOverlay').hidden&&!window.HumanFishingBoot.busy,{},{timeout:45000});}
   catch(e){console.error('GATE STATE',await page.locator('#bootStatus').textContent(),await page.locator('img[src]').evaluateAll(ims=>ims.filter(im=>!im.complete||!im.naturalWidth).map(im=>im.src)));throw e;}
  };
  await ready();
  // The real game must render its red octopus, hooked bait and line while
  // the hero is still entering. This catches first-cast "pop in" regressions.
  await page.waitForFunction(()=>window.__sceneQA.introRig().frames>0,{},{timeout:8000});
  const introRig=await page.evaluate(()=>window.__sceneQA.introRig());
  assert.equal(introRig.attached,true,'Entrance bait must follow the same physical rod tip');
  assert.equal(introRig.ready,true,'Entrance may begin only after rod+lure artwork loads');
  assert.equal(introRig.rod,true);
  assert.equal(introRig.lure,true);
  assert.equal(introRig.hook,true);
  assert.equal(await page.locator('#characterLevelHud').textContent(),'LV. 1');
  assert.equal(await page.locator('#characterLevelHud').isVisible(),true);
  assert.ok(introRig.offsets.some(v=>v<0),'Line and bait must join the left-to-right entrance');
  console.log('INTRO RIG',introRig);
  const baitArt=await page.evaluate(()=>window.__sceneQA.baitArt());
  assert.ok(baitArt.source.includes('hanging_baits10_v3.webp'),'Painted atlas must load, not fallback');
  assert.equal(baitArt.ready,true);
  assert.equal(baitArt.frames.length,10);
  for(const f of baitArt.frames){
   assert.equal(f.w,168);assert.equal(f.h,2016);
   assert.equal(f.anchorChanges,0,'Hook top must not shift tier '+f.tier);
   assert.ok(f.bodyChanges>100,'Distinct animation pose tier '+f.tier);
  }
  console.log('BITMAP BAIT ANIMATION',baitArt.frames);
  await page.click('#navFish');await ready();console.log('STAGE SELECT');
  await page.click('[data-zone="1"]');
  await page.waitForFunction(()=>window.HumanFishingBoot.busy);
  for(let i=0;i<100&&!held;i++)await page.waitForTimeout(20);assert.equal(held,true);
  const before=await page.evaluate(()=>window.__sceneQA.state());
  await page.waitForTimeout(250);assert.deepEqual(await page.evaluate(()=>window.__sceneQA.state()),before,'Loading pauses simulation');
  await page.evaluate(()=>document.querySelector('#navTank').click());
  assert.equal((await page.evaluate(()=>window.__sceneQA.state())).view,'fish','Navigation blocked during loading');
  holdResolve();await ready();await page.unroute('**/F021.png*');
  let failureCount=0;
  await page.route('**/F050.png*',route=>++failureCount===1?
   route.fulfill({status:503,body:'synthetic transient load failure'}):route.continue());
  await page.click('#navBook');
  await page.waitForFunction(()=>document.querySelector('#bootStatus').textContent.includes('자동 재시도'));
  assert.equal(await page.locator('#bootStart').isVisible(),false,'No separate retry dialog/button');
  assert.equal(await page.evaluate(()=>window.HumanFishingBoot.busy),true,'Scene must stay frozen');
  await ready();
  assert.ok(failureCount>=2,'Failed fish PNG must be re-fetched automatically');
  assert.ok(await page.locator('.book-fish-thumb img').count()>300);
  const specialCount=await page.locator('.book-fish-thumb img[src*="special-creatures"]').count();
  assert.match(await page.locator('#panelDesc').textContent(),new RegExp('특수 생물 0/'+specialCount+' ·'));
  assert.equal(await page.locator('.book-fish-thumb img').evaluateAll(ims=>ims.every(im=>im.complete&&im.naturalWidth>0)),true);
  await page.evaluate(()=>window.__sceneQA.own());
  for(const id of ['navTank','aquaPlay','aquaPlay','navShop','navGear','navBook','closePanel']){if(id==='navShop'){await page.click('#navGear');await ready();await page.click('#gearToShop')}else await page.click('#'+id);await ready();if(await page.locator('#aquaSaleClose').isVisible())await page.click('#aquaSaleClose');}
  // Repeated real UI navigation must never leave tank creatures piled up
  // on the edges, or produce non-finite human animation clocks.
  const assertTank=async(label)=>{
   await page.waitForFunction(()=>{
    const v=window.__sceneQA.exhibit();
    return window.__sceneQA.state().view==='tank'&&v.fish.length>=8&&v.humans.length>=4;
   },{},{timeout:10000});
   await page.waitForTimeout(150);
   const v=await page.evaluate(()=>window.__sceneQA.exhibit());
   // The exhibit deliberately brings replacement fish in from just beyond
   // a screen edge. Do not flag a brief offscreen entrance as broken movement.
   assert(v.fish.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.y)&&
    a.x>=-200&&a.x<=1480&&a.y>=330&&a.y<=635),
    label+' fish must stay in finite water lanes, including edge-entry paths');
   const visibleFish=v.fish.filter(a=>a.x>=80&&a.x<=1200);
   assert(visibleFish.length>=6,
    label+' at least six fish must be visible while newcomers swim in');
   assert(v.humans.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.y)&&
    a.x>=90&&a.x<=1190&&Number.isFinite(a.laneX)&&
    Number.isFinite(a.laneY)&&Number.isFinite(a.anim)),
    label+' human swim animation or exhibit lane must never become NaN');
   assert(new Set(visibleFish.map(a=>Math.floor(a.x/200))).size>=3,
    label+' visible fish may not all cluster on one side');
  };
  for(const destination of ['navBook','navShop','navGear']){
   await page.click('#navTank');await ready();await assertTank('before '+destination);
   if(destination==='navShop'){await page.click('#navGear');await ready();await page.click('#gearToShop')}else await page.click('#'+destination);await ready();
  }
  // Move from the tank into its fishing interaction, abandon the session
  // through a different menu, then reopen the aquarium.
  await page.click('#navTank');await ready();await assertTank('first exhibition');
  await page.click('#aquaPlay');await ready();
  assert.equal((await page.evaluate(()=>window.__sceneQA.exhibit())).active,true,
   'Entering aquarium Play must set fishing session active');
  await page.click('#navBook');await ready();
  await page.click('#navTank');await ready();await assertTank('abandoned Play -> tank');
  // Explicit Play -> Exhibit return follows the independent preservation path.
  await page.click('#aquaPlay');await ready();
  await page.click('#aquaPlay');await ready();await assertTank('Play -> Exhibit');
  await page.click('#navBook');await ready();
  for(let zone=0;zone<12;zone++){
   await page.click('#navFish');await ready();await page.click(`[data-zone="${zone}"]`);await ready();
   assert.equal((await page.evaluate(()=>window.__sceneQA.state())).zone,zone);
  }
  await page.evaluate(async()=>{
   if(document.fullscreenElement)await document.exitFullscreen();
   document.documentElement.requestFullscreen=()=>Promise.reject(new Error('Portrait viewport QA'));
  });
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('.wrap').style.transform.includes('rotate(0deg)'));await page.click('#navBook');await ready();
  assert.equal(await page.locator('img[src]').evaluateAll(ims=>ims.every(im=>im.complete&&im.naturalWidth>0)),true);
  // Growth panel must fit the actual fixed game area, with independent locked,
  // trained and equipped states, and retain legacy save stats.
  const growthLayout=async()=>{
   await page.click('#navGrow');await ready();
   await page.locator('#octoEvolution img').evaluate(im=>im.decode());
   await page.waitForFunction(()=>document.querySelectorAll('#octoEvolution .evo-node').length===8);
   const layout=await page.evaluate(async()=>{
    const icon=new Image();icon.src='./assets/octopus/ui/evolution-icons.webp?v=1';await icon.decode();
    const p=document.querySelector('#panel'),b=document.querySelector('#panelBody'),r=p.getBoundingClientRect(),nodes=[...document.querySelectorAll('.evo-node,.evo-details,.evo-topline')];
    return{scroll:p.scrollHeight-p.clientHeight,bodyScroll:b.scrollHeight-b.clientHeight,atlas:[icon.naturalWidth,icon.naturalHeight],allInside:nodes.every(n=>{const q=n.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&q.top>=r.top-1&&q.bottom<=r.bottom+1}),hero:document.querySelector('.evo-hero img').naturalWidth};
   });
   assert.ok(layout.scroll<=1&&layout.bodyScroll<=1&&layout.allInside,'Growth must not scroll/clip: '+JSON.stringify(layout));
   assert.deepEqual(layout.atlas,[1024,512]);assert.equal(layout.hero,314);
   assert.equal(await page.locator('#feverHud').isVisible(),false);
   const current=await page.evaluate(()=>window.__sceneQA.evolution().level);
   assert.equal(await page.locator('.evo-character-level').textContent(),'LV. '+current);
   assert.equal(await page.locator('#characterLevelHud').isVisible(),false);
  };
  await page.evaluate(()=>window.__sceneQA.evolutionSeed(false));await growthLayout();
  assert.equal(await page.locator('.evo-node.locked').count(),5);
  assert.equal(await page.locator('.evo-slot.slot-locked').count(),3);
  await page.click('.evo-node[data-evo-node="3"]');
  assert.equal(await page.locator('[data-evo-buy="3"]').isDisabled(),true);
  for(const i of [0,1,2]){await page.click('.evo-node[data-evo-node="'+i+'"]');await page.click('[data-evo-buy="'+i+'"]');}
  let g=await page.evaluate(()=>window.__sceneQA.evolution());
  assert.deepEqual(g.legacy,[1,1,1]);assert.deepEqual(g.equipped,['power','sense','pearl']);
  assert.deepEqual(g.active,[1,1,1]);assert.equal(g.cap,3);assert.equal(g.level,4);
  assert.equal(await page.locator('.evo-slot.slot-locked').count(),2);
  await page.click('.evo-node[data-evo-node="0"]');await page.click('[data-evo-equip="0"]');
  assert.deepEqual((await page.evaluate(()=>window.__sceneQA.evolution())).active,[0,1,1]);
  await page.click('[data-evo-equip="0"]');
  assert.deepEqual((await page.evaluate(()=>window.__sceneQA.evolution())).active,[1,1,1]);
  await page.evaluate(()=>window.__sceneQA.evolutionSeed(true));
  await page.setViewportSize({width:1536,height:864});await growthLayout();
  assert.equal(await page.locator('.evo-node.locked').count(),0);
  for(const i of [3,4,5]){await page.click('.evo-node[data-evo-node="'+i+'"]');await page.click('[data-evo-buy="'+i+'"]');}
  g=await page.evaluate(()=>window.__sceneQA.evolution());
  assert.deepEqual(g.legacy,[2,1,3]);assert.deepEqual(g.levels,[1,1,1,0,0]);assert.deepEqual(g.equipped,['power','sense','pearl']);assert.equal(g.coins,2460);assert.equal(g.cap,3);
  assert.equal(await page.locator('[data-evo-equip="5"]').isDisabled(),true);
  await page.click('.evo-node[data-evo-node="0"]');await page.click('[data-evo-buy="0"]');
  g=await page.evaluate(()=>window.__sceneQA.evolution());assert.equal(g.level,11);assert.equal(g.cap,4);
  await page.click('.evo-node[data-evo-node="5"]');await page.click('[data-evo-equip="5"]');
  assert.deepEqual((await page.evaluate(()=>window.__sceneQA.evolution())).equipped,['power','sense','pearl','dance']);
  await page.evaluate(()=>window.__sceneQA.evolutionHigh());await growthLayout();
  g=await page.evaluate(()=>window.__sceneQA.evolution());assert.equal(g.cap,4);assert.equal(g.level,20);
  await page.click('.evo-node[data-evo-node="7"]');await page.click('[data-evo-buy="7"]');
  g=await page.evaluate(()=>window.__sceneQA.evolution());assert.equal(g.cap,5);assert.equal(g.level,21);
  assert.deepEqual(g.equipped,['power','sense','pearl','ink','master']);
  await page.click('.evo-node[data-evo-node="4"]');assert.equal(await page.locator('[data-evo-equip="4"]').isDisabled(),true);
  await page.click('.evo-node[data-evo-node="1"]');await page.click('[data-evo-equip="1"]');
  await page.click('.evo-node[data-evo-node="4"]');await page.click('[data-evo-equip="4"]');
  g=await page.evaluate(()=>window.__sceneQA.evolution());assert.deepEqual(g.equipped,['power','pearl','ink','master','grip']);assert.deepEqual(g.active,[5,0,5]);
  await page.setViewportSize({width:844,height:390});await growthLayout();
  await page.setViewportSize({width:390,height:844});await growthLayout();
  assert.deepEqual(await page.evaluate(()=>window.__sceneQA.evolution()),g);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('humanFishingAlpha01')).evolution.equipped),g.equipped);
  console.log('PASS growth: all eight skills selectable, legacy stats toggle, gates at levels 4/11/21, max 5 slots, saved equipment and three viewports without scroll');
  await page.click('#closePanel');await ready();
  assert.equal(await page.locator('#characterLevelHud').textContent(),'LV. '+g.level);
  assert.equal(await page.locator('#characterLevelHud').isVisible(),true);
  await page.click('#navGear');await ready();
  assert.equal(await page.locator('#characterLevelHud').isVisible(),false);
  await page.click('#closePanel');await ready();
  assert.equal(await page.locator('#characterLevelHud').textContent(),'LV. '+g.level);
  console.log('PASS current character level HUD matches growth and updates on returning to fishing; hidden in menus');
  await page.setViewportSize({width:844,height:390});
  const panelFits=async(label)=>{
   const layout=await page.evaluate(()=>{
    const p=document.querySelector('#panel'),b=document.querySelector('#panelBody'),r=p.getBoundingClientRect();
    const all=[...b.querySelectorAll('button:not([hidden]),input,select')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
    return {p:p.scrollHeight-p.clientHeight,b:b.scrollHeight-b.clientHeight,buttons:all.every(n=>{const q=n.getBoundingClientRect();return q.left>=r.left-2&&q.right<=r.right+2&&q.top>=r.top-2&&q.bottom<=r.bottom+2})};
   });
   assert.ok(layout.p<=1&&layout.b<=1&&layout.buttons,label+' must fit without clipping: '+JSON.stringify(layout));
  };
  assert.equal(await page.locator('header nav button:visible').count(),5);
  assert.equal(await page.locator('#navShop').isVisible(),false);
  const compact=await page.evaluate(()=>{
   const n=document.querySelector('header nav'),r=n.getBoundingClientRect(),w=document.querySelector('.wrap').getBoundingClientRect(),btns=[...n.querySelectorAll('button:not([hidden])')];
   return {ratio:r.width/w.width,right:r.right<=w.right+1,left:r.left>=w.left+w.width*.70,labels:btns.every(b=>b.getAttribute('aria-label')),icons:btns.every(b=>{const i=b.querySelector('span');return i&&i.textContent.trim()&&parseFloat(getComputedStyle(i).fontSize)>=30&&i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0})};
  });
  assert.ok(compact.ratio<.27&&compact.left&&compact.right&&compact.labels&&compact.icons,'Compact corner icons: '+JSON.stringify(compact));
  await page.click('#navFish');await ready();
  assert.equal(await page.locator('.zone-card:visible').count(),12);await panelFits('12 stage cards');
  await page.click('#navBook');await ready();
  const bookTotal=await page.locator('.book-cards .card').count();
  assert.ok(bookTotal>300);assert.equal(await page.locator('.book-cards .card:visible').count(),bookTotal);
  assert.equal(await page.locator('#bookPager').count(),0);await panelFits('book');
  assert.ok(await page.locator('.book-cards').evaluate(el=>el.scrollHeight>el.clientHeight),'Collection can continuously scroll');
  const denseCount=await page.locator('.book-cards').evaluate(grid=>{const r=grid.getBoundingClientRect();return [...grid.children].filter(c=>{const q=c.getBoundingClientRect();return q.top>=r.top-1&&q.bottom<=r.bottom+1&&q.width>0}).length});
  assert.ok(denseCount>=21,'At least 21 fully visible codex entries: '+denseCount);
  const unseen=page.locator('.book-fish-card.locked').first();
  const oldName=await unseen.getAttribute('data-name');
  await unseen.click();
  assert.equal(await page.locator('#bookInspect').isVisible(),true);
  const inspectSize=await page.locator('#bookInspect').evaluate(o=>{const r=o.getBoundingClientRect(),p=o.querySelector('.book-inspect-panel').getBoundingClientRect();return {w:p.width/r.width,h:p.height/r.height}});
  assert.ok(inspectSize.w>=.40&&inspectSize.w<=.60&&inspectSize.h>=.50&&inspectSize.h<=.74,'Moderate codex detail size '+JSON.stringify(inspectSize));
  assert.equal(await page.locator('#bookInspect .book-inspect-caption strong').textContent(),'???');
  assert.match(await page.locator('#bookInspect img').evaluate(n=>getComputedStyle(n).filter),/brightness\(0\)/);
  await page.click('.book-inspect-close');
  assert.equal(await page.locator('#bookInspect').count(),0);
  await page.locator('.book-cards').evaluate(g=>g.scrollTop=0);
  const oldBook=await page.locator('.book-cards .card:visible').first().getAttribute('data-name');
  await page.fill('#search',oldBook);assert.equal(await page.locator('.book-cards .card:visible').first().getAttribute('data-name'),oldBook);
  await page.fill('#search','');assert.equal(await page.locator('.book-cards .card:visible').count(),bookTotal);
  await page.click('#navGear');await ready();await panelFits('equipment');
  assert.equal(await page.locator('#gearCards .shop-card:visible').count(),1);
  assert.ok(await page.locator('#gearTiles .inventory-tile:visible').count()>=1);
  const sideRail=await page.evaluate(()=>{const a=document.querySelector('.loadout-slots').getBoundingClientRect(),b=document.querySelector('#gearLayout').getBoundingClientRect();return a.right<b.left&&a.width<b.width*.1});
  assert.equal(sideRail,true,'Equipment categories must occupy narrow left rail');
  await page.click('#gearStatsToggle');assert.equal(await page.locator('.loadout-stat:visible').count(),10);await panelFits('equipment stats');
  await page.click('#gearStatsToggle');await page.click('#gearToShop');await ready();await panelFits('shop');
  for(const cat of ['rod','bait','net','helper','octopus']){
   await page.click('[data-shop-tab="'+cat+'"]');await ready();await panelFits('shop '+cat);
   const expected=cat==='bait'?10:6;
   const tiles=page.locator('#shopTiles .inventory-tile');
   assert.equal(await tiles.count(),expected);assert.equal(await page.locator('#shopTiles .inventory-tile:visible').count(),expected);
   const fits=await page.locator('#shopTiles').evaluate(g=>{const b=g.getBoundingClientRect();return [...g.children].every(x=>{const r=x.getBoundingClientRect();return r.top>=b.top-1&&r.bottom<=b.bottom+1&&r.right<=b.right+1&&r.left>=b.left-1})});
   assert.equal(fits,true,'All items fit in the display grid '+cat);
   if(cat==='rod'){
    await page.waitForFunction(()=>[...document.querySelectorAll('#shopTiles .rod-bitmap-preview img')].every(im=>im.complete&&im.naturalWidth>0));
    const rods=await page.locator('#shopTiles .inventory-tile').evaluateAll(tiles=>tiles.map(t=>{
     const im=t.querySelector('img'),r=t.getBoundingClientRect(),a=im.parentElement.getBoundingClientRect(),b=im.getBoundingClientRect();
     const c=document.createElement('canvas');c.width=105;c.height=80;const g=c.getContext('2d');g.drawImage(im,0,0,105,80);const pix=g.getImageData(0,0,105,80).data;
     let x0=105,y0=80,x1=0,y1=0;
     for(let y=0;y<80;y++)for(let x=0;x<105;x++)if(pix[(y*105+x)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}
     const left=b.left+x0/105*b.width,right=b.left+x1/105*b.width,top=b.top+y0/80*b.height,bottom=b.top+y1/80*b.height;
     return {id:t.dataset.inventoryId,fill:(right-left)/r.width,inside:left>=a.left-2&&right<=a.right+2&&top>=a.top-2&&bottom<=a.bottom+2};
    }));
    assert.ok(rods.every(r=>r.fill>=.82&&r.inside),'Original painted rod silhouettes fill the tiles without cropping: '+JSON.stringify(rods));
    console.log('PASS 6 rod art coverage',rods);
   }
   if(cat==='bait'){
    const icons=await page.locator('#shopTiles .inventory-tile').evaluateAll(tiles=>tiles.map(t=>{const i=t.querySelector('.bait-bitmap-preview'),a=t.getBoundingClientRect(),r=i.getBoundingClientRect();return {fill:r.width/a.width,square:Math.abs(r.width-r.height)<2,bitmap:getComputedStyle(i).backgroundImage.includes('hanging_baits10_v3.webp')}}));
    assert.ok(icons.every(i=>i.fill>=.80&&i.square&&i.bitmap),'All bait art fits its slot: '+JSON.stringify(icons));
   }
   const last=await tiles.last().getAttribute('data-inventory-id');
   await tiles.last().click();
   assert.equal(await page.locator('#shopCards .shop-card:visible').getAttribute('data-item-id'),last);
   assert.equal(await page.locator('#shopTiles .inventory-tile:visible').count(),expected,'Selection never hides merchandise');
   await panelFits('shop last '+cat);
  }
  await page.click('[data-shop-tab="bait"]');await ready();
  await page.click('#shopTiles [data-inventory-id="shrimp"]');
  const beforeCoins=await page.evaluate(()=>JSON.parse(localStorage.getItem('humanFishingAlpha01')).coins);
  await page.click('#shopCards [data-shop-buy="shrimp"]');await ready();
  assert.equal(await page.locator('#shopTiles .inventory-tile:visible').count(),10);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('humanFishingAlpha01')).coins),beforeCoins-120);
  assert.equal(await page.locator('#shopCards [data-shop-buy="shrimp"]').isDisabled(),true);
  await page.click('#shopToGear');await ready();await panelFits('gear return');
  assert.equal(await page.locator('#gearTiles .inventory-tile:visible').count(),2);
  await page.click('#gearTiles [data-inventory-id="shrimp"]');
  await page.click('#gearCards [data-loadout="equip"][data-gear-id="shrimp"]');await ready();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('humanFishingAlpha01')).gearEquipped.bait),'shrimp');
  assert.equal(await page.locator('#gearTiles .inventory-tile:visible').count(),2);
  await page.click('#navTank');await ready();
  if(await page.locator('#aquaSaleClose').isVisible())await page.click('#aquaSaleClose');
  await page.click('#aquaManage');assert.equal(await page.locator('#sideinfo').isVisible(),true);
  assert.ok(await page.locator('.aqua-tabs button').count()>=2);
  await page.locator('.aqua-tabs button[aria-label="물고기 배치"]').click();
  assert.equal(await page.locator('.aqua-group:visible .slot:visible').count(),await page.locator('.aqua-group:visible .slot').count());
  assert.equal(await page.locator('.ui-pager').count(),0);
  console.log('PASS mobile menu polish: compact corner icons, all shop merchandise displayed, purchase/equip, continuous codex and aquarium lists');
  await gearGrowthQA.verify(page,ready,panelFits);
  assert.deepEqual(errors,[]);
  console.log('PASS browser: delayed stage holds simulation/input, automatic 503 recovery with hidden button, all thumbnails ready, aquarium/gear, 12 habitats, portrait layout');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
