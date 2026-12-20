'use strict';

// Work in object space so the touched petal stays attached as it flexes.
// Keep three contacts, regardless of the number of pointer events per frame.
function petalBrush(){
 const strokes=new Float32Array(24);
 let tracks=[],pending=null;
 function hit(x,y){
   if(reduced||t<5.7||heart.open||gift.playing||gift.cover||!ready)return;
   const cam=view||camera(t);
   if(cam[3]<2.4)return;
   const {right,up,dir}=basis(cam),dist=cam[3]*1.48,scale=cv.clientWidth/(cam[3]*scaleFactor());
   const X=x-cv.clientWidth*.5,Y=cv.clientHeight*.5-y,V=model.verts;
   let best=Infinity,chosen;
   const threshold=max(12,min(cv.clientWidth,cv.clientHeight)*.035)**2;
   for(const range of model.petalRanges){
     const open=unfurl(t,V[range[0]*160+3],rhythm.swell);
     for(let m=range[0]*160+40;m<range[1]*160;m+=160){
       const ax=mix(V[m+4],V[m],open),ay=mix(V[m+5],V[m+1],open),az=mix(V[m+6],V[m+2],open);
       const a=ax-cam[0],b=ay-cam[1],c=az-cam[2];
       const depth=a*dir[0]+b*dir[1]+c*dir[2];
       if(depth>=dist-.04)continue;
       const w=scale*dist/(dist-depth),sx=w*(a*right[0]+b*right[1]+c*right[2])-X;
       if(sx*sx>threshold)continue;
       const sy=w*(a*up[0]+b*up[1]+c*up[2])-Y,r2=sx*sx+sy*sy;
       if(r2>threshold)continue;
       const cost=r2-threshold*depth/dist*3;
       if(cost<best){best=cost;chosen={range,ax,ay,az,x,y}}
     }
   }
   return chosen;
 }
 function apply(h,now){
   if(!h)return;
   let rec=tracks.find(p=>p.range===h.range);
   if(rec){
     rec.ax=mix(rec.ax,h.ax,.38);rec.ay=mix(rec.ay,h.ay,.38);rec.az=mix(rec.az,h.az,.38);
     rec.x=mix(rec.x,h.x,.45);rec.y=mix(rec.y,h.y,.45);rec.last=now;
   }else{
     if(tracks.length>=3)tracks.sort((a,b)=>b.last-a.last).pop();
     const ids=[heart.language];
     for(let j=1;j<4;j++)ids.push(model.langIDs[h.range[0]+j*29]);
     tracks.push({...h,last:now,start:now,ids});
   }
 }
 function update(now){
   if(!pending&&!tracks.length)return false;
   if(pending){apply(hit(pending.x,pending.y),now);pending=null}
   tracks=tracks.filter(p=>now-p.last<1120);
   strokes.fill(0);
   for(let i=0;i<tracks.length;i++){
     const e=tracks[i],age=now-e.start,release=now-e.last;
     const amount=smooth(age/236)*(1-smooth((release-170)/950));
     strokes.set([e.ax,e.ay,e.az,amount,...e.range,.9+.1*sin(age*.006),0],i*8);
   }
   return true;
 }
 function press(x,y){
   const h=hit(x,y);
   if(!h)return false;
   apply(h,performance.now());requestDraw();return true;
 }
 function brush(x,y){
   if(reduced||t<5.7||!ready||gift.playing||heart.open)return;
   pending={x,y};if(!frame)frame=requestAnimationFrame(tick);
 }
 // Let a few of the lifted words pass close enough to the lens to read.
 const stamps=new Map();
 function glyph(id){
   if(stamps.has(id))return stamps.get(id);
   const [x,y,w,h]=atlasMetrics[id],canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   const pen=canvas.getContext('2d',{willReadFrequently:true});
   for(let row=0;row<h;){
     const sy=(y+row)%1024,n=min(h-row,1024-sy);
     pen.drawImage(masks[Math.floor((y+row)/1024)],x,sy,w,n,0,row,w,n);
     row+=n;
   }
   const img=pen.getImageData(0,0,w,h),data=img.data;
   for(let i=0;i<data.length;i+=4){
     data[i+3]=data[i];data[i]=255;data[i+1]=227;data[i+2]=179;
   }
   pen.putImageData(img,0,0);
   if(stamps.size>=12)stamps.delete(stamps.keys().next().value);
   stamps.set(id,canvas);return canvas;
 }
 function draw(now,pen,w,h){
   if(!tracks.length)return;
   const track=tracks.reduce((a,b)=>a.last>b.last?a:b);
   const age=now-track.start;
   const power=smooth(age/330)*(1-smooth((now-track.last-130)/910));
   const d=min(w,h),r=min(180,d*.31)*power;
   if(r<1)return;
   for(let j=0;j<4;j++){
     const im=glyph(track.ids[j]),a=(j===0?0:j===1?-.97:j===2?1.14:2.28)+.14*sin(age*.004+j);
     const size=min(j===0?21:14,d*(j===0?.048:.033),d*.32*im.height/im.width);
     const height=size*(.68+.32*power),width=height*im.width/im.height;
     const x=track.x+sin(a)*r,y=track.y-cos(a)*r;
     pen.globalAlpha=power*(j===0?1:.73);
     pen.save();pen.translate(x,y);pen.rotate(.16*sin(a));
     pen.shadowColor='#400513';pen.shadowBlur=7;pen.globalCompositeOperation='source-over';
     pen.drawImage(im,-width*.5,-height*.5,width,height);
     pen.restore();
   }
 }
 function stop(){tracks=[];pending=null;strokes.fill(0)}
 return {draw,press,brush,update,stop,strokes,get active(){return !!(tracks.length||pending)}};
}
