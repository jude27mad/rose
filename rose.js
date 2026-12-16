'use strict';
const {PI,sin,cos,sqrt,pow,min,max,abs,exp}=Math;
const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a*(1-k)+b*k, smooth=x=>sat(x)**2*(3-2*sat(x));

const shot=[
 // time, target x y z, field width, angle, elevation, composition roll
 [0,0,-.70,0,6.37,-1.31,.07,-.025],
 [2,0,-.74,0,5.69,-.91,.082,-.04],
 [4.48,0,-.78,.22,5.52,-.5,.1,-.06],
 [5.65,0,.32,.28,5.14,-.34,.34,-.03],
 [7.4,0,1.22,.46,6.37,-.11,.7,.02],
 [8.6,0,1.3,.48,6.23,.26,.924,-.014],
 [9.54,.39,-.42,.20,5.38,.64,.46,-.08],
 [10.45,1.05,-1.844,.52,2.35,.63,.075,-.23],
 [11.65,1.086,-2.09,.57,.60,.24,-.02,-.282],
 [12.78,1.013,-2.13,.54,.188,-.036,.135,-.299],
 [13.61,1.001,-2.136,.541,.166,-.12,.164,-.298],
 [14.52,.978,-2.129,.516,.434,-.573,.091,-.14],
 [15.45,.686,-2.164,.35,1.66,-.98,.16,.032],
 [16.45,.144,-1.957,.09,3.67,-1.338,.049,.071],
 [18.12,0,-.978,.14,7.06,-.85,.26,.044],
 [19.88,0,-.924,.25,6.79,-.421,.395,.012],
 [22.2,0,-.815,.34,6.94,-.06,.565,-.049]
];
function camera(t,print=false){
 let i=0;while(i+2<shot.length && t>shot[i+1][0])i++;
 const a=shot[i],b=shot[i+1], dt=b[0]-a[0],k=sat((t-a[0])/dt);
 const cam=a.slice(1).map((_,c)=>{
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
 // Give the bloom a diagonal composition in landscape. In portrait, keep
 // the stem upright. Leave space for the controls throughout the orbit.
 const ratio=print?1290/2796:cv.clientWidth/cv.clientHeight;
 const wide=smooth((ratio-.59)/.85),pad=smooth((ratio-.47)/.365);
 const bud=1-smooth((t-4.65)/2.6),flower=1-smooth((t-8.66)/1.32);
 const end=smooth((t-16.25)/1.90),turn=smooth((t-18.12)/4.08);
 const lean=wide*(.69*bud+.85*end);
 cam[6]-=lean;
 const base=(7.38+bud*(4.49-2.76*wide))*flower+end*(11.5-turn*1.52-wide*(2.06-1.18*turn));
 const clearance=!print&&cv.clientHeight<545?1.085:1;
 cam[3]=max(cam[3],clearance*base*min(ratio,1/1.23));
 const dx=end*mix(.095,.49+.32*turn,wide);
 const overhead=mix(-1.06,-.555,smooth((t-6.46)/1.82));
 const dy=pad*(flower*mix(overhead,-.62+.31*wide,bud)+end*(mix(.10,.59,turn)+wide*.31-.39));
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
uniform vec4 u[12];
out vec2 st;
out vec3 eye;
out vec4 color;
out vec4 info;
flat out vec4 atlasRect;
float hash(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){
 float t=u[0].x+.31*(1.-smoothstep(0.,3.6,u[0].x)), seed=local.z;
 float f=max(0.,opened.w);
 float start=4.37+(1.-f)*1.0;
 float bloom=smoothstep(start,start+2.65,t+u[4].z*.101);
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
   float progress=1.-(bud.w-t)/(.78+1.48*z);
   float vh=pow(h,44.);
   if(progress<0. || (vh<.032 && progress<.14)){
    if(u[3].y<=0.){gl_Position=vec4(-2.,-2.,0.,1.);return;}
    progress=-1.;
   }
   float e=clamp(progress,0.,1.);
   float move=(1.-e)*(1.-e);
   float th=6.2831853*s+move*(.48+z*.68);
   float spread=(.15+3.7*move);
   float ox=sin(th)*spread*(2.3+h*3.6);
   float oy=cos(th)*spread*(2.2+z*3.3);
   float oz=(z-.39)*5.3+vh*2.1;
   fly=1.-smoothstep(.59,1.,e);
   vec2 loc=vec2(local.x*local.w,-local.y);
   float size=(.013+.021*z+.145*vh)*(.78+.28*h);
   float whirl=(.72-e)*sin(3.*th)*.24;
   vec2 phrase=mat2(cos(whirl),sin(whirl),-sin(whirl),cos(whirl))*loc*size*(1.-loose);
   vec3 cloud=vec3(ox,oy,oz)+v*vec3(.31,.53,.20);
   v=mix(v,cloud,fly)+vec3(phrase*fly,0.);
   light=mix(1.,(.023+.23*z*z+.79*vh)*smoothstep(.05,.49,e),fly);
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
 // Blend the airborne lettering while keeping the petals opaque.
 if((bend>.57||(bend<=0.&&fly>.01&&(reveal<=0.||loose>.965||t<bud.w)))!=(u[3].x>.5)){
   gl_Position=vec4(-2.,-2.,0.,1.);return;
 }
 float d=u[1].w-v.z;
 float unit=2.*u[1].w/u[2].z;
 gl_Position=vec4(v.x*unit,v.y*unit*u[0].y,d-.0625,d);
 st=local.xy;
 eye=v;
 color=tint;
 atlasRect=rect;
 info=vec4(fly,light,opened.w,seed);
}
`,
"mesh.frag": `#version 300 es
precision highp float;
uniform vec4 u[12];
uniform highp sampler2D atlas;
in vec2 st;
in vec3 eye;
in vec4 color;
in vec4 info;
flat in vec4 atlasRect;
out vec4 frag;
void main(){
 vec2 coords=atlasRect.xy+atlasRect.zw*st;
 float ink=texture(atlas,coords).r;
 vec3 norm=normalize(cross(dFdx(eye),dFdy(eye)));
 float diff=dot(normalize(vec3(-.43,.76,.58)),norm);
 float face=abs(dot(normalize(vec3(0.,0.,u[1].w)-eye),norm));
 float fly=info.x;
 if(max(abs(st.x),abs(st.y))>.5) ink=0.;
 float softness=smoothstep(.68,4.6,u[2].z);
 float lit=.74+.38*diff+.40*pow(1.-face,2.);
 vec3 c=color.rgb*lit;
 float w=mix(.04,.485,softness);
 float film=(w+.237*color.w)*mix(.14,1.,softness);
 if(info.z<0.)film*=.72;
 vec3 loose=info.z<0.?vec3(.60,1.,.74):vec3(1.,.50,.67);
 if(u[3].y>0.){
   vec3 fire=mix(vec3(1.,.075,.19),vec3(1.,.30,.245),info.w);
   if(info.w>.91)fire=vec3(1.,.76,.46);
   loose=mix(loose,fire,smoothstep(0.,.28,u[3].y));
 }
 if(u[4].x>0.)loose=mix(loose,vec3(1.,.48+info.w*.32,.24+info.w*.22),smoothstep(.14,.93,u[4].x));
 if(u[5].x>0.&&fly>.0)loose=mix(loose,vec3(1.,.62,.32),info.w);
 c=mix(c,loose,fly)*u[4].w;
 float alpha=mix(film+ink*(1.16-.53*softness),ink*1.18,fly);
 frag=vec4(c*info.y*alpha*(1.-1.94*fly*(1.-fly)),1.);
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
 vec2 px=vec2(1.)/u[0].zw;
 vec3 col=texture(art,uv).rgb;
 vec3 glow=vec3(0.);
 for(int j=0;j<8;j++){
  float a=float(j)*2.4;
  vec2 off=vec2(cos(a),sin(a))*(1.+float(j)*1.43)*px;
  glow+=texture(art,uv+off).rgb;
 }
 col=col*.997+glow*.023;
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
 image.src='./assets/lettering-'+i+'.png';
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
 $('#invitation').hidden=true;$('main').inert=false;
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
 const un=new Float32Array(48);
 window.addEventListener('resize',()=>{screenChanged=dirty=true;requestDraw()});
 // Sample display cadence. Lower the pixel cost when animation misses
 // refreshes and restore full fidelity when the camera rests.
 let low=false;
 const submitted=[];
 function render(){
  const now=lastStamp||performance.now(),dt=now-prev;prev=now;
  const moving=playing||heart.travelling||pointers.size||petals.active||(heart.morph>0&&heart.morph<1);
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
    if(slow>10&&scale>.56){scale=max(.56,scale*.82);slow=fast=0;screenChanged=true}
    if(fast>160&&scale<1){scale=min(1,scale+.09);slow=fast=0;screenChanged=true}
  }
  if(low!==!!moving&&scale<1)screenChanged=true;
  low=!!moving;
  if(screenChanged){
    const width=cv.clientWidth||innerWidth,height=cv.clientHeight||innerHeight;
    let dpr=min(devicePixelRatio||1,2.5,sqrt(2180000/(width*height)))*(low?scale:1);
    cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);
    gl.viewport(0,0,cv.width,cv.height);
    resize(cv.width,cv.height);screenChanged=false;
  }
  un.set(uniforms(t,cv.width,cv.height,view||camera(t)));
  un[16]=hasLetters?heart.morph:0;
  un[17]=rhythm.beat;un[18]=rhythm.swell;
  un[19]=.966+.115*rhythm.light+.061*rhythm.beat;
  un[20]=petals.active?1:0;
  un.set(petals.strokes,24);
  un[13]=heart.progress;
  un[14]=un[10]*heart.radius/cv.clientWidth;un[15]=heart.rise;
  gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const simple=heart.progress===1||low&&scale<.74&&un[10]>3.8;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,simple?quick:full);
  if(heart.progress<1){ink(un);gl.drawElements(gl.TRIANGLES,simple?cards.length:num,gl.UNSIGNED_INT,0)}
  gl.disable(gl.DEPTH_TEST);
  if(t<4.4||heart.progress>0||petals.active){
    gl.enable(gl.BLEND);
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
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
  glow(un);gl.drawArrays(gl.TRIANGLES,0,3);
  const signal=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(signal)submitted.push(signal);
  return true;
 }
 return Object.assign(render,{replace,letters});
}
let model,paint;
function icon(id,label){let el=$('#'+id);el.title=label;el.setAttribute('aria-label',label)}
function updateControls(){
 $('#playIcon').setAttribute('d',playing?'M5 4h5v16H5z M14 4h5v16h-5z':'M6 3v18l15-9z');
 icon('toggle',playing?'Pause':t>=dur?'Replay':'Play');
 $('#showHeart').classList.toggle('finish',t>=dur);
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
 if(go&&gift.cover)return;
 if(go){petals.stop();$('#tips').hidden=true}
 if(go)heart.cancelTap();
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
   const dpr=min(devicePixelRatio||1,2,sqrt(1500000/(w*h)));
   field.width=Math.round(w*dpr);field.height=Math.round(h*dpr);
   pen.scale(dpr,dpr);pen.globalCompositeOperation='lighter';
   let seed=319;
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const count=Math.round(min(172,max(60,w*h/7600)));
   points=Array.from({length:count},()=>[rnd(),rnd(),rnd(),rnd()*PI*2,rnd()]);
  }
  pen.clearRect(0,0,w,h);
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
 if(!ready)return;
 lastStamp=now;
 const changed=heart.update(now),brush=petals.update(now);
 const running=playing&&!scrubbing;
 if(running){
   let clock=max(0,(now-refTime)/1000);
   // Use the display timestamp between audio clock samples, including 120 Hz.
   if(sound&&!track.paused){
     const delta=track.currentTime-clock;
     const adjust=abs(delta)>.068?delta:delta*.12;
     clock+=adjust;refTime-=adjust*1000;
   }
   t=min(dur,max(t,clock));
   if(t>=dur)finish();
 }
 rhythm=reduced?{beat:0,light:.3,swell:0}:scoreAt(heart.open?dur+heart.seconds:t);
 if(changed||brush||dirty||running){
   dirty=paint()===false;
   updateTimeline();
 }
 // The settled mesh stays cached. Only paint the moving light layer.
 if(!gift.cover){
   lights(t,view||camera(t));
   heart.draw(now);
 }
 if(!frame&&(dirty||playing&&!scrubbing||heart.awake||petals.active))frame=requestAnimationFrame(tick);
}
$('#toggle').onclick=()=>play(!playing);
$('#restart').onclick=()=>{t=0;play(true)};
$('#sound').onclick=()=>{sound=!sound;if(sound)scoreUnlock();else scoreStop();if(sound&&!playing)play(true);else{syncAudio();updateControls()}};
$('#fit').onclick=()=>{view=null;requestDraw()};
track.onended=()=>{if(sound&&playing){finish();requestDraw()}};
seek.oninput=()=>{t=+seek.value;refTime=performance.now()-t*1000;view=null;if(!scrubbing)syncAudio();requestDraw()};
seek.onpointerdown=()=>{scrubbing=true;track.pause()};
function releaseScrub(){if(scrubbing){scrubbing=false;jump(t)}}
window.addEventListener('pointerup',releaseScrub);
window.addEventListener('pointercancel',releaseScrub);
let interrupted=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
   interrupted=playing;
   if(playing)play(false);
   scoreStop();
 }else if(interrupted&&!heart.open&&!gift.cover){interrupted=false;play(true)}
});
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
 if(!ready||heart.open||gift.playing||gift.cover)return;
 const playingBefore=playing;
 heart.cancelTap();
 take();cv.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});start();drag.wasPlaying=playingBefore;drag.pressed=performance.now();
 if(drag.n===1&&!e.shiftKey&&e.button===0)drag.touch=petals.press(e.clientX,e.clientY);
 if(drag.n===2)petals.stop();
};
cv.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){
   if(!playing&&e.pointerType==='mouse'&&!pointers.size)petals.brush(e.clientX,e.clientY);
   return;
 }
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const g=gesture(),dx=g.x-drag.x,dy=g.y-drag.y;
 if(abs(dx)+abs(dy)>4||g.n===2)drag.moved=true;
 if(drag.touch){petals.brush(g.x,g.y);return}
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
 if(drag.moved)requestDraw();
 if(!drag.moved&&e.type==='pointerup'&&(!drag.touch||performance.now()-drag.pressed<300)){
   let now=performance.now();
   if(now-prevTap<330&&prevTap){
    if(view[3]<1.1)view=null;
    else{focusAt(view,e.clientX,e.clientY);magnify(view,.34,e.clientX,e.clientY)}
    requestDraw();prevTap=0;
   }else{
     prevTap=now;
     if(view[3]>2.3)heart.queueTap(drag.wasPlaying);
   }
 }
}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=release;
cv.oncontextmenu=e=>e.preventDefault();
cv.onwheel=e=>{
 if(!ready||heart.open||gift.playing||gift.cover)return;
 heart.cancelTap();e.preventDefault();take();let now=performance.now();
 if((!wheelAt||now-wheelAt>350)&&e.deltaY<0)focusAt(view,e.clientX,e.clientY);
 wheelAt=now;magnify(view,Math.exp(max(-.48,min(.48,e.deltaY*.0018))),e.clientX,e.clientY);requestDraw();
};
window.addEventListener('keydown',e=>{
 if(!ready||gift.cover||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.target===seek)return;
 if(gift.playing){
   if(!heart.open&&['Escape','ArrowRight'].includes(e.key))gift.skip();
   return;
 }
 if(heart.open){
   if(e.key==='Escape')heart.hide();
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();heart.cycle(e.key==='ArrowRight'?1:-1)}
   return;
 }
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(t+(e.key==='ArrowRight'?1:-1))}
 else if(e.key==='Escape'){view=null;requestDraw()}
});
// Software rendering for browsers that cannot create a WebGL 2 context.
// Reuse the same 3D mesh, UVs, camera, animation clock and gestures.
let printMipmaps;
function renderPrint(source,w,h){
 const canvas=document.createElement('canvas');
 const draw=softwareRenderer({source,w,h,canvas});
 draw();return canvas;
}
function softwareRenderer(print=null){
 const canvas=print?.canvas||document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 if(!print){cv.after(canvas);cv.style.opacity='0'}
 const ctx=canvas.getContext('2d',{alpha:false});
 const tex=document.createElement('canvas');
 tex.width=4096;tex.height=1024;
 const p=tex.getContext('2d',{willReadFrequently:true});
 const levels=printMipmaps||[];
 if(!printMipmaps)for(let block=0;block<4;block++){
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
 printMipmaps=levels;
 let width=0,height=0,buffer,depth,sky,rgba;
 const x=new Float64Array(8),y=new Float64Array(8),z=new Float64Array(8);
 const u=new Float64Array(8),v=new Float64Array(8);
 let R,G,B,base,contrast,air,midU,midV,radiusU,radiusV;
 // On slower software renderers use a smaller buffer during playback.
 // Always restore the fine mesh for a paused frame or the final bloom.
 let resize=true,conserve=false,coarse=false;
 if(!print)window.addEventListener('resize',()=>{resize=true;requestDraw()});
 function size(){
   const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;
   const dpr=min(devicePixelRatio||1,2,sqrt((coarse?455000:860000)/(w*h)));
   width=canvas.width=print?print.w:max(1,Math.round(w*dpr));
   height=canvas.height=print?print.h:max(1,Math.round(h*dpr));
   buffer=ctx.createImageData(width,height);rgba=buffer.data;
   depth=new Float32Array(width*height);sky=new Uint8ClampedArray(rgba.length);
   for(let j=0,n=0;j<height;j++){
    const dy=(j-height*.5)/min(width,height)+.17;
    for(let i=0;i<width;i++,n+=4){
      const dx=(i-width*.5)/min(width,height),glow=exp(-3.1*dx*dx-2.9*dy*dy);
      sky[n]=3+31*glow;sky[n+1]=1+5*glow;sky[n+2]=6+14*glow;sky[n+3]=255;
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
   const obj=print?print.source:model,V=obj.verts;
   const start=performance.now(),moving=!print&&(playing||scrubbing||pointers.size>0||heart.travelling||petals.active||heart.morph>0&&heart.morph<1);
   const morph=print?0:heart.morph,brushing=!print&&petals.active,brush=petals.strokes;
   const stamp=print?dur:t,energy=print?1:.966+.115*rhythm.light+.061*rhythm.beat;
   const low=conserve&&moving;
   if(resize||coarse!==low){coarse=low;size()}
   depth.fill(0);rgba.set(sky);
   const cam=print?camera(dur,true):view||camera(t),{right,up,dir}=basis(cam);
   const frameWidth=cam[3]*max(1,width/height*1.23),d=cam[3]*1.48,lens=width*d/frameWidth;
   const now=stamp+.31*(1-smooth(stamp/3.6)),soft=smooth((frameWidth-.68)/3.92);
   const close=frameWidth<2.4;
   const reveal=print?0:heart.progress,radius=frameWidth*heart.radius/cv.clientWidth,rise=heart.rise;
   const colour=smooth(reveal/.28);
   // Draw all landed phrases before the remaining airborne ones.
   for(let pass=reveal===1?1:0;pass<(now<4.4||reveal>0?2:1);pass++){
     for(let m=V.length-160;m>=0;m-=160){
       const kind=V[m+3],green=kind<0,land=V[m+7];
       // The CPU path follows the same arc and release order as the shader.
       let released=0,dxHeart=0,dyHeart=0,dzHeart=0,letter=0,free=0,emission=0,cosine=1,sine=0;
       const seed=V[m+14];
       if(reveal>0){
         const k=smooth((reveal-.21*seed-.13*(1-max(0,kind)))/.65);
         released=k;
         if(k>0){
           const off=m/160*6,arc=(1-k)*(3.9+seed*2.6),lift=sin(PI*k);
           const c=cos(arc),s=sin(arc),shape=obj.heart,sz=shape[off+3];
           dxHeart=(shape[off]*c-shape[off+1]*s)*(k+lift*.80)*radius;
           dyHeart=((shape[off]*s+shape[off+1]*c)*(k+lift*.80)+rise*k)*radius;
           dzHeart=(shape[off+2]*k+lift*(seed-.47)*1.2)*radius;
           letter=sz*(1+.49*lift)*smooth(k/.094)*radius;
           free=smooth(k/.105);
           const tilt=smooth((k-.36)/.64);
           const turn=lift*(.45+seed*.54)*(shape[off]*c-shape[off+1]*s);
           const tx=mix(1,shape[off+4],tilt),ty=shape[off+5]*tilt;
           cosine=cos(turn)*tx-sin(turn)*ty;
           sine=sin(turn)*tx+cos(turn)*ty;
           const bright=.18+.25*seed+.47*smooth((sz-.015)/.024);
           emission=bright*(1-lift*.49);
           if(morph>0&&obj.type){
             const f=smooth((morph-.18*seed)/.82),arc=sin(PI*f),ang=arc*(seed-.5)*4.4;
             const cc=cos(ang),ss=sin(ang),unit=frameWidth*.5,type=obj.type;
             const x=mix(dxHeart,type[off]*unit,f),y=mix(dyHeart,(type[off+1]+.055)*unit,f);
             dxHeart=x*cc-y*ss;dyHeart=x*ss+y*cc;
             dzHeart=mix(dzHeart,type[off+2]*unit,f)+arc*(seed-.45)*frameWidth*.21;
             const tx=mix(letter*cosine,unit*type[off+3]*type[off+4],f);
             const ty=mix(letter*sine,unit*type[off+3]*type[off+5],f);
             letter=1;cosine=cc*tx-ss*ty;sine=ss*tx+cc*ty;
             emission=mix(emission,.20+.23*seed,f)*(1-.3*arc);
           }
         }
       }
       const flying=now<4.4&&land>now&&reveal<1;
       if((flying||free>.965)!==(pass===1))continue;
       const open=smooth((now-5.37+max(0,kind)+(print?0:rhythm.swell*.101))/2.65);
       let bend=0,scatter=0;
       if(brushing&&!green){
         const index=m/160;
         for(let i=0;i<24;i+=8)if(index>=brush[i+4]&&index<brush[i+5]){
           const a=m+40,b=m+100;
           const x=.5*mix(V[a+4]+V[b+4],V[a]+V[b],open)-brush[i];
           const y=.5*mix(V[a+5]+V[b+5],V[a+1]+V[b+1],open)-brush[i+1];
           const z=.5*mix(V[a+6]+V[b+6],V[a+2]+V[b+2],open)-brush[i+2];
           bend=brush[i+3]*(1-smooth((sqrt(x*x+y*y+z*z)-.08)/(brush[i+6]-.08)));
           scatter=smooth((bend-.12)/.82);
         }
       }
       let fly=0,light=1,ox=0,oy=0,oz=0,sz=0;
       if(flying){
         const s=noise(seed*1087.27),h=noise(seed*77.22),zz=noise(seed*2918.77);
         const f=max(0,1-(land-now)/(.78+1.48*zz)),near=h**44;
         if(!released&&(f<0||(near<.032&&f<.14)))continue;
         const travel=(1-f)**2,angle=2*PI*s+travel*(.48+zz*.68),spread=.15+3.7*travel;
         ox=sin(angle)*spread*(2.3+h*3.6);oy=cos(angle)*spread*(2.2+zz*3.3);
         oz=(zz-.39)*5.3+near*2.1;
         fly=1-smooth((f-.59)/.41);
         light=mix(1,(.023+.23*zz*zz+.79*near)*smooth((f-.05)/.44),fly);
         sz=(.013+.021*zz+.145*near)*(.78+.28*h);
       }
       light=energy*mix(light,emission,free);
       if(bend>0){
         const lift=scatter*(.32+1.24*seed);
         ox=cos(seed*67)*lift;oy=(sin(seed*67)+.61)*lift;oz=scatter+.28*bend;
         sz=scatter*(.028+.078*seed**5);
         light*=1+.58*bend;
       }
       let homeX=0,homeY=0,homeZ=0;
       if(free>0||scatter>0){
         const a=m+40,b=m+100;
         homeX=.5*mix(V[a+4]+V[b+4],V[a]+V[b],open)-cam[0];
         homeY=.5*mix(V[a+5]+V[b+5],V[a+1]+V[b+1],open)-cam[1];
         homeZ=.5*mix(V[a+6]+V[b+6],V[a+2]+V[b+2],open)-cam[2];
         sz*=1-free;
       }
       const stride=fly===0&&!released&&(!moving||close||V[m+19]>(low?.28:.075))?2:6;
       let left=width,top=height,rightmost=0,bottom=0;
       midU=V[m+8]*4096;midV=V[m+9]*4096;radiusU=V[m+10]*2048;radiusV=V[m+11]*2048;
       for(let col=0;col<=6;col+=stride)for(let j=col;j<=col+1;j++){
         const k=m+20*j;
         let X=mix(V[k+4],V[k],open)-cam[0],Y=mix(V[k+5],V[k+1],open)-cam[1],Z=mix(V[k+6],V[k+2],open)-cam[2];
         if(free>0||scatter>0){X=mix(X,homeX,free+scatter);Y=mix(Y,homeY,free+scatter);Z=mix(Z,homeZ,free+scatter)}
         let sx=X*right[0]+Y*right[1]+Z*right[2],sy=X*up[0]+Y*up[1]+Z*up[2],szEye=X*dir[0]+Y*dir[1]+Z*dir[2];
         if(fly>0){
           sx=mix(sx,ox+.31*sx+sz*V[k+12]*V[k+15],fly);
           sy=mix(sy,oy+.53*sy-sz*V[k+13],fly);
           szEye=mix(szEye,oz+.20*szEye,fly);
         }
         if(bend>0){sx+=ox+sz*V[k+12]*V[k+15];sy+=oy-sz*V[k+13];szEye+=oz}
         if(released>0){
           const gx=V[k+12]*V[k+15],gy=-V[k+13];
           sx=sx*(1-released)+dxHeart+letter*(cosine*gx-sine*gy);
           sy=sy*(1-released)+dyHeart+letter*(sine*gx+cosine*gy);
           szEye=szEye*(1-released)+dzHeart;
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
       const lit=.84+.39*diffuse+.44*(1-nz*scale)**2;
       fly=mix(fly,1,free)+scatter*.96;
       air=(pass===1&&fly>.01)||bend>.57;
       light*=1-1.94*fly*(1-fly);
       contrast=mix(1.32-.625*soft,1.3,fly);
       for(let j=0;j<6;j+=stride){
         const p=m+j*20+16,q=p+20*(stride+1);
         const edge=(V[p+3]+V[q+3])*.5;
         R=light*mix(lit*(V[p]+V[q])*.5,mix(green?.60:1,1,colour),fly);
         G=light*mix(lit*(V[p+1]+V[q+1])*.5,mix(green?1:.50,seed>.91?.76:.075+seed*.225,colour),fly);
         B=light*mix(lit*(V[p+2]+V[q+2])*.5,mix(green?.74:.67,seed>.91?.46:.19+seed*.055,colour),fly);
         if(morph>0){
           const gold=smooth((morph-.14)/.79);
           G=mix(G,light*(.48+seed*.32),gold);B=mix(B,light*(.24+seed*.22),gold);
         }
         base=(1-fly)*255*(.04+.526*soft+.29*edge)*(.16+.84*soft)*(green?.75:1);
         draw(j,j+stride,j+1);draw(j+1,j+stride,j+stride+1);
       }
     }
   }
   ctx.putImageData(buffer,0,0);
   if(moving&&t>.4&&performance.now()-start>48)conserve=true;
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
 ready=true;$('#allLang').disabled=$('#wallpaper').disabled=false;
 $('#poster').hidden=true;$('footer').hidden=false;

 if(gift.cover){gift.begin();return}
 play(playing);
 if(reduced&&heart.automatic)heart.show(false);
}
window.addEventListener('hashchange',()=>location.reload());
init().catch(err=>{console.error(err);fail('The rose could not load. Check your connection and reload the page.')});
