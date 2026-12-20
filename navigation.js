'use strict';

// One camera owner for the pointer stream, wheel, buttons and shortcuts.
// All positions are CSS pixels. Only the renderer deals in device pixels.
function createNavigation(){
 const tools=$('#cameraTools'),rotate=$('#rotate'),move=$('#move'),tips=$('#tips');
 const fingers=new Map();
 const clamp=(x,a,b)=>min(b,max(a,x));
 const canExplore=()=>ready&&!heart.open&&!gift.playing&&!gift.cover&&!heart.modal&&!scrubbing;
 const home=()=>camera(t<growthEnd?t:dur);
 const closeUp=cam=>cam[3]<home()[3]*.62;
 let drag=null,flight=null,previousTap=null,scroll=null,scrollTimer;
 let pan=false,hoverAfter=0,scatterTimer;
 const fine=matchMedia('(pointer:fine)');

 function mode(value){
   if(pan===value)return;
   pan=value;
   rotate.setAttribute('aria-pressed',String(!pan));
   move.setAttribute('aria-pressed',String(pan));
   cv.classList.toggle('pan',pan);
 }
 function sync(){
   tools.hidden=playing;
   tips.textContent=fine.matches
     ? (pan?'Drag to move':'Drag to rotate')+' · Scroll to zoom · Click a petal for words'
     : (pan?'Drag to move':'Drag to rotate')+' · Two fingers to move or zoom';
 }
 function stopScroll(){
   clearTimeout(scrollTimer);
   scroll=null;
 }
 function cancel({settle=true}={}){
   // A new camera gesture starts where the previous one was interrupted.
   // For blur and dialogs, finish the selection so it stays readable.
   if(settle&&flight?.focus)view=flight.to;
   flight=drag=previousTap=null;
   clearTimeout(scatterTimer);
   stopScroll();
   for(const id of fingers.keys())if(cv.hasPointerCapture(id))cv.releasePointerCapture(id);
   fingers.clear();
   petals.stop();
   if(ready)requestDraw();
 }
 function take(){
   if(flight?.focus)locator.moved();
   if(flight||petals.active||scroll)requestDraw();
   flight=null;
   clearTimeout(scatterTimer);
   tips.hidden=true;
   if(!view)view=camera(t);
   if(playing)play(false);
   petals.stop();
   hoverAfter=performance.now()+320;
 }
 function changeMode(value){
   if(!canExplore())return;
   take();cancel({settle:false});mode(value);sync();
 }

 // Cache the center of each phrase at this animation time. Sample depth
 // once per gesture. No mesh scans or position corrections during a drag.
 let source,stamp,swell,points;
 function surface(){
   if(source===model&&stamp===t&&swell===rhythm.swell)return points;
   source=model;stamp=t;swell=rhythm.swell;
   const v=model.verts,pose=growthAt(t);
   const landed=t+.31*(1-smooth(t/3.6));
   points=new Float32Array(model.launch.length*3);
   let j=0;
   for(let i=40;i<v.length;i+=160){
     const k=unfurl(t,v[i+3],swell);
     if(pose&&v[i+7]>landed)continue;
     const x=mix(v[i+4]+v[i+64],v[i]+v[i+60],k)*.5;
     const y=mix(v[i+5]+v[i+65],v[i+1]+v[i+61],k)*.5;
     const z=mix(v[i+6]+v[i+66],v[i+2]+v[i+62],k)*.5;
     if(pose){
       // Anchor a gesture on the growing plant, skipping airborne words.
       const p=max(0,-v[i+3])*8;
       points[j++]=pose[p]*x+pose[p+1]*y+pose[p+4];
       points[j++]=pose[p+2]*x+pose[p+3]*y+pose[p+5];
       points[j++]=pose[p+7]*z+pose[p+6];
       continue;
     }
     points[j++]=x;points[j++]=y;points[j++]=z;
   }
   points=points.subarray(0,j);
   return points;
 }
 function depthAt(cam,x,y){
   // The phrase finder already supplies an exact pivot.
   if(locator.spot?.center.every((v,i)=>abs(cam[i]-v)<.00001))return cam[3];
   const {right,up,dir}=basis(cam),p=surface();
   const w=cv.clientWidth,h=cv.clientHeight,d=cam[3]*1.48,lens=1.48*w/scaleFactor();
   // Empty space follows the current plane, even after moving off screen.
   let best=Infinity,width=cam[3];
   for(let j=0;j<p.length;j+=3){
     const a=p[j]-cam[0],b=p[j+1]-cam[1],c=p[j+2]-cam[2];
     const z=d-a*dir[0]-b*dir[1]-c*dir[2];
     if(z<.04)continue;
     const k=lens/z;
     const dx=x-w*.5-k*(a*right[0]+b*right[1]+c*right[2]);
     const dy=y-h*.5+k*(a*up[0]+b*up[1]+c*up[2]);
     const dist=dx*dx+dy*dy;
     if(dist>40*40)continue;
     const cost=dist+780*z/d;
     if(cost<best){best=cost;width=z/1.48}
   }
   return width;
 }
 function anchor(cam,x,y){
   return {cam:cam.slice(),width:depthAt(cam,x,y),axes:basis(cam),
     x:x-cv.clientWidth/2,y:y-cv.clientHeight/2,
     scale:scaleFactor()/cv.clientWidth,limit:home()[3]*2.5};
 }
 function reframe(a,factor,dx=0,dy=0){
   const {cam,width,x,y,scale,limit,axes:{right,up,dir}}=a;
   const target=clamp(width*factor,min(width,.07),max(width,limit));
   const delta=target-width;
   // Keep the original point under the moving midpoint, in both directions.
   // Slide the pivot along the sightline without changing the eye position.
   const out=cam.slice();
   out[3]=max(.07,mix(cam[3]+delta,target,smooth(abs(factor-1)/.25)));
   const forward=(cam[3]+delta-out[3])*1.48;
   const sx=(x*delta+dx*target)*scale,sy=(y*delta+dy*target)*scale;
   for(let i=0;i<3;i++)out[i]+=dir[i]*forward+up[i]*sy-right[i]*sx;
   return out;
 }

 // Turn about screen axes so the same swipe always gives the same angle,
 // even on a rolled close-up or when crossing the top of the flower.
 function pivot(cam){
   if(closeUp(cam))return cam.slice(0,3);
   return t<growthEnd?home().slice(0,3):[0,1.13,.42];
 }
 function orbit(cam,center,dx,dy){
   const distance=Math.hypot(dx,dy);
   if(!distance)return cam;
   const angle=distance*3.32/min(cv.clientWidth,cv.clientHeight*.85);
   const a=-dx/distance,b=dy/distance,c=cos(angle),s=sin(angle);
   const {right,up,dir}=basis(cam),R=[],U=[],D=[];
   // Rotate the camera frame in the plane spanned by the drag and view.
   for(let i=0;i<3;i++){
     const tangent=a*right[i]+b*up[i],change=(c-1)*tangent-s*dir[i];
     R[i]=right[i]+a*change;
     U[i]=up[i]+b*change;
     D[i]=c*dir[i]+s*tangent;
   }
   const out=cam.slice();
   const flat=Math.hypot(D[0],D[2]);
   const yaw=flat<1e-8?cam[4]:Math.atan2(D[0],D[2]);
   const horizontal=v=>v[0]*cos(yaw)-v[2]*sin(yaw);
   out[4]=yaw;
   out[5]=Math.atan2(D[1],flat);
   out[6]=Math.atan2(horizontal(U),horizontal(R));
   // Preserve the bloom's screen position after it has been panned.
   const along=v=>v[0]*(center[0]-cam[0])+v[1]*(center[1]-cam[1])+v[2]*(center[2]-cam[2]);
   const x=along(right),y=along(up),z=along(dir);
   for(let i=0;i<3;i++)out[i]=center[i]-x*R[i]-y*U[i]-z*D[i];
   return out;
 }
 function animate(to,ms){
   if(reduced){view=to;requestDraw();return}
   const from=view.slice();
   for(const i of [4,6])from[i]+=Math.round((to[i]-from[i])/(2*PI))*2*PI;
   flight={from,to,start:performance.now(),ms};
   requestDraw();
 }
 function fit(){
   if(!canExplore())return;
   locator.moved();
   cancel({settle:false});take();
   const target=home();
   animate(target,310+45*abs(Math.log(target[3]/view[3])));
 }
 function zoom(factor,x=cv.clientWidth/2,y=cv.clientHeight/2){
   if(!canExplore())return;
   const from=flight?.to||view||camera(t);
   const to=reframe(anchor(from,x,y),factor);
   if(to.every((v,i)=>abs(v-from[i])<1e-7))return;
   locator.moved();
   cancel({settle:false});take();
   animate(to,215);
 }
 // First orbit to the petal, then follow the marked point into the
 // lettering. Interpolate magnification on a logarithmic scale.
 function focus(to,via,wide,depart){
   cancel({settle:false});take();
   if(reduced){view=to;requestDraw();return}
   const pullback=depart?400:0;
   flight={from:view.slice(),via,to,depart,pullback,start:performance.now(),
     ms:via?1450+pullback:680,focus:true,orbiting:!!via};
   requestDraw();
 }
 function interpolate(a,b,f){
   const size=exp(mix(Math.log(a[3]),Math.log(b[3]),f));
   const q=abs(a[3]-b[3])<.001?f:(size-a[3])/(b[3]-a[3]);
   return a.map((v,i)=>{
     if(i<=3)return mix(v,b[i],q);
     const delta=b[i]-v;
     return v+(delta-2*PI*Math.round(delta/(2*PI)))*f;
   });
 }
 function update(now){
   if(!flight)return false;
   const {from,to,start,ms}=flight;
   const f=sat((now-start)/ms);
   if(flight.pivot){
     const k=1-(1-f)**3;
     view=orbit(from,flight.pivot,flight.dx*k,flight.dy*k);
     if(f===1)flight=null;
     return true;
   }
   if(f===1){view=to;flight=null;return true}
   if(flight.focus){
     const {via,depart,pullback}=flight;
     const elapsed=now-start-pullback;
     flight.orbiting=!!via&&elapsed<490;
     if(!via)view=interpolate(from,to,smooth(f));
     else if(elapsed<0&&depart)view=interpolate(from,depart,smooth(1+elapsed/pullback));
     else if(elapsed<700)view=interpolate(depart||from,via,smooth(elapsed/550));
     else view=interpolate(via,to,smooth((elapsed-700)/750));
     return true;
   }
   // A pullback from a single word can span more than 60×. Ease the
   // magnification so the first frame does not skip most of the detail.
   view=interpolate(from,to,smooth(f));
   return true;
 }

 function gesture(){
   const [a,b]=fingers.values();
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:max(4,Math.hypot(a.x-b.x,a.y-b.y))}:a;
 }
 function begin(e,continuing=false){
   const g=gesture(),multi=!!g.span;
   // Rebase when a finger lands or lifts. A pinch never changes the
   // selected one-finger tool, and its final release cannot count as a tap.
   const panning=multi||pan||(!continuing&&(e.shiftKey||e.button!==0));
   drag={...g,moving:multi,panning,
     anchor:panning?anchor(view,g.x,g.y):null,pivot:panning?null:pivot(view),
     lastX:g.x,lastY:g.y,at:e.timeStamp,start:e.timeStamp,vx:0,vy:0,
     canTap:!multi&&!continuing&&e.button===0&&!e.shiftKey};
   if(!drag.canTap)previousTap=null;
 }
 // The canvas handles its own taps and momentum. Suppress the browser's
 // competing touch gesture so a tap on a control after a flick still lands.
 cv.addEventListener('touchstart',e=>{
   if(e.cancelable&&canExplore())e.preventDefault();
 },{passive:false});
 cv.onpointerdown=e=>{
   if(!canExplore()||fingers.size>=2||e.button>2)return;
   take();stopScroll();
   cv.setPointerCapture(e.pointerId);
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   begin(e);
 };
 cv.onpointermove=e=>{
   if(!fingers.has(e.pointerId)){
     if(!locator.active&&e.pointerType==='mouse'&&!e.buttons&&!fingers.size&&!playing&&!flight&&!scroll&&
        !pan&&performance.now()>hoverAfter&&canExplore())petals.brush(e.clientX,e.clientY);
     return;
   }
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const g=gesture(),d=drag,dx=g.x-d.x,dy=g.y-d.y;
   if(!d.moving&&Math.hypot(dx,dy)<(e.pointerType==='touch'?2.5:1))return;
   locator.moved();
   d.moving=true;previousTap=null;
   if(d.panning){
     view=reframe(d.anchor,g.span?d.span/g.span:1,dx,dy);
   }else{
     view=orbit(view,d.pivot,g.x-d.lastX,g.y-d.lastY);
     const dt=max(1,e.timeStamp-d.at),weight=1-exp(-dt/38);
     d.vx=mix(d.vx,(g.x-d.lastX)/dt,weight);
     d.vy=mix(d.vy,(g.y-d.lastY)/dt,weight);
     d.lastX=g.x;d.lastY=g.y;d.at=e.timeStamp;
   }
   requestDraw();
 };
 function release(e){
   if(!fingers.delete(e.pointerId))return;
   if(fingers.size){begin(e,true);return}
   const d=drag;
   drag=null;hoverAfter=performance.now()+350;
   requestDraw(); // Restore display resolution even after a stationary touch.
   if(e.type!=='pointerup'||!canExplore()){previousTap=null;return}
   if(d.moving){
     if(!d.panning&&!reduced&&e.timeStamp-d.at<60){
       // A short, bounded ease-out. Slow placement stops under the finger.
       const speed=Math.hypot(d.vx,d.vy);
       if(speed>.23){
         const tail=min(42,min(cv.clientWidth,cv.clientHeight)*.07/speed);
         flight={from:view.slice(),pivot:d.pivot,dx:tail*d.vx,dy:tail*d.vy,start:performance.now(),ms:150};
       }
     }
     return;
   }
   if(!d.canTap||e.timeStamp-d.start>550)return;
   const x=e.clientX,y=e.clientY,at=d.start;
   if(previousTap&&at-previousTap.at<345&&Math.hypot(x-previousTap.x,y-previousTap.y)<32){
     previousTap=null;
     if(closeUp(view))fit();else zoom(.39,x,y);
   }else{
     previousTap={x,y,at};
     // Wait for the second tap before doing expensive petal work.
     scatterTimer=setTimeout(()=>{
       if(!locator.active&&!fingers.size&&!playing&&canExplore())petals.press(x,y);
     },350);
   }
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=release;
 cv.oncontextmenu=e=>e.preventDefault();
 cv.addEventListener('wheel',e=>{
   if(!canExplore()||fingers.size)return;
   e.preventDefault();
   if(!e.deltaY)return;
   locator.moved();
   const unit=e.deltaMode===1?16:e.deltaMode===2?cv.clientHeight:1;
   const dy=clamp(e.deltaY*unit*(e.ctrlKey ? .01 : .0022),-.48,.48);
   previousTap=null;
   take();
   if(!scroll||Math.hypot(e.clientX-scroll.x,e.clientY-scroll.y)>48||
      Math.sign(dy)!==Math.sign(scroll.sum)){
     scroll={x:e.clientX,y:e.clientY,sum:0,anchor:anchor(view,e.clientX,e.clientY)};
   }
   scroll.sum=clamp(scroll.sum+dy,-6,6);
   view=reframe(scroll.anchor,exp(scroll.sum));
   clearTimeout(scrollTimer);
   scrollTimer=setTimeout(()=>{stopScroll();requestDraw()},150);
   requestDraw();
 },{passive:false});
 rotate.onclick=()=>changeMode(false);
 move.onclick=()=>changeMode(true);
 $('#zoomIn').onclick=()=>zoom(1/1.6);
 $('#zoomOut').onclick=()=>zoom(1.6);
 $('#fit').onclick=fit;
 window.addEventListener('blur',cancel);
 window.addEventListener('resize',()=>{cancel();sync()});
 return {cancel,sync,fit,zoom,focus,update,get moving(){return !!(fingers.size||flight||scroll)},get animating(){return !!flight},get orbiting(){return !!flight?.orbiting}};
}
