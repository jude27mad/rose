'use strict';
// A pair of twisting strands, an inner band and a looser cloud of words.
// The curve is parametrized by distance so the cleft and tip don't clump.
function heartCurve(a){
 const s=Math.sin(a);
 return [s*s*s,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2.55)/16];
}
function heartTargets(count){
 let seed=7581;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const arc=[0],coords=[heartCurve(0)],n=768;
 for(let j=1;j<=n;j++){
  const p=heartCurve(2*Math.PI*j/n),prev=coords[j-1];
  arc.push(arc[j-1]+Math.hypot(p[0]-prev[0],p[1]-prev[1]));
  coords.push(p);
 }
 const points=new Float32Array(count*6);
 for(let i=0,j=0;i<count;i++){
  const distance=(i+random())*arc[n]/count;
  while(j+1<n&&arc[j+1]<distance)j++;
  const a=(j+(distance-arc[j])/(arc[j+1]-arc[j]))*2*Math.PI/n;
  const [x,y]=heartCurve(a),band=random(),angle=a*5+(band<.23?0:Math.PI);
  const cloud=(random()+random()+random()-1.5);
  const r=band<.46?.89+.061*Math.sin(angle)+cloud*.027:
          band<.93?.91+cloud*.126:.94+cloud*.34;
  const z=.162*Math.cos(angle)+.17*(random()-.5);
  const emphasis=random()**68;
  const size=.006+.0068*random()+.029*emphasis;
  // Permute the assignments so phrases on one petal travel to different parts.
  const off=((i*977)%count)*6;
  const dist=r+.14*emphasis;
  points[off]=x*dist;points[off+1]=y*dist;points[off+2]=z;points[off+3]=size;
  const dx=coords[j+1][0]-coords[j][0],dy=coords[j+1][1]-coords[j][1];
  const tilt=Math.atan2(dy*Math.sign(dx),Math.abs(dx))*(1-Math.min(1,emphasis*4));
  points[off+4]=Math.cos(tilt);points[off+5]=Math.sin(tilt);
 }
 return points;
}

// The URL fragment carries an optional dedication, never part of a server request.
function createHeartScene(){
 const hash=new URLSearchParams(location.hash.slice(1));
 const clean=(s,n=28)=>Array.from((s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('');
 // Keep the line breaks in a note. Blank lines go, since space is short under
 // the heart.
 const noteLimit=120;
 const tidy=s=>(s||'').split(/[\r\n]+/).map(line=>clean(line.replace(/\s+/gu,' '),Infinity)).filter(Boolean).join('\n');
 const fitNote=s=>Array.from(tidy(s)).slice(0,noteLimit).join('').trim();
 const shared=phrases.findIndex(([lang])=>lang===hash.get('lang'));
 let language=shared>=0?shared:1,name=clean(hash.get('to')),automatic=shared>=0;
 let note=fitNote(hash.get('note')),finaleStart=0,forming=false;
 const giftLink=!!name||!!note||hash.get('gift')==='1';
 let start=0,source=0,target=0,span=0,resume=false,finishTime=0,pausedForDialog=false;
 let pickingForName=false,draft=language,noticeTimer,findAfterHeart=false,findInRose=true,received=giftLink;
 const findButton=$('#findOnRose');
 const bar=$('#heartBar'),actions=$('#actions'),player=$('#player'),chooser=$('#chooser');
 const reveal=$('#reveal'),dedication=$('#dedication'),inscription=$('#inscription');
 const card=$('#nameCard');
 const state={giftLink,reset,edit,copy,notice,refreshName,
   get name(){return name},get language(){return language},get note(){return note},
   get seconds(){return finaleStart?max(0,(performance.now()-finaleStart)/1000):0},
   get forming(){return forming},morph:0,progress:0,travelling:false,radius:1,rise:0,
   get open(){return this.travelling||this.progress>0},
   get automatic(){return automatic||gift.playing},
   get awake(){return this.travelling||forming||(this.progress===1&&!reduced&&!chooser.open)},
   show,hide,update,draw,resize,cycle,locate,
   get modal(){return chooser.open},
   get ready(){return this.progress===1&&!this.travelling}
 };
 function reset(){
   findButton.hidden=true;findAfterHeart=false;
   automatic=false;
   resume=false;target=source=state.progress=state.morph=finaleStart=0;
   forming=state.travelling=false;
   reveal.hidden=card.hidden=bar.hidden=true;actions.hidden=player.hidden=false;
 }
 let layout=0,word='';
 function refreshName(){
   if(!model)return;
   const aspect=cv.clientWidth/max(1,cv.clientHeight);
   if((model.type||!name)&&word===name&&abs(layout-aspect)<.015)return;
   layout=aspect;word=name;
   model.type=name?nameTargets(name,model.launch.length,aspect):null;
   paint?.letters?.(model.type);
 }
 function show(autoresume=playing){
   if(!ready||target===1)return;
   if(locator.active){locator.leave();view=null}
   automatic=false;
   petals.stop();
   $('#skip').hidden=$('#tips').hidden=true;
   finaleStart=performance.now();forming=!!name&&!reduced;
   if(sound)scoreFinale();
   resume=autoresume;
   play(false);
   navigation.cancel();
   transition(1);
 }
 function hide(){
   if(target===0)return;
   findButton.hidden=true;
   forming=false;finaleStart=0;scoreStop();gift.leave();card.hidden=true;
   transition(0);
 }
 // The ending runs on the clock, so it would finish behind a hidden page. Play
 // it again from the start for anyone who left before it was over.
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden||target!==1||!(state.travelling||forming)||document.querySelector('dialog[open]'))return;
   const playOn=resume;
   reset();show(playOn);
 });
 function transition(to){
   clearTimeout(noticeTimer);$('#notice').textContent='';
   start=performance.now();target=to;source=state.progress;
   span=reduced?0:(to?2775:findAfterHeart?640:2120)*abs(source-target);
   state.travelling=true;
   if(to){
     const focus=player.contains(document.activeElement)||actions.contains(document.activeElement);
     actions.hidden=player.hidden=true;bar.hidden=gift.playing;
     if(focus)$('#goBack').focus({preventScroll:true});
   }else reveal.hidden=true;
   requestDraw();
 }
 function update(now){
   if(!state.travelling){
     if(state.progress!==1||!forming)return false;
     const elapsed=(now-finaleStart)*.001;
     const prev=state.morph;
     state.morph=smooth((elapsed-4.16)/1.39)*(1-smooth((elapsed-8.32)/1.55));
     if(state.morph!==prev){
       reveal.style.opacity=String(1-smooth(state.morph*3));
       reveal.style.visibility=state.morph>.4?'hidden':'';
       card.hidden=state.morph<.66;
       card.style.opacity=String(smooth((state.morph-.66)/.34));
       $('#letter').hidden=true;
     }
     if(elapsed>=9.87){
       forming=false;state.morph=0;card.hidden=true;
       reveal.style.opacity='';reveal.style.visibility='';
       findButton.hidden=false;gift.end();
     }
     return prev!==state.morph;
   }
   const q=span?sat((now-start)/span):1;
   state.progress=mix(source,target,q);if(!target)state.morph=0;
   if(q<1)return true;
   state.progress=target;
   state.travelling=false;
   finishTime=now;
   if(target){
     say();
     reveal.style.opacity='';reveal.style.visibility='';
     reveal.hidden=false;
     if(!forming){findButton.hidden=false;gift.end()}
     if(!reduced&&reveal.animate)reveal.animate([{opacity:0,filter:'blur(6px)'},{opacity:1,filter:'blur(0)'}],{duration:540,easing:'ease-out'});
   }else{
     const focus=bar.contains(document.activeElement);
     bar.hidden=true;actions.hidden=player.hidden=false;
     if(focus)$('#showHeart').focus({preventScroll:true});
     state.morph=0;
     if(findAfterHeart){
       findAfterHeart=false;locator.start(language);
       $('#spotLanguage').focus({preventScroll:true});
     }else if(resume&&t<dur){
       // A sheet can open while the heart is still folding back into the rose.
       const sheet=document.querySelector('dialog[open]');
       if(sheet===chooser)pausedForDialog=true;
       else if(sheet)sheet.addEventListener('close',()=>{
         if(!state.open&&!gift.cover&&!document.querySelector('dialog[open]'))play(true);
       },{once:true});
       else play(true);
     }else if(t>=dur)gift.tip();
   }
   return true;
 }
 function resize(){
   const w=cv.clientWidth,h=cv.clientHeight;
   const radius=max(1,min(w*.458,h*(note?(h<550?.225:.278):h<550?.304:.345)));
   const offset=note?min(.12*h,120):min(h*.068,56);
   reveal.classList.toggle('withNote',!!note);
   state.radius=radius;state.rise=offset/radius;
   reveal.style.setProperty('--heart-y',(h*.5-offset)+'px');
   reveal.style.setProperty('--heart-size',(radius*2)+'px');
   const barHeight=(h<550?44:54)+max(14,min(42,h*.038));
   $('#languageRow').style.top=min(radius*1.205,h*.5+offset-barHeight-29)+'px';
   if(state.progress===1)say();
   if(ready){if(!gift.cover)refreshName();gift.refresh();requestDraw()}
 }
 function say(){
   const [lang,text]=phrases[language];
   $('#current').textContent=lang;
   $('#current').parentElement.setAttribute('aria-label','Choose language, currently '+lang);
   dedication.textContent=name?'For '+name:'';
   dedication.hidden=!name;
   const [x,y,w,h,aspect]=atlasMetrics[language],pen=inscription.getContext('2d',{willReadFrequently:true});
   inscription.width=w;inscription.height=h;
   let left=h,sy=y,dy=0;
   while(left>0){
     const n=min(left,1024-sy%1024);
     pen.drawImage(masks[Math.floor(sy/1024)],x,sy%1024,w,n,0,dy,w,n);
     left-=n;sy+=n;dy+=n;
   }
   const pixels=pen.getImageData(0,0,w,h),data=pixels.data;
   for(let i=0;i<data.length;i+=4){
     data[i+3]=data[i];data[i]=255;data[i+1]=244;data[i+2]=218;
   }
   pen.putImageData(pixels,0,0);
   const r=state.radius;
   inscription.style.width=min((name?.916:.992)*r,aspect*r*.292)+'px';
   inscription.style.top=(name?.042:-.032)*r+'px';
   inscription.setAttribute('aria-label',lang+' — '+text);
   if(name){
     const text=new Image();
     text.alt=phrases[language][1];text.src=inscription.toDataURL();
     card.replaceChildren(text);
   }
   const label=min(24,r*.088);
   pen.font='italic '+label+'px Georgia,serif';
   const measured=pen.measureText(dedication.textContent).width;
   dedication.style.fontSize=label*min(1,.88*r/max(measured,1))+'px';
 }
 function cycle(diff){
   if(!state.ready||gift.playing)return;
   language=(language+diff+phrases.length)%phrases.length;
   say();
   if(!reduced&&inscription.animate)inscription.animate([{opacity:.08,filter:'blur(5px)'},{opacity:1,filter:'blur(0)'}],{duration:310});
 }
 function locate(id){
   if(!ready||state.travelling||gift.playing)return;
   language=id;automatic=false;resume=false;
   if(state.open){
     findAfterHeart=true;t=dur;view=null;hide();
   }else locator.start(id);
 }
 findButton.onclick=()=>locate(language);
 function destination(rose){
   findInRose=rose;
   $('#inRose').setAttribute('aria-pressed',String(rose));
   $('#inHeart').setAttribute('aria-pressed',String(!rose));
 }
 $('#inRose').onclick=()=>destination(true);
 $('#inHeart').onclick=()=>destination(false);
 function select(id){
   if(pickingForName){draft=id;picked=true;pane('edit');return}
   language=id;
   closeSheet(false);
   if(findInRose){
     locate(id);
     if(!state.open)$('#spotLanguage').focus({preventScroll:true});
   }else{
     say();
     if(!state.open)show(pausedForDialog);
   }
   pausedForDialog=false;
 }
 const list=$('#list'),find=$('#find'),input=$('#name'),message=$('#message');
 // For a few minutes after a release, a browser can run this script in its
 // saved copy of the previous page, which has neither of these.
 const aside=$('#voice'),counter=$('#noteCount');
 const renderLanguages=setupLanguages(list,find,select);
 const results=()=>renderLanguages(pickingForName?draft:language);
 function pane(which){
   const edit=which==='edit',pick=which==='list';
   $('#dialogTitle').textContent=edit?'Personalize your rose':pick?'Choose a language':'Copy link';
   $('#choosePane').hidden=!pick;$('#nameForm').hidden=!edit;$('#copyPane').hidden=edit||pick;
   if(edit){
     const lang=phrases[draft][0];
     $('#pick span').textContent=lang;
     if(aside){
       const voice=spokenAs[lang];
       aside.textContent=voice?'This phrase is written '+voice+'.':'';
       aside.hidden=!voice;
     }
   }
   if(pick){
     $('#destination').hidden=pickingForName;
     destination(!state.open);
     find.value='';results();
   }
   if(!chooser.open){
      navigation.cancel();
      pausedForDialog=playing;
      if(playing)play(false);
      chooser.showModal();
   }
   if(pick&&matchMedia('(pointer:fine)').matches)find.focus();
   else if(!pick&&!edit)$('#link').select();
   else $('#dismiss').focus({preventScroll:true});
 }
 function closeSheet(restore=true){
   chooser.close();
   if(restore&&pausedForDialog&&!state.open)play(true);
   if(restore)pausedForDialog=false;
   requestDraw();
 }
 function dismiss(){
   if(pickingForName&&!$('#choosePane').hidden){pane('edit');return}
   closeSheet();
 }
 $('#dismiss').onclick=dismiss;
 chooser.oncancel=e=>{e.preventDefault();dismiss()};
 // Selecting text can end outside the sheet, and browsers report that as a
 // click on the backdrop. Only a press that began there closes the sheet.
 // WebKit skips pointerdown for the press after a text drag, so ask the mouse.
 let pressedOutside=false;
 chooser.onmousedown=e=>{pressedOutside=e.target===chooser};
 chooser.onclick=e=>{if(e.target===chooser&&pressedOutside)dismiss()};
 $('#allLang').onclick=$('#language').onclick=()=>{
   if(!ready||state.travelling||gift.pending)return;
   pickingForName=false;pane('list');
 };
 $('#showHeart').onclick=()=>show();
 $('#goBack').onclick=hide;
 $('#prevLang').onclick=()=>cycle(-1);
 $('#nextLang').onclick=()=>cycle(1);
 // Let a long note stay in the box, so nothing is lost before it is shortened.
 function count(){
   if(!counter)return;
   const used=Array.from(tidy(message.value)).length,over=used-noteLimit;
   counter.textContent=used?used+'/'+noteLimit:'';
   counter.classList.toggle('over',over>0);
   message.setCustomValidity(over>0?'Shorten the note by '+over+(over>1?' characters.':' character.'):'');
 }
 message.oninput=count;
 // An unfinished gift stays in the form until it is previewed, so closing the
 // form by accident loses nothing: what was typed, and a language picked for
 // it. With nothing typed the form starts afresh. So does an answer to a gift,
 // which never starts from a change begun to the words that were sent.
 let filled=[],unsaved=false,picked=false,answer=false;
 function edit(blank=false){
   if(!ready||gift.pending)return;
   if(!unsaved||blank&&!answer){
     input.value=blank?'':name;message.value=blank?'':note;
     filled=[input.value,message.value];unsaved=picked=false;answer=blank;
   }
   if(!picked)draft=language;
   count();
   pickingForName=true;pane('edit');
 }
 $('#nameForm').oninput=()=>{unsaved=input.value!==filled[0]||message.value!==filled[1]};
 $('#personalize').onclick=()=>edit();
 // Someone answering a gift shouldn't start with the words written to them.
 $('#makeGift').onclick=()=>edit(received);
 $('#pick').onclick=()=>pane('list');
 $('#nameForm').onsubmit=e=>{
   e.preventDefault();name=clean(input.value);language=draft;note=fitNote(message.value);
   received=unsaved=false;
   closeSheet(false);pausedForDialog=false;locator.leave();reset();resize();
   gift.load().catch(()=>{fail('Could not create this rose. Reload to try again.')});
 };
 find.oninput=results;
 function notice(text){
   $('#notice').textContent=text;
   clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',2250);
 }
 async function copy(){
   pickingForName=false;
   const link=new URL(location.pathname,location.origin);
   const params=new URLSearchParams({lang:phrases[language][0]});
   if(name)params.set('to',name);
   if(note)params.set('note',note);
   params.set('gift','1');
   link.hash=params.toString();
   try{
    await navigator.clipboard.writeText(link.href);
    notice('Link copied');
   }catch{
    $('#link').value=link.href;pane('copy');
   }
 };
 $('#copy').onclick=copy;
 let down;
 document.addEventListener('pointerdown',e=>{
   if(state.ready&&!gift.playing&&e.target===cv)down=[e.clientX,e.clientY];
 });
 document.addEventListener('pointerup',e=>{
   if(!down)return;
   const [x,y]=down;down=null;
   if(!state.ready||e.target!==cv||abs(y-e.clientY)>80||abs(e.clientX-x)<36)return;
   cycle(e.clientX-x>36?-1:1);
 });
 document.addEventListener('pointercancel',()=>down=null);
 window.addEventListener('resize',resize);
 resize();
 const drawEffects=makeEffects();
 function draw(now){
   drawEffects(now,state,finishTime);
 }
 return state;
}
// Render fine glints separately from the mesh. Once the heart has formed,
// the lettering can stay still while the bright strands keep pulsing.
function makeEffects(){
 const field=$('#lights'),pen=field.getContext('2d');
 if(!pen)return ()=>{};
 function brush(colour){
   const c=document.createElement('canvas');c.width=c.height=96;
   const p=c.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48);
   g.addColorStop(0,'#fff7df');g.addColorStop(.065,colour+'df');
   g.addColorStop(.19,colour+'7c');g.addColorStop(.48,colour+'26');g.addColorStop(1,colour+'00');
   p.fillStyle=g;p.fillRect(0,0,96,96);return c;
 }
 const gold=brush('#ffbf71'),pink=brush('#ff385f'),red=brush('#f51349');
 function spark(x,y,size,alpha,image=gold){
   if(alpha<.006)return;
   pen.globalAlpha=min(1,alpha);
   pen.drawImage(image,x-size*.5,y-size*.5,size,size);
 }
 function star(x,y,size,light){
   spark(x,y,size*4,light*.82);spark(x,y,size*1.31,light);
   pen.globalAlpha=sat(light*.84);pen.fillStyle='#fff2d7';
   pen.beginPath();pen.moveTo(x-size,y);
   pen.quadraticCurveTo(x,y,x,y-1.35*size);
   pen.quadraticCurveTo(x,y,x+size,y);
   pen.quadraticCurveTo(x,y,x,y+1.35*size);
   pen.quadraticCurveTo(x,y,x-size,y);pen.fill();
 }
 const count=188,path=Array.from({length:count},(_,i)=>heartCurve(2*PI*i/count));
 let seed=79;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const flecks=Array.from({length:255},()=>[random()*2*PI,random(),random(),random()]);
 function comet(cam,time,amount,w,h){
   // A spiral of sparks rises in front of the plant and passes behind it.
   const {right,up,dir}=basis(cam),d=cam[3]*1.48,lens=d*w/(cam[3]*scaleFactor());
   for(let j=0;j<165;j++){
     const u=time-j*.0042;
     if(u<0)break;
     const angle=2*PI*(u*2.04-.15);
     const r=1.79+smooth((u-.4)*2.3)*1.16;
     const x=sin(angle)*r,y=mix(-4.74,3.68,u),z=cos(angle)*r+.16;
     const X=x-cam[0],Y=y-cam[1],Z=z-cam[2];
     const depth=X*dir[0]+Y*dir[1]+Z*dir[2];
     const front=smooth((x*dir[0]+z*dir[2]+.32)/1.15);
     const alpha=amount*(1-j/165)**2*(.05+.95*front);
     if(alpha<.004||d<=depth)continue;
     const k=lens/(d-depth);
     const px=w*.5+k*(X*right[0]+Y*right[1]+Z*right[2]);
     const py=h*.5-k*(X*up[0]+Y*up[1]+Z*up[2]);
     const tail=(.12+j*.004)*k;
     if(j===0)star(px,py,k*.19,alpha);
     spark(px,py,k*.34,alpha*.29,j%6?pink:gold);
     spark(px,py,k*.077,alpha*.95);
     if(j%2===0)spark(px+tail*sin(j*91),py+tail*cos(j*153),k*.13,alpha*.74);
   }
 }
 return (now,scene,finished)=>{
   pen.save();pen.globalCompositeOperation='lighter';
   const w=cv.clientWidth,h=cv.clientHeight,R=scene.radius;
   const q=scene.progress;
   if(q===0){
     if(petals.active)petals.draw(now,pen,w,h);
     if(!view&&!reduced&&t>=2.4&&t<8.4){
       const f=(t-2.4)/6;
       comet(camera(t),f,smooth(f*6)*smooth((1-f)*6),w,h);
     }
     pen.restore();return;
   }
   const seconds=reduced?0:scene.travelling?(q-1)*2.65:max(0,(now-finished)*.001);
   const a=smooth((q-.41)/.56)*(1-smooth(scene.morph*1.5)),cx=w*.5,cy=h*.5-scene.rise*R;
   const beat=reduced?0:rhythm.beat;
   const pulse=1+.033*beat;
   if(scene.morph>0){
     const scatter=sin(PI*scene.morph),mid=h*.475;
     for(let i=0;i<110;i++){
       const [p,f,z,g]=flecks[i];
       const px=w*(.5+.47*cos(p+seconds*.024)*f),py=mid+min(w*.39,h*.32)*sin(p)*z;
       const k=scene.morph*(.44+.38*cos(seconds*1.8+g*10));
       if(i%29===0)star(px,py,8,k);
       else spark(px,py,3+f*11+scatter*8,k*.64);
     }
   }
   // Twin spirals of pulsing light pass through the cloud of phrases.
   if(a>0){
    for(let i=0;i<count;i++){
      const theta=2*PI*i/count;
      const [x,y]=path[i],c=cos(theta*5-seconds*.89);
      const r=R*(.892+.059*c)*pulse;
      const other=path[(i+1)%count];
      const speed=min(1.1,50*Math.hypot(other[0]-x,other[1]-y));
      const light=(.64+.22*sin(theta*2-seconds*3.1)+.35*beat)*speed;
      spark(cx+x*r,cy-y*r,R*.455,a*light*.071,red);
      if(i%2===0)spark(cx+x*r,cy-y*r,R*.091,a*light*.28,pink);
    }
    for(let j=0;j<3;j++){
     const u=seconds*(j===2?-.63:.69)+2.094*j;
     for(let i=0;i<65;i+=2){
      const theta=u+(j===2?1:-1)*i*.010;
      const [x,y]=heartCurve(theta);
      const r=R*(.891+.061*cos(theta*5-seconds*.89))*pulse;
      const px=cx+x*r,py=cy-y*r,light=a*(1-i/65)**2;
      spark(px,py,R*.125,light*.22,pink);
      spark(px,py,R*.045,light*.89);
      if(i===0)star(px,py,R*.047,light);
     }
    }
   }
   // Two gold trails lead the scattered letters into their new orbit.
   const drift=sin(PI*q)**2;
   if(drift>.02)for(let sign of [-1,1]){
     for(let i=0;i<78;i++){
       const u=q-i*.00215,theta=2*PI*(u*1.45-.375);
       const lobe=sign*R*(.98-.36*cos(PI*u));
       const px=cx+lobe*sin(theta),py=cy+lobe*cos(theta)*.82;
       const alpha=drift*(1-i/78)**1.75;
       spark(px,py,R*.096,alpha*.18,pink);
       spark(px,py,R*.042,alpha*.73);
       if(i===0)star(px,py,R*.076,alpha);
     }
   }
   if(scene.morph<.74)for(const [angle,f,z,g] of flecks){
     const theta=angle+(q-1)*3.7+seconds*(.044+.11*f);
     const [x,y]=heartCurve(theta);
     const r=R*(.80+.34*f+.064*sin(angle*6+seconds+z*8)+sin(PI*q)*g)*pulse;
     const light=(.5+.49*cos(seconds*(2+g*2)+angle*3+f*11))*(.2+.8*z)*smooth(q/.34)*(1-smooth(scene.morph*1.4));
     const px=cx+r*x,py=cy-r*y;
     if(g>.96)star(px,py,R*.024,light);
     else spark(px,py,R*(.014+.04*g),light,g<.27?pink:gold);
   }
   pen.restore();
 };
}
