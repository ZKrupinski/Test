const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const inline=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
new vm.Script(inline);
function part(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start,a);return html.slice(start,end)}
function el(){const x=new Set();return {dataset:{},children:[],style:{},classList:{toggle:(n,v)=>v?x.add(n):x.delete(n),add:n=>x.add(n),remove:n=>x.delete(n),contains:n=>x.has(n)}}}
let elements={},q=[],released=0,persisted=0;
const $=id=>elements[id]??=el();
$('feverLampRow').children=Array.from({length:6},()=>el());$('feverLampRow')._lampArt=['off','lit','ready'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const s={console,Math:Object.create(Math),$,clamp,W:1280,H:720,WATER_SURFACE_Y:260,view:'fish',save:{fever:{count:0,ready:false,total:0,activations:0},shop:{rod:0},catches:0,rodMotionOverrides:{cork:{back:2.4}}},perfectFeverRun:{clean:true,successfulCasts:0},selectedGear:cat=>({id:'cork',tier:0}),gearLevel:()=>0,baitTrait:()=>({}),octoStats:()=>({radius:100,chance:.5}),prepareFeverLampArt:()=>{},playFoley:()=>{},vibrationPulse:()=>{},spawnParticles:()=>{},bob:{x:600,y:420},persist:()=>persisted++,setTimeout:f=>q.push(f),window:{},canvas:{classList:el().classList,setPointerCapture(){}},introEntrance:{active:false},hook:null,feverFx:null,catchFx:null,escapeFx:null,octoGroggy:0,cast:{active:false,sinkActive:false},lureRecovery:{active:false},drag:false,time:1,resizePointer:e=>({x:e.x,y:e.y}),stopCatchShowcase:()=>{},aquariumTapFish:()=>{},playerOctoCue:()=>{},PLAYER_ANIM_RATE:1,release:()=>released++};
vm.createContext(s);vm.runInContext(part('var feverEarlyReveal=null;','function catchProbability(')+part('var joystick={active:false','function rodTip(now)')+part('var rodMotionPresets={','function rodCurve('),s);
function lamps(){return $('feverLampRow').children.map(i=>Number(i.dataset.state))}
for(const n of [3,4,5]){
 s.save.fever={count:n-1,ready:false,total:100,activations:7};s.Math.random=()=>0;s.recordFeverCapture(1);
 assert.equal(s.save.fever.ready,true);assert.equal($('feverHud').classList.contains('ready'),false);
 assert.deepEqual(lamps(),Array.from({length:6},(_,i)=>i<n?1:0));
 for(let j=n;j<6;j++){q.shift()();assert.equal(lamps()[j],2);}
 q.shift()();assert.deepEqual(lamps(),[2,2,2,2,2,2]);assert($('feverHud').classList.contains('ready'));
}
s.save.fever={count:5,ready:false,total:100,activations:7};s.Math.random=()=>.99;s.recordFeverCapture(1);assert.deepEqual(lamps(),[2,2,2,2,2,2]);assert.equal(q.length,0);
s.save.fever={count:2,ready:false,total:100,activations:7};s.recordFeverCapture(1);assert.deepEqual(lamps(),[1,1,1,0,0,0]);assert.equal(s.save.fever.ready,false);
s.view='gear';s.updateFeverHud();assert.equal($('feverHud').style.display,'none');s.view='fish';s.updateFeverHud();assert.equal($('feverHud').style.display,'');
s.Math.random=()=>0;s.recordFeverCapture(1);assert(s.save.fever.ready);s.resetFeverForStage();assert.equal(s.save.fever.count,0);assert.equal(s.save.fever.ready,false);assert.equal(s.save.fever.total,102);assert.equal(s.save.fever.activations,7);while(q.length)q.shift()();assert.deepEqual(lamps(),[0,0,0,0,0,0]);
const event=(type,x,y,button=0)=>({pointerType:type,pointerId:5,x,y,button,preventDefault(){}});
s.onBaitPointerMove(event('mouse',900,500));assert.equal(s.joystick.id,'mouse-direct');assert(!$('virtualJoystick').classList.contains('visible'));
for(let i=0;i<360;i++)s.updateJoystick(1/60);
assert(Math.abs(s.bob.x-900)<5, s.bob.x);assert(Math.abs(s.bob.y-500)<5,s.bob.y);
s.onBaitPointerDown(event('mouse',900,500));s.onBaitPointerUp(event('mouse',900,500));assert.equal(released,1);
s.onBaitPointerDown(event('mouse',900,500,2));s.onBaitPointerUp(event('mouse',900,500,2));assert.equal(released,1);
s.cast.active=true;s.onBaitPointerMove(event('mouse',300,500));assert(!s.joystick.active);s.cast.active=false;
s.onBaitPointerDown(event('touch',750,280));assert(!s.joystick.active);
s.onBaitPointerDown(event('touch',750,490));assert($('virtualJoystick').classList.contains('visible'));
s.onBaitPointerMove(event('touch',820,490));s.onBaitPointerUp(event('touch',820,490));assert.equal(released,2);
assert(!$('virtualJoystick').classList.contains('visible'));
const ids=['cork','bamboo','marine','carbon','titan','abyss'];assert.equal(s.rodMotionSettings({id:'cork'}).back,1.05);assert.equal(new Set(ids.map(id=>JSON.stringify(s.rodMotionSettings({id})))).size,6);
assert(html.includes("if(zone!==selectedZone)resetFeverForStage()"));assert(html.includes('.stage:has(#panel.open) #feverHud'));
assert(html.includes('hidden inert id="rodTuneToggle"'));assert(html.includes('hidden inert type="button" id="motionTuneToggle"'));
console.log('PASS: JS parse; early 3/4/5 sequential, normal six, failed roll, UI hide, stage resets incl stale timer and lifetime stats; mouse click/right click, convergence and cast gate; mobile drag; six automatic rod presets');
