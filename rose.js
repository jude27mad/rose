'use strict';
const {PI,sin,cos,sqrt,pow,min,max,abs,exp}=Math;
const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a*(1-k)+b*k, smooth=x=>sat(x)**2*(3-2*sat(x));

// Null coordinates track the actual lettering, including on personalized roses.
const leafTarget=[null,null,null];
const shot=[
 // time, target x y z, field width, angle, elevation, composition roll
 [0,-.36,-4.91,0,2.3,-.73,.08,-.02],
 [1.06,-.30,-3.67,0,3.72,-.65,.08,-.026],
 [2.24,-.16,-2.18,.04,5.22,-.55,.096,-.04],
 [3.40,-.07,-1.40,.15,5.74,-.446,.14,-.048],
 [4.50,0,-.93,.22,5.34,-.34,.20,-.04],
 [5.65,0,.50,.32,5.20,-.22,.33,-.03],
 [7.08,0,1.16,.44,7.98,-.03,.51,.02],
 [8.35,0,1.21,.48,7.42,.27,.77,-.014],
 // Move down to the leaf while wide, then push in along the lettering.
 [9.12,.48,-1.39,.42,6.38,.27,.30,-.105],
 [9.90,.924,-2.06,.48,3.00,.25,.10,-.20],
 [10.85,1,-2.14,.53,.79,.17,.045,-.266],
 [11.86,...leafTarget,.216,.025,.09,-.292],
 [12.55,...leafTarget,.176,-.036,.135,-.299],
 [13.78,...leafTarget,.176,-.12,.164,-.298],
 [14.52,.978,-2.129,.516,.434,-.573,.091,-.14],
 [15.45,.686,-2.164,.35,1.66,-.98,.16,.032],
 [16.45,.144,-1.957,.09,3.67,-1.338,.049,.071],
 [18.12,0,-1.05,.14,8.12,-.85,.26,.044],
 [19.88,0,-1.06,.25,8.04,-.421,.395,.012],
 [22.2,0,-1.07,.34,8.05,-.06,.53,-.049]
];
function camera(t,print=false){
 let i=0;while(i+2<shot.length && t>shot[i+1][0])i++;
 const a=shot[i],b=shot[i+1], dt=b[0]-a[0],k=sat((t-a[0])/dt);
 const word=model?.selection[0]??[1,1.004,-2.147,.5343];
 const cam=a.slice(1).map((_,c)=>{
   let col=c+1;
   const f=n=>{
     const key=shot[n];
     // Frame the short Arabic word more tightly than longer translations.
     if(col===4)return Math.log(key[col]*(key[1]===null&&word[0]===1 ? .70 : 1));
     return key[col]??word[col];
   };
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
 // Give the bloom a diagonal composition in landscape. In portrait, keep
 // the stem upright. Leave space for the controls throughout the orbit.
 const ratio=print?1290/2796:cv.clientWidth/cv.clientHeight;
 const wide=smooth((ratio-.59)/.85),pad=smooth((ratio-.47)/.365);
 const bud=1-smooth((t-4.65)/2.6),flower=1-smooth((t-8.42)/.90);
 const end=smooth((t-16.25)/1.90),turn=smooth((t-18.12)/4.08);
 const lean=wide*(.69*bud+.85*end);
 cam[6]-=lean;
 const growing=mix(.32,1,smooth((t+.32)/3.9));
 const base=(8.05+bud*(4.10-2.76*wide))*growing*flower+end*(11.5-turn*1.52-wide*(2.06-1.18*turn));
 const clearance=!print&&cv.clientHeight<545?1.085:1;
 cam[3]=max(cam[3],clearance*base*min(ratio,1/1.23));
 const dx=end*mix(.095,.49+.32*turn,wide);
 const overhead=mix(-1.06,-.555,smooth((t-6.46)/1.82));
 const dy=pad*(growing*flower*mix(overhead,-.62+.31*wide,bud)+end*(mix(.10,.59,turn)+wide*.31-.39));
 if(!print&&!reduced){
   const swell=smooth((cam[3]-1.2)/2.8)*smooth((dur-t)/2);
   cam[3]*=1-swell*(.009*rhythm.beat+.019*rhythm.swell);
   cam[4]+=.018*swell*rhythm.swell;
 }
 const {right,up}=basis(cam);
 for(let j=0;j<3;j++)cam[j]+=dx*right[j]+dy*up[j];
 return cam;
}
function uniforms(t,w,h,cam=camera(t)){
 const [x,y,z,fov,angle,el,roll]=cam;
 let eff=fov*max(1,w/h*1.23);
 return [t,w/h,w,h,x,y,z,fov*1.48,angle,el,eff,roll,0,0,0,0];
}

const shaders={
"mesh.vert": `#version 300 es
precision highp float;
layout(location=0) in vec4 opened;
layout(location=1) in vec4 bud;
layout(location=2) in vec4 rect;
layout(location=3) in vec4 local;
layout(location=4) in vec4 tint;
layout(location=5) in vec4 dest;
layout(location=6) in vec2 flow;
layout(location=7) in vec3 origin;
layout(location=8) in vec3 closedOrigin;
layout(location=9) in vec4 scriptPos;
layout(location=10) in vec2 scriptDir;
layout(location=11) in vec3 openNormal;
layout(location=12) in vec3 budNormal;
out vec3 normalEye;
uniform vec4 u[24];
out vec2 st;
out vec3 eye;
out vec4 color;
out vec4 info;
flat out vec4 atlasRect;
flat out float turnLip;
float hash(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){
 float t=u[0].x+.31*(1.-smoothstep(0.,3.6,u[0].x)), seed=local.z;
 float f=max(0.,opened.w);
 float start=${unfurlCore}-${unfurlLead}*f;
 float bloom=smoothstep(start,start+${unfurlSpan},u[0].x+u[4].z*.101);
 vec3 p=mix(bud.xyz,opened.xyz,bloom);
 float reveal=u[3].y;
 float k=smoothstep(0.,.65,reveal-.21*seed-.13*(1.-f));
 float loose=smoothstep(0.,.105,k);
 float bend=0.;
 if(u[5].x>0. && reveal==0.){
   float id=float(gl_VertexID/8);
   for(int i=6;i<12;i+=2){
     vec4 touch=u[i],range=u[i+1];
     if(id>=range.x&&id<range.y){
       float falloff=1.-smoothstep(.08,range.z,distance(mix(closedOrigin,origin,bloom),touch.xyz));
       bend=touch.w*falloff;
     }
   }
 }
 if(t>=4.4&&(loose>.965||bend>.57)!=(u[3].x>.5)){
   gl_Position=vec4(-2.,-2.,0.,1.);return;
 }
 if(k>0.)p=mix(p,mix(closedOrigin,origin,bloom),loose);
 if(u[0].x<${growthEnd}){
   int i=12+2*int(max(0.,-opened.w));
   vec4 m=u[i],a=u[i+1];
   p=vec3(dot(m.xy,p.xy),dot(m.zw,p.xy),p.z*a.w)+a.xyz;
 }
 float angle=u[2].x, tilt=u[2].y, roll=u[2].w;
 float co=cos(angle),si=sin(angle),ct=cos(tilt),sn=sin(tilt);
 vec3 view=vec3(si*ct,sn,co*ct);
 vec3 right=vec3(co,0.,-si);
 vec3 up=cross(view,right);
 p-=u[1].xyz;
 vec3 v=vec3(dot(p,right),dot(p,up),dot(p,view));
 v.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*v.xy;
 float fly=0., light=1.;
 if(t<4.4&&t<bud.w&&u[3].y<1.){
   float s=hash(seed*1087.27),h=hash(seed*77.22),z=hash(seed*2918.77);
   float progress=1.-(bud.w-t)/(.74+1.29*z);
   float vh=pow(h,44.);
   if(progress<0. || (vh<.032 && progress<.14)){
    if(u[3].y<=0.){gl_Position=vec4(-2.,-2.,0.,1.);return;}
    progress=-1.;
   }
   float e=clamp(progress,0.,1.);
   float move=(1.-e)*(1.-e);
   float th=6.2831853*s+move*(.48+z*.68);
   float spread=(.15+3.7*move)*min(1.,u[2].z*.176);
   float ox=sin(th)*spread*(2.3+h*3.6);
   float oy=cos(th)*spread*(2.2+z*3.3);
   float oz=((z-.39)*4.4+vh*1.87)*min(1.,u[1].w*.128);
   fly=1.-smoothstep(.59,1.,e);
   vec2 loc=vec2(local.x*local.w,-local.y);
   float spark=1.-smoothstep(.67,1.61,t);
   float size=(.013+.021*z+.145*vh)*(.78+.28*h)*min(1.,u[2].z*.2)*(1.+.74*spark);
   float whirl=(.72-e)*sin(3.*th)*.24;
   vec2 phrase=mat2(cos(whirl),sin(whirl),-sin(whirl),cos(whirl))*loc*size*(1.-loose);
   vec3 cloud=vec3(ox,oy,oz)+v*vec3(.31,.76,.20);
   v=mix(v,cloud,fly)+vec3(phrase*fly,0.);
   light=(.035+.18*z*z+.77*vh)*smoothstep(.05,.49,e)*(1.+spark*1.8);
   light=mix(1.,light,smoothstep(0.,.042,fly));
 }
 if(bend>0.){
   float e=smoothstep(.12,.94,bend);
   vec3 center=mix(closedOrigin,origin,bloom)-u[1].xyz;
   vec3 anchor=vec3(dot(center,right),dot(center,up),dot(center,view));
   anchor.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*anchor.xy;
   float phi=seed*67.;
   float lift=e*(.32+1.24*seed);
   vec2 tilt=vec2(cos(phi),sin(phi));
   vec2 size=vec2(local.x*local.w,-local.y)*(.028+.078*pow(seed,5.));
   v=mix(v,anchor+vec3(size,0.),e);
   v+=vec3(tilt*lift+vec2(0.,lift*.61),e+.28*bend);
   fly=e*.96;
   light=1.+bend*.58;
 }
 if(reveal>0.){
   // Release the same lettering from the 3D mesh in a travelling wave.

   float lift=sin(3.14159265*k);
   float arc=(1.-k)*(3.9+seed*2.6);
   vec2 ring=mat2(cos(arc),sin(arc),-sin(arc),cos(arc))*dest.xy;
   float radius=u[3].z;
   float z=dest.z*k+lift*(seed-.47)*1.2;
   float size=dest.w*(1.+.49*lift);
   vec2 offset=vec2(local.x*local.w,-local.y)*size;
   vec2 tangent=mix(vec2(1.,0.),flow,smoothstep(.36,1.,k));
   float turn=lift*(.45+seed*.54)*ring.x;
   tangent=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*tangent;
   offset=mat2(tangent.x,tangent.y,-tangent.y,tangent.x)*offset;
   vec2 position=ring*(k+lift*.80)+offset*smoothstep(0.,.094,k);
   position.y+=k*u[3].w;
   v=v*(1.-k)+vec3(position,z)*radius;

   fly=mix(fly,1.,loose);
   float bright=.18+.25*seed+.47*smoothstep(.015,.039,dest.w);
   light=mix(light,bright*(1.-lift*.49),loose);
   if(u[4].x>0.){
     float f=smoothstep(.18*seed,.82+.18*seed,u[4].x);
     float spin=sin(3.141593*f);
     float twist=spin*(seed-.5)*4.4;
     vec2 offset=vec2(local.x*local.w,-local.y)*scriptPos.w;
     offset=mat2(scriptDir.x,scriptDir.y,-scriptDir.y,scriptDir.x)*offset;
     vec3 pos=scriptPos.xyz+vec3(offset.x,offset.y+.055,0.);
     v=mix(v,pos*u[2].z*.5,f);
     v.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*v.xy;
     v.z+=spin*(seed-.45)*u[2].z*.21;
     light=mix(light,.20+.23*seed,f)*(1.-spin*.3);
   }
 }
 // Separate the glowing airborne lettering from depth-tested petals.
 if((bend>.57||(bend<=0.&&fly>.01&&(reveal<=0.||loose>.965||t<bud.w)))!=(u[3].x>.5)){
   gl_Position=vec4(-2.,-2.,0.,1.);return;
 }
 float d=u[1].w-v.z;
 float unit=2.*u[1].w/u[2].z;
 gl_Position=vec4(v.x*unit,v.y*unit*u[0].y,d-.0625,d);
 st=local.xy;
 eye=v;
 vec3 n=mix(budNormal,openNormal,bloom);
 normalEye=vec3(dot(n,right),dot(n,up),dot(n,view));
 normalEye.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*normalEye.xy;
 color=tint;
 atlasRect=rect;
 // Determine which way the strip runs once per word. On a curling lip
 // the reverse side is upside down, inside the cup it is mirrored.
 turnLip=dot(right,vec3(origin.z-.354*origin.y,.354*origin.x,-origin.x));
 info=vec4(fly,light,opened.w,seed);
 // The locator highlights one existing atlas entry on its own triangles.
 if(u[5].y>0.&&gl_VertexID/8==int(u[5].y)-1){
   vec4 pair=u[6+(gl_VertexID%8)/2];
   st=gl_VertexID%2==0?pair.xy:pair.zw;
   info.z=2.;
 }
}
`,
"mesh.frag": `#version 300 es
precision highp float;
uniform vec4 u[24];
uniform highp sampler2D atlas;
in vec2 st;
in vec3 eye;
in vec3 normalEye;
in vec4 color;
in vec4 info;
flat in vec4 atlasRect;
flat in float turnLip;
out vec4 frag;
void main(){
 // Letter each face of a folded petal, including the inside of the cup.
 vec2 glyph=st;
 if(!gl_FrontFacing&&info.z>=0.&&info.z<=1.&&info.x<.01){
   if(turnLip>0.)glyph.y=-glyph.y;
   else glyph.x=-glyph.x;
 }
 vec2 coords=atlasRect.xy+atlasRect.zw*glyph;
 vec2 footprint=max(fwidth(st),vec2(.0001));
 // Fade at the glyph boundary within one pixel. A coarse atlas level can
 // contain marks from nearby words, so don't use it to shade distant petals.
 float ink=texture(atlas,coords).r;
 vec2 coverage=clamp((.5-abs(st))/footprint+.5,0.,1.);
 ink*=coverage.x*coverage.y;
 float fly=info.x;
 float softness=smoothstep(.68,4.6,u[2].z);
 vec3 n=normalize(normalEye+vec3(0.,0.,.00001));
 vec3 toward=normalize(vec3(0.,0.,u[1].w)-eye);
 float facing=dot(toward,n);
 // Let the lighting change continuously as a curled edge turns away.
 n*=facing*inversesqrt(facing*facing+.008);
 float rim=1.-abs(facing);
 float diff=dot(vec3(-.422,.713,.56),n);
 float lit=.765+.36*diff+.28*rim*rim;
 vec3 c=color.rgb*lit;
 float film=(mix(.04,.555,softness)+.245*color.w)*mix(.14,1.,softness);
 if(info.z<0.)film*=.73;
 // Gentle light through the rolled lip, and a soft cool reflection on
 // the shadowed side. Leave the close-up entirely to the lettering.
 if(info.z>=0.){
   float sheen=max(0.,dot(n,vec3(.56,.28,.78)));
   sheen*=sheen;sheen*=sheen;
   vec3 reflected=vec3(.065,.012,.033)*sheen+vec3(.16,.062,.033)*rim*rim;
   c+=softness*reflected*(.14+color.w+.3*color.r);
 }
 vec3 loose=info.z<0.?vec3(.60,1.,.74):vec3(1.,.50,.67);
 if(u[3].y>0.){
   vec3 fire=mix(vec3(1.,.075,.19),vec3(1.,.30,.245),info.w);
   if(info.w>.91)fire=vec3(1.,.76,.46);
   loose=mix(loose,fire,smoothstep(0.,.28,u[3].y));
 }
 if(u[4].x>0.)loose=mix(loose,vec3(1.,.48+info.w*.32,.24+info.w*.22),smoothstep(.14,.93,u[4].x));
 if(u[5].x>0.&&fly>.0)loose=mix(loose,vec3(1.,.62,.32),info.w);
 c=mix(c,loose,fly)*u[4].w;
 // A thin translucent wash binds the far-away strokes. Fade it out as
 // individual lines resolve so the paper between the letters goes dark.
 float fine=smoothstep(.066,.47,footprint.y);
 float text=mix(1.16,.24,fine);
 if(info.z>=0. && fly<1.){
   float distanceFilm=.103+.213*fine+.114*color.w;
   film=mix(.012,distanceFilm,softness);
   text=mix(1.32,.94,fine)*mix(.78,1.22,info.w);
   vec3 blush=vec3(.34,.33,.315)*(.30+.70*min(1.,color.r));
   c+=blush*ink*(1.-fly)*(.6+.4*softness);
 }
 float alpha=mix(film+ink*text,ink*1.18,fly);
 if(fly>0.&&u[0].x<4.4&&u[3].y==0.){
   // Keep the travelling type out of the header and playback controls.
   float y=gl_FragCoord.y/u[0].w;
   float clear=smoothstep(.13,.31,y)*smoothstep(.06,.21,1.-y);
   alpha*=mix(1.,clear,fly);
 }
 if(u[5].y>0.)c=mix(c,vec3(.52,.15,.225),.67*(1.-softness));
 if(info.z>1.5){
   frag=vec4(c*info.y*film+vec3(1.,.81,.47)*ink*1.19,1.);
   return;
 }
 float opacity=1.-.33*softness*smoothstep(.08,.89,info.z)*(1.-ink)*(1.-.13*color.w);
 frag=vec4(c*info.y*alpha*(1.-1.94*fly*(1.-fly)),opacity);
}
`,
"post.vert": `#version 300 es
precision highp float;
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}
`,
"post.frag": `#version 300 es
precision highp float;
uniform vec4 u[12];
uniform sampler2D art;
in vec2 uv;
out vec4 frag;
void main(){
 vec2 q=uv-.5;q.y/=u[0].y;q*=max(1.,u[0].y);
 // The high-resolution display pass filters across a silhouette only
 // where there is a visible step. Keep fine lettering and flat tones sharp.
 vec2 px=vec2(1.)/u[0].zw;
 vec3 center=texture(art,uv).rgb;
 vec3 top=texture(art,uv+vec2(0.,px.y)).rgb;
 vec3 bot=texture(art,uv-vec2(0.,px.y)).rgb;
 vec3 east=texture(art,uv+vec2(px.x,0.)).rgb;
 vec3 west=texture(art,uv-vec2(px.x,0.)).rgb;
 vec3 luma=vec3(.42,.43,.15);
 float c=dot(center,luma);
 float t=dot(top,luma),b=dot(bot,luma),e=dot(east,luma),w=dot(west,luma);
 float hi=max(c,max(max(t,b),max(e,w)));
 float lo=min(c,min(min(t,b),min(e,w)));
 vec3 near=(top+bot+east+west)*.25;
 float contrast=hi-lo;
 float filterStrength=smoothstep(.055,.19,contrast);
 vec3 col=center;
 if(filterStrength>.0){
   vec2 tangent=vec2(b-t,e-w);
   tangent/=max(.035,max(abs(tangent.x),abs(tangent.y)));
   vec2 shift=.77*px*tangent;
   vec3 along=(texture(art,uv+shift).rgb+texture(art,uv-shift).rgb)*.5;
   float isolated=abs(c-dot(luma,near))/max(.0001,contrast);
   vec3 softened=mix(along,near,smoothstep(.34,.8,isolated));
   col=mix(center,softened,filterStrength*mix(.18,.62,smoothstep(.6,3.6,u[2].z)));
 }
 // Use a tighter central core than the halo so letters stay legible.
 vec2 wide=px*clamp(min(u[0].z,u[0].w)*.006,2.,8.);
 vec3 halo=texture(art,uv+wide).rgb+texture(art,uv-wide).rgb
          +texture(art,uv+vec2(wide.y,-wide.x)).rgb+texture(art,uv-vec2(wide.y,-wide.x)).rgb;
 col=col*1.02+near*.108+halo*.014;
 col+=vec3(.115,.018,.055)*exp(-3.*dot(q-vec2(0.,.17),q-vec2(0.,.17)))+vec3(.012,.005,.022);
 col+=.006*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
 frag=vec4(col,1.);
}
`
};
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
 image.src='./assets/lettering-'+i+'.png'+(i===3?'?v=13':'');
 return image;
});
const $=x=>document.querySelector(x);
const cv=$('#rose'),track=$('#track'),seek=$('#seek'),dur=22.2;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let rhythm=scoreAt(0);
let t=reduced?dur:0,playing=!reduced,sound=false,frame=0,view=null,scrubbing=false,refTime=0,ready=false,dirty=true;
const heart=createHeartScene(),gift=setupGifts(),petals=petalBrush();
if(heart.giftLink)gift.invite();
else document.body.classList.remove('cinema');
function fail(msg){
 showFallback(msg);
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
 for(const [i,key] of ['atlas','art'].entries())gl.uniform1i(gl.getUniformLocation(p,key),i);
 const loc=gl.getUniformLocation(p,'u[0]'),len=gl.getActiveUniform(p,gl.getUniformIndices(p,['u[0]'])[0]).size;
 return un=>{gl.useProgram(p);gl.uniform4fv(loc,un,0,4*len)};
}
function setup(gl,model){
 const ink=program(gl,'mesh.vert','mesh.frag'),glow=program(gl,'post.vert','post.frag');
 const vao=gl.createVertexArray();
 gl.bindVertexArray(vao);
 function buffer(key,data){
   const b=gl.createBuffer();gl.bindBuffer(key,b);gl.bufferData(key,data,gl.STATIC_DRAW);return b;
 }
 const body=buffer(gl.ARRAY_BUFFER,model.verts),full=buffer(gl.ELEMENT_ARRAY_BUFFER,model.idx);
 const cards=new Uint32Array(model.launch.length*6);
 for(let j=0,k=0;j<cards.length;j+=6,k+=8)cards.set([k,k+6,k+1,k+1,k+6,k+7],j);
 const quick=buffer(gl.ELEMENT_ARRAY_BUFFER,cards);
 for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16)}
 const normals=buffer(gl.ARRAY_BUFFER,model.normals);
 for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i+11);gl.vertexAttribPointer(i+11,3,gl.BYTE,true,8,i*4);
 }
 const dest=new Float32Array(model.heart.length*16);
 function fillDest(){
 for(let i=0;i<model.heart.length;i+=6){
   const glyph=model.heart.subarray(i,i+6);
   const j=i/6*160;
   for(let k=0;k<8;k++){
     const offset=i*16+k*12;
     dest.set(glyph,offset);
     for(let c=0;c<3;c++){
       dest[offset+6+c]=(model.verts[j+40+c]+model.verts[j+100+c])*.5;
       dest[offset+9+c]=(model.verts[j+44+c]+model.verts[j+104+c])*.5;
     }
   }
 }
 }
 fillDest();
 const home=buffer(gl.ARRAY_BUFFER,dest);gl.enableVertexAttribArray(5);
 gl.vertexAttribPointer(5,4,gl.FLOAT,false,48,0);
 gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,2,gl.FLOAT,false,48,16);
 gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,3,gl.FLOAT,false,48,24);
 gl.enableVertexAttribArray(8);gl.vertexAttribPointer(8,3,gl.FLOAT,false,48,36);
 const penBuffer=gl.createBuffer();
 let hasLetters=false;
 function letters(data){
   hasLetters=!!data;
   if(!data)return;
   const targets=new Float32Array(data.length*8);
   for(let i=0;i<data.length;i+=6){
     const word=data.subarray(i,i+6);
     for(let j=0;j<8;j++)targets.set(word,i*8+j*6);
   }
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,penBuffer);
   gl.bufferData(gl.ARRAY_BUFFER,targets,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(9);gl.vertexAttribPointer(9,4,gl.FLOAT,false,24,0);
   gl.enableVertexAttribArray(10);gl.vertexAttribPointer(10,2,gl.FLOAT,false,24,16);
 }
 letters(model.type);
 function replace(fresh){
   model=fresh;fillDest();
   gl.bindBuffer(gl.ARRAY_BUFFER,normals);gl.bufferSubData(gl.ARRAY_BUFFER,0,model.normals);
   gl.bindBuffer(gl.ARRAY_BUFFER,body);gl.bufferSubData(gl.ARRAY_BUFFER,0,model.verts);
   gl.bindBuffer(gl.ARRAY_BUFFER,home);gl.bufferSubData(gl.ARRAY_BUFFER,0,dest);
 }
 const num=model.idx.length;
 function texture(i,filter){
   gl.activeTexture(gl.TEXTURE0+i);const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return tex
 }
 const size=4096,strip=128;
 texture(0,gl.LINEAR);
 const af=gl.getExtension('EXT_texture_filter_anisotropic');
 if(af)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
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
 // Use the depth test for the flower and save the colour for the soft glow.
 const art=texture(1,gl.LINEAR),target=gl.createFramebuffer(),z=gl.createRenderbuffer();
 function resize(w,h){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,art);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.bindRenderbuffer(gl.RENDERBUFFER,z);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,art,0);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer error');
 }
 gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);gl.disable(gl.DITHER);
 let screenChanged=true,scale=1,prev=0,slow=0,fast=0,minDelta=16.67;
 let renderW=0,renderH=0;
 const limit=min(8192,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE));
 const un=new Float32Array(96);
 let presentFrame=0;
 function present(){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
   gl.viewport(0,0,cv.width,cv.height);
   glow(un);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 function presentRestingFrame(){
   presentFrame=0;
   if(ready&&!dirty&&!usingSoftware&&!gl.isContextLost())present();
 }
 window.addEventListener('resize',()=>{screenChanged=dirty=true;requestDraw()});
 // Sample display cadence. Lower the pixel cost when animation misses
 // refreshes and restore full fidelity when the camera rests.
 let low=false;
 const submitted=[];
 function render(){
  if(presentFrame){cancelAnimationFrame(presentFrame);presentFrame=0}
  const now=lastStamp||performance.now(),dt=now-prev;prev=now;
  const moving=playing||scrubbing||heart.travelling||navigation.moving||petals.active||(heart.morph>0&&heart.morph<1);
  // Never build up a backlog of stale camera positions on a busy GPU.
  // Resting frames are always submitted at full quality.
  if(submitted.length>=2){
    const fence=submitted[0];
    if(moving&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
      slow++;return false;
    }
    gl.deleteSync(submitted.shift());
  }
  if(dt>=5&&dt<180&&moving){
    minDelta=min(minDelta,dt);
    const goal=minDelta<10.5?8.34:16.67;
    if(dt>goal*1.38){slow++;fast=0}else{fast++;slow=max(0,slow-.33)}
    if(slow>14&&scale>.68){scale=max(.68,scale*.87);slow=fast=0;screenChanged=true}
    if(fast>240&&scale<1){scale=min(1,scale+.09);slow=fast=0;screenChanged=true}
  }
  if(low!==!!moving&&scale<1)screenChanged=true;
  low=!!moving;
  if(screenChanged){
    const width=cv.clientWidth||innerWidth,height=cv.clientHeight||innerHeight;
    // Keep the onscreen backing store at display resolution. Only the
    // offscreen pass changes resolution as frame time varies.
    const dpr=min(max(1.35,devicePixelRatio||1),3.25,sqrt(4300000/(width*height)),limit/max(width,height));
    const W=max(1,Math.round(width*dpr)),H=max(1,Math.round(height*dpr));
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const movingScale=low?max(scale,min(1,1.35/dpr)):1;
    const w=max(1,Math.round(W*movingScale)),h=max(1,Math.round(H*movingScale));
    if(w!==renderW||h!==renderH){resize(w,h);renderW=w;renderH=h}
    screenChanged=false;
  }
  gl.viewport(0,0,renderW,renderH);
  un.set(uniforms(t,renderW,renderH,view||camera(t)));
  const pose=growthAt(t);
  if(pose)un.set(pose,48);
  un[16]=hasLetters?heart.morph:0;
  un[17]=rhythm.beat;un[18]=rhythm.swell;
  un[19]=.966+.115*rhythm.light+.061*rhythm.beat;
  un[20]=petals.active?1:0;
  const mark=locator.spot;
  un[21]=mark?mark.index+1:0;
  un.set(mark?mark.uv:petals.strokes,24);
  un[13]=heart.progress;
  un[14]=un[10]*heart.radius/cv.clientWidth;un[15]=heart.rise;
  gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(heart.progress<1){
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,full);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    ink(un);gl.drawElements(gl.TRIANGLES,num,gl.UNSIGNED_INT,0);
    gl.disable(gl.BLEND);
  }
  gl.disable(gl.DEPTH_TEST);
  if(t<4.4||heart.progress>0||petals.active){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    un[12]=1;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,quick);
    ink(un);
    if(petals.active&&t>=4.4&&heart.progress===0){
      for(let i=0;i<24;i+=8){
        const start=petals.strokes[i+4],end=petals.strokes[i+5];
        if(start<end)gl.drawElements(gl.TRIANGLES,(end-start)*6,gl.UNSIGNED_INT,start*24);
      }
    }else gl.drawElements(gl.TRIANGLES,cards.length,gl.UNSIGNED_INT,0);
    gl.disable(gl.BLEND);
  }
  present();
  // WebKit can leave the preceding buffer visible when the animation
  // stops. Present the cached texture once more without rebuilding the mesh.
  if(!moving)presentFrame=requestAnimationFrame(presentRestingFrame);
  const signal=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(signal)submitted.push(signal);
  return true;
 }
 return Object.assign(render,{replace,letters});
}
let model,paint;
function icon(id,label){let el=$('#'+id);el.title=label;el.setAttribute('aria-label',label)}
function updateControls(){
 navigation.sync();
 $('#playIcon').setAttribute('d',playing?'M5 4h5v16H5z M14 4h5v16h-5z':'M6 3v18l15-9z');
 icon('toggle',playing?'Pause':t>=dur?'Replay':'Play');
 $('#showHeart').classList.toggle('finish',t>=dur);
 $('#wave').setAttribute('d',sound?'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14':'m16.5 9.5 5 5m0-5-5 5');
 icon('sound',sound?'Mute':'Turn sound on');
}
let audioRequest=0,lastAdvance=0;
function silence(){
 sound=false;track.pause();scoreStop();updateControls();
 refTime=performance.now()-t*1000;
}
function syncAudio(){
 const request=++audioRequest;
 if(playing&&sound&&!scrubbing){
   lastAdvance=performance.now();
   track.currentTime=t;
   track.play().catch(()=>{
     if(request===audioRequest&&sound&&playing&&!scrubbing)silence();
   });
 }else track.pause();
}
// Hold the image during a seek, including a late unmute on mobile.
// The audio clock drives both the camera and the light cues. A failed
// download must not strand a visitor on a frozen frame.
function playbackTime(now){
 if(!sound)return max(t,(now-refTime)/1000);
 const at=track.currentTime;
 if(!track.paused&&!track.seeking&&track.readyState>=2&&at>t){
   lastAdvance=now;
   return at;
 }
 if(track.error||now-lastAdvance>4000)silence();
 return t;
}
function play(go){
 if(go&&gift.cover)return;
 if(go){petals.stop();$('#tips').hidden=true}
 if(go){locator.leave();navigation.cancel()}
 if(go){if(t>=dur)t=0;view=null}
 playing=go;refTime=performance.now()-t*1000;
 syncAudio();updateControls();requestDraw();
}
function jump(x){
 locator.leave();navigation.cancel();
 t=min(dur,max(0,x));view=null;
 if(t===dur)playing=false;
 play(playing);
}
function requestDraw(){
 dirty=true;if(ready&&!frame)frame=requestAnimationFrame(tick);
}
// A few flecks of warm light, faded out for the macro shot. The same clock
// drives the rose and the particles so pause, scrubbing and replay stay exact.
function makeLights(){
 const field=$('#lights'),pen=field?.getContext('2d');
 if(!pen)return ()=>{};
 const brush=document.createElement('canvas');
 brush.width=brush.height=64;
 const p=brush.getContext('2d'),fill=p.createRadialGradient(32,32,0,32,32,32);
 fill.addColorStop(0,'#fff3db');fill.addColorStop(.09,'#ffd7bb');
 fill.addColorStop(.21,'#ffbb9c82');fill.addColorStop(.54,'#ff786425');
 fill.addColorStop(1,'#ff786400');
 p.fillStyle=fill;p.fillRect(0,0,64,64);
 let w=0,h=0,points=[];
 return (time,cam)=>{
  if(w!==cv.clientWidth||h!==cv.clientHeight){
   w=cv.clientWidth;h=cv.clientHeight;
   const dpr=min(devicePixelRatio||1,2.5,sqrt(2080000/(w*h)));
   field.width=Math.round(w*dpr);field.height=Math.round(h*dpr);
   pen.scale(dpr,dpr);pen.globalCompositeOperation='lighter';
   let seed=319;
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const count=Math.round(min(172,max(60,w*h/7600)));
   points=Array.from({length:count},()=>[rnd(),rnd(),rnd(),rnd()*PI*2,rnd()]);
  }
  pen.clearRect(0,0,w,h);
  // A point of light rides the real tip of the shoot, then recedes into
  // the first green sepals. Project it through the same lens as the stem.
  if(time<2.36&&!reduced&&heart.progress<1){
    const m=growthAt(time),tip=stem(.16),{right,up,dir}=basis(cam);
    const point=[tip[0]*m[8]+m[12]-cam[0],tip[1]*m[11]+m[13]-cam[1],tip[2]*m[15]+m[14]-cam[2]];
    const dot=a=>point[0]*a[0]+point[1]*a[1]+point[2]*a[2];
    const z=cam[3]*1.48-dot(dir);
    if(z>.05){
      const zoom=w*1.48/(scaleFactor()*z),x=w*.5+dot(right)*zoom,y=h*.5-dot(up)*zoom;
      const fade=(1-smooth((time-1.46)/.9))*(1-heart.progress);
      const size=min(.17*w,.22*h,zoom*.68);
      pen.globalAlpha=.68*fade;
      pen.drawImage(brush,x-size,y-size,size*2,size*2);
      pen.globalAlpha=fade;
      pen.drawImage(brush,x-size*.28,y-size*.28,size*.56,size*.56);
    }
  }
  const alpha=smooth((cam[3]-.96)/3.35)*smooth((time-2.5)/2.7);
  if(alpha===0)return;
  for(const [a,b,f,phase,depth] of points){
   const x=w*a+14*sin(phase+time*.21)-cam[4]*(3+depth*15);
   const y=((b+1-time*(.002+.004*f))%1)*h;
   const radius=Math.hypot(x-w*.5,y-h*.39)/min(w,h);
   const rim=smooth((radius-.18)/.29);
   const soft=depth>.924;
   const size=soft?30+f*52:3.8+f*f*11;
   pen.globalAlpha=alpha*(.075+.925*rim)*(.68+.32*sin(.82*time+phase))*(soft?.096:.21+.59*f);
   pen.drawImage(brush,x-size/2,y-size/2,size,size);
  }
 };
}
const lights=makeLights();
let lastSecond=-1,lastCount=-1,lastPct=-1,lastStamp=0;
const clockLabel=$('#clock'),quantityLabel=$('#quantity'),numberFormat=new Intl.NumberFormat('en-US');
function updateTimeline(){
 if(gift.playing)return;
 const tt=t+.31*(1-smooth(t/3.6));
 let lo=0,hi=model.launch.length;
 while(lo<hi){let n=(lo+hi)>>1;if(model.launch[n]<=tt)lo=n+1;else hi=n}
 const count=Math.round(mix(lo,model.launch.length,heart.progress));
 if(lastCount!==count){quantityLabel.textContent=numberFormat.format(count);lastCount=count}
 const pct=Math.round(1000*t/dur);
 if(lastPct!==pct){seek.value=t;seek.style.setProperty('--pct',pct*.1+'%');lastPct=pct}
 if(lastSecond!==Math.floor(t)){lastSecond=Math.floor(t);clockLabel.textContent='0:'+String(lastSecond).padStart(2,'0')}
}
function finish(){
 t=dur;playing=false;track.pause();updateControls();
 if(heart.automatic)heart.show(false);
 else gift.tip();
}
function tick(now){
 frame=0;
 if(!ready||away)return;
 lastStamp=now;
 const changed=heart.update(now),brush=petals.update(now),moved=navigation.update(now);
 const running=playing&&!scrubbing;
 if(running){
   t=min(dur,playbackTime(now));
   if(t>=dur)finish();
 }
 rhythm=reduced?{beat:0,light:.3,swell:0}:scoreAt(heart.open?dur+heart.seconds:t);
 if(changed||brush||dirty||running||moved){
   dirty=paint()===false;
   updateTimeline();
 }
 // The settled mesh stays cached. Only paint the moving light layer.
 if(!gift.cover){
   lights(t,view||camera(t));
   heart.draw(now);
   if(locator.active)locator.draw(view||camera(t));
 }
 if(!frame&&(dirty||playing&&!scrubbing||heart.awake||petals.active||navigation.animating))frame=requestAnimationFrame(tick);
}
$('#toggle').onclick=()=>play(!playing);
$('#restart').onclick=()=>{t=0;play(true)};
$('#sound').onclick=()=>{
 sound=!sound;
 if(sound)scoreUnlock();
 else{scoreStop();refTime=performance.now()-t*1000}
 syncAudio();updateControls();
};
track.onended=()=>{if(sound&&playing){finish();requestDraw()}};
seek.oninput=()=>{locator.leave();navigation.cancel();t=+seek.value;refTime=performance.now()-t*1000;view=null;navigation.sync();if(!scrubbing)syncAudio();requestDraw()};
let scrubPointer=null;
seek.onpointerdown=e=>{
 if(scrubbing||e.button!==0)return;
 scrubPointer=e.pointerId;scrubbing=true;track.pause();
};
function releaseScrub(e){
 if(!scrubbing||(e?.pointerId!=null&&e.pointerId!==scrubPointer))return;
 scrubPointer=null;scrubbing=false;jump(t);
}
window.addEventListener('pointerup',releaseScrub);
window.addEventListener('pointercancel',releaseScrub);
window.addEventListener('blur',releaseScrub);
let interrupted=false,away=false;
document.addEventListener('visibilitychange',()=>{
 // Safari can run frames before this event. Drawing waits for it, or the
 // ending would be over before heart.js could play it again.
 away=document.hidden;
 if(away){
   navigation.cancel();
   // After quick switches, Safari can report the page hidden twice in a row.
   // The film is already paused the second time, so don't forget it was playing.
   if(playing){interrupted=true;play(false)}
   releaseScrub();
   scoreStop();
 }else{
   if(interrupted&&!heart.open&&!gift.cover)play(true);
   interrupted=false;
 }
 requestDraw();
});
function basis(cam){
 const [x,y,z,f,a,e,r]=cam,c=cos(a),s=sin(a),n=sin(e),h=cos(e);
 const R=[c,0,-s],U=[-n*s,h,-n*c];
 return {right:R.map((a,i)=>a*cos(r)-U[i]*sin(r)),up:U.map((a,i)=>a*cos(r)+R[i]*sin(r)),dir:[s*h,n,c*h]};
}
function scaleFactor(){return max(1,1.23*cv.clientWidth/cv.clientHeight)}
const navigation=createNavigation(),locator=createLocator();
window.addEventListener('keydown',e=>{
 if(!ready||gift.cover||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||scrubbing)return;
 if(e.target===seek&&e.code!=='Space')return;
 if(gift.playing){
   if(!heart.open&&['Escape','ArrowRight'].includes(e.key))gift.skip();
   return;
 }
 if(heart.open){
   if(e.key==='Escape')heart.hide();
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();heart.cycle(e.key==='ArrowRight'?1:-1)}
   return;
 }
 if(locator.active){
   if(e.key==='Escape'){e.preventDefault();locator.close();return}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();locator.cycle(e.key==='ArrowLeft'?-1:1);return;
   }
 }
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(t+(e.key==='ArrowRight'?1:-1))}
 else if(e.key==='Escape'||e.key==='Home'){e.preventDefault();navigation.fit()}
 else if(['+','=','-','_'].includes(e.key)){e.preventDefault();navigation.zoom(e.key==='-'||e.key==='_'?1.45:1/1.45)}
});
// Software rendering for browsers that cannot create a WebGL 2 context.
// Reuse the same 3D mesh, UVs, camera, animation clock and gestures.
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
 [model]=await Promise.all([roseModel(atlasMetrics,heart.name,heart.language),...masks.map(image=>image.decode())]);
 heart.refreshName();model.launch.sort((a,b)=>a-b);
 try{
   const gl=cv.getContext('webgl2',{powerPreference:'high-performance',alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
   if(gl){
     paint=setup(gl,model);
     paint();
     if(gl.getError()!==gl.NO_ERROR)throw Error('Graphics initialization failed');
   }else useSoftware();
 }catch(err){
   if(usingSoftware)throw err;
   useSoftware();
 }
 // Both renderers have now painted frame zero (the final frame for reduced motion).
 window.removeEventListener('error',startupError,true);
 if(document.body.classList.contains('failed'))return;
 updateTimeline();
 ready=true;$('#allLang').disabled=$('#wallpaper').disabled=false;
 $('footer').hidden=false;
 document.body.classList.remove('starting');

 if(gift.cover){gift.begin();return}
 // Opened in a background tab, the film waits until someone looks.
 if(document.hidden&&playing){interrupted=true;playing=false}
 play(playing);
 if(reduced&&heart.automatic)heart.show(false);
}
window.addEventListener('hashchange',()=>location.reload());
init().catch(err=>{console.error(err);fail()});
