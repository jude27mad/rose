'use strict';

// A word is a strip of six triangles (four pairs of bottom/top vertices).
// Work with the actual open mesh so this also follows personalized petals.
function roseSpots(model,id){
 const V=model.verts, ranges=model.petalRanges;
 const add=(a,b)=>a.map((n,i)=>n+b[i]),sub=(a,b)=>a.map((n,i)=>n-b[i]);
 const mul=(a,k)=>a.map(n=>n*k);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=a=>mul(a,1/Math.hypot(...a));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const mean=points=>mul(points.reduce(add),1/points.length);
 function patch(index){
   const m=index*160,ar=V[m+15];
   const P=Array.from({length:8},(_,j)=>V.subarray(m+20*j,m+20*j+3));
   const cols=[0,2,4,6];
   const R=unit(sub(add(P[6],P[7]),add(P[0],P[1])));
   const rise=mean(cols.map(j=>sub(P[j+1],P[j])));
   const D=unit(cross(R,rise)),U=cross(D,R);
   const origin=mean(P);
   const X=P.map(p=>dot(sub(p,origin),R)),Y=P.map(p=>dot(sub(p,origin),U));
   const Z=P.map(p=>dot(sub(p,origin),D));
   // Inscribe a correctly proportioned glyph in this curved strip. The
   // atlas entry and mesh stay the same, even for right-to-left writing.
   const l=Math.max(X[0],X[1]),r=Math.min(X[6],X[7]);
   const b=Math.max(...cols.map(j=>Y[j])),t=Math.min(...cols.map(j=>Y[j+1]));
   const w=Math.min((r-l)*.906,(t-b)*.81*ar),h=w/ar;
   if(!(h>.005&&w>.025))return;
   const center=add(origin,add(mul(R,(l+r)/2),mul(U,(b+t)/2)));
   const uv=new Float32Array(16);
   for(let i=0;i<8;i++){
     uv[i*2]=(X[i]-(l+r)/2)/w;
     uv[i*2+1]=((b+t)/2-Y[i])/h;
   }
   const petal=ranges.findIndex(([start,end])=>index>=start&&index<end);
   const width=(X[6]+X[7]-X[0]-X[1])/2,height=dot(rise,U);
   const depth=Math.max(...Z)-Math.min(...Z);
   const area=w*h/(width*height);
   const score=area*3+Math.min(1,h/.033)+.5*V[m+16]+.24*D[2]
     -.45*Math.abs(dot(R,rise)/height)-depth/w-1.5*Math.abs(R[1]);
   return {index,petal,center,R,U,D,w,h,uv,score,width,height};
 }
 // Conservative separating-plane test. Keep a clear corridor from the ink
 // all the way out to the overview, including rolled parts of its own petal.
 function clear(spot){
   const {center:c,D,R,U,w,h,height,petal}=spot;
   const [start,end]=ranges[petal];
   const halfW=w*.59,halfH=h*.82;
   for(let m=0;m<V.length;m+=160){
     const floor=m>=start*160&&m<end*160?Math.max(height,.024):-height*.42;
     let outside=31;
     for(let p=m;p<m+160&&outside;p+=20){
       const x=V[p]-c[0],y=V[p+1]-c[1],z=V[p+2]-c[2];
       const f=x*D[0]+y*D[1]+z*D[2];
       const a=x*R[0]+y*R[1]+z*R[2],b=x*U[0]+y*U[1]+z*U[2];
       outside&=(f<floor?1:0)|(a< -halfW?2:a>halfW?4:0)|(b< -halfH?8:b>halfH?16:0);
     }
     if(!outside)return false;
   }
   return true;
 }
 const candidates=[];
 for(let i=0;i<model.langIDs.length;i++){
   if(model.langIDs[i]!==id||V[i*160+3]<.8)continue;
   const spot=patch(i);
   if(spot)candidates.push(spot);
 }
 candidates.sort((a,b)=>b.score-a.score);
 const spots=[];
 for(const spot of candidates){
   if(spots.some(s=>s.petal===spot.petal)||!clear(spot))continue;
   spots.push(spot);
   if(spots.length===3)break;
 }
 return spots;
}

// The wide and close views look along the same line of sight. Place the
// camera above the actual letters, then aim at the bloom or the phrase.
function spotCamera(spot,wide,width,height){
 const {center,R,D,w,h}=spot,aspect=width/height;
 const scale=Math.max(1,aspect*1.23);
 const pixelWidth=Math.min(.71*width,.19*height*w/h,650,height*.9);
 const size=Math.max(.115,w*width/(pixelWidth*scale));
 const distance=wide?Math.max(7.15,9.75*Math.min(aspect,1/1.23))*1.48:size*1.48;
 const target=wide?[0,-.38,.24]:center;
 const line=center.map((v,i)=>v+distance*D[i]-target[i]);
 const d=Math.hypot(...line);
 const yaw=Math.atan2(line[0],line[2]),pitch=Math.asin(line[1]/d);
 const ca=Math.cos(yaw),sa=Math.sin(yaw),ce=Math.cos(pitch),se=Math.sin(pitch);
 const roll=wide?0:Math.atan2(se*(sa*R[0]+ca*R[2])-ce*R[1],ca*R[0]-sa*R[2]);
 return [...target,d/1.48,yaw,pitch,roll];
}
