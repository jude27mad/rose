'use strict';

// Software rasterizer for devices without WebGL and for full-resolution
// wallpaper export. Only the lettering atlas is shared between canvases.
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
 // Interpolate the satin surface across the vertices. A single flat colour
 // per text strip makes the petal lips look faceted in a high-DPI export.
 const vr=new Float32Array(8),vg=new Float32Array(8),vb=new Float32Array(8);
 const x=new Float64Array(8),y=new Float64Array(8),z=new Float64Array(8);
 const u=new Float64Array(8),v=new Float64Array(8);
 let R,G,B,base,contrast,air,midU,midV,radiusU,radiusV,shaded,petal,transmission;
 // On slower software renderers use a smaller buffer during playback.
 // Restore full resolution for a paused frame or the final bloom.
 let resize=true,conserve=false,coarse=-1;
 if(!print)window.addEventListener('resize',()=>{resize=true;requestDraw()});
 function size(){
   const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;
   const limit=coarse===2?595000:coarse?1080000:4050000;
   const dpr=min(max(coarse?1:1.5,devicePixelRatio||1),coarse?2:3,sqrt(limit/(w*h)));
   width=canvas.width=print?print.w:max(1,Math.round(w*dpr));
   height=canvas.height=print?print.h:max(1,Math.round(h*dpr));
   buffer=ctx.createImageData(width,height);rgba=buffer.data;
   depth=new Float32Array(width*height);
   // The radial backdrop is separable. Two short lookup tables avoid a
   // multi-megapixel exponential pass on every resolution change.
   const unit=1/min(width,height);
   const horizontal=Float32Array.from({length:width},(_,i)=>exp(-3.1*((i-width*.5)*unit)**2));
   sky=print?rgba:new Uint8ClampedArray(rgba.length);
   for(let j=0,n=0;j<height;j++){
     const vertical=exp(-2.9*((j-height*.5)*unit+.17)**2);
     for(let i=0;i<width;i++,n+=4){
       const glow=horizontal[i]*vertical;
       sky[n]=3+31*glow;sky[n+1]=1+5*glow;sky[n+2]=6+14*glow;sky[n+3]=255;
     }
   }
   resize=false;
 }
 // Filter isolated stair steps in the finished petals. Only three scan lines
 // are needed at once. Keep smooth gradients and legible macro type intact.
 function smoothEdges(){
   const pitch=width*4;
   let prev=rgba.slice(0,pitch),line=rgba.slice(pitch,pitch*2),next=new Uint8ClampedArray(pitch);
   for(let row=1,offset=pitch;row<height-1;row++,offset+=pitch){
     next.set(rgba.subarray(offset+pitch,offset+2*pitch));
     for(let i=4;i<pitch-4;i+=4){
       const n=(offset+i)>>2;
       if(!depth[n]&&!depth[n-width]&&!depth[n+width]
         &&!depth[n-1]&&!depth[n+1])continue;
       const center=line[i]+line[i+1],north=prev[i]+prev[i+1],south=next[i]+next[i+1];
       const west=line[i-4]+line[i-3],east=line[i+4]+line[i+5];
       const span=max(north,south,east,west,center)-min(north,south,east,west,center);
       if(span<27)continue;
       const delta=(north+south+east+west)*.25-center;
       // White pinholes and dark specks are usually coverage gaps at seams.
       const weight=min(.90,abs(delta)/span*1.28);
       if(weight<.075)continue;
       for(let k=i;k<i+3;k++){
         const avg=.25*(prev[k]+next[k]+line[k-4]+line[k+4]);
         rgba[offset+k]=line[k]+weight*(avg-line[k]);
       }
     }
     const reuse=prev;prev=line;line=next;next=reuse;
   }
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
   const za=z[a],bz=z[b]-za,cz=z[c]-za;
   const ra=vr[a],rb=vr[b]-ra,rc=vr[c]-ra;
   const ga=vg[a],gb=vg[b]-ga,gc=vg[c]-ga;
   const ba=vb[a],bb=vb[b]-ba,bc=vb[c]-ba;
   // Fast path for the distant, solid surface on slow CPUs.
   if(!contrast){
     for(let j=y0;j<=y1;j++){
       let b1=(x0-ax)*ibx+(j-ay)*iby,c1=(x0-ax)*icx+(j-ay)*icy;
       let n=j*width+x0;
       for(let i=x0;i<=x1;i++,n++,b1+=ibx,c1+=icx){
         if(b1<0||c1<0||b1+c1>1)continue;
         const inv=za+bz*b1+cz*c1;
         if(inv<=depth[n])continue;
         depth[n]=inv;
         const ptr=4*n;
         rgba[ptr]=base*(ra+rb*b1+rc*c1)+7;
         rgba[ptr+1]=base*(ga+gb*b1+gc*c1)+2;
         rgba[ptr+2]=base*(ba+bb*b1+bc*c1)+6;
       }
     }
     return;
   }
   const bu=u[b]-u[a],cu=u[c]-u[a],bv=v[b]-v[a],cvv=v[c]-v[a];
   const dd=max(abs(bu*ibx+cu*icx),abs(bu*iby+cu*icy),abs(bv*ibx+cvv*icx),abs(bv*iby+cvv*icy));
   const lod=min(7,max(0,Math.floor(Math.log2(dd+.001)+.24)));
   const tile=levels[lod],stride=4096>>lod,step=1/(1<<lod);
   const tx=u[a],ty=v[a],reverse=petal&&area>0;
   const lip=x[6]+x[7]>x[0]+x[1];
   for(let j=y0;j<=y1;j++){
     let b1=(x0-ax)*ibx+(j-ay)*iby,c1=(x0-ax)*icx+(j-ay)*icy;
     let n=j*width+x0;
     for(let i=x0;i<=x1;i++,n++,b1+=ibx,c1+=icx){
       if(b1<0||c1<0||b1+c1>1)continue;
       const inv=za+bz*b1+cz*c1;
       if(inv<=depth[n]&&!air)continue;
       let sx=tx+bu*b1+cu*c1;
       let sy=ty+bv*b1+cvv*c1;
       if(reverse){
         if(lip)sy=2*midV-sy;
         else sx=2*midU-sx;
       }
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
         if(petal&&shaded){
           const thru=transmission*(1-ink/255);
           rgba[ptr]=lum*(ra+rb*b1+rc*c1)+7+thru*rgba[ptr]+ink*.11;
           rgba[ptr+1]=lum*(ga+gb*b1+gc*c1)+2+thru*rgba[ptr+1]+ink*.18;
           rgba[ptr+2]=lum*(ba+bb*b1+bc*c1)+6+thru*rgba[ptr+2]+ink*.16;
         }else if(shaded){
           rgba[ptr]=lum*(ra+rb*b1+rc*c1)+7;
           rgba[ptr+1]=lum*(ga+gb*b1+gc*c1)+2;
           rgba[ptr+2]=lum*(ba+bb*b1+bc*c1)+6;
         }else{
           rgba[ptr]=lum*R+7;rgba[ptr+1]=lum*G+2;rgba[ptr+2]=lum*B+6;
         }
       }
     }
   }
 }
 function noise(s){s=s*.1031%1;s*=s+33.33;return (s*s*2)%1}
 return ()=>{
   const obj=print?print.source:model,V=obj.verts;
   const start=performance.now();
   const moving=!print&&(navigation.moving||playing||scrubbing||heart.travelling||petals.active||heart.morph>0&&heart.morph<1);
   const morph=print?0:heart.morph,brushing=!print&&petals.active,brush=petals.strokes;
   const stamp=print?dur:t,energy=print?1:.966+.115*rhythm.light+.061*rhythm.beat;
   const low=moving?(conserve?2:1):0;
   if(resize||coarse!==low){coarse=low;size()}
   if(!print){depth.fill(0);rgba.set(sky)}
   const cam=print?camera(dur,true):view||camera(t),{right,up,dir}=basis(cam);
   const frameWidth=cam[3]*max(1,width/height*1.23),d=cam[3]*1.48,lens=width*d/frameWidth;
   const now=stamp+.31*(1-smooth(stamp/3.6)),soft=smooth((frameWidth-.68)/3.92);
   const pose=growthAt(stamp);
   const distant=moving&&soft>.93;
   const normals=obj.normals;
   const key=dir.map((q,i)=>-.43*right[i]+.76*up[i]+.58*q);
   const reveal=print?0:heart.progress,radius=frameWidth*heart.radius/cv.clientWidth,rise=heart.rise;
   const mark=print?null:locator.spot;
   const colour=smooth(reveal/.28);
   // Draw all landed phrases before the remaining airborne ones.
   for(let pass=reveal===1?1:0;pass<(now<4.4||reveal>0?2:1);pass++){
     for(let m=0;m<V.length;m+=160){
       const chosen=mark&&m===mark.index*160;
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
       const open=unfurl(stamp,kind,print?0:rhythm.swell);
       const part=max(0,-kind)*8;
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
         const f=1-(land-now)/(.74+1.29*zz),near=h**44;
         if(!released&&(f<0||(near<.032&&f<.14)))continue;
         const travel=(1-f)**2,angle=2*PI*s+travel*(.48+zz*.68),spread=(.15+3.7*travel)*min(1,frameWidth*.176);
         ox=sin(angle)*spread*(2.3+h*3.6);oy=cos(angle)*spread*(2.2+zz*3.3);
         oz=((zz-.39)*4.4+near*1.87)*min(1,d*.128);
         fly=1-smooth((f-.59)/.41);
         const spark=1-smooth((now-.67)/.94);
         light=mix(1,(.035+.18*zz*zz+.77*near)*smooth((f-.05)/.44)*(1+1.8*spark),smooth(fly/.042));
         sz=(.013+.021*zz+.145*near)*(.78+.28*h)*min(1,frameWidth*.2)*(1+.74*spark);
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
         homeX=.5*mix(V[a+4]+V[b+4],V[a]+V[b],open);
         homeY=.5*mix(V[a+5]+V[b+5],V[a+1]+V[b+1],open);
         homeZ=.5*mix(V[a+6]+V[b+6],V[a+2]+V[b+2],open);
         sz*=1-free;
       }
       // Decimating one row independently tears the shared boundary.
       const stride=fly===0&&!released?2:6;
       let left=width,top=height,rightmost=0,bottom=0;
       midU=V[m+8]*4096;midV=V[m+9]*4096;radiusU=V[m+10]*2048;radiusV=V[m+11]*2048;
       for(let col=0;col<=6;col+=stride)for(let j=col;j<=col+1;j++){
         const k=m+20*j;
         let X=mix(V[k+4],V[k],open),Y=mix(V[k+5],V[k+1],open),Z=mix(V[k+6],V[k+2],open);
         if(free>0||scatter>0){X=mix(X,homeX,free+scatter);Y=mix(Y,homeY,free+scatter);Z=mix(Z,homeZ,free+scatter)}
         if(pose){
           const tmp=pose[part]*X+pose[part+1]*Y+pose[part+4];
           Y=pose[part+2]*X+pose[part+3]*Y+pose[part+5];
           Z=pose[part+7]*Z+pose[part+6];
           X=tmp;
         }
         X-=cam[0];Y-=cam[1];Z-=cam[2];
         let sx=X*right[0]+Y*right[1]+Z*right[2],sy=X*up[0]+Y*up[1]+Z*up[2],szEye=X*dir[0]+Y*dir[1]+Z*dir[2];
         if(fly>0){
           sx=mix(sx,ox+.31*sx+sz*V[k+12]*V[k+15],fly);
           sy=mix(sy,oy+.76*sy-sz*V[k+13],fly);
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
         u[j]=midU+2*radiusU*(chosen?mark.uv[2*j]:V[k+12]);
         v[j]=midV+2*radiusV*(chosen?mark.uv[2*j+1]:V[k+13]);
         left=min(left,x[j]);rightmost=max(rightmost,x[j]);top=min(top,y[j]);bottom=max(bottom,y[j]);
       }
       if(rightmost<=0||left>=width||bottom<=0||top>=height)continue;
       fly=mix(fly,1,free)+scatter*.96;
       air=(pass===1&&fly>.01)||bend>.57;
       light*=1-1.94*fly*(1-fly);
       if(flying&&reveal===0){
         const y=(top+bottom)*.5/height;
         light*=mix(1,smooth((y-.06)/.15)*smooth((.87-y)/.18),fly);
       }
       petal=!green&&!chosen&&!air&&fly<.01;
       const fine=petal?smooth((6-(bottom-top))/5):0;
       transmission=petal?.33*soft*smooth((kind-.08)/.81):0;
       contrast=petal?(1.32-.38*fine)*(.78+.44*seed):mix(1.32-1.165*soft,1.3,fly);
       const film=(1-fly)*255*(petal?.012+(.14+.194*fine)*soft:(.04+.596*soft)*(.16+.84*soft)*(green?.75:1));
       shaded=fly===0&&soft>.05&&!air;
       let lit=1;
       if(!shaded||!normals){
         const dx=x[6]-x[0],dy=y[6]-y[0],ex=x[1]-x[0],ey=y[1]-y[0];
         const a=lens*(z[6]-z[0])/max(.0001,z[0]),b=lens*(z[1]-z[0])/max(.0001,z[0]);
         const nx=ey*a-dy*b,ny=ex*a-dx*b,nz=ex*dy-ey*dx;
         const scale=(nz<0?-1:1)/sqrt(nx*nx+ny*ny+nz*nz+.00001);
         const diffuse=(-.43*nx+.76*ny+.58*nz)*scale;
         lit=.84+.39*diffuse+.44*(1-nz*scale)**2;
       }
       if(chosen){
         R=1;G=.83;B=.49;contrast=1.22;base=1.2;shaded=false;
         for(let j=0;j<6;j+=2){
           draw(j,j+2,j+1);draw(j+1,j+2,j+3);
         }
         continue;
       }
       if(shaded){
         for(let col=0;col<=6;col+=stride)for(let j=col;j<=col+1;j++){
           const k=m+j*20;
           let l=lit;
           if(normals){
             const p=k/20*8;
             const vx=mix(normals[p+4],normals[p],open);
             const vy=mix(normals[p+5],normals[p+1],open);
             const vz=mix(normals[p+6],normals[p+2],open);
             const len=vx*vx+vy*vy+vz*vz;
             if(len>1){
               const inv=1/sqrt(len),face=(vx*dir[0]+vy*dir[1]+vz*dir[2])*inv;
               const diffuse=(vx*key[0]+vy*key[1]+vz*key[2])*inv;
               // Smooth the sign change at grazing angles on either side.
               const front=face/sqrt(face*face+.012);
               l=.82+.37*front*diffuse+.42*(1-abs(face))**2;
             }
           }
           const gain=l*light*(1+V[k+19]*.42);
           vr[j]=gain*V[k+16];vg[j]=gain*V[k+17];vb[j]=gain*V[k+18];
         }
         // Integrate tiny lettering into a constant tone during motion.
         // The camera closeup and all settled frames retain full type.
         base=film;
         if(distant&&conserve){base+=contrast*(petal?52:27);contrast=0}
         for(let j=0;j<6;j+=stride){
           draw(j,j+stride,j+1);draw(j+1,j+stride,j+stride+1);
         }
         continue;
       }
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
         if(mark){
           const fade=.68*(1-soft);
           R=mix(R,.55,fade);G=mix(G,.15,fade);B=mix(B,.23,fade);
         }
         base=film*(1+.42*edge);
         draw(j,j+stride,j+1);draw(j+1,j+stride,j+stride+1);
       }
     }
   }
   if(!moving&&reveal===0&&soft>.65&&stamp>4.4)smoothEdges();
   ctx.putImageData(buffer,0,0);
   if(moving&&t>.4&&performance.now()-start>48)conserve=true;
 };
}

