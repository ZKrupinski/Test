/* Character-action regression test: no live images/network needed. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('human-fishing/assets/octopus/octopus-sidekicks.js','utf8');
const root={},loaded=[];
class FakeImage{
 constructor(){this.ready=false;this.packed=null;this.naturalWidth=640;this.naturalHeight=640;loaded.push(this)}
 set src(x){this._src=x}
 get src(){return this._src}
}
vm.runInNewContext(source,{window:root,Image:FakeImage,console,Math,Number},{filename:'octopus-sidekicks.js'});
assert.equal(typeof root.drawOctopusSidekicks,'function');
assert.equal(typeof root.octoSidekicksObserve,'function');
assert.equal(typeof root.octoSidekicksSignal,'function');
  assert.equal(typeof root.octoSidekicksSupport,'function');
const ctx={drawImage(){},save(){},restore(){},translate(){},rotate(){},scale(){}};
function step(t,state){if(state)root.octoSidekicksObserve(state,t);root.drawOctopusSidekicks(ctx,t);return root.octoSidekicksInfo()}
const states={view:'fish',lure:false,near:false,hook:false,fever:false,casting:false};
let s=step(0,states);
assert.equal(s.length,1,'Purple cheerleader removed, only the red companion stays');
assert.equal(s[0].name,'빨간 문어');
assert.equal(s[0].state,'idle');
assert.equal(s[0].x,210);
assert.ok(!source.includes("name:'보라 문어'"),'Purple companion must not be instantiated');
assert.ok(!source.includes("purple[name]=load("),'Do not preload retired purple companion sheets');
s=step(2,{...states,casting:true});assert.equal(s[0].state,'cast');
s=step(4,{...states,hook:true});assert.equal(s[0].state,'bite');
root.octoSidekicksCatch(6,{rare:true});
s=step(7);assert.equal(s[0].state,'catch');
assert.ok(['gorge','eat','snack','chew','open','victory'].includes(s[0].action));
root.octoSidekicksFail(11);s=step(11.8);assert.equal(s[0].state,'fail');
s=step(15,{...states,fever:true});assert.equal(s[0].state,'fever');
assert.equal(s[0].action,'swim');
step(19,{...states,fever:false});
const passiveActions=new Set();
for(let t=22;t<110;t+=.27){
 s=step(t,states);
 for(const f of s)if(f.state==='idle')passiveActions.add(f.action);
}
assert.ok(passiveActions.has('idle'));
assert.ok(passiveActions.has('bait'));
assert.ok(passiveActions.has('idle_alt'));
assert.equal(passiveActions.has('swim'),false);
root.octoSidekicksSupport(115,4);
  assert.equal(step(115.2,states)[0].state,'support',
   'Upgraded support must play on the ORIGINAL red cheering sprite');
  root.octoSidekicksSignal('entrance',120);
const introFriends=step(120.2,states);
assert.equal(introFriends.length,1,'Only one red companion can join the intro');
assert.equal(introFriends[0].state,'entrance','Red companion must travel with the hero');
assert.equal(introFriends[0].action,'swim','Red companion uses its original swim row');
assert.equal(step(122.5,states)[0].state,'idle','Companions must return to idle after entrance');
// Each illustrated equipped companion replaces the red original in the
// same place, and responds with actual anticipation/action/cheer/idle cels.
let blit;
ctx.drawImage=(...args)=>{blit=args};
for(const [i,id] of ['shrimp','jelly','ray','octo','drone'].entries()){
 const atlas=root.octoSidekicksLoad(id);atlas.ready=true;atlas.naturalWidth=atlas.naturalHeight=512;
 const t=130+i*4;root.octoSidekicksSelect(id,t);
 root.octoSidekicksSignal('ability',t,{id});
 for(const [offset,frame] of [[.05,1],[.27,2],[.8,3],[1.3,0]]){
  const f=step(t+offset,states)[0];
  assert.equal(f.equippedId,id);assert.equal(f.source,'equipped-sprite');assert.equal(f.frame,frame);
  assert.equal(blit[0],atlas);assert.equal(blit[1],frame%2*256);assert.equal(blit[2],Math.floor(frame/2)*256);
  assert.equal(blit[5],194);assert.equal(blit[7],132);assert.equal(blit[8],132);
  assert(Math.abs(blit[6]+230/256*132-259)<1e-6);
 }
}
// Selected diver uses the same painted character at the actual excursion
// midpoint, not another companion on the shore.
for(const id of ['shrimp','jelly','ray','octo','drone']){
 root.octoSidekicksSelect(id,158);const transforms=[];ctx.translate=(x,y)=>transforms.push([x,y]);
 root.octoSidekicksDrawNet(ctx,158.3,{stage:'capture',x:710,y:489,tilt:.1});
 const f=root.octoSidekicksInfo()[0];assert.equal(f.equippedId,id);assert.equal(f.state,'net-capture');assert.equal(f.frame,2);
 assert.deepEqual(transforms[0],[710,489]);assert.equal(blit[0],root.octoSidekicksLoad(id));
}
for(const id of ['shrimp','jelly','ray','octo','drone']){
 root.octoSidekicksSelect(id,159);
 const apology=loaded.find(im=>im.src&&im.src.includes('/helper-gear/'+id+'-apology.webp'));
 assert(apology,'Dedicated apology resource preloaded: '+id);apology.ready=true;apology.naturalWidth=apology.naturalHeight=256;
 for(const stage of ['miss','miss-return']){
  root.octoSidekicksDrawNet(ctx,159.3,{stage,x:680,y:410,tilt:.08,failed:true});
  const f=root.octoSidekicksInfo()[0];assert.equal(f.action,'fail');assert.equal(f.actual,'apology');
  assert.equal(f.source,'equipped-apology');assert.equal(blit[0],apology);
  assert.equal(blit[7],132);assert.equal(blit[8],132);assert(Math.abs(blit[6]+230/256*132-259)<1e-6);
 }
 root.octoSidekicksSignal('netfailreturn',159.5);
 const f=step(159.6,states)[0];assert.equal(f.state,'netfailreturn');assert.equal(f.action,'fail');assert.equal(f.source,'equipped-apology');
 // A later successful sweep must override a previous apology immediately.
 root.octoSidekicksDrawNet(ctx,159.7,{stage:'capture',x:710,y:489,tilt:.1});
 assert.equal(root.octoSidekicksInfo()[0].source,'equipped-sprite');
 const bytes=fs.readFileSync('human-fishing/assets/octopus/helper-gear/'+id+'-apology.webp');
 assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
}
root.octoSidekicksSelect('crab',160);assert.equal(step(160,states)[0].kind,'red');
const files=['purple_idle_v2.webp','purple_excited.webp','purple_toss.webp','purple_gorge.webp',
 'purple_snack.webp','purple_victory.webp','purple_fail_v2.webp','purple_swim.webp'];
const player=fs.readFileSync('human-fishing/index.html','utf8');
for(const name of files){
 assert.ok(player.includes(name),'Missing 16-frame PLAYER asset: '+name);
 assert.ok(!source.includes(name),'New player artwork leaked into original companion: '+name);
}
assert.ok(player.includes('playerOctoPose(now)'));
assert.ok(player.includes("idle_alt:'purple_idle_v2.webp'"),'Main octopus must preserve user-approved original Idle artwork');
assert.match(player,/var playerExcitedIdleFrames=\[6,7,8,9,10,11,12,13,12,11,10,9,8,7\]/,
 'Only the existing open-mouth, lifted-tentacle frames from the screenshot must loop in normal idle');
assert.match(player,/return\{action:'excited',frame:playerExcitedIdleFrame\(now\)\}/,
 'Default play must render the approved excited sprite directly');
assert.doesNotMatch(player,/\['idle_alt','purple_idle_original_pixel_16f\.webp'/,
 'Rejected heavy-lidded reconstructed Idle must not load for fishing gameplay');
assert.ok(player.includes("action:'mouth_open'"),'Original catch-mouth animation must still override idle');
const idleMix=player.slice(player.indexOf('function nextPlayerOctoIdle(){'),
 player.indexOf('function playerOctoPose(now){'));
assert.match(idleMix,/return'excited';/,'Only approved excited idle is selected');
assert.doesNotMatch(idleMix,/var choices=\[|['"]fail_alt['"]|['"]gorge['"]|['"]snack['"]/,
 'No random disappointment, fish bucket, or alternate Idle may override the screenshot');
assert.ok(player.includes('purple_sinking_original_pixel_16f.webp'),
 'The earlier bowed-head artwork must be reserved for sinking bait');
assert.match(player,/gazeCol\*400,gazeRow\*440,400,440/,
 'The new independent 400x440 bitmap cells must not bleed into neighbors');
assert.ok(player.includes("function aquariumKeeperPose(now){")&&
 player.includes("drawOcto(now,aquariumKeeperPose(now))"),
 'Both user-approved barrel/fish idle poses must appear in the aquarium');
assert.ok(player.includes("old_mouth_idle:'./assets/octopus/player/mouth_open_original_style.webp"),
 'Legacy mouth-opening source is kept for event or aquarium use, not default idle');
assert.doesNotMatch(idleMix,/Math\.random\(|playerOctoIdleBag\.pop\(/,
 'Approved idle animation must not cycle through old random emotes');
assert.ok(player.includes("PLAYER_ANIM_RATE=.91"),'Main octopus animation needs slightly slower playback');
assert.ok(player.includes('var opening=clamp((ascent-.045)/.58'),'Main octopus should begin opening before the catch reaches the surface');
assert.ok(player.includes("fishAction==='hooked'"),'Hooked fish should have continuous flailing frames');
assert.ok(player.includes("beginLureRecovery('swallow_success')")&&
 player.includes('startPlayerOctoReaction(kind)'),
 'Successful mouth delivery must start the protagonist reaction through the shared drop sequence');
assert.ok(player.includes("beginLureRecovery('swallow_failure')")&&
 player.includes('startPlayerOctoReaction(kind)'),
 'Failed mouth delivery must start the complete failure reaction before automatic rethrow');
console.log('PASS: purple cheering companion removed, red cheerleader retained, all approved purple PLAYER art unchanged');
