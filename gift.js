'use strict';

// Keep model construction off the animation thread. Local file previews
// and restricted browsers can still use the same generator synchronously.
function roseModel(atlas,name,language){
 const build=()=>createRose(atlas,name,language);
 if(!window.Worker||location.protocol==='file:')return Promise.resolve(build());
 return new Promise(resolve=>{
   let worker;
   function fallback(){worker?.terminate();resolve(null)}
   try{
     worker=new Worker('./grow.js?v=16');
     worker.onerror=fallback;
     worker.onmessage=e=>{worker.terminate();resolve(e.data)};
     worker.postMessage({atlas,name,language});
   }catch{fallback()}
 }).then(data=>data||build());
}

function setupGifts(){
 const cover=$('#invitation'),open=$('#openGift'),quiet=$('#quiet'),preview=$('#preview'),
       letter=$('#letter'),ending=$('#ending'),skip=$('#skip'),tips=$('#tips');
 let preparing=false,showing=false,viewing=false,own=false,sequence=0;
 let awake=null,rest=0;
 const state={
   get playing(){return showing},
   get cover(){return !cover.hidden},
   get recipient(){return viewing},
   get pending(){return preparing},
   get preview(){return own},
   invite,begin,end,refresh,load,tip,leave,skip:skipIntro
 };
 function invite(editing=false){
   own=editing;viewing=showing=false;preparing=true;
   scoreStop();playing=false;track.pause();view=null;
   document.body.classList.add('cinema');
   cover.hidden=false;letter.hidden=preview.hidden=ending.hidden=skip.hidden=quiet.hidden=true;
   open.textContent='Opening…';open.disabled=true;
   $('main').inert=true;
   $('#heartBar').hidden=true;
   heart.reset();
 }
 function begin(){
   preparing=false;
   open.disabled=false;open.textContent='Open with sound';
   quiet.hidden=false;preview.hidden=!own;
 }
 async function load(){
   const serial=++sequence;
   invite(true);
   const fresh=await roseModel(atlasMetrics,heart.name,heart.language);
   if(serial!==sequence)return;
   model=fresh;
   model.launch.sort((a,b)=>a-b);
   t=reduced?dur:0;
   petals.stop();
   heart.refreshName();
   paint.replace?.(model);
   requestDraw();begin();
 }
 // A gift plays for half a minute without a touch. Many phones lock after 30
 // seconds, just as the name forms. Keep the screen on for the gift and for
 // half a minute with the note. Browsers without this still play the gift.
 function stayAwake(on){
   clearTimeout(rest);
   awake?.then(lock=>lock?.release());
   awake=on?navigator.wakeLock?.request('screen').catch(()=>{}):null;
   if(on)rest=setTimeout(stayAwake,65000);
 }
 function start(withSound){
   if(preparing)return;
   heart.reset();
   $('main').inert=false;
   viewing=showing=true;
   stayAwake(true);
   sound=withSound;
   if(sound)scoreUnlock();
   cover.hidden=letter.hidden=ending.hidden=true;
   document.body.classList.add('cinema');
   skip.hidden=true;
   if(reduced){
     t=dur;heart.show(false);
   }else{
     t=0;play(true);
     if(cover.animate)$('main').animate([{opacity:0},{opacity:1}],{duration:540});
   }
 }
 function skipIntro(){
   if(!showing||heart.open)return;
   t=dur;view=null;skip.hidden=true;
   heart.show(false);
 }
 function end(){
   showing=false;skip.hidden=true;
   document.body.classList.remove('cinema');
   $('#heartBar').hidden=viewing&&!own;
   ending.hidden=!viewing||own;
   $('#wallpaper').hidden=viewing&&!own;
   updateTimeline();refresh();
   if(viewing&&!reduced){
     for(const el of [letter,$('header'),$('footer'),$('#languageRow')])
       if(!el.hidden&&el.animate)el.animate([{opacity:0},{opacity:1}],{duration:850,easing:'ease-out'});
   }
 }
 function refresh(){
   if(heart.ready&&!showing&&!heart.note){
     // Keep the language arrows clear of the actual footer, including
     // Find in rose and the phone's safe-area inset. Use the heart's
     // interior when there isn't room under the tip.
     const r=heart.radius,center=cv.clientHeight*.5-heart.rise*r;
     const row=$('#languageRow');
     const limit=$('footer').getBoundingClientRect().top-center-row.offsetHeight*.5-9;
     row.style.top=(limit>=r+min(18,r*.08)?min(r*1.205,limit):max(.38*r,.19*r+25))+'px';
   }
   letter.hidden=!heart.note||!heart.ready||showing||heart.morph>0;
   if(!letter.hidden){
     const bottom=innerHeight*.5+(1.12-heart.rise)*heart.radius;
     const pin=$('#findOnRose').getBoundingClientRect();
     letter.style.maxWidth=pin.left>innerWidth*.5&&pin.bottom>bottom?
       max(1,2*(pin.left-innerWidth*.5-10))+'px':'';
     const available=max(38,$('footer').getBoundingClientRect().top-bottom-12);
     letter.style.top=bottom+'px';letter.style.maxHeight=available+'px';
     // Run the lines together when there isn't room for them. Hiding the last
     // one could hide who the note is from.
     for(const words of [heart.note,heart.note.replace(/\n/g,' ')]){
       letter.textContent=words;
       let size=min(24,max(16,min(innerHeight,innerWidth)*.043));
       letter.style.fontSize=size+'px';
       while(letter.scrollHeight>available&&size>13)letter.style.fontSize=(--size)+'px';
       if(letter.scrollHeight<=available)break;
     }
   }
 }
 function leave(){
   showing=viewing=false;stayAwake(false);
   $('#wallpaper').hidden=false;
   skip.hidden=letter.hidden=ending.hidden=true;
   document.body.classList.remove('cinema');
 }
 function tip(){
   if(heart.open||viewing||reduced||tips.dataset.done)return;
   tips.hidden=false;tips.classList.add('lit');tips.dataset.done='1';
   setTimeout(()=>{tips.classList.remove('lit');setTimeout(()=>tips.hidden=true,640)},3600);
 }
 open.onclick=()=>start(true);
 quiet.onclick=()=>start(false);
 skip.onclick=skipIntro;
 $('#again').onclick=()=>{scoreStop();start(sound)};
 $('#explore').onclick=()=>heart.hide();
 $('#exitPreview').onclick=()=>{
   cover.hidden=true;$('main').inert=false;
   leave();t=dur;view=null;play(false);tip();
 };
 $('#editPreview').onclick=()=>heart.edit();
 $('#copyPreview').onclick=()=>heart.copy();
 cv.addEventListener('pointerup',()=>{if(showing&&!heart.open)skip.hidden=!skip.hidden});
 // Hiding the page releases the screen.
 document.addEventListener('visibilitychange',()=>{if(showing&&!document.hidden)stayAwake(true)});
 $('#save').onclick=$('#wallpaper').onclick=async()=>{
   if(!ready||document.querySelector('dialog[open]'))return;
   const resume=playing;
   if(resume)play(false);
   try{await saveWallpaper(model,heart.name,heart.language)}
   catch{heart.notice('Could not save wallpaper')}
   if(resume&&!heart.open)play(true);
   requestDraw();
 };
 return state;
}
