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
 let pan=false,hoverAfter=0,scatterTimer,overview;
 if(matchMedia('(pointer:fine)').matches)tips.textContent='Drag to rotate · Scroll to zoom · Click a petal for words';

 function mode(value){
   if(pan===value)return;
   pan=value;
   rotate.setAttribute('aria-pressed',String(!pan));
   move.setAttribute('aria-pressed',String(pan));
   cv.classList.toggle('pan',pan);
 }
 function sync(){
   tools.hidden=playing;
   if(!view){overview=null;mode(!playing&&closeUp(camera(t)))}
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
   if(!view){
     view=camera(t);
     if(playing)mode(closeUp(view));
   }
   if(playing)play(false);
   petals.stop();
   hoverAfter=performance.now()+320;
 }
 function changeMode(value){
   if(!canExplore())return;
   cancel();take();mode(value);
 }

 // Cache one sample per phrase while playback is paused. Project them only
 // when picking a zoom anchor or keeping a moved rose within reach.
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
     if(pose){
       // Anchor a gesture on the growing plant, skipping airborne words.
       if(v[i+7]>landed)continue;
       const p=max(0,-v[i+3])*8;
       const x=mix(v[i+4],v[i],k),y=mix(v[i+5],v[i+1],k),z=mix(v[i+6],v[i+2],k);
       points[j++]=pose[p]*x+pose[p+1]*y+pose[p+4];
       points[j++]=pose[p+2]*x+pose[p+3]*y+pose[p+5];
       points[j++]=pose[p+7]*z+pose[p+6];
       continue;
     }
     for(let a=0;a<3;a++)points[j++]=mix(v[i+4+a],v[i+a],k);
   }
   points=points.subarray(0,j);
   return points;
 }
 function project(cam,x,y,guard=false){
   const {right,up,dir}=basis(cam),p=surface();
   const w=cv.clientWidth,h=cv.clientHeight,d=cam[3]*1.48,lens=1.48*w/scaleFactor();
   let best=Infinity,hit=null;
   for(let j=0;j<p.length;j+=3){
     const a=p[j]-cam[0],b=p[j+1]-cam[1],c=p[j+2]-cam[2];
     const z=d-a*dir[0]-b*dir[1]-c*dir[2];
     if(z<.04)continue;
     const k=lens/z;
     const sx=w*.5+k*(a*right[0]+b*right[1]+c*right[2]);
     const sy=h*.5-k*(a*up[0]+b*up[1]+c*up[2]);
     const dx=(guard?clamp(sx,.31*w,.69*w):x)-sx;
     const dy=(guard?clamp(sy,.28*h,.57*h):y)-sy;
     if(guard&&dx===0&&dy===0)return null;
     const cost=dx*dx+dy*dy+(guard?0:780*z/d);
     if(cost<best){best=cost;hit={dx,dy,sx,sy,width:z/1.48}}
   }
   return hit;
 }
 function translate(cam,dx,dy,width){
   const {right,up}=basis(cam),unit=width*scaleFactor()/cv.clientWidth;
   for(let i=0;i<3;i++)cam[i]+=unit*(dy*up[i]-dx*right[i]);
 }
 function keepVisible(cam){
   const edge=project(cam,0,0,true);
   if(edge)translate(cam,edge.dx,edge.dy,edge.width);
   return cam;
 }
 function anchor(cam,x,y){
   const fit=home();
   if(abs(cam[3]-fit[3])<.001)overview=cam.slice();
   else if(!overview||overview[4]!==cam[4]||overview[5]!==cam[5])overview=fit;
   // The phrase finder supplies an exact surface pivot. A nearby sample from
   // another row can be at a different depth, especially on curled petals.
   if(closeUp(cam)&&locator.spot?.center.every((v,i)=>abs(cam[i]-v)<.00001)){
     return {cam:cam.slice(),width:cam[3],x,y,onPhrase:true};
   }
   const hit=project(cam,x,y);
   // A pinch on empty space should still bring the nearest part closer.
   if(hit&&Math.hypot(hit.dx,hit.dy)>40){x=hit.sx;y=hit.sy}
   const width=clamp(hit?.width||cam[3],.115,cam[3]*1.25);
   return {cam:cam.slice(),width,x,y};
 }
 function reframe(a,factor,dx=0,dy=0){
   const {cam,width,x,y}=a,output=cam.slice(),fit=overview||home();
   const target=clamp(width*factor,.115,width+max(0,fit[3]*1.25-cam[3]));
   const delta=target-width;
   // Move the orbit pivot up to the picked surface gradually. This is an
   // eye-preserving change of coordinates even on steep, curled petals.
   const forward=(cam[3]-width)*smooth((1-factor)/.28);
   const {dir}=basis(cam);
   for(let i=0;i<3;i++)output[i]+=dir[i]*1.48*forward;
   output[3]=clamp(cam[3]+delta-forward,.115,fit[3]*1.25);
   translate(output,x-cv.clientWidth/2,y-cv.clientHeight/2,delta);
   // The selected word itself guarantees visibility. The point sampling
   // guard can miss a wide word that spans the screen at maximum zoom.
   if(a.onPhrase&&!dx&&!dy&&x===cv.clientWidth/2&&y===cv.clientHeight/2&&target<=1.5)return output;
   // Return to the pre-zoom framing. Account for pivot changes in eye
   // space so a spread followed by the inverse pinch restores the rose.
   if(delta>0&&cam[3]<fit[3]){
     let distance=fit[3]-cam[3];
     for(let i=0;i<3;i++)distance-=(cam[i]-fit[i])*dir[i]/1.48;
     // Keep the word centered until we are pulling back to the flower.
     const k=sat(delta/max(distance,(fit[3]-cam[3])*.15));
     const pull=a.onPhrase?smooth((target-1.5)/2):1;
     output[3]=mix(output[3],mix(cam[3],fit[3],k),pull);
     for(let i=0;i<3;i++)output[i]=mix(output[i],fit[i],k*pull);
   }
   translate(output,dx,dy,target);
   return keepVisible(output);
 }

 // Preserve the screen location of the bloom as it turns. Compensate for
 // the cinematic camera roll, particularly in the wide-screen composition.
 function orbit(cam,dx,dy){
   const next=cam.slice(),c=cos(cam[6]),s=sin(cam[6]);
   const size=min(cv.clientWidth,cv.clientHeight*.85);
   const speed=3.32*clamp(cam[3]/home()[3],.2,1)/size;
   next[4]-=(dx*c-dy*s)*speed;
   next[5]=clamp(cam[5]+(dy*c+dx*s)*speed*.88,-1.49,1.49);
   if(!closeUp(cam)){
     const before=basis(cam),after=basis(next);
     const center=t<growthEnd?home().slice(0,3).map((x,i)=>x-cam[i]):[-cam[0],1.13-cam[1],.42-cam[2]];
     for(const key of ['right','up','dir']){
       const n=before[key];
       const distance=center[0]*n[0]+center[1]*n[1]+center[2]*n[2];
       for(let i=0;i<3;i++)next[i]+=(n[i]-after[key][i])*distance;
     }
   }
   return keepVisible(next);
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
   cancel({settle:false});take();mode(false);overview=null;
   animate(home(),310);
 }
 function zoom(factor,x=cv.clientWidth/2,y=cv.clientHeight*(locator.active ? .5 : .42)){
   if(!canExplore())return;
   const from=flight?.to||view||camera(t);
   const to=reframe(anchor(from,x,y),factor);
   if(to.every((v,i)=>abs(v-from[i])<1e-7))return;
   locator.moved();
   cancel({settle:false});take();
   if(closeUp(to)!==closeUp(from))mode(closeUp(to));
   animate(to,215);
 }
 // First orbit to the petal, then follow the marked point into the
 // lettering. Interpolate magnification on a logarithmic scale.
 function focus(to,via,wide,depart){
   cancel({settle:false});take();mode(!wide);overview=null;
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
   const k=1-(1-f)**3;
   view=from.map((v,i)=>mix(v,to[i],k));
   return true;
 }

 function gesture(){
   const [a,b]=fingers.values();
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:max(4,Math.hypot(a.x-b.x,a.y-b.y))}:a;
 }
 function begin(e,continuing=false){
   const g=gesture(),multi=!!g.span;
   const panning=multi||continuing||pan||e.shiftKey||e.button!==0;
   drag={...g,mode:pan,cam:view.slice(),moving:multi||continuing,panning,
     anchor:panning?anchor(view,g.x,g.y):null,
     lastX:g.x,lastY:g.y,at:e.timeStamp,start:e.timeStamp,vx:0,vy:0,
     canTap:!multi&&!continuing&&e.button===0&&!e.shiftKey};
   if(!drag.canTap)previousTap=null;
 }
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
   if(!d.moving&&Math.hypot(dx,dy)<(e.pointerType==='touch'?5:2))return;
   locator.moved();
   d.moving=true;previousTap=null;
   if(d.panning){
     view=reframe(d.anchor,g.span?d.span/g.span:1,dx,dy);
     if(g.span&&closeUp(view)!==closeUp(d.cam))mode(closeUp(view));
     else if(g.span)mode(d.mode);
   }else{
     view=orbit(d.cam,dx,dy);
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
         animate(orbit(view,tail*d.vx,tail*d.vy),190);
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
   const next=reframe(scroll.anchor,exp(scroll.sum));
   if(closeUp(next)!==closeUp(view))mode(closeUp(next));
   view=next;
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
 window.addEventListener('resize',()=>{overview=null;cancel();sync()});
 return {cancel,sync,fit,zoom,focus,update,get moving(){return !!(fingers.size||flight||scroll)},get animating(){return !!flight},get orbiting(){return !!flight?.orbiting}};
}
