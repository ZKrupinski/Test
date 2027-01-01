'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
// Inject only into QA server; production has no test globals.
const bridge=`
var gearQaDraws=[],gearQaTarget=null,gearQaResult=null,gearQaOriginalSuccess=success;
// Save exact completed production canvas frames during the existing real
// net/payout/Fever effects. Test only; no pausing or drawing any extra art.
var gearQaFrames={},gearQaOriginalTick=tick,gearQaNetStates={},gearQaPitchActors=[],gearQaPitchMode='',gearQaRoll=0;
var qaPerch=window.drawOctopusSidekicks,qaDiver=window.octoSidekicksDrawNet,qaFishDraw=drawFishOnContext;
var qaPerchCount=0,qaDiverCount=0,qaNetFishCount=0,qaFishMeta=null,qaWaterEvents=[];
var qaWaterEmit=waterFx&&waterFx.emit;
if(qaWaterEmit)waterFx.emit=function(...a){if(a[5]&&a[5].channel==='helperNet')qaWaterEvents.push({args:a,helper:netCatchFx&&netCatchFx.helperId,actor:netCatchFx&&netCatchFx.attemptId});return qaWaterEmit(...a)};
window.drawOctopusSidekicks=function(...a){qaPerchCount++;return qaPerch(...a)};
window.octoSidekicksDrawNet=function(...a){qaDiverCount++;return qaDiver(...a)};
drawFishOnContext=function(g,a,...rest){if(netCatchFx&&a===netCatchFx.actor){qaNetFishCount++;qaFishMeta={id:a.sp.id,action:a.spriteAction,flail:a._hfFlailWeight,rate:a._hfFlailRate,warp:a._hfWarpBoost}}return qaFishDraw(g,a,...rest)};
tick=function(stamp){
 qaPerchCount=0;qaDiverCount=0;qaNetFishCount=0;qaFishMeta=null;
 var beforeMiss=netCatchFx&&netCatchFx.failed?netCatchFx:null;
 gearQaOriginalTick(stamp);
 if(beforeMiss&&!netCatchFx&&qaPerchCount===1&&qaDiverCount===0){
  var landed='net-miss-'+beforeMiss.helperId+'-landed';
  if(!gearQaFrames[landed]){
   gearQaFrames[landed]=canvas.toDataURL('image/png');
   gearQaNetStates[landed]={friend:window.octoSidekicksInfo()[0],perch:qaPerchCount,diver:qaDiverCount,attemptId:beforeMiss.attemptId};
  }
 }
 if(netCatchFx){
  var fx=netCatchFx,age=time-fx.start,p=netCatchPose(fx,age),phase=
   age>=.04&&age<.10?'anticipate':age>=.48&&age<.62?'dive':
   age>=.96&&age<1.03?'windup':age>=1.17&&age<1.29?'scoop':
   age>=1.46&&age<1.53?(fx.failed?'miss':'capture'):age>=1.58&&age<1.65?(fx.failed?'empty-sweep':'thrash'):
   age>=2.00&&age<2.16?(fx.failed?'homeward':'return'):fx.failed&&age>=2.51&&age<2.63?'stow':!fx.failed&&age>=2.40&&age<2.46?'deliver':
   !fx.failed&&age>=2.60&&age<2.66?'swallow':!fx.failed&&age>=2.92&&age<3.06?'retreat':'';
  // Measure the complete real rendered sweep; the first screenshot in a
  // broad windup/thrash window is not necessarily an extreme angle.
  if(qaDiverCount===1&&age>=NET_DIVE_END&&age<NET_SWING_END){
   var arcKey=(fx.failed?'net-miss-':'net-')+fx.helperId+'-arc';
   var arc=gearQaNetStates[arcKey]||(gearQaNetStates[arcKey]={min:Infinity,max:-Infinity,frames:0});
   arc.min=Math.min(arc.min,p.netAngle);arc.max=Math.max(arc.max,p.netAngle);arc.frames++;
  }
  var record=function(phase){
   var key=(fx.failed?'net-miss-':'net-')+fx.helperId+'-'+phase;
   if(!gearQaFrames[key]){
    gearQaFrames[key]=canvas.toDataURL('image/png');
    gearQaNetStates[key]={actor:fx.actor&&fx.actor.ecoId,attemptId:fx.attemptId,species:fx.actor&&fx.actor.sp.id,failed:fx.failed,
      side:fx.side,netId:fx.id,origin:[fx.x,fx.y],pose:p,
      exact:netCatchPose(fx,NET_CONTACT),mouth:mouthPos(time),
      perch:qaPerchCount,diver:qaDiverCount,fishDraw:qaNetFishCount,fishMotion:qaFishMeta,friend:window.octoSidekicksInfo()[0],
      entryX:fx.entryX,exitX:fx.exitX,normalCast:!!(cast.active||cast.sinkActive||lureRecovery.active)};
   }
   if(phase==='capture'&&!gearQaFrames.net)gearQaFrames.net=gearQaFrames[key];
  };
  if(phase)record(phase);
  if(Number.isFinite(fx.entryAt)&&time-fx.entryAt>=.10&&time-fx.entryAt<.22)record('entry');
  if(Number.isFinite(fx.exitAt)&&time-fx.exitAt>=.10&&time-fx.exitAt<.22)record('exit');
 }
 if(gearQaPitchMode){
  var pitch=gearQaPitchStatus();
  if(pitch.length===4&&pitch.every(f=>Math.sign(f.angle)===f.expect&&f.mouth&&
    (gearQaPitchMode.startsWith('reverse-')?f.reverse&&Math.abs(f.angle)>.004&&Math.abs(f.angle)<.037:
     Math.abs(f.angle)>.035&&Math.abs(f.angle)<=.20945))&&!gearQaFrames['pitch-'+gearQaPitchMode])
   gearQaFrames['pitch-'+gearQaPitchMode]=canvas.toDataURL('image/png');
 }
 if(helperSupportFx&&time-helperSupportFx.start>=.12&&time-helperSupportFx.start<.70&&!gearQaFrames.helper)
  gearQaFrames.helper=canvas.toDataURL('image/png');
 if(feverFx&&feverFx.elapsed>=.18&&feverFx.elapsed<.75&&!gearQaFrames.fever)
  gearQaFrames.fever=canvas.toDataURL('image/png');
};
var gearQaDrawImage=ctx.drawImage.bind(ctx);
ctx.drawImage=function(im,...args){
 if(im&&typeof im.src==='string'&&(im.src.includes('/assets/gear/')||im.src.includes('/assets/octopus/helper-gear/')||im.src.includes('/assets/octopus/lure-gear/')||im.src.includes('/assets/octopus/bait/red_lure_'))){
  gearQaDraws.push({asset:im.src.split('/').pop().split('?')[0],path:im.src,args:args.slice(),time});
  if(gearQaDraws.length>800)gearQaDraws.shift();
 }
 return gearQaDrawImage(im,...args);
};
success=function(){
 if(!gearQaTarget)return gearQaOriginalSuccess();
 var rng=Math.random;Math.random=()=>gearQaRoll;
 try{gearQaOriginalSuccess();gearQaResult={
  caught:save.catches,coins:save.coins,owned:{...save.owned},human:{...save.human},
  actors:fish.map(f=>f.ecoId),net:!!netCatchFx,netFailed:!!(netCatchFx&&netCatchFx.failed),
  cards:Array.from($('catchShowcase').querySelectorAll('.catch-card')).map(n=>n.textContent)
 };}finally{Math.random=rng;gearQaTarget=null;}
};
function gearQaPrepare(){
 stopCatchShowcase(true);hideVirtualJoystick();hook=null;cast.active=false;cast.sinkActive=false;
 lureRecovery.active=false;feverFx=null;catchFx=null;escapeFx=null;octoGroggy=0;clearNetCatchFx();captureCue=null;gearQaPitchMode='';gearQaPitchActors=[];
 introEntrance.active=false;save.fever.count=0;save.fever.ready=false;drag=false;
 save.gearOwned.net=['linen','gold'];save.gearEquipped.net='gold';save.gearLevels.net={linen:2,gold:10};
 save.gearOwned.helper=['crab','shrimp','jelly'];save.gearEquipped.helper='shrimp';save.gearLevels.helper={shrimp:10,jelly:7};
 save.gearOwned.octopus=['baby','king'];save.gearEquipped.octopus='king';save.gearLevels.octopus={king:5};
 save.shop.net=2;save.shop.helper=1;window.octoSidekicksSelect('shrimp',time);persist();updateStats();
}
function gearQaFish(sp,x,y){var f=makeWildFish(sp,x,y,1,false,0);f.x=x;f.y=y;f.vx=0;f.vy=0;return f;}
function gearQaEligible(){return species.filter(sp=>sp.habitat===zone&&!sp.archivedVisualDuplicate&&!sp.specialCreature&&
 ['COMMON','NORMAL','UNCOMMON'].includes(sp.rarity)&&['SMALL','MEDIUM'].includes(fishVisualProfile(sp).category));}
function gearQaCatch(kind){
 gearQaPrepare();gearQaRoll=kind.startsWith('net-miss')?.9999:0;
 if(kind==='net-base'||kind==='net-miss-base'){save.gearEquipped.helper='crab';save.gearOwned.net.push('armored');save.gearEquipped.net='armored';save.gearLevels.net.armored=10;window.octoSidekicksSelect('crab',time);persist()}
 var list=gearQaEligible();if(list.length<2)throw Error('need two eligible fish');
 var mirror=kind==='net-base'||kind==='net-miss-base',primaryX=mirror?1100:640;
 var main=gearQaFish(list[0],primaryX,465),bonus=gearQaFish(list[1],kind==='no-candidate'?1120:mirror?1210:690,470);
 var outsider=gearQaFish(list[0],mirror?400:1110,560);fish=[main,bonus,outsider];hum=[];bob.x=primaryX;bob.y=465;
 var target=main,how='fish';if(kind==='boss'){target={id:22,x:640,y:465,vx:1,vy:0,phase:0,size:1.05};hum=[target];how='human'}
 captureCue={obj:target,kind:how,start:time,until:time+1,x:primaryX,y:465,pose:Object.assign({},target)};
 gearQaTarget=target;gearQaResult=null;
 var before={catches:save.catches,coins:save.coins,owned:{...save.owned},human:{...save.human},
  mainId:list[0].id,bonusId:list[1].id,mainActor:main.ecoId,bonusActor:bonus.ecoId,outsider:outsider.ecoId};
 var rng=Math.random;Math.random=()=>0;try{release()}finally{Math.random=rng;}
 if(!hook||hook.obj!==target||hook.willEscape)throw Error('contact-to-release did not create real hook');
 return before;
}
function gearQaFever(){
 gearQaPrepare();var list=gearQaEligible(),a=gearQaFish(list[0],620,465),b=gearQaFish(list[1],680,480);
 fish=[a,b];hum=[];bob.x=650;bob.y=470;save.fever.ready=true;var c=save.catches;
 var rng=Math.random;Math.random=()=>0;try{activateOctoFever()}finally{Math.random=rng;}
 return {delta:save.catches-c,gear:feverFx.gearId,radius:feverFx.radius,
  caught:feverFx.caught.map(f=>({id:f.sp.id,quantity:f.quantity,escape:f.willEscape}))};
}
function gearQaPitch(mode){
 gearQaPrepare();gearQaPitchMode=mode;
 var reverse=mode.startsWith('reverse-'),baseMode=mode.replace('reverse-',''),
  exhibit=baseMode==='exhibit',known=exhibit||baseMode==='aquarium'?aquariumKnownSpecies():gearQaEligible();
 if(!known.length)throw Error('no real fish to pitch');
 if(exhibit){
  aquariumEnsureFish(time);
  gearQaPitchActors=[];
  for(var i=0;i<4;i++){
   var a=aquariumMakeExhibitActor(time,[known[i%known.length]],true),vertical=i<2?-1:1,dir=i%2?-1:1;
   // Choose actual exhibition sinusoid phase with required vertical derivative.
   var best=0,bestScore=-Infinity;
   for(var k=0;k<200;k++){var ph=k/200*Math.PI*2,rate=.55+(ph%3)*.08,score=vertical*Math.cos(time*rate+ph);if(score>bestScore){bestScore=score;best=ph}}
   a.phase=best;a.sprite.phase=best;a.dir=dir;a.turnFrom=dir;a.speed=24;
   a.x=180+i*280;a.baseY=i%2?490:435;a.y=a.baseY+Math.sin(time*(.55+(a.phase%3)*.08)+a.phase)*12;
   a.nextStruggle=time+100;a._hfSwimPitch=0;a.qaExpect=vertical*dir;gearQaPitchActors.push(a);
  }
  aquariumFishActors=gearQaPitchActors.slice();aquariumFishSignature=known.map(sp=>sp.id).join('|');aquariumLastTime=time;
 }else{
  var list=[];
  for(var i=0;i<4;i++){
   var vertical=i<2?-1:1,dir=i%2?-1:1;
   var a=gearQaFish(known[i%known.length],180+i*280,i%2?510:410);
   a.dir=dir;a.vx=dir*30;a.vy=vertical*14;a.speed=32;a.homeY=a.y+vertical*64;
   a.swimAmp=0;a.nextTurn=eco.t+100;a.nextDart=eco.t+100;a.swimMode='cruise';a._hfFacing=dir;a._hfTarget=dir;a._hfSwimPitch=0;
   a.aquariumResident=baseMode==='aquarium';a.qaExpect=vertical*dir;
   if(reverse){
    // Seed ordinary panic, NOT missed-catch burst: direction remains the
    // original head while existing ecosystem velocities retreat tail-first.
    a.panicUntil=eco.t+5;a.fleeBurstUntil=0;
    a.fearX=a.x+dir*110;a.fearY=a.y-vertical*90;
    a.vx=-dir*50;a.vy=vertical*22;a._hfSwimPitch=vertical*.18;
   }
   list.push(a);
  }
  gearQaPitchActors=list;fish=list.slice();hum=[];bob.x=640;bob.y=310;
 }
}
function gearQaPitchStatus(){
 return gearQaPitchActors.map(function(a){
  if(gearQaPitchMode==='exhibit')return {angle:fishRenderAngle(a,{sx:-aquariumTurnScale(a,time),tilt:0},1),expect:a.qaExpect,mouth:true,id:a.sp.id};
  if(gearQaPitchMode.startsWith('reverse-')){
   var image=fishSprite(a.sp),source=image&&image._hfFacingRight?1:-1;
   var pose=fishMotionPose(a,time,source,fishMotionSettings(a.sp));
   var heading=pose.sx*source;
   return {angle:fishRenderAngle(a,pose,source),expect:a.qaExpect,id:a.sp.id,
    reverse:Math.abs(heading)>.6&&heading*a.vx< -6,
    mouth:!fishMouthWeakspot(a,time)&&fishBodyContact(a,{x:a.x,y:a.y})};
  }
  var m=fishMouthWeakspot(a,time);
  return {angle:m?m.angle:0,expect:a.qaExpect,id:a.sp.id,mouth:!!m&&fishMouthOverlapsLure(a,{x:m.x,y:m.y},time)};
 });
}
window.__gearQA={prepare:gearQaPrepare,catch:gearQaCatch,result:()=>gearQaResult,fever:gearQaFever,draws:()=>gearQaDraws.slice(),
 helper:(active)=>{gearQaPrepare();helperSupportKey=save.gearEquipped.helper;helperIncomeTimer=34.97;drag=active;return {coins:save.coins,payout:helperGearStats().coins};},
 helperState:()=>({coins:save.coins,timer:helperIncomeTimer,fx:helperSupportFx&&{coins:helperSupportFx.coins,id:helperSupportFx.id},active:helperFishingActive()}),
 frame:key=>gearQaFrames[key],
 netStates:()=>gearQaNetStates,waterEvents:()=>qaWaterEvents.slice(),netDone:()=>!netCatchFx&&qaPerchCount>0&&qaDiverCount===0,
 pitch:gearQaPitch,pitchStatus:gearQaPitchStatus,
 allOwned:()=>{gearQaPrepare();save.gearOwned.helper=['crab','shrimp','jelly','ray','octo','drone'];save.gearOwned.octopus=['baby','lagoon','spotted','gold','glow','king'];save.gearEquipped.helper='crab';save.gearEquipped.octopus='baby';persist();updateStats();},
 selection:()=>({helper:save.gearEquipped.helper,lure:save.gearEquipped.octopus,friend:window.octoSidekicksInfo()[0]}),
 clearDraws:()=>{gearQaDraws=[];},
 clearDrag:()=>{drag=false;hideVirtualJoystick();}
};
`;
async function verify(page,ready,panelFits){
 const snap=async(name)=>{if(process.env.HF_QA_ARTIFACTS)await page.screenshot({path:process.env.HF_QA_ARTIFACTS+'/'+name+'.png'})};
 const snapWorld=async(key)=>{
  if(!process.env.HF_QA_ARTIFACTS)return;
  await page.waitForFunction(k=>!!window.__gearQA.frame(k),key,{timeout:10000});
  const data=await page.evaluate(k=>window.__gearQA.frame(k),key);
  assert(data.startsWith('data:image/png;base64,'));
  fs.writeFileSync(process.env.HF_QA_ARTIFACTS+'/'+key+'-actual-canvas.png',Buffer.from(data.split(',')[1],'base64'));
 };
 // Existing stage selection flow, after optional prior QA.
 await page.click('#navFish');await ready();await page.click('.zone-card.selected');await ready();
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>window.__gearQA.prepare());
 await page.click('#navGear');await ready();await page.click('#gearToShop');await ready();
 for(const cat of ['net','helper','octopus']){
  await page.click('[data-shop-tab="'+cat+'"]');await ready();await panelFits('growth '+cat);
  await page.waitForFunction(()=>[...document.querySelectorAll('#shopTiles .gear-bitmap-preview img')].length===6&&[...document.querySelectorAll('#shopTiles .gear-bitmap-preview img')].every(im=>im.complete&&im.naturalWidth===384));
  const art=await page.locator('#shopTiles .inventory-tile').evaluateAll(tiles=>tiles.map(t=>{const im=t.querySelector('img'),r=t.getBoundingClientRect(),b=im.getBoundingClientRect();return {src:im.src,inside:b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1}}));
  assert.equal(new Set(art.map(x=>x.src)).size,6);assert(art.every(a=>a.inside));
  if(cat==='helper'){
   const fills=await page.locator('#shopTiles .gear-bitmap-preview img').evaluateAll(images=>images.map(im=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=384;const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);
    const rgba=ctx.getImageData(0,0,384,384).data;let left=384,top=384,right=-1,bottom=-1;
    for(let y=0;y<384;y++)for(let x=0;x<384;x++)if(rgba[(y*384+x)*4+3]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    return Math.max(right-left+1,bottom-top+1);
   }));
   assert(fills.every(n=>n>=343&&n<=345),'All companion portraits must fill 344px of the 384px card equally: '+fills.join(','));
  }
  await page.locator('#shopTiles .inventory-tile').last().click();await panelFits('growth last '+cat);await snap('shop-'+cat+'-mobile');
  if(process.env.HF_QA_ARTIFACTS){
   await page.setViewportSize({width:1536,height:864});await panelFits('growth desktop '+cat);await snap('shop-'+cat+'-desktop');
   await page.setViewportSize({width:844,height:390});
  }
 }
 await page.click('#closePanel');await ready();
 const run=async kind=>{
  const fixture=await page.evaluate(k=>window.__gearQA.catch(k),kind);
  await page.waitForFunction(()=>window.__gearQA.result()!==null,{},{timeout:20000});return [fixture,await page.evaluate(()=>window.__gearQA.result())];
 };
 const [fixture,result]=await run('net');
 assert.equal(result.caught-fixture.catches,2);assert.equal(result.owned[fixture.mainId],(fixture.owned[fixture.mainId]||0)+1);
 assert.equal(result.owned[fixture.bonusId],(fixture.owned[fixture.bonusId]||0)+1);
 assert(!result.actors.includes(fixture.mainActor)&&!result.actors.includes(fixture.bonusActor)&&result.actors.includes(fixture.outsider));
 assert(result.net&&result.cards.some(x=>x.includes('NET +1')));
 await page.waitForFunction(()=>window.__gearQA.draws().some(d=>d.asset==='net-gold.webp'));
 await snap('net-catch');await snapWorld('net');const draws=await page.evaluate(()=>window.__gearQA.draws());
 const netDraw=draws.find(d=>d.asset==='net-gold.webp'),helperDraw=draws.find(d=>d.path.includes('/helper-gear/shrimp.webp'));
 assert(netDraw&&netDraw.args[2]===154&&netDraw.args[3]===154);
 assert(draws.some(d=>d.path.includes('/lure-gear/king.webp')&&d.args[6]===64),'selected lure must draw during actual live hook travel');
 assert(helperDraw&&helperDraw.args.length===8&&helperDraw.args[6]===132&&helperDraw.args[7]===132);assert(!draws.some(d=>d.asset==='helper-shrimp.webp'),'detached helper prop must not be rendered');await snap('helper-prop');
 async function checkNetTimeline(id,fixture){
  const phases=['anticipate','dive','entry','windup','scoop','capture','thrash','return','exit','deliver','swallow','retreat'];
  await page.waitForFunction(([i,p])=>p.every(q=>!!window.__gearQA.frame('net-'+i+'-'+q)),[id,phases],{timeout:20000});
  const snapshots=await page.evaluate(()=>window.__gearQA.netStates()),by=phase=>snapshots['net-'+id+'-'+phase];
  for(const phase of phases){
   const key='net-'+id+'-'+phase,s=snapshots[key],p=s.pose;
   assert.equal(s.actor,fixture.bonusActor);assert.equal(s.species,fixture.bonusId);
   assert.equal(s.diver,1);assert.equal(s.perch,0);assert.equal(s.fishDraw,p.fishVisible?1:0);assert.equal(s.friend.equippedId,id);
   assert.equal(s.friend.state,'net-'+p.stage);assert(p.held);assert.equal(s.side,id==='crab'?-1:1);
   assert.equal(s.netId,id==='crab'?'armored':'gold');
   const dx=s.side*154*.45*p.opening,dy=154*.44*p.opening,cs=Math.cos(p.netAngle),sn=Math.sin(p.netAngle);
   assert(Math.hypot(p.netX+dx*cs-dy*sn-p.gripX,p.netY+dx*sn+dy*cs-p.gripY)<.001,'Held rigid handle pivot matches tentacle');
   assert(Math.hypot(s.exact.netX-s.origin[0],s.exact.netY-s.origin[1])<.001,'Rigid opening scoops this exact actual fish');
   if(p.carry){
    assert(Math.hypot(p.fishX-p.netX,p.fishY-p.netY)<.001);
    assert.equal(s.fishMotion.action,'hooked');assert(s.fishMotion.flail>=1.3&&s.fishMotion.rate>=40&&s.fishMotion.warp>=2);
   }
   if(phase==='deliver'||phase==='swallow')assert(Math.hypot(p.fishX-s.mouth.x,p.fishY-s.mouth.y)<.001&&p.carry,'Real fish stays in net at exact hero mouth');
   if(phase==='retreat')assert(!p.fishVisible&&!p.carry);
   await snapWorld(key);
  }
  const arc=by('arc');
  assert(arc.frames>=6&&arc.max-arc.min>2.0,'Large actual rendered scoop arc: '+JSON.stringify(arc));
  assert(by('swallow').pose.fishScale<by('deliver').pose.fishScale,'Fish shrinks only at mouth');
  const events=(await page.evaluate(()=>window.__gearQA.waterEvents())).filter(e=>e.actor===fixture.bonusActor&&e.helper===id);
  assert.equal(events.length,2);assert.equal(events[0].args[0],'entry');assert.equal(events[1].args[0],'exit');
  for(const e of events){assert.equal(e.args[2],293);assert.equal(e.args[4],293);assert.equal(e.args[5].channel,'helperNet');assert.equal(e.args[5].scale,1.45);}
  assert.equal(events[0].args[1],by('entry').entryX);assert.equal(events[1].args[1],by('exit').exitX);
  await page.waitForFunction(()=>window.__gearQA.netDone(),null,{timeout:12000});
 }
 await checkNetTimeline('shrimp',fixture);
 await page.setViewportSize({width:1536,height:864});
 const [baseFixture,base]=await run('net-base');
 assert.equal(base.caught-baseFixture.catches,2);assert(!base.actors.includes(baseFixture.bonusActor));
 await checkNetTimeline('crab',baseFixture);
 async function checkMissTimeline(id,kind){
  const [fixture,result]=await run(kind);
  assert.equal(result.caught-fixture.catches,1);assert.equal(result.owned[fixture.mainId],(fixture.owned[fixture.mainId]||0)+1);
  assert.equal(result.owned[fixture.bonusId],fixture.owned[fixture.bonusId]);
  assert(result.actors.includes(fixture.bonusActor)&&!result.actors.includes(fixture.mainActor));
  assert(result.net&&result.netFailed&&!result.cards.some(x=>x.includes('NET +1')));
  const phases=['anticipate','dive','entry','windup','scoop','miss','empty-sweep','homeward','exit','stow'];
  await page.waitForFunction(([i,p])=>p.every(q=>!!window.__gearQA.frame('net-miss-'+i+'-'+q)),[id,phases],{timeout:20000});
  const snapshots=await page.evaluate(()=>window.__gearQA.netStates()),by=phase=>snapshots['net-miss-'+id+'-'+phase];
  for(const phase of phases){
   const s=by(phase),p=s.pose;
   assert(s.failed&&s.actor===null&&s.species===null&&s.attemptId===fixture.bonusActor);
   assert(!p.carry&&!p.fishVisible&&p.failed&&s.fishDraw===0);
   assert(s.diver===1&&s.perch===0&&s.friend.equippedId===id&&s.side===(id==='crab'?-1:1));
   assert.equal(s.friend.state,'net-'+p.stage);
   assert(!['deliver','return','capture','retreat'].includes(p.stage));
   if(['miss','miss-return'].includes(p.stage)){
    assert.equal(s.friend.action,'fail');
    assert.equal(s.friend.actual,id==='crab'?'fail':'apology');
    assert.equal(s.friend.source,id==='crab'?'sprite':'equipped-apology');
   }
   await snapWorld('net-miss-'+id+'-'+phase);
  }
  const arc=by('arc');assert(arc.frames>=6&&arc.max-arc.min>2.0,'Large actual rendered empty sweep: '+JSON.stringify(arc));
  assert(Math.hypot(by('stow').pose.x-260,by('stow').pose.y-241)<65,'Head directly toward own perch');
  const events=(await page.evaluate(()=>window.__gearQA.waterEvents())).filter(e=>e.actor===fixture.bonusActor&&e.helper===id);
  assert.deepEqual(events.map(e=>e.args[0]),['entry','exit']);
  await page.waitForFunction(i=>!!window.__gearQA.frame('net-miss-'+i+'-landed'),id,{timeout:12000});
  const landed=(await page.evaluate(()=>window.__gearQA.netStates()))['net-miss-'+id+'-landed'],friend=landed.friend;
  assert.equal(landed.perch,1);assert.equal(landed.diver,0);assert.equal(landed.attemptId,fixture.bonusActor);
  assert.equal(friend.state,'netfailreturn');assert.equal(friend.action,'fail');
  assert.equal(friend.actual,id==='crab'?'fail':'apology');
  await snapWorld('net-miss-'+id+'-landed');
  await page.waitForFunction(()=>window.__gearQA.netDone(),null,{timeout:12000});
  console.log('PASS actual net miss',id,JSON.stringify({fishStillLive:result.actors.includes(fixture.bonusActor),caughtDelta:result.caught-fixture.catches,miss:by('miss').friend,home:by('stow').pose,landed:friend}));
 }
 await checkMissTimeline('crab','net-miss-base');
 await page.setViewportSize({width:844,height:390});await checkMissTimeline('shrimp','net-miss');
 await page.setViewportSize({width:844,height:390});
 const [noCandidate,plain]=await run('no-candidate');assert.equal(plain.caught-noCandidate.catches,1);assert(!plain.net&&plain.actors.includes(noCandidate.bonusActor));
 const [boss,human]=await run('boss');assert.equal(human.caught-boss.catches,1);assert.equal(human.human['22'],(boss.human['22']||0)+1);assert(!human.net&&human.actors.includes(boss.bonusActor));
 const fever=await page.evaluate(()=>window.__gearQA.fever());assert.equal(fever.delta,2);assert.equal(fever.gear,'king');assert.equal(fever.radius,335);assert(fever.caught.every(f=>f.quantity===1&&!f.escape));
 await page.waitForFunction(()=>window.__gearQA.draws().some(d=>d.path.includes('/lure-gear/king.webp')&&d.args[6]===88));await snap('fever-gear');await snapWorld('fever');
 const idle=await page.evaluate(()=>window.__gearQA.helper(false));await page.waitForTimeout(350);
 const idleState=await page.evaluate(()=>window.__gearQA.helperState());assert.equal(idleState.coins,idle.coins);assert(!idleState.active);assert.equal(idleState.timer,34.97);
 const active=await page.evaluate(()=>window.__gearQA.helper(true));await page.waitForFunction(v=>window.__gearQA.helperState().coins===v.coins+v.payout,active,{timeout:10000});
 const support=await page.evaluate(()=>window.__gearQA.helperState());assert.equal(support.fx.coins,active.payout);assert.equal(support.fx.id,'shrimp');await snap('helper-support');await snapWorld('helper');await page.evaluate(()=>window.__gearQA.clearDrag());
 await page.click('#navGear');await ready();await page.click('[data-gear-slot="helper"]');await ready();await panelFits('helper gear');
 await page.setViewportSize({width:390,height:844});await panelFits('helper portrait');await snap('helper-equipment-mobile');
 await page.setViewportSize({width:1536,height:864});await panelFits('helper desktop');await snap('helper-equipment-desktop');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('humanFishingAlpha01')));
 assert.deepEqual(saved.gearOwned.helper,['crab','shrimp','jelly']);assert.equal(saved.gearLevels.helper.shrimp,10);assert.equal(saved.gearEquipped.helper,'shrimp');assert.equal(saved.shop.net,2);assert.equal(saved.shop.helper,1);
 // Actual menu equip + actual rendered canvas proof for every nonstarter character.
 await page.evaluate(()=>window.__gearQA.allOwned());
 const combinations=[['lagoon','shrimp'],['spotted','jelly'],['gold','ray'],['glow','octo'],['king','drone']];
 for(const [lure,helper] of combinations){
  await page.click('#navGear');await ready();
  for(const [category,id] of [['octopus',lure],['helper',helper]]){
   await page.click('[data-gear-slot="'+category+'"]');await ready();
   await page.click('#gearTiles [data-inventory-id="'+id+'"]');
   await page.click('[data-loadout="equip"][data-gear-id="'+id+'"]');
   await page.waitForFunction(([k,v])=>JSON.parse(localStorage.getItem('humanFishingAlpha01')).gearEquipped[k]===v,[category,id]);
  }
  await panelFits('all variants gear');
  await page.evaluate(()=>window.__gearQA.clearDraws());await page.click('#closePanel');await ready();
  await page.waitForFunction(([l,h])=>window.__gearQA.draws().some(d=>d.path.includes('/lure-gear/'+l+'.webp'))&&window.__gearQA.draws().some(d=>d.path.includes('/helper-gear/'+h+'.webp')),[lure,helper]);
  const selected=await page.evaluate(()=>window.__gearQA.selection());
  assert.equal(selected.lure,lure);assert.equal(selected.helper,helper);assert.equal(selected.friend.equippedId,helper);assert.equal(selected.friend.source,'equipped-sprite');
  assert(!await page.evaluate(()=>window.__gearQA.draws().some(d=>d.path.includes('/bait/red_lure_'))),'equipped variant must not draw starter red bait');
  await snap('equipment-'+lure+'-'+helper);
 }
 // Real normal fishing + aquarium Play and exhibit render paths, actual
 // movement update and mouth offsets, both left/right and up/down.
 async function pitchProof(mode){
  await page.evaluate(m=>window.__gearQA.pitch(m),mode);
  await page.waitForFunction(m=>!!window.__gearQA.frame('pitch-'+m),mode,{timeout:15000});
  await snapWorld('pitch-'+mode);await snap('pitch-'+mode+'-viewport');
  console.log('PASS live fish pitch',mode,JSON.stringify(await page.evaluate(()=>window.__gearQA.pitchStatus())));
 }
 await page.setViewportSize({width:844,height:390});await pitchProof('normal');await pitchProof('reverse-normal');
 await page.click('#navTank');await ready();if(await page.locator('#aquaSaleReceipt.visible').count())await page.click('#aquaSaleClose');await page.click('#aquaPlay');await ready();
 await page.setViewportSize({width:1536,height:864});await pitchProof('aquarium');await pitchProof('reverse-aquarium');
 await page.click('#aquaPlay');await ready();if(await page.locator('#aquaSaleReceipt.visible').count())await page.click('#aquaSaleClose');await pitchProof('exhibit');
 console.log('PASS gear browser: 18 bitmaps, two real net catches, absent candidate, singular boss and Fever, active-only helper, correct gear art/tier, legacy saves and compact menus',JSON.stringify({netDraw,helperDraw,fever,paid:active.payout}));
}
module.exports={bridge,verify};
// Fast focused standalone proof for local Chromium; CI also invokes verify()
// through the full production scene/browser regression suite.
if(require.main===module)(async()=>{
 const root=path.resolve(__dirname,'..');
 const server=http.createServer((req,res)=>{
  try{const url=new URL(req.url,'http://localhost');let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  let data=fs.readFileSync(file);if(file===path.join(__dirname,'index.html'))data=Buffer.from(data.toString().replace('})();\n</script>',bridge+'})();\n</script>'));
  res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.wav':'audio/wav'}[path.extname(file)]||'application/octet-stream'),'Cache-Control':'no-store'}).end(data);
  }catch(e){res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const {chromium}=require('playwright');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.HF_CHROMIUM_PATH?{executablePath:process.env.HF_CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
  await page.goto('http://127.0.0.1:'+server.address().port+'/human-fishing/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.querySelector('#bootStart').hidden||document.querySelector('#bootOverlay').hidden,{},{timeout:60000});
  if(!await page.locator('#bootOverlay').evaluate(el=>el.hidden))await page.click('#bootStart');
  const ready=()=>page.waitForFunction(()=>document.querySelector('#bootOverlay').hidden&&!window.HumanFishingBoot.busy,{},{timeout:60000});
  await ready();
  const fits=async label=>{const result=await page.evaluate(()=>{const p=document.querySelector('#panel'),b=document.querySelector('#panelBody'),r=p.getBoundingClientRect();return {p:p.scrollHeight-p.clientHeight,b:b.scrollHeight-b.clientHeight,ok:[...b.querySelectorAll('button:not([hidden]),input,select')].filter(n=>n.getClientRects().length).every(n=>{const q=n.getBoundingClientRect();return q.left>=r.left-2&&q.right<=r.right+2&&q.top>=r.top-2&&q.bottom<=r.bottom+2})}});assert(result.p<=1&&result.b<=1&&result.ok,label+' '+JSON.stringify(result))};
  await verify(page,ready,fits);assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
