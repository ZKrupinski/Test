/* Rotating illustrated in-game scene loader — NOT the initial title screen.
 * Approved five paintings + 3 separate bitmap UI assets.
 * UI progress reads the authoritative bootProgress element (0..1).
 */
(function(){
 'use strict';
 var canvas=document.getElementById('menuLoadingCanvas');
 var overlay=document.getElementById('bootOverlay'),progress=document.getElementById('bootProgress');
 if(!canvas||!overlay||!progress)return;
 var ctx=canvas.getContext('2d',{alpha:false}),W=1672,H=941;
 var root='./assets/menu-loading/',version='?v=20261112-menu-atomic3';
 var backgrounds=[
  'menu_01_treasure.webp',
  'menu_02_raft_pursuit.webp',
  'menu_03_pirate_crew.webp',
  'menu_04_shark_encounter.webp',
  'menu_05_seaside_market.webp'
 ];
 function load(name){
  var image=new Image();image.decoding='async';image.src=root+name+version;
  return image;
 }
 // Load each background on demand. This prevents the five large paintings
 // delaying the initial GAME START title. Only the selected scene participates
 // in the next transition's real image/decode gate.
 var slides=backgrounds.map(function(){return null}),ui=null;
 var selected=-1,previous=-1,bag=[],queued=-1,stageHint=null;
 var uiPositions=[
  {label:757,frame:853},
  {label:742,frame:838},
  {label:743,frame:849},
  {label:725,frame:810},
  {label:731,frame:838}
 ];
 function reserve(){
  if(!bag.length){
   bag=backgrounds.map(function(_,i){return i});
   for(var i=bag.length-1;i>0;i--){
    var j=Math.floor(Math.random()*(i+1)),tmp=bag[i];
    bag[i]=bag[j];bag[j]=tmp;
   }
   // Also avoid one duplicate exactly at the end of a five-image round.
   if(bag.length>1&&bag[bag.length-1]===previous){
    var first=bag[0];bag[0]=bag[bag.length-1];
    bag[bag.length-1]=first;
   }
  }
  var picked=bag.pop();previous=picked;
  if(!slides[picked])slides[picked]=load(backgrounds[picked]);
  if(!ui){
   ui={label:load('menu_loading_label.webp'),
       frame:load('menu_loading_frame.webp'),
       fill:load('menu_loading_fill.webp')};
  }
  return picked;
 }
 function prewarmNext(){
  if(queued<0)queued=reserve();
  return queued;
 }
 function next(){
  stageHint=null; // A normal menu must never reuse the previous stage clue.
  selected=queued>=0?queued:reserve();
  queued=-1;
  return selected;
 }
 function ready(im){return !!(im&&im.complete&&im.naturalWidth>0);}
 // The three UI sprites and selected illustration must exist before ANY
 // menu-loading pixels are exposed. A partially loaded frame is never drawn.
 function canDraw(){
  return selected>=0&&ready(slides[selected])&&!!ui&&
   ready(ui.label)&&ready(ui.frame)&&ready(ui.fill);
 }
 function setStageHint(image,mirror){stageHint=image?{image:image,mirror:!!mirror}:null;}
 function drawStageHint(){
  // Hint is purely optional: no fetch/decode gate and no extra hold.
  var image=stageHint&&stageHint.image;
  if(!ready(image)||!image.naturalHeight)return;
  var x=44,y=764,w=346,h=102;
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,w,h,18);
  ctx.fillStyle='rgba(3,24,39,.90)';ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='rgba(153,231,222,.68)';ctx.stroke();
  var scale=Math.min(105/image.naturalWidth,66/image.naturalHeight);
  var sw=image.naturalWidth*scale,sh=image.naturalHeight*scale;
  ctx.save();ctx.filter='brightness(0) invert(1)';ctx.globalAlpha=.87;
  ctx.translate(x+65,y+h/2);
  if(stageHint.mirror)ctx.scale(-1,1);
  ctx.drawImage(image,-sw/2,-sh/2,sw,sh);ctx.restore();
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillStyle='#bdf8eb';ctx.font='800 24px system-ui,sans-serif';
  ctx.fillText('미발견 어종',x+130,y+37);
  ctx.fillStyle='#eefaf8';ctx.font='600 17px system-ui,sans-serif';
  ctx.fillText('이 서식지에서 만날 수 있어요',x+130,y+67);
  ctx.restore();
 }
 function drawNow(){
  if(!canDraw())return false;
  var slide=slides[selected],fraction=Math.max(0,Math.min(1,Number(progress.value)||0));
  ctx.drawImage(slide,0,0,W,H);
  var positions=uiPositions[selected]||uiPositions[0];
  if(ui&&ready(ui.label))
   ctx.drawImage(ui.label,(W-738)/2,positions.label-97/2,738,97);
  // Gold frame and separate full-width watery fill; crop the fill image,
  // never stretch its width as loading progresses (fish remain undistorted).
  var bx=(W-830)/2,by=positions.frame-103/2,bw=830,bh=103;
  if(ui&&ready(ui.frame))ctx.drawImage(ui.frame,bx,by,bw,bh);
  if(ui&&ready(ui.fill)&&fraction>0){
   var fx=bx+34,fy=by+24,fw=bw-68,fh=bh-44;
   ctx.save();
   ctx.beginPath();ctx.rect(fx,fy,fw*fraction,fh);ctx.clip();
   ctx.drawImage(ui.fill,fx,fy,fw,fh);
   ctx.restore();
  }
  drawStageHint();
  return true;
 }
 function draw(t){
  requestAnimationFrame(draw);
  if(overlay.hidden||!overlay.classList.contains('menu-loading')||
     document.visibilityState==='hidden')return;
  drawNow();
 }
 requestAnimationFrame(draw);
 window.HumanFishingMenuLoading={
  next:next,
  setStageHint:setStageHint,
  prewarmNext:prewarmNext,
  canDraw:canDraw,
  drawNow:drawNow,
  get selected(){return selected;},
  get slideCount(){return slides.length;}
 };
})();
