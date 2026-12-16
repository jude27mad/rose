'use strict';
// The bloom inclines gently towards the viewer on its stem.
function head(x,y,z){
 const ca=cos(.34),sa=sin(.34);
 return [x,ca*y-sa*z,sa*y+ca*z];
}
function stem(y){
  return [-.182*sin(-y*1.26)+.076*y,y,.105*sin(y*1.82)];
}
function leaf(v,j){
 const [y,l,h,d,w]=[[-2.79,2.33,.86,.49,.51],[-3.76,-2.21,1.31,.27,.53],[-1.64,-1.62,.24,-.62,.34]][j];
 const b=stem(y),q=v*2-1;
 return function(u){
  const s=sat(l<0?1-u:u);
  const sw=pow(max(.00001,sin(PI*pow(s,1.22))),.91)*w;
  const cusp=(1-.029*(1-cos(s*PI*34))*abs(q)**5);
  const curl=.17*sin(3.7*s)*sin(PI*s), fy=sw*q*cusp;
  return [b[0]+l*s-fy*.33*Math.sign(l),
      y+h*s+.186*sin(4*s)+.112*s**5+fy*(.93+.12*cos(8*s))+.13*q*q*sw,
      b[2]+d*s+curl+sw*(.46*abs(q)-.19*q*q+.21*sin(s*6)*q)+.03*sin(13*s+q*1.9)*sw];
 }
}
// A separate seeded stream keeps the choreography and order of languages
// independent of the cultivar. Reopening a gift recreates its exact bloom.
function cultivar(name){
 const key=name.trim().replace(/\s+/g,' ').toLowerCase().normalize('NFC');
 if(!key)return null;
 let seed=2166136261;
 for(const c of key)seed=Math.imul(seed^c.codePointAt(0),16777619);
 const random=()=>{
   let x=seed=(seed+0x6d2b79f5)|0;
   x=Math.imul(x^(x>>>15),x|1);
   x^=x+Math.imul(x^(x>>>7),x|61);
   return ((x^(x>>>14))>>>0)/4294967296;
 };
 // Body colour, with a separate icy or warm blush at the petal tips.
 const palette=[
   [1.20,.025,.14,.10,.09], // crimson
   [1.14,.032,.36,.12,.18], // raspberry
   [1.00,.018,.22,.05,.15], // claret
   [1.20,.23,.38,.28,.23],  // antique pink
   [1.24,.29,.18,.32,.18],  // apricot
   [1.19,.116,.105,.24,.12] // coral
 ];
 const [red,green,blue,sun,ice]=palette[Math.floor(random()*palette.length)];
 return {
   red,green:green+random()*.05,blue:blue+random()*.072,sun,ice,
   angle:random()*PI*2,twist:(random()-.5)*.3,
   cup:random()-.5,frill:.77+.53*random(),
   ranks:Array.from({length:7},()=>[(random()-.5)*.30,.95+random()*.09,.86+.31*random()])
 };
}
function createRose(atlas,name='',language=1){
 const variety=cultivar(name),petalRanges=[];
 const featured=[language,...[0,2,1].filter(x=>x!==language)];
 const highlight=!!variety||language!==1;
 let rndState=123,rand=()=>((rndState=Math.imul(rndState,1664525)+1013904223>>>0) / 4294967296);
 const total=22186,seg=3, per=2*(seg+1),verts=new Float32Array(total*per*20),idx=new Uint32Array(total*6*seg);
 let nv=0,ni=0,count=0,launch=[],langIDs=[],selection=[];
 const norm=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 let bag=[];
 function lang(){
   if(!bag.length){
     bag=atlas.map((_,i)=>i);
     for(let j=bag.length-1;j>0;j--){let i=Math.floor((j+1)*rand());[bag[i],bag[j]]=[bag[j],bag[i]]}
   }
   return bag.pop()
 }
 function surface(N,rows,type,at,paint,schedule,style=0,measure=at){
  let widths=[],sum=0;
  for(let j=0;j<rows;j++){
    let v=(j+.5)/rows,prev=measure(0,v,1),w=0;
    for(let k=1;k<=18;k++){let pt=measure(k/18,v,1);w+=norm(pt,prev);prev=pt}
    w=w**.78;sum+=w;widths.push(w)
  }
  let upto=0,done=0;
  for(let j=0;j<rows;j++){
    let v=(j+.5)/rows;
    upto+=widths[j];
    let n=j===rows-1?N-done:j+1+Math.round((N-rows)*upto/sum)-done; done+=n;
    let langs=Array.from({length:n},lang);
    if(style===1&&j>=17&&j<=19)langs[Math.floor(n/2)]=featured[j-17];
    let weights=langs.map(i=>(atlas[i][4]+.68)**.77);
    let original;
    if(style===1&&j>=17&&j<=19){
      let m=Math.floor(n/2),l=weights.slice(0,m).reduce((a,b)=>a+b,0),r=weights.slice(m+1).reduce((a,b)=>a+b,0);
      weights=weights.map((w,i)=>w*(i===m?(j===18?1.17:1.045):i<m?(l+r)/(2*l):(l+r)/(2*r)));
      // Retain the original timing even as the width of a translation changes.
      original=weights.slice();
      original[m]=(atlas[[1,0,2][j-17]][4]+.68)**.77*(j===18?1.17:1.045);
      // Reserve a centered strip on the hero leaf. Limit the longest
      // translations to the area covered by the tightest camera shot.
      if(j===17&&highlight){
        const fraction=min(.064,.012*atlas[language][4]+.010);
        weights[m]=(l+r)*fraction/(1-fraction);
      }
    }
    let sw=weights.reduce((a,b)=>a+b,0),end=0;
    const originalWidth=original?.reduce((a,b)=>a+b,0);
    let previous=0;
    for(let i=0;i<n;i++){
      const left=end,right=end+=weights[i]/sw,u=(left+right)/2;
      let timingU=u;
      if(original)timingU=(previous+(previous+=original[i]/originalWidth))/2;
      let id=langs[i];
      if(style===1 && i===Math.floor(n/2)){
       if(j===Math.floor(rows*.5)+2||j===Math.floor(rows*.5)+1)selection.push([id,...at(u,v,1),u,v]);
      }
      let [ax,ay,aw,ah,ar]=atlas[id];
      let seed=rand(),land=schedule(timingU,v,rand()),bright=.952+rand()*.092;
      if(style===1 && i===Math.floor(n/2) && j>=17 && j<=18)bright=1.3;
      const fillX=.914-(ar<3?.04:0);
      const focus=highlight&&style===1&&j===17&&i===Math.floor(n/2);
      if(highlight&&style===1&&!focus&&j>=15&&j<=19)bright=.84;
      const fillY=focus
        ? min(.90,max(.47,94*(right-left)*fillX/ar))
        : min(.9,max(.59,.756*pow(5.5/ar,.19)));
      const base=nv/20;
      for(let k=0;k<=seg;k++){
       const s=k/seg,px=mix(left,right,s);
       for(let h=0;h<=1;h++){
         // A narrow overlap seals seams between rows with different lengths.
         const py=sat((j+h+(type>=0?(h-.5)*.115:0))/rows);
         const a=at(px,py,1),b=type<0?a:at(px,py,0);
         const rgba=paint(px,py);
         if(focus){
           rgba[0]=1.32;rgba[1]=.95;rgba[2]=.53;
         }else if(!highlight&&style===1 && i===Math.floor(n/2) && j>=17 && j<=18){
           rgba[0]+=.24;rgba[2]+=.19;
         }
         // Pack directly into the shared GPU/CPU buffer (eight vertices per phrase).
         verts[nv]=a[0];verts[nv+1]=a[1];verts[nv+2]=a[2];verts[nv+3]=type;
         verts[nv+4]=b[0];verts[nv+5]=b[1];verts[nv+6]=b[2];verts[nv+7]=land;
         verts[nv+8]=(ax+aw*.5)/4096;verts[nv+9]=(ay+ah*.5)/4096;
         verts[nv+10]=aw/4096;verts[nv+11]=ah/4096;
         verts[nv+12]=(s-.5)/fillX;verts[nv+13]=(.5-h)/fillY;
         verts[nv+14]=seed;verts[nv+15]=ar;
         verts[nv+16]=rgba[0]*bright;verts[nv+17]=rgba[1]*bright;
         verts[nv+18]=rgba[2]*bright;verts[nv+19]=rgba[3];
         nv+=20;
       }
       if(k<seg){let p=base+k*2;idx.set([p,p+2,p+1,p+1,p+2,p+3],ni);ni+=6}
      }
      count++;launch.push(land);langIDs.push(id)
    }
  }
 }
 // Each petal has a cupped body and a lip which rolls over as it opens.
 // The six outer whorls unfurl around a narrow central spiral.
 const ranks=[
 // count, phrases, rows, angular reach, radius, crest, outward curl, roll
   [3, 645,46,2.24, .20, 2.55,.042,.037],
   [3,1100,54,1.98, .45, 2.66,.09, .062],
   [4,1910,63,1.62, .79, 2.73,.17, .09],
   [5,2880,68,1.34,1.14, 2.67,.255,.12],
   [5,3495,70,1.18,1.54, 2.63,.33, .17],
   [6,4515,73,1.12,2.03, 2.44,.54, .36],
   [7,5355,76, .96,2.46, 2.12,.69, .52]
 ];
 let budget=total;
 for(let r=0;r<ranks.length;r++){
  const [m,amt,rows,half,R,H,curl,fold]=ranks[r],f=r/(ranks.length-1);
  const [offset,width,lipScale]=variety?variety.ranks[r]:[0,1,1];
  const spin=variety?variety.angle+variety.twist*r+offset:0;
  const cup=variety?variety.cup*f:0;
  budget-=amt;
  for(let k=0;k<m;k++){
   const angle=2*PI*k/m+r*2.39996+.10+.18*rand(),phase=angle+spin;
   const N=Math.floor(amt/m)+(k<amt%m?1:0),radius=R*(.96+.08*rand());
   const height=H+(.088+.24*f)*(rand()-.5),arc=.95+.12*rand(),wave=rand()*2*PI;
   const shade=.94+rand()*.11;
   const mesh=(phase,rad,peak,skew,frill,rollScale)=>(u,v,opened)=>{
    // Round the two top corners without a singularity along the lip.
    let q=u*2-1;
    const a=max(0,(abs(q)-.42)/.58),b=max(0,(v-.54)/.46);
    if(a*b>0){
     q=Math.sign(q)*(.42+.58*a*sqrt(1-.5*b*b));
     v=.54+.46*b*sqrt(1-.5*a*a);
    }
    const aq=abs(q),v2=v*v,s=sin(PI*v/2),crest=v**4;
    const edge=(.105*sin(q*4.97+wave)+.041*cos(q*11+phase)+.015*sin(q*21+phase))*(.33+.87*f)*frill;
    const span=(.68+.34*sin(PI*.79*v)+.084*crest)*(1-.055*aq**4);
    let az=phase+half*q*span*skew-(.71+.48*(1-f))*(1-s)+.13*v2;
    let y,rho;
    if(opened){
     // Wrap one side under its neighbour and turn the other out to the light.
     const twist=(.67-.527*f)*q;
     const lip=v**(5.64-f*1.42);
     const shape=(.21+.147*f)*aq**2.15+(.11+.025*f)*q;
     const body=rad-curl;
     const roll=fold*(.93+.235*sin(wave+q*3.2)+.24*aq)*rollScale;
     y=peak*(v+(.024+.07*f)*sin(PI*v))-roll*lip*lip;
     y+=(edge-shape)*v2*(.6+.65*f)+.056*sin(2.4*q+phase)*v2;
     rho=.022+body*(v+(.48-.13*f)*sin(PI*v)) + curl*lip;
     rho+=rad*(twist-.095*q*q)*s+edge*crest*(.36+.52*f);
     rho+=rad*(.029*sin(3*q+wave)+.01*sin(10*q+phase))*sin(PI*v);
    }else{
     const rr=.115+.95*f;
     rho=.02+rr*(.82*sin(PI*.90*v)+.33*v)*(1-.12*q*q+.15*q)+edge*.37*crest;
     y=v*(2.91-.40*f)+.15*sin(PI*v)+v2*(edge-.22*aq**3+.053*q+.03*sin(phase));
     az-=(1-v)*.34;
    }
    return head(rho*sin(az),y,rho*cos(az));
   };
   // Keep the same number of phrases in each row for every variant.
   const measure=mesh(angle,radius,height,arc,1,1);
   const param=variety?mesh(phase,radius*(1-.072*cup),height+.35*cup,arc*width,
                            variety.frill,lipScale*(1-.30*cup)):measure;
   const paint=(u,v)=>{
    const q=2*u-1,d=min(1-v,(1-abs(q))*.61),edge=exp(-d*54);
    const veil=exp(-d*9.5);
    const flush=sat(v+.055*sin(q*3.7+wave)+.045*sin(v*6+phase)-.07*q*q);
    const light=(.205+.597*flush**1.94+.393*veil)*shade*(.945+.1*cos(q*3+wave));
    const peach=(1-f)**2;
    if(variety){
      const blush=flush**4+.60*peach;
      return [light*variety.red+.16*edge,
        light*(variety.green+variety.sun*blush+.20*veil+.36*edge),
        light*(variety.blue+variety.ice*blush+.16*veil+.23*edge),.76*edge+.24*veil];
    }
    return [light*1.29+.16*edge,light*(.012+.068*flush**4+.194*veil+.157*peach+.40*edge),
      light*(.123+.097*flush**2+.145*veil+.239*edge),.76*edge+.24*veil];
   };
   petalRanges.push([count,count+N]);
   surface(N,rows,f,param,paint,(u,v,w)=>.24+3.57*w**1.75+.26*f+.3*v,0,measure);
  }
 }
 surface(560,140,-1,(u,v)=>{
  let y=mix(-5.20,.16,v),b=stem(y),r=.041+.029*v+.06*v**20;
  return [b[0]+r*sin(2*PI*u),y,b[2]+r*cos(2*PI*u)]
 },(u,v)=>[.29,.74,.47,.13+.13*sin(2*PI*u)],(u,v,w)=>.22+2.65*w**2.15+.62*v);
 budget-=560;
 for(let j=0;j<3;j++){
  let amt=[609,480,265][j],rows=[32,30,23][j]; budget-=amt;
  surface(amt,rows,-2,(u,v)=>leaf(v,j)(u),(u,v)=>{
    let mid=abs(v*2-1),vein=exp(-mid*28)*.6+exp(-(1-mid)*24)*.47,b=.74+.19*sin(3*u+.4)+.062*cos(2*PI*u*9-mid*6)+.036*cos(2*PI*u*18-mid*12);
    return [b*(.22+.81*vein),b*(.9+.42*vein),b*(.53+.51*vein),vein*.72];
   },(u,v,w)=>.46+w**1.68*3.23+.23*u,j===0?1:0);
 }
 for(let j=0;j<5;j++){
  let th=2*PI*j/5+.4;
  surface(Math.floor(budget/5)+(j<budget%5?1:0),22,-3,(u,v)=>{
   let w=(u-.5)*1.08*(.045+sin(PI*v)**1.17),r=.033+.97*v;
   return head(r*sin(th+w),-.11+v*.64+.046*sin(PI*v)-.24*v**5+.035*sin(6*u),r*cos(th+w))
  },(u,v)=>[.235,.68,.405,.15],(u,v,w)=>.58+2.95*w**1.6);
 }
 if(count!==total||ni!==idx.length||nv!==verts.length)throw Error('Geometry count');
 return {verts,idx,launch,langIDs,selection,petalRanges,heart:heartTargets(total)}
}
