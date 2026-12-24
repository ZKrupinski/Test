'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(source);
function block(a,b){const start=source.indexOf(a),end=source.indexOf(b,start);assert(start>=0&&end>start,a);return source.slice(start,end);}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const scene={Math,W:1280,H:720,WATER_SURFACE_Y:290,clamp,mix,
 castEasing(t){t=clamp(t,0,1);return t*t*(3-2*t)},
 rodTip(now){return{x:640+Math.sin(now*2)*2,y:160+Math.cos(now*1.7)*2}},
 mouthPos(now){return{x:385+Math.sin(now)*.5,y:168}},
};
vm.createContext(scene);
vm.runInContext(block('var FEVER_IMPACT_END=','function drawFeverVortex(')+
 block('function swallowPoint(','function drawSwallowCreature(')+
 block('function feverReelState(','function feverReturnResistantFish('),scene);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let cases=0,worst=0;
for(const radius of [100,142,220,350])for(const count of [1,3,6,12])
 for(const center of [[640,450],[120,343],[1160,605]]) {
 const [x,y]=center;
 const caught=Array.from({length:count},(_,i)=>({x:clamp(x+Math.cos(i*2*Math.PI/count)*radius*.92,60,1220),
 y:clamp(y+Math.sin(i*2*Math.PI/count)*radius*.92,310,660),size:1.2+i%3*.1,vx:i%2?-50:50,phase:i*.3,willEscape:i%3===0,escapeDir:i%2?-1:1}));
 const fx={x,y,radius,caught,suctionEnd:1.05,reelStart:1.37,elapsed:0,duration:4.26};
 for(let i=0;i<count;i++){
  const entity=caught[i], at=t=>scene.feverTossPoint(entity,{...fx,elapsed:t},i,10+t);
  let p=at(0);assert(dist(p,entity)<1e-8);assert.equal(p.scale,1);
  const release=fx.reelStart+.82;
  for(const t of [.06,.55,fx.reelStart,release,release+.72*.96]){
   if(t===release+.72*.96&&!entity.willEscape)continue;
   const a=at(t-1e-6),b=at(t+1e-6);
   assert(dist(a,b)<.03,'position discontinuity at '+t+': '+dist(a,b));
   assert(Math.abs(a.rotation-b.rotation)<.001,'rotation discontinuity '+t);
   if(t<=release)assert.equal(a.facing,b.facing,'facing changed during gathering/lift');
  }
  let prior=at(0),initial=dist(prior,at(.55));
  for(let f=1;f<=33;f++){
   const pose=at(f/60);let step=dist(prior,pose);worst=Math.max(worst,step);
   assert(step<Math.max(15,initial*.14),'60Hz gather jumped: '+step);
   assert.equal(pose.scale,1);prior=pose;
  }
  assert.equal(at(.3).phase,'gather');assert.equal(at(.56).phase,'held');
  assert.equal(at(release-.01).scale,1);
  if(entity.willEscape){assert.equal(at(release+.72*.96+.01).phase,'escape');assert.equal(at(release+.73).scale,1);}
  else {assert.equal(at(release+.73).done,true);}
  cases++;
 }
}
for(let i=0;i<=100;i++){const t=i/100;let q=scene.feverThrowProgress(t);assert(q>=0&&q<=1);if(t>=.18)assert.equal(q,t);}
assert.equal(scene.feverCatchGatherProgress({elapsed:.06}),0);
assert.equal(scene.feverCatchGatherProgress({elapsed:.55}),1);
console.log('PASS: '+cases+' fish paths across 4 radii, 4 group sizes and 3 positions; zero indicated phase jumps, original scale and mouth/escape timing; maximum 60Hz pull step '+worst.toFixed(2)+'px');
