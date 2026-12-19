'use strict';

function createLocator(){
 const panel=$('#location'),label=$('#spotLanguage span'),status=$('#spotStatus');
 const overview=$('#overview'),caption=$('#overview span'),another=$('#another');
 const order=phrases.map((_,i)=>i).sort((a,b)=>phrases[a][0].localeCompare(phrases[b][0],'en'));
 const cache=new WeakMap();
 let list=[],position=0,spot=null,wide=false,manual=false,pinThreshold=0;
 const pin=$('#petalPin');
 function start(id){
   let entries=cache.get(model);
   if(!entries){entries=new Map();cache.set(model,entries)}
   if(!entries.has(id))entries.set(id,roseSpots(model,id));
   list=entries.get(id);
   if(!list.length){
     leave();heart.notice('No clear view of this phrase.');return;
   }
   position=0;
   if(!spot){
     const current=view||camera(t);
     play(false);t=dur;
     view=current[3]>4?current:camera(dur);
     panel.hidden=false;
     document.body.classList.add('locating');
     updateControls();
   }
   label.textContent=phrases[id][0];
   another.hidden=list.length<2;
   select(true);
 }
 function select(travel){
   const [language,words]=phrases[heart.language];
   const depart=spot&&!manual&&!wide&&!navigation.moving?
     spotCamera(spot,true,cv.clientWidth,cv.clientHeight):null;
   spot=list[position];manual=wide=false;
   pin.hidden=true;
   status.textContent=language+' · '+words+' · Petal '+(position+1)+' of '+list.length;
   another.title='Next petal ('+(position+1)+' of '+list.length+')';
   go(travel,depart);
 }
 function go(travel,depart){
   manual=false;
   const frame=far=>spotCamera(spot,far,cv.clientWidth,cv.clientHeight);
   const close=frame(false);
   pinThreshold=max(.62,close[3]*1.3);
   navigation.focus(wide?frame(true):close,travel?frame(true):null,wide,depart);
   caption.textContent=wide?'Zoom here':'Show spot';
   overview.title=wide?'Zoom to the phrase':'See where this phrase sits on the rose';
 }
 function moved(){
   if(!spot||manual)return;
   pin.hidden=true;manual=true;caption.textContent='Refocus';overview.title='Return to this phrase';
 }
 function leave(){
   if(!spot)return;
   spot=null;pin.hidden=true;
   panel.hidden=true;
   document.body.classList.remove('locating');
   navigation.cancel({settle:false});
 }
 function close(){
   leave();navigation.fit();
   $('#allLang').focus({preventScroll:true});
 }
 function cycle(step){
   heart.locate(order[(order.indexOf(heart.language)+order.length+step)%order.length]);
 }
 // Mark the actual surface point while the camera is far enough away that
 // individual words cannot be read. The close-up ink is drawn by the mesh.
 function draw(cam){
   if(!spot||manual||cam[3]<=pinThreshold||navigation.orbiting){
     pin.hidden=true;return;
   }
   const {right,up,dir}=basis(cam);
   const d=cam[3]*1.48,w=cv.clientWidth,h=cv.clientHeight;
   const v=spot.center.map((n,i)=>n-cam[i]);
   const along=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
   const depth=d-along(dir);
   if(depth<=.04){pin.hidden=true;return}
   const k=d*w/(cam[3]*scaleFactor()*depth);
   const x=w/2+k*along(right),y=h/2-k*along(up);
   pin.style.transform='translate3d('+x+'px,'+y+'px,0)';
   pin.style.opacity=String(smooth((cam[3]-pinThreshold)/1.8));
   pin.disabled=!wide;
   pin.style.pointerEvents=wide?'':'none';
   pin.hidden=false;
 }
 pin.onclick=()=>{wide=false;go(false);overview.focus({preventScroll:true})};
 $('#prevSpot').onclick=()=>cycle(-1);
 $('#nextSpot').onclick=()=>cycle(1);
 $('#spotLanguage').onclick=()=>$('#allLang').click();
 another.onclick=()=>{position=(position+1)%list.length;select(true)};
 overview.onclick=()=>{wide=manual?false:!wide;go(false)};
 $('#toHeart').onclick=()=>heart.show(false);
 $('#exitSpot').onclick=close;
 window.addEventListener('resize',()=>{
   if(spot&&!manual)go(false);
 });
 return {start,leave,close,cycle,draw,moved,get active(){return !!spot},get spot(){return spot}};
}
