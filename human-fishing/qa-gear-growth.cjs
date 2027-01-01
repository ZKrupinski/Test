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
old=cast(f('F007',500,180),[near],.9999);assert.equal(save.catches-old.catches,1);assert.equal(c.fish[0],near);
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
// Net excursion follows the actual reserved actor; no visual-only effect
// changes the odds/reward, and cancellation never leaves the helper absent.
c.PLAYER_STAGE_DROP=46;c.castEasing=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)};c.mix=(a,b,p)=>a+(b-a)*p;c.mouthPos=()=>({x:500,y:140});
vm.runInContext(section('function swallowPoint(sx,sy,mouth,p){','function drawSwallowCreature'),c);
c.clearNetCatchFx();c.time=200;c.view='fish';
const actual=f('F013',690,470,'COMMON','MEDIUM');actual.ecoId=123;
c.beginNetCatchFx(actual,{id:'gold'});const first=c.netCatchFx;
assert.equal(first.actor.ecoId,123);assert.equal(first.actor.sp,actual.sp);
let p=c.netCatchPose(first,.05);assert.equal(p.stage,'anticipate');assert.equal(p.x,260);assert(!p.carry&&p.held);assert(Math.hypot(p.netX-p.x,p.netY-p.y)<100);
p=c.netCatchPose(first,.45);assert.equal(p.stage,'dive');assert(p.x>260&&!p.carry&&p.held);
p=c.netCatchPose(first,.91);assert.equal(p.stage,'capture');assert(p.carry);assert.equal(p.fishX,690);assert.equal(p.fishY,470);
const preContact=c.netCatchPose(first,.779999),endDive=c.netCatchPose(first,.78),startRet=c.netCatchPose(first,1.02);
assert(Math.hypot(preContact.netX-endDive.netX,preContact.netY-endDive.netY)<.01,'Held net meets the actual fish without a pop');
assert(Math.hypot(endDive.x-startRet.x,endDive.y-startRet.y)<1e-8);
p=c.netCatchPose(first,1.34);assert.equal(p.stage,'return');assert(p.carry);assert(p.y<endDive.y&&p.y>241);
const endRet=c.netCatchPose(first,1.699999),deliver=c.netCatchPose(first,1.70);
assert(Math.hypot(endRet.netX-deliver.netX,endRet.netY-deliver.netY)<.01,'Carry-to-toss must be continuous');
assert.equal(deliver.stage,'deliver');assert.equal(deliver.x,260);assert(!deliver.carry&&!deliver.held);
p=c.netCatchPose(first,2.13);assert(Math.hypot(p.fishX-500,p.fishY-140)<2&&p.fishScale<.2);
const next=f('F014',760,540);next.ecoId=124;c.time=200.4;c.beginNetCatchFx(next,{id:'gold'});assert.equal(c.netCatchQueue.length,1);assert.equal(c.netCatchFx.actor.ecoId,123);
c.time=202.15;c.advanceNetCatchFx();assert.equal(c.netCatchFx.actor.ecoId,124);assert.equal(c.netCatchFx.start,c.time);
c.view='shop';c.advanceNetCatchFx();assert.equal(c.netCatchFx,null);assert.equal(c.netCatchQueue.length,0);
c.view='fish';
// Bounded visual swim pitch, mirrored heading, stationary easing and caps.
vm.runInContext(section('function updateFishSwimPitch(f,dx,dy,dt){','function updateEcosystem(dt){'),c);
vm.runInContext(section('function fishRenderAngle(a,pose,sourceFacing){','function drawFishStripWarp'),c);
const angled={};for(let j=0;j<50;j++)c.updateFishSwimPitch(angled,.6,.3,.02);
assert(angled._hfSwimPitch>.10&&angled._hfSwimPitch<=.20944);
for(const face of [-1,1])for(const source of [-1,1])assert.equal(Math.sign(c.fishRenderAngle(angled,{sx:face/source,tilt:0},source)),face);
for(let j=0;j<50;j++)c.updateFishSwimPitch(angled,-.6,-.3,.02);assert(angled._hfSwimPitch<-.10);
assert.equal(Math.sign(c.fishRenderAngle(angled,{sx:-1,tilt:0},1)),1);
for(let j=0;j<80;j++)c.updateFishSwimPitch(angled,0,0,.02);assert(Math.abs(angled._hfSwimPitch)<.001);
assert(Math.abs(c.fishRenderAngle({_hfSwimPitch:.20944},{sx:1,tilt:.045},1))<=.20944);
assert.equal(c.fishRenderAngle({_hfSwimPitch:.2,spriteAction:'hooked'},{sx:1,tilt:0},1),0);
let fever=section('function activateOctoFever(){','// Keep line attached to stationary suction bait');assert.match(fever,/var n=1;/);assert.doesNotMatch(fever,/captured\?1\+\(net/);
console.log('PASS gear growth: stable IDs/legacy ranks, roles/caps, actual net actor, absent candidate, roll failure, boss singular, aquarium sale, active-only helper, 18 WebP art, Fever singular.');
