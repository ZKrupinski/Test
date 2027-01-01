'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x+a.length);assert(x>=0&&y>x,a);return src.slice(x,y)}
const ids={net:['linen','mesh','wide','armored','gold','quantum'],helper:['crab','shrimp','jelly','ray','octo','drone'],octopus:['baby','lagoon','spotted','gold','glow','king']};
const save={coins:1000,catches:20,owned:{F001:1},human:{},placed:['F001'],humanPlaced:[],shop:{net:0,helper:0},gearOwned:{net:['linen','gold'],helper:['crab','shrimp','jelly'],octopus:['baby','king']},gearEquipped:{net:'gold',helper:'shrimp',octopus:'king'},gearLevels:{net:{gold:10},helper:{shrimp:10,jelly:10},octopus:{king:8}}};
const selected=cat=>({id:save.gearEquipped[cat],tier:ids[cat].indexOf(save.gearEquipped[cat])});
const levels=(cat,id)=>save.gearLevels[cat][id]||0;
const shown=[],signals=[];let rnd=0,feverGained=0,panel=false,tune=false;
const M=Object.create(Math);M.random=()=>rnd;const dom={hidden:false};
const c={Math:M,Number,Array,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),save,selectedGear:selected,gearLevel:levels,W:1280,H:720,WATER_SURFACE_Y:293,view:'fish',time:10,fish:[],hum:[],aquariumFishingActive:false,fishVisualProfile:sp=>({category:sp.category||'SMALL'}),Image:undefined,window:{octoSidekicksSupport:(t,p)=>signals.push([t,p]),octoSidekicksCatch(){}},document:dom,$:id=>({classList:{contains:()=>id==='panel'?panel:tune},textContent:''}),introEntrance:{active:false},drag:false,joystick:{active:false,engaged:false},feverFx:null,hook:null,helperIncomeTimer:0,updateStats(){},persist(){},playFoley(){},spawnParticles(){},triggerRodRecoil(){},beginLureRecovery(){},playCatchFx(){},humans:['person'],isBossHumanId:id=>id===22,recordBookDiscovery(){},evolutionPassive:()=>0,evolutionComboReward:r=>r,baitTrait:()=>({type:'none',power:0}),aquariumUnitSalePrice:sp=>sp.sale||20,recordFeverCapture:n=>{feverGained+=n},catchShowcaseFish:(sp,qty,fresh,sale)=>({id:sp.id,qty,fresh,sale}),catchShowcaseHuman:(id,qty,fresh)=>({id,qty,fresh,human:true}),showCatchShowcase:p=>shown.push(p)};
vm.createContext(c);vm.runInContext(section('function gearPowerFor(cat,g,lv){','function gearPrice(cat,g){'),c);
vm.runInContext(section('function netBonusCandidate(primary,originX,originY,radius){','// The last-declared nearest() is the LIVE function.'),c);
let a=src.indexOf('function success(){',src.indexOf('// The last-declared nearest() is the LIVE function.')),b=src.indexOf('// One-time character entrance',a);vm.runInContext(src.slice(a,b),c);
let last=-1;for(let i=0;i<6;i++){const g={id:ids.net[i],tier:i},r=c.netGearStats(g,0),m=c.netGearStats(g,10);assert(r.chance>=last&&m.chance>=r.chance&&m.radius<=200&&m.chance<=.78&&m.pearlBonus<=.60001);last=r.chance;}
save.shop.net=10;assert.equal(c.netGearStats({id:'quantum',tier:5},10).power,24);assert(Math.abs(c.netGearStats({id:'quantum',tier:5},10).pearlBonus-.6)<1e-9);save.shop.net=0;
const r=c.helperGearStats({id:'shrimp',tier:1},10),j=c.helperGearStats({id:'jelly',tier:2},8);assert.equal(r.power,j.power);assert(r.reel>j.reel&&j.coins>r.coins);
save.shop.helper=10;for(let i=0;i<6;i++){const h=c.helperGearStats({id:ids.helper[i],tier:i},10);assert(h.reel<=.288&&h.coins<=84);}save.shop.helper=0;
function f(id,x,y,rarity='COMMON',category='SMALL',extra={}){return Object.assign({sp:{id,name:id,rarity,category,index:0},x,y,size:1,vx:2},extra)}
function cast(primary,others,roll=0){const before={coins:save.coins,catches:save.catches,owned:{...save.owned}};c.fish=[primary,...others];c.hook={obj:primary,kind:'fish',startX:600,startY:450,originX:600,originY:450};rnd=roll;c.success();return before;}
let near=f('F002',645,452,'UNCOMMON','MEDIUM'),far=f('F003',880,460),rare=f('F004',612,453,'MYTHIC'),large=f('F005',621,443,'COMMON','LARGE'),old=cast(f('F001',490,200),[near,far,rare,large]);
assert.equal(save.owned.F001,2);assert.equal(save.owned.F002,1);assert.equal(save.catches-old.catches,2);assert.deepEqual(c.fish,[far,rare,large]);assert.equal(shown.at(-1)[1].netBonus,true);assert.equal(shown.at(-1)[1].qty,1);assert.equal(c.netCatchFx.actor.sp,near.sp);assert.equal(feverGained,2);
old=cast(f('F006',500,180),[far,rare,large]);assert.equal(save.catches-old.catches,1);assert.equal(shown.at(-1).length,1);
c.clearNetCatchFx();
old=cast(f('F007',500,180),[near],.9999);
assert.equal(save.catches-old.catches,1);assert.equal(c.fish[0],near);
assert.equal(save.owned.F002,old.owned.F002);assert.equal(shown.at(-1).length,1);
assert(c.netCatchFx.failed&&!c.netCatchFx.actor&&c.netCatchFx.attemptId===near.ecoId);
assert.equal(c.netCatchQueue.length,0);
c.clearNetCatchFx();
let boss={id:22,x:490,y:180};c.fish=[near];c.hum=[boss];c.hook={obj:boss,kind:'human',startX:600,startY:450};rnd=0;let before=save.catches;c.success();assert.equal(save.human['22'],1);assert.equal(save.catches-before,1);assert.equal(c.fish[0],near);assert.equal(shown.at(-1).length,1);
c.aquariumFishingActive=true;old=cast(f('F001',500,200,'COMMON','SMALL',{aquariumResident:true}),[f('F002',630,450,'COMMON','SMALL',{aquariumResident:true})]);assert.deepEqual(save.owned,old.owned);assert.equal(save.coins-old.coins,40);assert(shown.at(-1).every(x=>x.sale));c.aquariumFishingActive=false;
let baseCoins=save.coins;c.updateHelperSupport(.045);c.helperIncomeTimer=34.99;for(let i=0;i<10;i++)c.updateHelperSupport(.045);assert.equal(save.coins,baseCoins);assert.equal(c.helperIncomeTimer,34.99);
c.drag=true;panel=true;c.updateHelperSupport(.045);assert.equal(save.coins,baseCoins);panel=false;tune=true;c.updateHelperSupport(.045);assert.equal(save.coins,baseCoins);tune=false;dom.hidden=true;c.updateHelperSupport(.045);assert.equal(save.coins,baseCoins);dom.hidden=false;c.view='shop';c.updateHelperSupport(.045);assert.equal(save.coins,baseCoins);
c.view='fish';const paid=c.updateHelperSupport(.045);assert.equal(paid,c.helperGearStats().coins);assert.equal(save.coins-baseCoins,paid);assert.equal(signals.length,1);
c.helperIncomeTimer=34.99;save.gearEquipped.helper='jelly';c.updateHelperSupport(.045);assert(c.helperIncomeTimer<.05);assert.equal(save.coins-baseCoins,paid);
// Companion abilities preserve existing caps and affect actual fishing hooks.
save.gearEquipped.helper='ray';c.time=100;rnd=0;
assert(c.helperRescue({rarity:'RARE'}));assert(!c.helperRescue({rarity:'RARE'}));
c.time=125;assert(!c.helperRescue({rarity:'MYTHIC'}));assert(c.helperRescue({rarity:'COMMON'}));
save.gearEquipped.helper='crab';c.helperAbilityGear();save.gearEquipped.helper='ray';
assert(!c.helperRescue({rarity:'COMMON'}),'switching equipment cannot reset rescue cooldown');
save.gearEquipped.helper='octo';save.fever={ready:false};assert.deepEqual([c.helperFeverCharge(),c.helperFeverCharge(),c.helperFeverCharge(),c.helperFeverCharge()],[0,0,0,1]);
save.fever.ready=true;assert.equal(c.helperFeverCharge(),0);save.fever.ready=false;c.aquariumFishingActive=true;assert.equal(c.helperFeverCharge(),0);c.aquariumFishingActive=false;
save.gearEquipped.helper='drone';assert.equal(c.helperNetChance({chance:0}),0);assert.equal(c.helperNetChance({chance:.76}),.78);assert(c.helperNetChance({chance:.4})>.4);
for(const [cat,list] of Object.entries(ids))for(const id of list){const bytes=fs.readFileSync(path.join(__dirname,'assets','gear',cat+'-'+id+'.webp'));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');}
for(const [category,list] of [['helper-gear',ids.helper.slice(1)],['lure-gear',ids.octopus.slice(1)]])for(const id of list){const bytes=fs.readFileSync(path.join(__dirname,'assets','octopus',category,id+'.webp'));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');}
// Rigid net excursion: handle stays on tentacle; the actual fish remains
// at origin until scoop contact, inside mesh through hero mouth.
c.PLAYER_STAGE_DROP=46;c.castEasing=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)};c.mix=(a,b,p)=>a+(b-a)*p;c.mouthPos=()=>({x:500,y:140});
c.clearNetCatchFx();c.time=200;c.view='fish';
const actual=f('F013',690,470,'COMMON','MEDIUM');actual.ecoId=123;
c.beginNetCatchFx(actual,{id:'gold'});const first=c.netCatchFx;
assert.equal(first.actor.ecoId,123);assert.equal(first.actor.sp,actual.sp);
function nearNum(a,b,e=.01){return Math.abs(a-b)<e}
for(const fx of [first,{...first,x:1210,side:-1},{...first,x:670,y:660}]){
 const at=t=>c.netCatchPose(fx,t);
 for(let t=.02;t<3.25;t+=.025){
  const p=at(t),d=154*.45*p.opening*fx.side,e=154*.44*p.opening,cs=Math.cos(p.netAngle),sn=Math.sin(p.netAngle);
  assert(nearNum(p.netX+d*cs-e*sn,p.gripX)&&nearNum(p.netY+d*sn+e*cs,p.gripY),'Net handle pivot stays at tentacle');
  assert(p.held);
  if(t<1.36)assert(!p.carry&&p.fishVisible&&nearNum(p.fishX,fx.x)&&nearNum(p.fishY,fx.y));
  if(t>=1.36&&t<2.70)assert(p.carry&&p.fishVisible&&nearNum(p.fishX,p.netX)&&nearNum(p.fishY,p.netY));
  if(t<2.38)assert.equal(p.fishScale,1,'Never shrink fish underwater');
  if(t>=2.70)assert(!p.fishVisible&&!p.carry,'Fish disappears only after mouth transfer');
 }
 const down=at(1.039999),contact=at(1.36),up=at(1.679999);
 assert.equal(down.stage,'windup');assert.equal(contact.stage,'capture');assert.equal(up.stage,'capture');
 assert(nearNum(contact.netX,fx.x)&&nearNum(contact.netY,fx.y),'Rigid opening crosses actual fish');
 assert(Math.abs(up.netAngle-down.netAngle)>2.05,'Scoop swings about 120 degrees');
 for(const boundary of [.12,.78,1.04,1.36,1.68,2.38,2.70]){
  const before=at(boundary-1e-6),after=at(boundary+1e-6);
  assert(Math.hypot(before.netX-after.netX,before.netY-after.netY)<.01,'Continuous net at '+boundary);
  assert(Math.hypot(before.x-after.x,before.y-after.y)<.01,'Continuous helper at '+boundary);
 }
 const delivery=at(2.5),swallowed=at(2.6999),retreat=at(3.2499);
 assert.equal(delivery.stage,'deliver');assert(delivery.carry&&delivery.fishVisible&&nearNum(delivery.fishX,500)&&nearNum(delivery.fishY,140));
 assert(swallowed.fishScale<.03&&nearNum(swallowed.fishX,500)&&nearNum(swallowed.fishY,140));
 assert.equal(retreat.stage,'retreat');assert(nearNum(retreat.x,260)&&!retreat.fishVisible&&retreat.netAlpha<.01);
}
const splashes=[];c.waterFx={emit(...args){splashes.push(args)}};
for(const fx of [first,{...first,x:1210,side:-1}]){
 splashes.length=0;fx.diveSplash=false;fx.returnSplash=false;fx.lastSurface=null;
 for(let t=.02;t<3.25;t+=.02){c.time=200+t;c.observeNetSurface(fx,c.netCatchPose(fx,t))}
 assert.equal(splashes.length,2);assert.equal(splashes[0][0],'entry');assert.equal(splashes[1][0],'exit');
 for(const event of splashes){assert.equal(event[2],293);assert.equal(event[4],293);assert.equal(event[5].channel,'helperNet');assert.equal(event[5].scale,1.45);assert(event[1]>0&&event[1]<1280)}
}
// Misses have exactly the same swing and splashes, but no actor/transfer,
// and the helper returns directly to the perch with a stowed net.
for(const [x,side] of [[690,1],[1210,-1]]){
 c.clearNetCatchFx();c.time=200;
 const miss=f('F015',x,470);miss.ecoId=125;
 c.beginNetCatchFx(miss,{id:'gold'},true);const fx=c.netCatchFx;
 assert(fx.failed&&!fx.actor&&fx.side===side);
 const savedMouth=c.mouthPos;c.mouthPos=()=>{throw Error('Empty net must never compute mouth waypoint')};
 for(let t=.02;t<2.65;t+=.025){
  const p=c.netCatchPose(fx,t);
  assert(!p.carry&&!p.fishVisible&&p.failed);
  assert(!['deliver','retreat','return','capture'].includes(p.stage));
  const d=154*.45*p.opening*fx.side,e=154*.44*p.opening,cs=Math.cos(p.netAngle),sn=Math.sin(p.netAngle);
  assert(nearNum(p.netX+d*cs-e*sn,p.gripX)&&nearNum(p.netY+d*sn+e*cs,p.gripY));
 }
 const down=c.netCatchPose(fx,1.039999),up=c.netCatchPose(fx,1.679999),home=c.netCatchPose(fx,2.6499);
 assert.equal(up.stage,'miss');assert(Math.abs(up.netAngle-down.netAngle)>2.05);
 assert.equal(home.stage,'miss-return');assert(nearNum(home.x,260)&&nearNum(home.y,241)&&home.netAlpha<.01);
 for(const boundary of [.12,.78,1.04,1.36,1.68]){
  const a=c.netCatchPose(fx,boundary-1e-6),b=c.netCatchPose(fx,boundary+1e-6);
  assert(Math.hypot(a.netX-b.netX,a.netY-b.netY)<.01&&Math.hypot(a.x-b.x,a.y-b.y)<.01);
 }
 splashes.length=0;
 for(let t=.02;t<2.65;t+=.02){c.time=200+t;c.observeNetSurface(fx,c.netCatchPose(fx,t))}
 assert.deepEqual(splashes.map(x=>x[0]),['entry','exit']);
 c.time=200.4;c.beginNetCatchFx(miss,{id:'gold'},true);assert.equal(c.netCatchQueue.length,0);
 let signal='';c.window.octoSidekicksSignal=(s)=>{signal=s};
 c.time=202.66;c.advanceNetCatchFx();assert.equal(c.netCatchFx,null);assert.equal(signal,'netfailreturn');
 delete c.window.octoSidekicksSignal;c.mouthPos=savedMouth;
}
assert.match(src,/typeof netCatchFx!==['"]undefined['"]&&netCatchFx&&!netCatchFx.failed/);
c.clearNetCatchFx();c.time=200;c.beginNetCatchFx(actual,{id:'gold'});
const next=f('F014',760,540);next.ecoId=124;c.time=200.4;c.beginNetCatchFx(next,{id:'gold'});assert.equal(c.netCatchQueue.length,1);assert.equal(c.netCatchFx.actor.ecoId,123);
c.time=203.26;c.advanceNetCatchFx();assert.equal(c.netCatchFx.actor.ecoId,124);assert.equal(c.netCatchFx.start,c.time);
c.view='shop';c.advanceNetCatchFx();assert.equal(c.netCatchFx,null);assert.equal(c.netCatchQueue.length,0);
c.view='fish';
// Bounded visual swim pitch, mirrored heading, stationary easing and caps.
vm.runInContext(section('function updateFishSwimPitch(f,dx,dy,dt,visibleFacing){','function updateEcosystem(dt){'),c);
vm.runInContext(section('function fishRenderAngle(a,pose,sourceFacing){','function drawFishStripWarp'),c);
const angled={};for(let j=0;j<50;j++)c.updateFishSwimPitch(angled,.6,.3,.02);
assert(angled._hfSwimPitch>.10&&angled._hfSwimPitch<=.20944);
for(const face of [-1,1])for(const source of [-1,1])assert.equal(Math.sign(c.fishRenderAngle(angled,{sx:face/source,tilt:0},source)),face);
for(let j=0;j<50;j++)c.updateFishSwimPitch(angled,-.6,-.3,.02,-1);assert(angled._hfSwimPitch<-.10);
assert.equal(Math.sign(c.fishRenderAngle(angled,{sx:-1,tilt:0},1)),1);
for(let j=0;j<80;j++)c.updateFishSwimPitch(angled,0,0,.02);assert(Math.abs(angled._hfSwimPitch)<.001);
assert(Math.abs(c.fishRenderAngle({_hfSwimPitch:.20944},{sx:1,tilt:.045},1))<=.20944);
assert.equal(c.fishRenderAngle({_hfSwimPitch:.2,spriteAction:'hooked'},{sx:1,tilt:0},1),0);
// Both visible headings and slopes; forward remains 12 degrees, while
// tail-first travel damps (no discontinuity) into a 2-degree drift.
for(const face of [-1,1])for(const vertical of [-1,1]){
 const swimmer={dir:-face,_hfFacing:-face,_hfSwimPitch:0};
 c.fishRenderAngle(swimmer,{sx:face,tilt:0},1);
 assert.equal(swimmer._hfVisualFacing,face); // not stale AI target
 for(let j=0;j<50;j++)c.updateFishSwimPitch(swimmer,face*.6,vertical*.6,.02);
 assert(Math.abs(swimmer._hfSwimPitch)>.19);
 const forward=swimmer._hfSwimPitch;
 c.updateFishSwimPitch(swimmer,-face*.6,vertical*.6,.02);
 assert(Math.abs(swimmer._hfSwimPitch)>.12&&Math.abs(swimmer._hfSwimPitch)<Math.abs(forward));
 for(let j=0;j<80;j++)c.updateFishSwimPitch(swimmer,-face*.6,vertical*.6,.02);
 assert(Math.abs(swimmer._hfSwimPitch)>.032&&Math.abs(swimmer._hfSwimPitch)<.035);
 assert.equal(Math.sign(c.fishRenderAngle(swimmer,{sx:face,tilt:0},1)),face*vertical);
 // Actual aquarium yaw takes precedence over its desired direction.
 const exhibit={dir:-face,_hfVisualFacing:-face};
 for(let j=0;j<50;j++)c.updateFishSwimPitch(exhibit,-face*.6,vertical*.6,.02,face);
 assert(Math.abs(exhibit._hfSwimPitch)<.035);
 const verticalOnly={dir:face};
 for(let j=0;j<50;j++)c.updateFishSwimPitch(verticalOnly,0,vertical*.6,.02);
 assert(Math.abs(verticalOnly._hfSwimPitch)>.19);
 for(let j=0;j<50;j++)c.updateFishSwimPitch(swimmer,face*.6,vertical*.6,.02);
 assert(Math.abs(swimmer._hfSwimPitch)>.19);
}
let fever=section('function activateOctoFever(){','// Keep line attached to stationary suction bait');assert.match(fever,/var n=1;/);assert.doesNotMatch(fever,/captured\?1\+\(net/);
console.log('PASS gear growth: stable IDs/legacy ranks, roles/caps, actual net actor, absent candidate, roll failure, boss singular, aquarium sale, active-only helper, 18 WebP art, Fever singular.');
