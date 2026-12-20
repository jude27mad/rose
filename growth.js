'use strict';

// The shader, the software renderer and the gesture hit test sample the same
// pose at the playback time. No incremental simulation to drift when seeking.
const growthEnd=4.45;
// Leave a beat for the bud to settle. The first whorl starts opening at
// 4.64 s, and the heart of the flower finishes on the 8.35 s accent.
const unfurlCore=5.93,unfurlLead=1.29,unfurlSpan=2.42;
const growthPose=new Float32Array(6*8);
let root,joints;
function growthAt(time){
 if(time>=growthEnd)return null;
 if(!root){root=stem(-5.2);joints=leafBases.map(stem)}
 const pose=growthPose;
 // Two vec4s per part. The first is the in-plane transform, the second
 // translates the moving joint and sets the depth scale.
 function part(index,sx,sy,sz,angle,x,y,z,base){
   const p=index*8,c=cos(angle),s=sin(angle);
   pose[p]=c*sx;pose[p+1]=-s*sy;
   pose[p+2]=s*sx;pose[p+3]=c*sy;
   pose[p+4]=x-(base?pose[p]*base[0]+pose[p+1]*base[1]:0);
   pose[p+5]=y-(base?pose[p+2]*base[0]+pose[p+3]*base[1]:0);
   pose[p+6]=z-(base?sz*base[2]:0);
   pose[p+7]=sz;
 }
 const extension=smooth((time+.43)/3.12);
 const girth=.32+.68*extension;
 part(1,girth,extension,girth,0,...root,root);
 const x=pose[12],y=pose[13],z=pose[14];
 // Young leaves point up, then lengthen and roll away from the stalk.
 for(let j=0;j<3;j++){
   const b=joints[j],u=sat((time-leafStarts[j])/1.64);
   const length=smooth(u),width=length*(.18+.82*smooth((u-.15)/.8));
   const angle=(j===0?1:-1)*(1-smooth(u))*(j===1?.77:1.07);
   part(j+2,length,width,width,angle,x+girth*b[0],y+extension*b[1],z+girth*b[2],b);
 }
 // The green calyx leads the new bud. Height develops before fullness.
 const cup=smooth((time-.92)/2.64);
 part(5,cup,cup*(1+.9*(1-cup)),cup,0,x,y,z);
 const height=smooth((time-1.18)/3.17);
 const width=height*(.66+.34*smooth((time-2.17)/2.28));
 part(0,width,height,width,0,x,y,z);
 return pose;
}
function unfurl(time,kind,swell){
 return smooth((time-unfurlCore+unfurlLead*max(0,kind)+.101*swell)/unfurlSpan);
}
