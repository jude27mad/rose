'use strict';
const {PI,sin,cos,sqrt,pow,min,max,abs,exp}=Math;
const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a*(1-k)+b*k, smooth=x=>sat(x)**2*(3-2*sat(x));

function stem(y){
  return [-.19*sin(-y*1.52)+.04*y,y,.12*sin(y*1.82)];
}
function leaf(v,j){
 const [y,l,h,d,w]=[[-1.58,2.04,.79,.43,.45],[-2.58,-1.78,1.1,.42,.41],[-1.01,-1.24,.52,-.93,.27]][j];
 const b=stem(y),q=v*2-1;
 return function(u){
  const s=sat(l<0?1-u:u);
  const sw=pow(max(.00001,sin(PI*pow(s,1.09))),.83)*w;
  const cusp=(1-.029*(1-cos(s*PI*34))*abs(q)**5);
  const curl=.17*sin(3.7*s)*sin(PI*s), fy=sw*q*cusp;
  return [b[0]+l*s-fy*.33*Math.sign(l),
      y+h*s+.17*sin(4*s)+fy*(.93+.12*cos(8*s))+.13*q*q*sw,
      b[2]+d*s+curl+sw*(.46*abs(q)-.19*q*q+.21*sin(s*6)*q)+.03*sin(13*s+q*1.9)*sw];
 }
}
function createRose(atlas){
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
 function surface(N,rows,type,at,paint,schedule,style=0){
  let widths=[],sum=0;
  for(let j=0;j<rows;j++){
    let v=(j+.5)/rows,prev=at(0,v,1),w=0;
    for(let k=1;k<=18;k++){let pt=at(k/18,v,1);w+=norm(pt,prev);prev=pt}
    w=w**.78;sum+=w;widths.push(w)
  }
  let upto=0,done=0;
  for(let j=0;j<rows;j++){
    let v=(j+.5)/rows;
    upto+=widths[j];
    let n=j===rows-1?N-done:j+1+Math.round((N-rows)*upto/sum)-done; done+=n;
    let langs=Array.from({length:n},lang);
    if(style===1&&j>=17&&j<=19)langs[Math.floor(n/2)]=[1,0,2][j-17];
    let weights=langs.map(i=>(atlas[i][4]+.68)**.77);
    if(style===1&&j>=17&&j<=19){
      let m=Math.floor(n/2),l=weights.slice(0,m).reduce((a,b)=>a+b,0),r=weights.slice(m+1).reduce((a,b)=>a+b,0);
      weights=weights.map((w,i)=>w*(i===m?(j===18?1.17:1.045):i<m?(l+r)/(2*l):(l+r)/(2*r)));
    }
    let sw=weights.reduce((a,b)=>a+b,0),end=0;
    for(let i=0;i<n;i++){
      const left=end,right=end+=weights[i]/sw,u=(left+right)/2;
      let id=langs[i];
      if(style===1 && i===Math.floor(n/2)){
       if(j===Math.floor(rows*.5)+2||j===Math.floor(rows*.5)+1)selection.push([id,...at(u,v,1),u,v]);
      }
      let [ax,ay,aw,ah,ar]=atlas[id];
      let seed=rand(),land=schedule(u,v,rand()),bright=.80+rand()*.31;
      if(style===1 && i===Math.floor(n/2) && j>=17 && j<=18)bright=1.3;
      const fillX=.914-(ar<3?.04:0),fillY=min(.9,max(.59,.756*pow(5.5/ar,.19)));
      const base=nv/20;
      for(let k=0;k<=seg;k++){
       const s=k/seg,px=mix(left,right,s);
       for(let h=0;h<=1;h++){
         let py=(j+h)/rows;
         let a=at(px,py,1),b=type<0?a:at(px,py,0);
         const rgba=paint(px,py);if(style===1 && i===Math.floor(n/2) && j>=17 && j<=18) {rgba[0]+=.24;rgba[2]+=.19;}let tx=(s-.5)/fillX,ty=(.5-h)/fillY;
         verts.set([...a,type,...b,land,(ax+aw*.5)/4096,(ay+ah*.5)/4096,aw/4096,ah/4096,
           tx,ty,seed,ar,...rgba.slice(0,3).map(c=>c*bright),rgba[3]],nv);
         nv+=20;
       }
       if(k<seg){let p=base+k*2;idx.set([p,p+2,p+1,p+1,p+2,p+3],ni);ni+=6}
      }
      count++;launch.push(land);langIDs.push(id)
    }
  }
 }
 // Petal ranks. The inner whorl rolls up tightly while the outer petals fall away.
 const ranks=[
 //   petals    budget  rows   turn halfangle   tip radius    height    fold   bulge
   [3,        645,   46,    1.96,        .28,        2.05,  .04,    .04],
   [3,       1100,   54,    1.69,        .53,        2.23,  .08,    .07],
   [4,       1910,   63,    1.33,        .88,        2.19,  .14,    .12],
   [5,       2880,   68,    1.10,       1.33,        1.98,  .20,    .18],
   [5,       3495,   70,    1.02,       1.85,        1.70,  .32,    .23],
   [6,       4515,   73,     .84,       2.31,        1.21,  .44,    .27],
   [7,       5355,   76,     .73,       2.68,         .68,  .58,    .33]
 ];
 let budget=total,petal=0;
 for(let r=0;r<ranks.length;r++){
  const [m,amt,rows,half,R,H,fold,bulge]=ranks[r],f=r/(ranks.length-1);
  budget-=amt;
  for(let k=0;k<m;k++,petal++){
   let phase=2*PI*k/m+r*2.39996+.17+rand()*.18;
   let N=Math.floor(amt/m)+(k<amt%m?1:0),rad=R*(.967+.065*rand()),peak=H+.22*(rand()-.5);
   let skew=.9+.24*rand(),wave=rand()*6.28;
   let shade=.92+rand()*.16;
   let param=(u,v,opened)=>{
    let q=u*2-1;
    // Round off each corner of the petal's lip
    let a=abs(q),b=v,x=max(0,(a-.52)/.48),cy=max(0,(b-.71)/.29);
    if(x*cy>0){
     q=Math.sign(q)*(.52+.48*x*sqrt(1-.5*cy*cy));
     v=.71+.29*cy*sqrt(1-.5*x*x);
    }
    let aa=abs(q),ss=sin(PI*v*.5),v2=v*v;
    let flick=(.056*sin(4.7*q+wave)+.033*cos(9*q+phase)+.014*sin(q*16.8+phase))*(.38+f*.74);
    let width=(.69+.39*sin(PI*.86*v)-.15*pow(v,6))*(1-.105*pow(aa,4));
    let ang=phase+half*q*width*skew-(.53+.84*(1-f))*(1-ss)+.17*(1-f)*v2;
    let y,rho;
    if(opened){
     let flare=v**(5.4-f*1.5);
     let roll=(.22+.12*f)*pow(aa,3.4)+.16*q*(.62+.38*f);
     let rise=peak+fold;
     y=rise*(v+(.04+.30*f)*sin(PI*v))-fold*flare;
     y+=(flick-roll)*v2*(.58+.74*f)+.085*sin(2.7*q+phase)*v2;
     const spiral=(.33-.19*f)*q*ss;
     rho=.04+rad*(v+(.21-.11*f)*sin(PI*v)-.39*fold*pow(v,3));
     rho+=(bulge+.39*fold)*flare;
     rho+=rad*spiral - rad*(.20+.01*f)*q*q*ss+flick*v2*(.42+.75*f);
     rho+=(.034+.032*f)*sin(3*q+phase)*sin(PI*v);
    }else{
     let rr=.17+1.05*f,br=.06+rr*(.83*sin(PI*.92*v)+.55*v);
     rho=br*(1-.17*q*q+.11*q)+flick*.55*v2+.042*sin(wave+v*4)*ss;
     y=v*(2.58-.23*f)+.19*sin(PI*v)+v2*(.84*flick-.25*aa**3+.1*q+.04*sin(phase));
     ang-=(1-v)*.32;
    }
    return [rho*sin(ang),y,rho*cos(ang)];
   };
   const paint=(u,v)=>{
    const q=2*u-1, e=min(1-v,(1-abs(q))*.5);
    const edge=.53*exp(-max(0,e)*79)+.19*exp(-max(0,e)*18);
    const light=sat(v*.88+.16-.18*q*q+.05*sin(5*q+phase)+.06*cos(12*v+phase));
    const glow=(.24+.77*light**1.6)*shade*(.91+.14*sin(q*3.7+wave));
    return [(.97*glow+.13+edge*.68),(.083+.38*light**2.3+edge*.84)*glow,(.24+.33*light**2+edge*.60)*glow,edge];
   };
   surface(N,rows,f,param,paint,(u,v,w)=>.24+3.57*w**1.75+.26*f+.3*v);
  }
 }
 surface(560,140,-1,(u,v)=>{
  let y=mix(-3.87,.16,v),b=stem(y),r=.052+.022*v+.06*v**20;
  return [b[0]+r*sin(2*PI*u),y,b[2]+r*cos(2*PI*u)]
 },(u,v)=>[.16,.73,.46,.13+.13*sin(2*PI*u)],(u,v,w)=>.22+2.65*w**2.15+.62*v);
 budget-=560;
 for(let j=0;j<3;j++){
  let amt=[609,480,265][j],rows=[32,30,23][j]; budget-=amt;
  surface(amt,rows,-2,(u,v)=>leaf(v,j)(u),(u,v)=>{
    let mid=abs(v*2-1),vein=exp(-mid*28)*.6+exp(-(1-mid)*24)*.47,b=.69+.22*sin(3*u+.4)+.09*cos(2*PI*u*11+mid*4);
    return [b*(.155+.59*vein),b*(.83+.39*vein),b*(.515+.62*vein),vein*.72];
   },(u,v,w)=>.46+w**1.68*3.23+.23*u,j===0?1:0);
 }
 for(let j=0;j<5;j++){
  let th=2*PI*j/5+.4;
  surface(Math.floor(budget/5)+(j<budget%5?1:0),22,-3,(u,v)=>{
   let w=(u-.5)*1.25*(.025+sin(PI*v)**.83),r=.064+1.24*v;
   return [r*sin(th+w),-.125+v*.6+.26*sin(PI*v)-.31*v**4+.035*sin(6*u),r*cos(th+w)]
  },(u,v)=>[.235,.68,.405,.15],(u,v,w)=>.58+2.95*w**1.6);
 }
 if(count!==total||ni!==idx.length||nv!==verts.length)throw Error('Geometry count');
 return {verts,idx,launch,langIDs,selection}
}

const shot=[
 // time, target x y z, field width, angle, elevation, composition roll
 [0,0,-.03,0,5.8,-2.52,.085,-.034],
 [2,0,.02,0,4.93,-1.94,.13,0],
 [4.48,0,.04,0,4.55,-1.28,.24,.024],
 [5.65,0,.33,0,5.12,-.90,.42,.02],
 [7.4,0,1.05,0,6.18,-.22,.88,-.023],
 [8.6,0,1.09,0,6.14,.29,1.12,-.05],
 [9.54,.31,.16,.12,5.06,.76,.55,-.11],
 [10.45,.85,-.934,.36,2.41,.68,-.02,-.25],
 [11.65,.89,-.98,.39,.59,.22,-.065,-.255],
 [12.78,.812,-.981,.38,.224,-.035,.12,-.284],
 [13.61,.806,-.974,.39,.207,-.105,.167,-.28],
 [14.52,.765,-.986,.362,.41,-.59,.077,-.14],
 [15.45,.535,-1.07,.22,1.47,-1.08,.17,.032],
 [16.45,.039,-.42,.01,3.53,-1.6,.045,.063],
 [18.04,0,-.29,0,6.78,-2.26,.34,.015],
 [19.79,0,.06,0,6.35,-2.83,.54,-.015],
 [22.2,0,.24,0,6.29,-3.49,.645,-.026]
];
function camera(t){
 let i=0;while(i+2<shot.length && t>shot[i+1][0])i++;
 const a=shot[i],b=shot[i+1], dt=b[0]-a[0],k=sat((t-a[0])/dt);
 return a.slice(1).map((_,c)=>{
   let col=c+1;
   const f=n=>col===4?Math.log(shot[n][col]):shot[n][col];
   const slope=n=>(f(n+1)-f(n))/(shot[n+1][0]-shot[n][0]);
   const m=n=>{
    if(n===0)return slope(n);
    if(n===shot.length-1)return slope(n-1);
    const l=slope(n-1),r=slope(n);
    return l*r<=0?0:2*l*r/(l+r);
   };
   let val=mix(f(i),f(i+1),smooth(k))+dt*k*(1-k)*((1-k)*m(i)-k*m(i+1));
   return col===4?Math.exp(val):val;
 });
}
function uniforms(t,w,h,cam=camera(t)){
 const [x,y,z,fov,angle,el,roll]=cam;
 let eff=fov*max(1,w/h*1.23);
 return [t,w/h,w,h,x,y,z,fov*1.48,angle,el,eff,roll,1,1,1,1];
}

const shaders={"mesh.vert": "#version 300 es\nprecision highp float;\nlayout(location=0) in vec4 opened;\nlayout(location=1) in vec4 bud;\nlayout(location=2) in vec4 rect;\nlayout(location=3) in vec4 local;\nlayout(location=4) in vec4 tint;\nuniform vec4 u[4];\nout vec2 st;\nout vec3 eye;\nout vec4 color;\nout vec4 info;\nflat out vec4 atlasRect;\nfloat hash(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}\nvoid main(){\n float t=u[0].x+.31*(1.-smoothstep(0.,3.6,u[0].x)), seed=local.z;\n float f=max(0.,opened.w);\n float start=4.37+(1.-f)*1.0;\n float bloom=smoothstep(start,start+2.65,t);\n vec3 p=mix(bud.xyz,opened.xyz,bloom);\n float angle=u[2].x, tilt=u[2].y, roll=u[2].w;\n float co=cos(angle),si=sin(angle),ct=cos(tilt),sn=sin(tilt);\n vec3 view=vec3(si*ct,sn,co*ct);\n vec3 right=vec3(co,0.,-si);\n vec3 up=cross(view,right);\n p-=u[1].xyz;\n vec3 v=vec3(dot(p,right),dot(p,up),dot(p,view));\n v.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*v.xy;\n float fly=0., light=1.;\n if(t<4.4&&t<bud.w){\n   float s=hash(seed*1087.27),h=hash(seed*77.22),z=hash(seed*2918.77);\n   float progress=1.-(bud.w-t)/(.78+1.48*z);\n   float vh=pow(h,44.);\n   if(progress<0. || (vh<.032 && progress<.14)){\n    gl_Position=vec4(-2.,-2.,0.,1.);return;\n   }\n   float e=clamp(progress,0.,1.);\n   float move=(1.-e)*(1.-e);\n   float th=6.2831853*s+move*(.48+z*.68);\n   float spread=(.15+3.7*move);\n   float ox=sin(th)*spread*(2.3+h*3.6);\n   float oy=cos(th)*spread*(2.2+z*3.3);\n   float oz=(z-.39)*5.3+vh*2.1;\n   fly=1.-smoothstep(.59,1.,e);\n   vec2 loc=vec2(local.x*local.w,-local.y);\n   float size=(.013+.021*z+.145*vh)*(.78+.28*h);\n   float whirl=(.72-e)*sin(3.*th)*.24;\n   vec2 phrase=mat2(cos(whirl),sin(whirl),-sin(whirl),cos(whirl))*loc*size;\n   vec3 loose=vec3(ox,oy,oz)+v*vec3(.31,.53,.20);\n   v=mix(v,loose,fly)+vec3(phrase*fly,0.);\n   light=mix(1.,(.033+.32*z*z+.79*vh)*smoothstep(.05,.49,e),fly);\n }\n float d=u[1].w-v.z;\n float unit=2.*u[1].w/u[2].z;\n gl_Position=vec4(v.x*unit,v.y*unit*u[0].y,d-.0625,d);\n st=local.xy;\n eye=v;\n color=tint;\n atlasRect=rect;\n info=vec4(fly,light,opened.w,d);\n}\n", "depth.frag": "#version 300 es\nprecision highp float;\nin vec4 info;\nout vec4 frag;\nvoid main(){ if(info.x>.01)discard; frag=vec4(0.); }\n", "mesh.frag": "#version 300 es\nprecision highp float;\nuniform vec4 u[4];\nuniform highp sampler2D zmap;\nuniform highp sampler2D atlas;\nin vec2 st;\nin vec3 eye;\nin vec4 color;\nin vec4 info;\nflat in vec4 atlasRect;\nout vec4 frag;\nvoid main(){\n vec2 coords=atlasRect.xy+atlasRect.zw*st;\n float ink=texture(atlas,coords).r;\n vec3 norm=normalize(cross(dFdx(eye),dFdy(eye)));\n float diff=dot(normalize(vec3(-.43,.76,.58)),norm);\n float face=abs(dot(normalize(vec3(0.,0.,u[1].w)-eye),norm));\n float plane=texelFetch(zmap,ivec2(gl_FragCoord.xy),0).r;\n float gap=max(0.,info.w-(.03125/max(.0000001,1.-plane))-.0007);\n float fly=info.x;\n float vis=exp2(-gap*(info.z<0.?26.:14.2));\n vis=mix(vis,1.,fly);\n if(vis<.004||gap>1.2&&fly<.003)discard;\n if(max(abs(st.x),abs(st.y))>.5) ink=0.;\n float softness=smoothstep(.68,4.6,u[2].z);\n float lit=.76+.31*diff+.33*pow(1.-face,2.);\n vec3 c=color.rgb*lit;\n float w=mix(.078,.205,softness);\n float film=(w+.115*color.w)*mix(.1,1.,softness);\n if(info.z<0.)film*=.68;\n vec3 loose=info.z<0.?vec3(.47,1.,.72):vec3(1.,.50,.77);\n c=mix(c,loose,fly);\n float alpha=mix(film+ink*(1.14+.21*softness),ink*1.18,fly);\n frag=vec4(c*vis*info.y*alpha,1.);\n}\n", "post.vert": "#version 300 es\nprecision highp float;\nout vec2 uv;\nvoid main(){\n uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));\n gl_Position=vec4(uv*2.-1.,0.,1.);\n}\n", "post.frag": "#version 300 es\nprecision highp float;\nuniform vec4 u[4];\nuniform sampler2D art;\nin vec2 uv;\nout vec4 frag;\nvoid main(){\n vec2 q=uv-.5;q.y/=u[0].y;\n vec2 px=vec2(1.)/u[0].zw;\n vec3 col=texture(art,uv).rgb;\n vec3 glow=vec3(0.);\n for(int j=0;j<8;j++){\n  float a=float(j)*2.4;\n  vec2 off=vec2(cos(a),sin(a))*(1.+float(j)*1.43)*px;\n  glow+=texture(art,uv+off).rgb;\n }\n col=col*1.065+glow*.036;\n col+=vec3(.046,.012,.033)*exp(-5.*dot(q-vec2(0.,.19),q-vec2(0.,.19)))+vec3(.008,.005,.014);\n col+=.006*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);\n frag=vec4(col,1.);\n}\n"};
const atlasMetrics=[[128, 17, 560, 134, 4.182], [1113, 17, 221, 134, 1.651], [1712, 17, 656, 134, 4.898], [2553, 17, 606, 134, 4.521], [3398, 17, 548, 134, 4.089], [19, 189, 777, 126, 6.19], [835, 201, 777, 101, 7.714], [1777, 185, 526, 134, 3.925], [2651, 185, 410, 134, 3.056], [3483, 185, 378, 134, 2.817], [19, 363, 777, 114, 6.844], [835, 373, 777, 94, 8.254], [1744, 353, 591, 134, 4.414], [2467, 355, 777, 129, 6.004], [3283, 378, 777, 84, 9.282], [125, 521, 566, 134, 4.227], [886, 521, 675, 134, 5.04], [1700, 521, 680, 134, 5.076], [2555, 521, 602, 134, 4.495], [3283, 523, 777, 130, 5.994], [19, 706, 777, 100, 7.774], [877, 689, 693, 134, 5.172], [1651, 692, 777, 127, 6.13], [2489, 689, 734, 134, 5.48], [3346, 689, 652, 134, 4.869], [154, 857, 508, 134, 3.792], [835, 870, 777, 107, 7.278], [1651, 870, 777, 107, 7.28], [2467, 869, 777, 109, 7.125], [3283, 875, 777, 98, 7.961], [19, 1037, 777, 109, 7.142], [927, 1025, 594, 134, 4.431], [1704, 1025, 671, 134, 5.004], [2467, 1029, 777, 126, 6.182], [3283, 1026, 777, 131, 5.935], [19, 1193, 777, 133, 5.841], [835, 1215, 777, 90, 8.594], [1651, 1222, 777, 76, 10.286], [2467, 1201, 777, 117, 6.663], [3288, 1193, 768, 134, 5.735], [48, 1361, 719, 134, 5.366], [988, 1361, 471, 134, 3.513], [1713, 1361, 654, 134, 4.879], [2581, 1361, 550, 134, 4.104], [3350, 1361, 644, 134, 4.806], [28, 1529, 760, 134, 5.669], [835, 1533, 777, 125, 6.232], [1651, 1536, 777, 119, 6.552], [2596, 1529, 519, 134, 3.874], [3304, 1529, 735, 134, 5.486], [19, 1717, 777, 94, 8.228], [848, 1697, 751, 134, 5.605], [1651, 1709, 777, 110, 7.095], [2469, 1697, 773, 134, 5.772], [3283, 1703, 777, 122, 6.37], [19, 1881, 777, 102, 7.651], [872, 1865, 703, 134, 5.243], [1651, 1895, 777, 74, 10.521], [2467, 1880, 777, 104, 7.459], [3283, 1891, 777, 82, 9.464], [19, 2045, 777, 110, 7.079], [835, 2066, 777, 68, 11.484], [1651, 2064, 777, 71, 11.0], [2467, 2067, 777, 66, 11.756], [3283, 2051, 777, 98, 7.963], [19, 2219, 777, 98, 7.906], [835, 2220, 777, 96, 8.12], [1651, 2210, 777, 115, 6.729], [2547, 2201, 618, 134, 4.61], [3283, 2207, 777, 122, 6.392], [19, 2370, 777, 131, 5.947], [835, 2411, 777, 49, 15.786], [1651, 2385, 777, 102, 7.612], [2467, 2385, 777, 101, 7.695], [3283, 2405, 777, 61, 12.647], [19, 2554, 777, 99, 7.836], [835, 2553, 777, 102, 7.606], [1651, 2539, 777, 130, 5.984], [2467, 2560, 777, 87, 8.971], [3283, 2554, 777, 100, 7.732], [19, 2741, 777, 62, 12.543], [835, 2731, 777, 82, 9.472], [1651, 2713, 777, 117, 6.636], [2471, 2705, 769, 134, 5.736], [3427, 2705, 490, 134, 3.655], [168, 2873, 479, 134, 3.575], [988, 2873, 471, 134, 3.512], [1682, 2873, 716, 134, 5.346], [2467, 2913, 777, 53, 14.606], [3283, 2889, 777, 101, 7.665], [19, 3072, 777, 72, 10.807], [835, 3061, 777, 93, 8.356], [1651, 3061, 777, 93, 8.394], [2467, 3066, 777, 84, 9.286], [3283, 3049, 777, 117, 6.64], [19, 3225, 777, 102, 7.632], [900, 3209, 647, 134, 4.831], [1675, 3209, 730, 134, 5.446], [2485, 3209, 741, 134, 5.528], [3391, 3209, 561, 134, 4.186], [116, 3377, 584, 134, 4.359], [835, 3385, 777, 117, 6.615], [1651, 3385, 777, 117, 6.628], [2467, 3385, 777, 117, 6.625], [3283, 3382, 777, 124, 6.291], [19, 3567, 777, 89, 8.731], [835, 3549, 777, 125, 6.239], [1675, 3545, 730, 134, 5.447], [2487, 3545, 738, 134, 5.509], [3312, 3545, 719, 134, 5.363], [19, 3732, 777, 96, 8.086], [835, 3714, 777, 132, 5.9], [1651, 3744, 777, 71, 10.957], [2628, 3713, 456, 134, 3.403], [3419, 3713, 506, 134, 3.775], [19, 3904, 777, 87, 8.92], [855, 3881, 738, 134, 5.509]];
const phrases=[
  ["English", "I love you"],
  ["Arabic", "أحبك"],
  ["French", "Je t’aime"],
  ["Spanish", "Te amo"],
  ["Italian", "Ti amo"],
  ["Portuguese", "Eu te amo"],
  ["German", "Ich liebe dich"],
  ["Japanese", "愛してる"],
  ["Mandarin Chinese", "我爱你"],
  ["Korean", "사랑해"],
  ["Turkish", "Seni seviyorum"],
  ["Russian", "Я тебя люблю"],
  ["Persian", "دوستت دارم"],
  ["Hindi", "मैं तुमसे प्यार करता हूँ"],
  ["Bengali", "আমি তোমাকে ভালোবাসি"],
  ["Greek", "Σε αγαπώ"],
  ["Swahili", "Nakupenda"],
  ["Vietnamese", "Anh yêu em"],
  ["Thai", "ฉันรักเธอ"],
  ["Tagalog", "Mahal kita"],
  ["Ukrainian", "Я тебе кохаю"],
  ["Polish", "Kocham cię"],
  ["Dutch", "Ik hou van jou"],
  ["Romanian", "Te iubesc"],
  ["Catalan", "T’estimo"],
  ["Galician", "Quérote"],
  ["Basque", "Maite zaitut"],
  ["Welsh", "Dw i’n dy garu di"],
  ["Irish", "Tá grá agam duit"],
  ["Scottish Gaelic", "Tha gaol agam ort"],
  ["Breton", "Da garout a ran"],
  ["Icelandic", "Ég elska þig"],
  ["Faroese", "Eg elski teg"],
  ["Norwegian", "Jeg elsker deg"],
  ["Danish", "Jeg elsker dig"],
  ["Swedish", "Jag älskar dig"],
  ["Finnish", "Rakastan sinua"],
  ["Estonian", "Ma armastan sind"],
  ["Latvian", "Es tevi mīlu"],
  ["Lithuanian", "Aš tave myliu"],
  ["Hungarian", "Szeretlek"],
  ["Czech", "Miluji tě"],
  ["Slovak", "Ľúbim ťa"],
  ["Slovene", "Ljubim te"],
  ["Croatian", "Volim te"],
  ["Macedonian", "Те сакам"],
  ["Bulgarian", "Обичам те"],
  ["Belarusian", "Я цябе кахаю"],
  ["Albanian", "Të dua"],
  ["Maltese", "Inħobbok"],
  ["Luxembourgish", "Ech hunn dech gär"],
  ["West Frisian", "Ik hâld fan dy"],
  ["Esperanto", "Mi amas vin"],
  ["Yiddish", "איך האָב דיך ליב"],
  ["Hebrew", "אני אוהב אותך"],
  ["Armenian", "Ես քեզ սիրում եմ"],
  ["Georgian", "მიყვარხარ"],
  ["Azerbaijani", "Mən səni sevirəm"],
  ["Kurdish (Kurmanji)", "Ez ji te hez dikim"],
  ["Urdu", "میں تم سے محبت کرتا ہوں"],
  ["Pashto", "زه له تا سره مینه لرم"],
  ["Tajik", "Ман туро дӯст медорам"],
  ["Uzbek", "Men seni sevaman"],
  ["Kazakh", "Мен сені жақсы көремін"],
  ["Kyrgyz", "Мен сени сүйөм"],
  ["Turkmen", "Men seni söýýärin"],
  ["Mongolian", "Би чамд хайртай"],
  ["Punjabi", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ"],
  ["Gujarati", "હું તને પ્રેમ કરું છું"],
  ["Marathi", "माझं तुझ्यावर प्रेम आहे"],
  ["Nepali", "म तिमीलाई माया गर्छु"],
  ["Tamil", "நான் உன்னைக் காதலிக்கிறேன்"],
  ["Telugu", "నేను నిన్ను ప్రేమిస్తున్నాను"],
  ["Kannada", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ"],
  ["Malayalam", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു"],
  ["Sinhala", "මම ඔයාට ආදරෙයි"],
  ["Assamese", "মই তোমাক ভাল পাওঁ"],
  ["Odia", "ମୁଁ ତୁମକୁ ଭଲ ପାଏ"],
  ["Indonesian", "Aku cinta kamu"],
  ["Malay", "Saya sayang awak"],
  ["Javanese", "Aku tresna karo kowe"],
  ["Sundanese", "Abdi bogoh ka anjeun"],
  ["Cebuano", "Gihigugma tika"],
  ["Ilocano", "Ay-ayaten ka"],
  ["Burmese", "မင်းကိုချစ်တယ်"],
  ["Lao", "ຂ້ອຍຮັກເຈົ້າ"],
  ["Khmer", "ខ្ញុំស្រឡាញ់អ្នក"],
  ["Hmong", "Kuv hlub koj"],
  ["Māori", "E aroha ana ahau ki a koe"],
  ["Hawaiian", "Aloha au iā ʻoe"],
  ["Samoan", "Ou te alofa iā te oe"],
  ["Tongan", "ʻOku ou ʻofa atu"],
  ["Fijian", "Au domoni iko"],
  ["Tahitian", "Ua here au ia oe"],
  ["Malagasy", "Tiako ianao"],
  ["Somali", "Waan ku jeclahay"],
  ["Amharic", "እወድሻለሁ"],
  ["Oromo", "Sin jaalladha"],
  ["Kinyarwanda", "Ndagukunda"],
  ["Luganda", "Nkwagala"],
  ["Lingala", "Nalingi yo"],
  ["Zulu", "Ngiyakuthanda"],
  ["Xhosa", "Ndiyakuthanda"],
  ["Afrikaans", "Ek is lief vir jou"],
  ["Shona", "Ndinokuda"],
  ["Chichewa", "Ndimakukonda"],
  ["Sesotho", "Kea u rata"],
  ["Setswana", "Ke a go rata"],
  ["Hausa", "Ina son ki"],
  ["Yoruba", "Mo nífẹ̀ẹ́ rẹ"],
  ["Igbo", "A hụrụ m gị n’anya"],
  ["Wolof", "Dama la bëgg"],
  ["Haitian Creole", "Mwen renmen ou"],
  ["Quechua", "Kuyayki"],
  ["Guaraní", "Rohayhu"],
  ["Nahuatl", "Nimitztlazohtla"],
  ["Greenlandic", "Asavakkit"]
]
;
// Load the lettering in separate strips and upload each at its original offset.
const masks=Array.from({length:4},(_,i)=>{
 const image=new Image();
 image.src='./assets/lettering-'+i+'.png';
 return image;
});
const $=x=>document.querySelector(x);
const cv=$('#rose'),track=$('#track'),seek=$('#seek'),dur=22.2;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let t=reduced?dur:0,playing=!reduced,sound=false,frame=0,view=null,scrubbing=false,refTime=0,ready=false,dirty=true;
function fail(msg){
 $('#status').hidden=false;$('#status').textContent=msg;
 $('header').hidden=true;$('footer').hidden=true;cv.hidden=true;$('#poster').hidden=false;
 track.pause();ready=false;cancelAnimationFrame(frame);
}
function program(gl,vs,fs){
 const p=gl.createProgram();
 for(const [k,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   let s=gl.createShader(k);gl.shaderSource(s,shaders[src]);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 for(const [i,key] of ['atlas','zmap','art'].entries())gl.uniform1i(gl.getUniformLocation(p,key),i);
 const loc=gl.getUniformLocation(p,'u[0]'),len=gl.getActiveUniform(p,gl.getUniformIndices(p,['u[0]'])[0]).size;
 return un=>{gl.useProgram(p);gl.uniform4fv(loc,un,0,4*len)};
}
function setup(gl,model){
 const depth=program(gl,'mesh.vert','depth.frag'),ink=program(gl,'mesh.vert','mesh.frag'),glow=program(gl,'post.vert','post.frag');
 const vao=gl.createVertexArray();
 gl.bindVertexArray(vao);
 function buffer(key,data){
   const b=gl.createBuffer();gl.bindBuffer(key,b);gl.bufferData(key,data,gl.STATIC_DRAW);
 }
 buffer(gl.ARRAY_BUFFER,model.verts);buffer(gl.ELEMENT_ARRAY_BUFFER,model.idx);
 for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16)}
 const num=model.idx.length;
 function texture(i,filter){
   gl.activeTexture(gl.TEXTURE0+i);const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return tex
 }
 const size=4096,strip=128;
 texture(0,gl.LINEAR);
 gl.texStorage2D(gl.TEXTURE_2D,13,gl.R8,size,size);
 const tmp=document.createElement('canvas');tmp.width=size;tmp.height=strip;
 const pen=tmp.getContext('2d',{willReadFrequently:true}),pixels=new Uint8Array(size*strip);
 for(let y=0;y<size;y+=strip){
   pen.drawImage(masks[Math.floor(y/1024)],0,y%1024,size,strip,0,0,size,strip);
   const chunk=pen.getImageData(0,0,size,strip).data;
   for(let n=0;n<pixels.length;n++)pixels[n]=chunk[n*4];
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,size,strip,gl.RED,gl.UNSIGNED_BYTE,pixels);
 }
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const ztex=texture(1,gl.NEAREST),ctex=texture(2,gl.LINEAR),zfb=gl.createFramebuffer(),cfb=gl.createFramebuffer();
 function target(w,h,d){
   let tex=d?ztex:ctex;gl.activeTexture(gl.TEXTURE0+(d?1:2));gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,d?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,d?gl.DEPTH_COMPONENT:gl.RGBA,d?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,d?zfb:cfb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,d?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(d){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer error');
 }
 gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);gl.disable(gl.DITHER);
 let screenChanged=true;
 window.addEventListener('resize',()=>{screenChanged=dirty=true;requestDraw()});
 return ()=>{
  if(screenChanged){
    const width=cv.clientWidth||innerWidth,height=cv.clientHeight||innerHeight;
    let dpr=min(devicePixelRatio||1,2.5,sqrt(2380000/(width*height)));
    cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);
    gl.viewport(0,0,cv.width,cv.height);
    target(cv.width,cv.height,true);target(cv.width,cv.height,false);screenChanged=false;
  }
  const un=new Float32Array(uniforms(t,cv.width,cv.height,view||camera(t)));
  gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,zfb);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  depth(un);gl.drawElements(gl.TRIANGLES,num,gl.UNSIGNED_INT,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,cfb);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);
  ink(un);gl.drawElements(gl.TRIANGLES,num,gl.UNSIGNED_INT,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.disable(gl.BLEND);
  glow(un);gl.drawArrays(gl.TRIANGLES,0,3);
 }
}
let model,paint;
function icon(id,label){let el=$('#'+id);el.title=label;el.setAttribute('aria-label',label)}
function updateControls(){
 $('#playIcon').setAttribute('d',playing?'M5 4h5v16H5z M14 4h5v16h-5z':'M6 3v18l15-9z');
 icon('toggle',playing?'Pause':t>=dur?'Replay':'Play');
 $('#wave').setAttribute('d',sound?'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14':'m16.5 9.5 5 5m0-5-5 5');
 icon('sound',sound?'Mute':'Turn sound on');
}
function syncAudio(){
 if(playing&&sound&&!scrubbing){
   track.currentTime=t;
   track.play().catch(e=>{if(e.name!=='AbortError'){sound=false;updateControls()}});
 }else track.pause();
}
function play(go){
 if(go){if(t>=dur)t=0;view=null}
 playing=go;refTime=performance.now()-t*1000;
 syncAudio();updateControls();requestDraw();
}
function jump(x){
 t=min(dur,max(0,x));view=null;
 if(t===dur)playing=false;
 play(playing);
}
function requestDraw(){
 dirty=true;if(ready&&!frame)frame=requestAnimationFrame(tick);
}
function tick(now){
 frame=0;
 if(!ready)return;
 if(playing&&!scrubbing){
   t=sound&&!track.paused?min(dur,track.currentTime):min(dur,max(0,(now-refTime)/1000));
   if(t>=dur){playing=false;track.pause();updateControls()}
 }
 if(dirty||playing||t>=dur){
  paint();dirty=false;
  const tt=t+.31*(1-smooth(t/3.6));
  let lo=0,hi=model.launch.length;
  while(lo<hi){let n=(lo+hi)>>1;if(model.launch[n]<=tt)lo=n+1;else hi=n}
  $('#quantity').textContent=lo.toLocaleString('en-US');
  seek.value=t;seek.style.setProperty('--pct',(100*t/dur)+'%');
  $('#clock').textContent='0:'+String(Math.floor(t)).padStart(2,'0');
 }
 if(playing&&!scrubbing)frame=requestAnimationFrame(tick)
}
$('#toggle').onclick=()=>play(!playing);
$('#restart').onclick=()=>{t=0;play(true)};
$('#sound').onclick=()=>{sound=!sound;if(sound&&!playing)play(true);else{syncAudio();updateControls()}};
$('#fit').onclick=()=>{view=null;requestDraw()};
track.onended=()=>{if(sound&&playing)jump(dur)};
seek.oninput=()=>{t=+seek.value;refTime=performance.now()-t*1000;view=null;if(!scrubbing)syncAudio();requestDraw()};
seek.onpointerdown=()=>{scrubbing=true;track.pause()};
function releaseScrub(){if(scrubbing){scrubbing=false;jump(t)}}
window.addEventListener('pointerup',releaseScrub);
window.addEventListener('pointercancel',releaseScrub);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)play(false)});
function take(){
 if(!view)view=camera(t);
 if(playing)play(false);
}
function basis(cam){
 const [x,y,z,f,a,e,r]=cam,c=cos(a),s=sin(a),n=sin(e),h=cos(e);
 const R=[c,0,-s],U=[-n*s,h,-n*c];
 return {right:R.map((a,i)=>a*cos(r)-U[i]*sin(r)),up:U.map((a,i)=>a*cos(r)+R[i]*sin(r)),dir:[s*h,n,c*h]};
}
function scaleFactor(){return max(1,1.23*cv.clientWidth/cv.clientHeight)}
function planePoint(cam,x,y){
 let {right,up}=basis(cam),scale=cam[3]*scaleFactor()/cv.clientWidth;
 return right.map((a,i)=>((x-cv.clientWidth*.5)*a+(cv.clientHeight*.5-y)*up[i])*scale);
}
function shift(cam,dx,dy){
 const v=planePoint(cam,cv.clientWidth*.5+dx,cv.clientHeight*.5+dy);
 for(let i=0;i<3;i++)cam[i]-=v[i]
}
// Find the front of the nearest petal under the pointer and move the orbit pivot to it.
function focusAt(cam,x,y){
 const {right,up,dir}=basis(cam),dist=cam[3]*1.48,scale=cv.clientWidth/(cam[3]*scaleFactor()),verts=model.verts;
 const X=x-cv.clientWidth*.5,Y=cv.clientHeight*.5-y;
 let best=1e10,depth=0;
 for(let j=0;j<verts.length;j+=80){
   let a=j+4,k=smooth((t-4.37-1+max(0,verts[j+3]))/2.65);
   const dx=mix(verts[a],verts[j],k)-cam[0],dy=mix(verts[a+1],verts[j+1],k)-cam[1],dz=mix(verts[a+2],verts[j+2],k)-cam[2];
   let d=dx*dir[0]+dy*dir[1]+dz*dir[2];if(d>=dist-.04)continue;
   let w=scale*dist/(dist-d),sx=w*(dx*right[0]+dy*right[1]+dz*right[2])-X,sy=w*(dx*up[0]+dy*up[1]+dz*up[2])-Y;
   let cost=sx*sx+sy*sy-1350*d/dist;
   if(cost<best){best=cost;depth=d}
 }
 if(best>1500)return;
 for(let j=0;j<3;j++)cam[j]+=dir[j]*depth;
 cam[3]=max(.09,cam[3]-depth/1.48);
}
function magnify(cam,factor,x,y){
 const newSize=max(.115,min(11,cam[3]*factor)),fixed=planePoint(cam,x,y);
 for(let i=0;i<3;i++)cam[i]+=(1-newSize/cam[3])*fixed[i];
 cam[3]=newSize;
}
const pointers=new Map();
let drag,prevTap=0,wheelAt=0;
function gesture(){
 let [a,b]=[...pointers.values()];
 if(!b)return {...a,n:1};
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:max(2,Math.hypot(a.x-b.x,a.y-b.y)),n:2};
}
function start(){
 let g=gesture();drag={...g,cam:view.slice(),moved:false};
 if(g.n===2)focusAt(drag.cam,g.x,g.y);
}
cv.onpointerdown=e=>{
 if(!ready)return;
 take();cv.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});start();
};
cv.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const g=gesture(),dx=g.x-drag.x,dy=g.y-drag.y;
 if(abs(dx)+abs(dy)>4||g.n===2)drag.moved=true;
 view=drag.cam.slice();
 if(g.n===2||e.shiftKey||e.buttons===2){
  if(g.n===2)magnify(view,drag.dist/g.dist,drag.x,drag.y);
  shift(view,dx,dy);
 }else{
  let a=4.4/min(cv.clientWidth,cv.clientHeight);
  view[4]-=dx*a;view[5]=max(-1.54,min(1.54,view[5]+dy*a));
 }
 requestDraw();
};
function release(e){
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size){start();drag.moved=true;return}
 if(!drag.moved&&e.type==='pointerup'){
   let now=performance.now();
   if(now-prevTap<330&&prevTap){
    if(view[3]<1.1)view=null;
    else{focusAt(view,e.clientX,e.clientY);magnify(view,.34,e.clientX,e.clientY)}
    requestDraw();prevTap=0;
   }else prevTap=now;
 }
}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=release;
cv.oncontextmenu=e=>e.preventDefault();
cv.onwheel=e=>{
 if(!ready)return;
 e.preventDefault();take();let now=performance.now();
 if((!wheelAt||now-wheelAt>350)&&e.deltaY<0)focusAt(view,e.clientX,e.clientY);
 wheelAt=now;magnify(view,Math.exp(max(-.48,min(.48,e.deltaY*.0018))),e.clientX,e.clientY);requestDraw();
};
window.addEventListener('keydown',e=>{
 if(!ready||e.altKey||e.ctrlKey||e.metaKey||e.target===seek)return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(t+(e.key==='ArrowRight'?1:-1))}
 else if(e.key==='Escape'){view=null;requestDraw()}
});
// Software rendering for browsers that cannot create a WebGL 2 context.
// Reuse the same 3D mesh, UVs, camera, animation clock and gestures.
function softwareRenderer(){
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 cv.after(canvas);
 cv.style.opacity='0';
 const ctx=canvas.getContext('2d',{alpha:false});
 const tex=document.createElement('canvas');
 tex.width=4096;tex.height=1024;
 const p=tex.getContext('2d',{willReadFrequently:true});
 const levels=[];
 for(let block=0;block<4;block++){
   p.drawImage(masks[block],0,0);
   for(let level=0;level<8;level++){
     const w=4096>>level,h=1024>>level;
     if(level)p.drawImage(tex,0,0,w*2,h*2,0,0,w,h);
     const rgba=p.getImageData(0,0,w,h).data;
     const mono=levels[level] || (levels[level]=new Uint8Array(w*w));
     for(let i=0;i<w*h;i++)mono[block*w*h+i]=rgba[i*4];
   }
 }
 tex.width=tex.height=1;
 const V=model.verts;
 let width=0,height=0,buffer,depth,sky,rgba;
 const x=new Float64Array(8),y=new Float64Array(8),z=new Float64Array(8);
 const u=new Float64Array(8),v=new Float64Array(8);
 let R,G,B,base,contrast,air,midU,midV,radiusU,radiusV;
 let resize=true;
 window.addEventListener('resize',()=>{resize=true;requestDraw()});
 function size(){
   const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;
   const dpr=min(devicePixelRatio||1,2,sqrt(860000/(w*h)));
   width=canvas.width=max(1,Math.round(w*dpr));
   height=canvas.height=max(1,Math.round(h*dpr));
   buffer=ctx.createImageData(width,height);rgba=buffer.data;
   depth=new Float32Array(width*height);sky=new Uint8ClampedArray(rgba.length);
   for(let j=0,n=0;j<height;j++){
    const dy=(j-height*.5)/width+.19;
    for(let i=0;i<width;i++,n+=4){
      const dx=i/width-.5, glow=exp(-5*(dx*dx+dy*dy));
      sky[n]=2+12*glow;sky[n+1]=1+3*glow;sky[n+2]=4+8*glow;sky[n+3]=255;
    }
   }
   resize=false;
 }
 // Scan convert each triangle with a depth buffer and prefiltered type.
 function draw(a,b,c){
   if(z[a]<=0||z[b]<=0||z[c]<=0)return;
   const ax=x[a],ay=y[a],bx=x[b]-ax,by=y[b]-ay,cx=x[c]-ax,cy=y[c]-ay;
   const area=bx*cy-cx*by;
   if(abs(area)<.025)return;
   let x0=max(0,Math.ceil(min(ax,x[b],x[c]))),x1=min(width-1,Math.floor(max(ax,x[b],x[c])));
   let y0=max(0,Math.ceil(min(ay,y[b],y[c]))),y1=min(height-1,Math.floor(max(ay,y[b],y[c])));
   if(x0>x1||y0>y1)return;
   const ibx=cy/area,iby=-cx/area,icx=-by/area,icy=bx/area;
   const bu=u[b]-u[a],cu=u[c]-u[a],bv=v[b]-v[a],cvv=v[c]-v[a];
   const dd=max(abs(bu*ibx+cu*icx),abs(bu*iby+cu*icy),abs(bv*ibx+cvv*icx),abs(bv*iby+cvv*icy));
   const lod=min(7,max(0,Math.floor(Math.log2(dd+.001)+.24)));
   const tile=levels[lod],stride=4096>>lod,step=1/(1<<lod);
   const tx=u[a],ty=v[a],za=z[a],bz=z[b]-za,cz=z[c]-za;
   for(let j=y0;j<=y1;j++){
     let b1=(x0-ax)*ibx+(j-ay)*iby,c1=(x0-ax)*icx+(j-ay)*icy;
     let n=j*width+x0;
     for(let i=x0;i<=x1;i++,n++,b1+=ibx,c1+=icx){
       if(b1<0||c1<0||b1+c1>1)continue;
       const inv=za+bz*b1+cz*c1;
       if(inv<=depth[n]&&!air)continue;
       const sx=tx+bu*b1+cu*c1,sy=ty+bv*b1+cvv*c1;
       let ink=0;
       if(abs(sx-midU)<=radiusU&&abs(sy-midV)<=radiusV){
         const px=sx*step-.5,py=sy*step-.5;
         const ix=px|0,iy=py|0,f=px-ix,g=py-iy,k=iy*stride+ix;
         ink=((1-f)*tile[k]+f*tile[k+1])*(1-g)+((1-f)*tile[k+stride]+f*tile[k+stride+1])*g;
       }
       const lum=base+contrast*ink,ptr=n*4;
       if(air){
         rgba[ptr]+=lum*R;rgba[ptr+1]+=lum*G;rgba[ptr+2]+=lum*B;
       }else{
         depth[n]=inv;
         rgba[ptr]=lum*R+7;rgba[ptr+1]=lum*G+2;rgba[ptr+2]=lum*B+6;
       }
     }
   }
 }
 function noise(s){s=s*.1031%1;s*=s+33.33;return (s*s*2)%1}
 return ()=>{
   if(resize)size();
   depth.fill(0);rgba.set(sky);
   const cam=view||camera(t),{right,up,dir}=basis(cam);
   const frameWidth=cam[3]*max(1,width/height*1.23),d=cam[3]*1.48,lens=width*d/frameWidth;
   const now=t+.31*(1-smooth(t/3.6)),soft=smooth((frameWidth-.68)/3.92);
   const close=frameWidth<2.4;
   // Draw all landed phrases before the remaining airborne ones.
   for(let pass=0;pass<(now<4.4?2:1);pass++){
     for(let m=V.length-160;m>=0;m-=160){
       const kind=V[m+3],green=kind<0,land=V[m+7];
       if((land>now)!==(pass===1))continue;
       const open=smooth((now-5.37+max(0,kind))/2.65);
       let fly=0,light=1,ox=0,oy=0,oz=0,sz=0;
       if(pass){
         const seed=V[m+14],s=noise(seed*1087.27),h=noise(seed*77.22),zz=noise(seed*2918.77);
         const f=1-(land-now)/(.78+1.48*zz),near=h**44;
         if(f<0||(near<.032&&f<.14))continue;
         const travel=(1-f)**2,angle=2*PI*s+travel*(.48+zz*.68),spread=.15+3.7*travel;
         ox=sin(angle)*spread*(2.3+h*3.6);oy=cos(angle)*spread*(2.2+zz*3.3);
         oz=(zz-.39)*5.3+near*2.1;
         fly=1-smooth((f-.59)/.41);
         light=mix(1,(.033+.32*zz*zz+.79*near)*smooth((f-.05)/.44),fly);
         sz=(.013+.021*zz+.145*near)*(.78+.28*h);
       }
       const stride=close&&fly===0?2:6;
       let left=width,top=height,rightmost=0,bottom=0;
       midU=V[m+8]*4096;midV=V[m+9]*4096;radiusU=V[m+10]*2048;radiusV=V[m+11]*2048;
       for(let col=0;col<=6;col+=stride)for(let j=col;j<=col+1;j++){
         const k=m+20*j;
         const X=mix(V[k+4],V[k],open)-cam[0],Y=mix(V[k+5],V[k+1],open)-cam[1],Z=mix(V[k+6],V[k+2],open)-cam[2];
         let sx=X*right[0]+Y*right[1]+Z*right[2],sy=X*up[0]+Y*up[1]+Z*up[2],szEye=X*dir[0]+Y*dir[1]+Z*dir[2];
         if(fly>0){
           sx=mix(sx,ox+.31*sx+sz*V[k+12]*V[k+15],fly);
           sy=mix(sy,oy+.53*sy-sz*V[k+13],fly);
           szEye=mix(szEye,oz+.20*szEye,fly);
         }
         z[j]=d-szEye>.032?1/(d-szEye):0;
         x[j]=width*.5+sx*lens*z[j];y[j]=height*.5-sy*lens*z[j];
         u[j]=midU+2*radiusU*V[k+12];v[j]=midV+2*radiusV*V[k+13];
         left=min(left,x[j]);rightmost=max(rightmost,x[j]);top=min(top,y[j]);bottom=max(bottom,y[j]);
       }
       if(rightmost<=0||left>=width||bottom<=0||top>=height)continue;
       const dx=x[6]-x[0],dy=y[6]-y[0],ex=x[1]-x[0],ey=y[1]-y[0];
       const a=lens*(z[6]-z[0])/max(.0001,z[0]),b=lens*(z[1]-z[0])/max(.0001,z[0]);
       const nx=ey*a-dy*b,ny=ex*a-dx*b,nz=ex*dy-ey*dx;
       const scale=(nz<0?-1:1)/sqrt(nx*nx+ny*ny+nz*nz+.00001);
       const diffuse=(-.43*nx+.76*ny+.58*nz)*scale;
       const lit=.81+.30*diffuse+.29*(1-nz*scale)**2;
       air=fly>.01;
       R=light*mix(lit*V[m+16],green?.47:1,fly);
       G=light*mix(lit*V[m+17],green?1:.50,fly);
       B=light*mix(lit*V[m+18],green?.72:.77,fly);
       base=(1-fly)*255*(.085+.16*soft+.125*V[m+19])*(.1+.9*soft)*(green?.7:1);
       contrast=mix(1.28+.19*soft,1.3,fly);
       for(let j=0;j<6;j+=stride){
         draw(j,j+stride,j+1);draw(j+1,j+stride,j+stride+1);
       }
     }
   }
   ctx.putImageData(buffer,0,0);
 };
}

let usingSoftware=false;
function useSoftware(){
 if(usingSoftware)return;
 usingSoftware=true;
 paint=softwareRenderer();
 paint();
}
cv.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 if(!ready||usingSoftware)return;
 try{useSoftware();requestDraw()}catch{fail('Reload to restart the animation.')}
});
async function init(){
 await Promise.all(masks.map(image=>image.decode()));
 model=createRose(atlasMetrics);model.launch.sort((a,b)=>a-b);
 try{
   const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
   if(gl){
     paint=setup(gl,model);
     paint();
     if(gl.getError()!==gl.NO_ERROR)throw Error('Graphics initialization failed');
   }else useSoftware();
 }catch(err){
   if(usingSoftware)throw err;
   useSoftware();
 }
 ready=true;
 $('#poster').hidden=true;$('footer').hidden=false;
 if(matchMedia('(pointer:fine)').matches)$('#hint').textContent='Drag to rotate　·　Scroll to zoom　·　Shift + drag to pan';
 play(playing);
}
init().catch(err=>{console.error(err);fail('The rose could not load. Check your connection and reload the page.')});
