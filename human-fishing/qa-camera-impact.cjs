'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const fx=fs.readFileSync(path.join(__dirname,'fx-shader.js'),'utf8');
const prefs={matches:false};let panel=false;
let foley=[],haptics=[];
const env={window:{matchMedia:()=>prefs},navigator:{vibrate:p=>{haptics.push(p);return true}},time:1,view:'fish',W:1280,H:720,introEntrance:{active:false},$:()=>({classList:{contains:()=>panel}}),mouthPos:()=>({x:500,y:140}),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),castEasing:p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)},playFoley:k=>foley.push(k)};
vm.createContext(env);vm.runInContext(html.slice(html.indexOf('var vibrations={screen:'),html.indexOf('function checkBaitBrush()')),env);
const kinds=Object.keys(env.vibrationPresets);
const reset=()=>{env.clearFishingCamera();env.time+=1;env.vibrations.lastBrush=env.vibrations.lastWeakspot=env.vibrations.lastSwallow=-10};
function camera(){const a=env.fishingCamera();assert(a.scale>=1&&a.scale<=1.07);assert(a.tx<=1e-8&&a.ty<=1e-8);assert(a.tx+1280*a.scale>=1280-1e-8&&a.ty+720*a.scale>=720-1e-8,'No exposed border');return a;}
for(const fps of [24,30,60,90,120])for(const kind of kinds){reset();const t=env.time;assert(env.vibrationPulse(kind));let positive=false,negative=false,peak=0;for(let i=0;i<=Math.ceil(.35*fps);i++){env.time=t+i/fps;const shake=env.vibrationOffset('screen'),a=camera();peak=Math.max(peak,a.scale);positive ||= shake.x>0.01||shake.y>0.01;negative ||= shake.x<-.01||shake.y<-.01;}assert(positive||negative,kind+' '+fps+'fps visible pulse');if(fps>=30&&env.vibrationPresets[kind].duration>=.11)assert(positive&&negative,kind+' '+fps+'fps oscillation');assert.equal(camera().scale,1);if(kind==='bite')assert(peak>=1.045,'Visible catch close-up');else assert(peak<1.016,'Tiny regular-event overscan only');}
reset();const t=env.time;env.vibrationPulse('bite');env.time=t+.09;let a=camera();assert(a.scale>=1.05);assert(Math.abs(a.tx+500*(a.scale-1))<5,'Zoom focuses the octopus mouth');assert(Math.abs(a.ty+140*(a.scale-1))<5);
for(const kind of ['cast','grab','miss','reel','feverPull']){reset();const a=foley.length,b=haptics.length;env.vibrationPulse(kind);assert.equal(foley.length,a);assert.equal(haptics.length,b);}
reset();env.vibrationPulse('bite');env.time+=.07;prefs.matches=true;assert.equal(camera().scale,1);prefs.matches=false;panel=true;assert.equal(camera().scale,1);panel=false;assert.equal(camera().scale,1);
reset();env.vibrationPulse('bite');env.view='gear';assert.equal(camera().scale,1);env.view='fish';assert.equal(camera().scale,1);
reset();for(let i=0;i<18;i++)env.vibrationPulse('pull');env.time+=.02;camera();assert(env.vibrations.screen.length<=5);
assert.match(html,/ctx\.translate\(cameraVibration\.tx,cameraVibration\.ty\);\s*ctx\.scale\(cameraVibration\.scale,cameraVibration\.scale\);[\s\S]*?fxShader\.beginFrame\(cameraVibration\)/);
assert.match(fx,/painter\.translate\(camera\.tx\|\|0,camera\.ty\|\|0\);\s*painter\.scale\(camera\.scale\|\|1,camera\.scale\|\|1\)/);
console.log('PASS: '+kinds.length*5+' sampled event/frame-rate combinations; bounded alternating shake, no exposed borders, catch-only zoom, reduced motion, menu reset, matching FX matrix and no added audio/haptics.');
