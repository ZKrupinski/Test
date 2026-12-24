'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=__dirname,html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const art=fs.readFileSync(path.join(root,'assets/octopus/bait/hanging_baits10_v3.webp'));
assert.equal(art.toString('ascii',0,4),'RIFF');assert.equal(art.toString('ascii',8,12),'WEBP');
assert.equal(art.toString('ascii',12,16),'VP8X');assert(art[20]&0x10,'Alpha channel');
assert.equal(art.readUIntLE(24,3)+1,1680);assert.equal(art.readUIntLE(27,3)+1,168);
assert.equal((html.match(/hanging_baits10_v3\.webp\?v=20261224-painted-baits/g)||[]).length,2,'Same asset in gear and world');
let draws=0,blits=[];
const g={drawImage(){draws++}};
const scene={Math,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),castEasing:p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)},document:{createElement:()=>({getContext:()=>g})},
 hangingBaitAtlas:{ready:true,naturalWidth:1680,naturalHeight:168},
 danglingBaitPosition:()=>({jointX:400,jointY:450,angle:.37}),
 selectedGear:()=>({tier:scene.testTier}),vibrationOffset:()=>({x:0,y:0}),
 ctx:{save(){},restore(){},translate(...args){scene.anchor=args},rotate(a){scene.angle=a},drawImage(...args){blits.push(args)}}};
vm.createContext(scene);
vm.runInContext(html.slice(html.indexOf('var baitMotionCache='),html.indexOf('function drawBaitAbovePlayer(now){')),scene);
for(let tier=0;tier<10;tier++){
 assert.equal(scene.baitMotionProfiles[tier].rate>0,true);
 const oldDraws=draws,s=scene.baitMotionAtlas(tier);assert.equal(s.width,168);assert.equal(s.height,2016);
 assert.equal(draws-oldDraws,12*24);assert.equal(scene.baitMotionAtlas(tier),s);assert.equal(draws-oldDraws,12*24,'Frame cache prevents per-frame processing');
 assert.equal(new Set(Array.from({length:180},(_,i)=>scene.baitMotionFrame(tier,i/60))).size,12,'All frames visible in 3 sec');
 for(let f=0;f<12;f++){
  const eye=scene.baitMotionStrip(tier,f,16),catchCenter=scene.baitMotionStrip(tier,f,100);
  assert.equal(eye.scale,1);assert(Math.abs(eye.dx)===0);assert(Math.abs(catchCenter.dx)===0);assert(catchCenter.scale>=.90);
 }
 scene.testTier=tier;const before=blits.length;scene.drawDanglingBait(.4);
 assert.equal(blits.length-before,1,'Exactly one draw per animated bait');
 assert.deepEqual(scene.anchor,[400,450]);assert.equal(scene.angle,.37);
 const b=blits.at(-1);assert.equal(b[5],-80/168*82);assert.equal(b[6],-16/168*82);assert.equal(b[7],82);assert.equal(b[8],82);
}
console.log('PASS: 10 transparent painted baits, 120 cached frames, fixed hook pivot and physical contact zone; one sprite draw per frame, same gear artwork.');
