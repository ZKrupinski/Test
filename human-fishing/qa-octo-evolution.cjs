'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const start=html.indexOf('var evolutionSkills=['),end=html.indexOf('\nfunction renderTankSide',start);
const src=html.slice(start,end);assert(start>0&&end>start);
const c={save:{up:[2,1,3],coins:1234,catches:0,owned:{},fever:{activations:0}},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),document:{addEventListener(){}},view:'grow',Math,Array,Number};
vm.createContext(c);vm.runInContext(src,c);
assert.equal(c.evolutionSkills.length,8);
assert.deepEqual(Array.from(c.save.up),[2,1,3]);
for(let i=3;i<8;i++)assert.equal(c.evolutionUnlocked(i),false);
c.save.catches=12;assert(c.evolutionUnlocked(3));assert(!c.evolutionUnlocked(5));
c.save.catches=80; c.save.owned=Object.fromEntries(Array.from({length:12},(_,i)=>['F'+i,1]));c.save.fever.activations=4;
for(let i=0;i<8;i++)assert(c.evolutionUnlocked(i));
c.save.evolution={levels:[1,9,3,-1,5],equipped:['grip','grip','dance','master','bad']};
const e=c.evolutionState();assert.deepEqual(Array.from(e.levels),[1,5,3,0,5]);assert.deepEqual(Array.from(e.equipped),['grip','dance','master','power','sense']);assert.equal(c.evolutionActive('grip'),5);assert.equal(c.evolutionActive('ink'),0);
assert.equal(c.evolutionCapacity(),5);assert.equal(c.evolutionGrowthLevel(),21);
assert.equal(c.evolutionPassive(0),2);assert.equal(c.evolutionPassive(1),1);assert.equal(c.evolutionPassive(2),0);
c.aquariumFishingActive=true;assert.equal(c.evolutionActive('grip'),0);assert.equal(c.evolutionPassive(0),2);c.aquariumFishingActive=false;
const original=c.save.up; c.save.up=[0,0,0];
for(const [ranks,cap] of [[0,2],[2,2],[3,3],[9,3],[10,4],[19,4],[20,5],[25,5]]){
 const levels=Array.from({length:5},(_,i)=>Math.max(0,Math.min(5,ranks-i*5)));
 c.save.evolution={_version:2,levels,equipped:[]};
 assert.equal(c.evolutionGrowthLevel(),ranks+1);assert.equal(c.evolutionCapacity(),cap);
}
c.save.up=original;
// A v2 reload must not auto-equip a passive the player deliberately removed.
c.save.evolution={_version:2,levels:[1,1,0,0,0],equipped:['ink','grip']};
assert.deepEqual(Array.from(c.evolutionState().equipped),['ink','grip']);
assert.deepEqual([0,1,2].map(i=>c.evolutionPassive(i)),[0,0,0]);
// Legacy migration retains explicitly equipped skills, fills only spare slots.
c.save.evolution={_version:1,levels:[1,1,0,0,0],equipped:['ink','grip']};
assert.deepEqual(Array.from(c.evolutionState().equipped),['ink','grip','power']);
assert.equal(c.evolutionPassive(0),2);assert.equal(c.evolutionPassive(1),0);
// Active sense actually expands only the mouth ellipse, not its center.
c.humanPoseGeometry=()=>({mouth:{x:100,y:200,rx:10,ry:8,facing:1}});
c.isBossHumanId=()=>false;
const mouthStart=html.indexOf('function humanMouthWeakspot('),mouthEnd=html.indexOf('function humanBodyContact(',mouthStart);
vm.runInContext(html.slice(mouthStart,mouthEnd),c);
const inactive=c.humanMouthWeakspot({id:0},0);
c.save.evolution={_version:2,levels:[1,1,0,0,0],equipped:['sense']};
const active=c.humanMouthWeakspot({id:0},0);
assert.equal(active.x,inactive.x);assert.equal(active.y,inactive.y);
assert.ok(Math.abs(active.rx-inactive.rx-1.4)<1e-9);assert.ok(Math.abs(active.ry-inactive.ry-1.4)<1e-9);


c.save.evolution={levels:[1,2,3,5,5],equipped:['combo','master']};c.evolutionState();
assert.deepEqual(Array.from({length:8},()=>c.evolutionComboReward(100)),[100,100,100,130,100,100,100,130]);
c.evolutionComboReward(100);c.evolutionResetAttempt();assert.equal(c.evoCombo,0);
assert.equal(c.evolutionCost(0),220);assert.equal(c.evolutionCost(3),310);assert.equal(c.evolutionValue(4,5),'20%');
assert.equal(c.evolutionValue(7,5),'60%');
assert.match(html,/evolutionPassive\(0\)\*\.08/);assert.match(html,/evolutionPassive\(1\)\*1\.4/);assert.match(html,/evolutionPassive\(2\)\*4/);
assert.match(html,/hook\.willEscape&&grip&&Math\.random\(\)<grip\*\.04/);
assert.match(html,/savedFish\.inkSlowUntil=eco\.t\+1\+fx\.inkLevel\*\.6/);
assert.match(html,/evoStill>=\.65/);assert.match(html,/reward=evolutionComboReward\(reward\)/);
assert.match(html,/Math\.random\(\)<master\*\.12/);
assert.match(html,/#panel\.open:has\(#octoEvolution\).*overflow:hidden/);
assert.match(html,/evolution-icons\.webp/);assert.match(html,/evolution-hero\.webp/);
assert.equal(c.save.coins,1234);assert.deepEqual(Array.from(c.save.up),[2,1,3]);
console.log('PASS: legacy preservation, 5 unlocks, sane save normalization, 2→3→4→5 equipped slots, selectable legacy passives, 4-catch combo/restart, aquarium exclusion, 5 real runtime effect hooks');
