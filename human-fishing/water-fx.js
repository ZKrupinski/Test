/* Human Fishing | desaturated, bitmap-only shared water feedback.
 * Source: 2026-11-09 approved water sprite sheets, individual transparent bubble PNGs.
 * World physics, saved data, catch odds and fish animations remain untouched.
 */
(function(root){
 'use strict';
 var version='20261111-waterfx-current-waterline-opacity-v8',base='./assets/water-fx/';
 var specs={
  surface:['water_surface_8f.png',4,2],
  splash:['water_splash_8f.png',4,2],
  current:['water_current_8f.png',4,2],
  bubbles:['water_bubbles_individual_16.png',4,4]
 };
 // Tight bounds within the unchanged 96px bubble cells (transparent padding excluded).
 var bubbleBounds=[[14,15,82,80],[16,16,80,80],[28,28,68,67],[32,31,65,65],
  [32,34,61,63],[36,37,63,63],[33,34,62,62],[38,38,57,57],
  [35,35,60,60],[37,37,60,60],[36,36,60,60],[36,39,59,58],
  [40,39,54,56],[37,37,58,58],[37,38,58,58],[38,38,58,58]];
 var images=Object.create(null),preloadPromise=null,ready=false;
 var events=[],air=[],lastUnderwater=null,lastCrossAt=-100,lastHelperCrossAt=-100;
 var PI=Math.PI,currentSpriteAngle=0;
 // Determine the painted current's long axis once, using actual alpha pixels.
 // The source atlas is diagonal. In-game L/R current should be HORIZONTAL,
 // rather than rotating the already-diagonal artwork by near zero radians.
 function detectCurrentSpriteAngle(im){
  if(typeof document==='undefined'||!document.createElement)return;
  try{
   var canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
   var g=canvas.getContext('2d',{willReadFrequently:true});if(!g)return;
   g.drawImage(im,0,0,im.naturalWidth/4,im.naturalHeight/2,0,0,128,128);
   var data=g.getImageData(0,0,128,128).data;
   var sx=0,sy=0,weight=0;
   for(var y=0;y<128;y+=2)for(var x=0;x<128;x+=2){
    var i=(y*128+x)*4,a=data[i+3]/255;
    if(a<.08)continue;
    sx+=x*a;sy+=y*a;weight+=a;
   }
   if(weight<12)return;
   var mx=sx/weight,my=sy/weight,xx=0,xy=0,yy=0;
   for(var yyPos=0;yyPos<128;yyPos+=2)for(var xxPos=0;xxPos<128;xxPos+=2){
    var k=(yyPos*128+xxPos)*4,alpha=data[k+3]/255;
    if(alpha<.08)continue;
    var dx=xxPos-mx,dy=yyPos-my;
    xx+=alpha*dx*dx;xy+=alpha*dx*dy;yy+=alpha*dy*dy;
   }
   // Largest principal alpha axis; normalized to [-PI/2, PI/2].
   // A roughly square/round sprite does not need orientation correction.
   var spread=Math.hypot(xx-yy,2*xy)/Math.max(1,xx+yy);
   if(spread>.12){
    var diagonal=.5*Math.atan2(2*xy,xx-yy);
    if(Number.isFinite(diagonal))currentSpriteAngle=diagonal;
   }
  }catch(e){currentSpriteAngle=0}
 }
 function horizontalCurrentRotation(vx){
  // Right => horizontal source direction; left => exact 180 degree reversal.
  return (vx<0?PI:0)-currentSpriteAngle;
 }
 function hash(seed){var t=Math.sin(seed*127.1+78.233)*43758.5453;return t-Math.floor(t)}
 function clamp01(v){return Math.max(0,Math.min(1,v))}
 function fade(t){t=clamp01(t);return t*t*(3-2*t)}
 function preload(){
  if(preloadPromise)return preloadPromise;
  preloadPromise=Promise.all(Object.keys(specs).map(function(name){
   return new Promise(function(resolve){
    if(typeof Image==='undefined'){resolve(false);return}
    var im=new Image();im.decoding='async';
    im.onload=function(){
     im.ready=true;images[name]=im;
     if(name==='current')detectCurrentSpriteAngle(im);
     resolve(true);
    };
    im.onerror=function(){im.ready=false;resolve(false)};
    im.src=base+specs[name][0]+'?v='+version;
   });
  })).then(function(results){ready=true;return results.every(Boolean)});
  return preloadPromise;
 }
 function atlas(ctx,name,frame,x,y,w,h,opacity,rotation){
  var image=images[name];if(!image||!image.ready||opacity<=0)return false;
  var sp=specs[name],cols=sp[1],rows=sp[2],count=cols*rows;
  var index=((Math.floor(frame)%count)+count)%count;
  var sw=image.naturalWidth/cols,sh=image.naturalHeight/rows;
  var sx=(index%cols)*sw,sy=Math.floor(index/cols)*sh;
  if(name==='bubbles'){
   var box=bubbleBounds[index],unit=sw/96;
   sx+=(box[0]-2)*unit;sy+=(box[1]-2)*unit;
   sw=(box[2]-box[0]+4)*unit;sh=(box[3]-box[1]+4)*unit;
  }else if(name==='surface'){
   // Discard the baked transparent frame gutters, which otherwise make vertical seams.
   var inset=sw*.024;sx+=inset;sw-=2*inset;
  }
  // Every water-bubble bitmap is at most 50% opaque, including spray.
  if(name==='bubbles')opacity=Math.min(opacity,.50);
  ctx.save();ctx.globalAlpha*=clamp01(opacity);
  ctx.translate(x,y);if(rotation)ctx.rotate(rotation);
  ctx.drawImage(image,sx,sy,sw,sh,-w*.5,-h*.5,w,h);
  ctx.restore();return true;
 }
 // Bubble seed is uniformly distributed on-screen, not a fixed column or school.
 for(var i=0;i<66;i++)air.push({
  x:((i+.5)/66+.035*(hash(i*13+5)-.5)),
  phase:hash(i*41+11),speed:.042+.09*hash(i*17+19),
  drift:4+15*hash(i*23+3),size:12+22*Math.pow(hash(i*29+9),1.35),
  alpha:.35,frame:i%16
 });
 function ambient(ctx,now,waterY,width,height){
  if(!images.bubbles||!images.bubbles.ready)return false;
  var span=height-waterY,upper=waterY+8;
  ctx.save();
  // Shape is solely a raster PNG. Geometry below only constrains its placement.
  ctx.beginPath();ctx.rect(0,upper,width,Math.max(1,height-upper));ctx.clip();
  for(var i=0;i<air.length;i++){
   var b=air[i],t=(b.phase+now*b.speed)%1;
   var x=(b.x*width+Math.sin(now*.65+b.phase*PI*2)*b.drift+width)%width;
   var y=height+24-t*(span+56);
   if(y<upper||y>height+18)continue;
   var size=b.size*(.82+.18*Math.sin(now*1.7+b.phase*13));
   var nearSurface=clamp01((y-upper)/31);
   var alpha=b.alpha*fade(nearSurface);
   atlas(ctx,'bubbles',b.frame,x,y,size,size,alpha,0);
  }
  ctx.restore();return true;
 }
 function emit(type,x,y,now,waterY,options){
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  var helper=options&&options.channel==='helperNet',crossing=type==='entry'||type==='exit';
  var scale=helper&&Number.isFinite(options.scale)?Math.max(1,Math.min(1.6,options.scale)):1;
  var s={type:type,x:x,y:y,start:Number.isFinite(now)?now:0,waterY:Number.isFinite(waterY)?waterY:293,seed:hash(events.length*19+x+y),scale:scale};
  // The same illustrated crossing sprites are used for both, but a normal
  // lure splash must not debounce a distinct actual helper/net crossing.
  if(crossing&&s.start-(helper?lastHelperCrossAt:lastCrossAt)<.22)return;
  if(crossing){if(helper)lastHelperCrossAt=s.start;else lastCrossAt=s.start;}
  events.push(s);if(events.length>26)events.splice(0,events.length-26);
 }
 function observeLure(now,x,y,waterY,active){
  if(!active||!Number.isFinite(y)){lastUnderwater=null;return}
  // Hysteresis prevents ripples repeatedly firing during a hanging bait wobble.
  var under=y>waterY+10,above=y<waterY-9;
  if(lastUnderwater===null){lastUnderwater=under;return}
  if(lastUnderwater===true&&above){emit('exit',x,waterY,now,waterY);lastUnderwater=false}
  else if(lastUnderwater===false&&under){emit('entry',x,waterY,now,waterY);lastUnderwater=true}
 }
 function drawEvents(ctx,now,waterY,width,height){
  if(!events.length)return;
  for(var i=events.length-1;i>=0;i--){
   var e=events[i],age=Math.max(0,now-e.start),kind=e.type;
   var duration=kind==='exit'?1.0:kind==='entry'?.8:kind==='miss'?.68:kind==='current'?.8:kind==='release'?.42:kind==='bite'?.46:kind==='fever'?.72:.82;
   if(age>=duration){events.splice(i,1);continue}
   var p=clamp01(age/duration),alpha=(1-fade((p-.58)/.42));
   if(kind==='entry'||kind==='exit'||kind==='escape'){
    var line=Number.isFinite(e.waterY)?e.waterY:waterY;
    var exit=kind==='exit',crossing=kind==='entry'||exit,scale=kind==='escape'?1.22:.5*(e.scale||1);
    // Surface bitmap spans waterY-28 .. waterY+44. Lower entry/exit origins
    // into its opaque front band (waterY+20); hold this bottom pivot fixed
    // between sprite frames. Escape feedback retains its previous anchor/size.
    var surfaceLine=line+20; // All impacts are aligned to the water foreground band.
    ctx.save();ctx.beginPath();ctx.rect(0,0,width,Math.max(0,surfaceLine+3));ctx.clip();
    if(exit){
     // Reuse the approved crown in three staggered fans instead of a new atlas.
     for(var wing=-1;wing<=1;wing++){
      var q=clamp01((age-Math.abs(wing)*.055)/.73);
      var w=scale*(242+76*q)*(wing===0?1:.78),h=scale*142*(wing===0?1:.78);
      var x=e.x+wing*scale*(20+66*Math.sin(q*PI*.7));
      atlas(ctx,'splash',Math.min(7,Math.floor(q*8)),x,surfaceLine-h*.5,
       w,h,(wing===0?.98:.68)*(1-fade((q-.58)/.42)),0);
     }
     // Existing bubble PNGs become ballistic spray, then fall back to the surface.
     for(var drop=0;drop<10;drop++){
      var seed=e.seed+drop*1.73,t=age,dir=drop%2?-1:1;
      var dx=e.x+dir*scale*(24+(45+55*hash(seed))*t);
      var dy=surfaceLine-6-(95+50*hash(seed+2))*t+155*t*t;
      var ds=scale*(9+9*hash(seed+4));
      if(dy+ds<surfaceLine+3)atlas(ctx,'bubbles',drop%16,dx,dy,ds*.72,ds*1.22,.78*alpha,0);
     }
    }else{
     var sw=(174+24*p)*scale,sh=106*scale;
     // Human/fish escape previously centered its crown ABOVE the water.
     // Entry keeps its legacy front-edge pivot; escape straddles the exact
     // WATER_SURFACE_Y waterline and stays there on EVERY animation frame.
     var crownY=kind==='escape'?line+12:surfaceLine-sh*.5;
     atlas(ctx,'splash',Math.min(7,Math.floor(p*8)),e.x,crownY,
      sw,sh,.98*alpha,0);
    }
    ctx.restore();
    // The last flat frames provide a spreading residual ripple without new art.
    if(p>.42){
     var r=(p-.42)/.58;
     atlas(ctx,'splash',5+Math.min(2,Math.floor(r*3)),e.x,surfaceLine,
      (exit?250:154)*(crossing?scale:1)*(1+r*.65),20*(crossing?scale:1),.58*Math.sin(r*PI),0);
    }
   }else{
    var d=kind==='fever'?245:kind==='miss'?140:kind==='bite'?114:103;
    var y=Math.max(waterY+21,e.y),f=Math.min(7,Math.floor(p*8));
    atlas(ctx,'current',f,e.x,y,d*(.82+.34*p),d*.48*(.82+.3*p),
     (kind==='miss'?.50:kind==='fever'?.42:.40)*alpha,0);
    if(kind==='miss'||kind==='release'||kind==='bite'||kind==='fever'){
     ctx.save();ctx.beginPath();ctx.rect(0,waterY+6,width,height-waterY-6);ctx.clip();
     var count=kind==='miss'?8:kind==='fever'?14:5;
     for(var j=0;j<count;j++){
      var seed=e.seed+j*1.31,angle=hash(seed*13)*PI*2;
      var radius=(12+30*hash(seed*3))*(.35+p*.9);
      var bx=e.x+Math.cos(angle)*radius+8*Math.sin(now*3+seed);
      var by=y+Math.sin(angle)*radius-p*(22+26*hash(seed*5));
      var opacityScale=kind==='miss'?.85:kind==='fever'?.90:1;
      atlas(ctx,'bubbles',j%16,bx,Math.max(waterY+8,by),
       12+17*hash(seed*7),12+17*hash(seed*7),.68*opacityScale*alpha*(1-p*.38),0);
     }
     ctx.restore();
    }
   }
  }
 }
 function current(ctx,now,bobX,bobY,waterY,vx,vy,duration,started){
  if(!images.current||!images.current.ready)return;
  if(bobY<=waterY+8)return;
  var age=now-started,fadeIn=fade(age/.45),fadeOut=fade((duration-age)/.64);
  var opacity=Math.min(fadeIn,fadeOut);
  if(opacity<=0)return;
  ctx.save();ctx.beginPath();ctx.rect(0,waterY+6,1280,720-waterY-6);ctx.clip();
  // One bitmap current centered exactly on the moving octopus/bait.
  // No faint repeated currents on either side; Fever owns its own single
  // centered suction accent in fever().
  var frame=Math.floor(now*9)%8;
  // Align the source's diagonal painted streak with WORLD horizontal.
  // The dominant current's Y drift still acts on physics, but the visual
  // explicitly indicates left/right so it never falsely suggests a diagonal.
  atlas(ctx,'current',frame,bobX,bobY,180,98,.40*opacity,
   horizontalCurrentRotation(vx));
  ctx.restore();
 }
 function fever(ctx,now,fx,waterY){
  if(!fx||!images.current||!images.current.ready)return;
  if(fx.y<waterY+12||fx.elapsed>fx.suctionEnd)return;
  var p=clamp01(fx.elapsed/Math.max(.1,fx.suctionEnd)),breath=.8+.2*Math.sin(now*10);
  atlas(ctx,'current',Math.floor(now*13),fx.x,fx.y,
   fx.radius*2.35,fx.radius*1.48,.26*breath*(1-fade((p-.83)/.17)),now*.04);
 }
 function surface(ctx,now,waterY,width){
  if(!images.surface||!images.surface.ready)return;
  // Keep each bitmap frame's native aspect ratio. Alternating mirrored tiles
  // meet at identical edges instead of stretching one short wave across the view.
  var frame=Math.floor(now*4.8)%8,im=images.surface,sp=specs.surface;
  var tileH=72,tileW=tileH*(im.naturalWidth/sp[1])*.952/(im.naturalHeight/sp[2]);
  var top=waterY-28,step=tileW;
  ctx.save();ctx.beginPath();ctx.rect(0,top,width,tileH);ctx.clip();
  for(var i=0;i<Math.ceil(width/step)+1;i++){
   ctx.save();ctx.translate(i*step+tileW*.5,top+tileH*.5);
   if(i%2)ctx.scale(-1,1);
   atlas(ctx,'surface',frame,0,0,tileW,tileH,1,0);
   ctx.restore();
  }
  ctx.restore();
 }
 function clear(){events.length=0;lastUnderwater=null;lastCrossAt=-100;lastHelperCrossAt=-100}
 var api={version:version,preload:preload,atlas:atlas,ambient:ambient,
  emit:emit,observeLure:observeLure,drawEvents:drawEvents,
  current:current,fever:fever,surface:surface,clear:clear,
  get ready(){return ready},get loaded(){return Object.keys(images).length},
  get ambientBubbleCount(){return air.length},get pendingEvents(){return events.length}
 };
 root.HumanFishingWaterFX=api;
 preload();
})(typeof window!=='undefined'?window:{});