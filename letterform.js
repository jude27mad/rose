'use strict';
// One target per phrase, with the same [x, y, z, height, cos, sin] layout
// as heartTargets. Shape the entire line before sampling so joining forms,
// ligatures, combining marks and mixed scripts survive the transformation.
function nameTargets(name, count, aspect) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const text = String(name || '').trim().normalize('NFC') || '♥';
  const roman = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(text);
  const font = size => (roman ? 'italic ' : '') + 'bold ' + size + 'px Georgia,"Times New Roman",serif';
  ctx.font = font(128);
  let lines = [text];
  const maxY = Math.min(.6,.46/aspect);
  const width = s => ctx.measureText(s).width;
  const full = width(text);
  // Prefer a balanced two-line setting for longer full names on a phone.
  if (full > 128 * Math.max(5.4, 2.35 / maxY)) {
    let best = full * .71;
    const words = text.split(/\s+/);
    for (let j=1; j<words.length; ++j) {
      const pair = [words.slice(0,j).join(' '), words.slice(j).join(' ')];
      const longest = Math.max(width(pair[0]),width(pair[1]));
      if (longest < best) { lines=pair; best=longest; }
    }
  }
  const rows = lines.map(line => {
    const m = ctx.measureText(line);
    return {line, left:m.actualBoundingBoxLeft, top:m.actualBoundingBoxAscent,
      w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,
      h:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent};
  });
  const inkW = Math.max(...rows.map(r => r.w),1);
  const inkH = Math.max(1, rows.reduce((h,r) => h+r.h,0) + (rows.length-1)*24);
  const zoom = Math.min(900/inkW,580/inkH,6);
  const w = canvas.width = Math.ceil(inkW*zoom)+48;
  const h = canvas.height = Math.ceil(inkH*zoom)+48;
  ctx.font = font(128);
  ctx.scale(zoom,zoom);
  let top = 24/zoom;
  for (const r of rows) {
    ctx.fillText(r.line,(w/zoom-r.w)*.5+r.left,top+r.top);
    top += r.h + 24;
  }
  const pixels = ctx.getImageData(0,0,w,h).data;
  const ink = new Uint32Array(w*h);
  let n=0;
  for (let p=0; p<ink.length; ++p) if (pixels[p*4+3]>84) ink[n++]=p;
  if (!n) {
    if (text !== '♥') return nameTargets('♥',count,aspect);
    ink[n++] = Math.floor(h/2)*w + Math.floor(w/2);
  }
  const unit = Math.min(1.56/(w-48), 1.72*maxY/(h-48));
  // Scale the print with the ink area to hold luminance through short
  // monograms and long, fine names under additive blending.
  const size = Math.sqrt(2.20*n/count)*unit;
  const stride = Math.max(2,Math.round(zoom*2.4))*4;
  const points = new Float32Array(count*6);
  let seed=71961;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Stratified sampling covers small marks like the dot of an i. Shuffle
  // their order so adjacent words on a petal land in different letters.
  const order = new Uint32Array(count);
  for (let i=0;i<count;i++) {
    const j=Math.floor(random()*(i+1));
    order[i]=order[j]; order[j]=i;
  }
  for (let i=0;i<count;i++) {
    const j=order[i]*6;
    const p=ink[Math.floor((i+random())*n/count)], a=p*4+3;
    const x=(p%w+random()-w*.5)*unit;
    const y=(h*.5-Math.floor(p/w)-random())*unit;
    // A tangent to the ink boundary keeps tiny serifs sharp.
    const nx=pixels[a+stride]-pixels[a-stride];
    const ny=pixels[a+w*stride]-pixels[a-w*stride];
    const angle=(nx||ny ? Math.atan2(nx*(ny<0?-1:1),Math.abs(ny)) : .18)
      + (random()-.5)*.42;
    const haze=random()<.056;
    const halo=haze ? .013+random()*.095 : 0;
    const z=(random()-.5)*.026+(haze ? -.038 : .021)+.018*Math.sin(5*x+3*y);
    points[j]   = Math.max(-.85,Math.min(.85,x+(random()-.5)*halo));
    points[j+1] = Math.max(-maxY,Math.min(maxY,y+(random()-.5)*halo));
    points[j+2] = z;
    points[j+3] = size*(.71+.58*random())*(haze?1.4:1);
    points[j+4] = Math.cos(angle);
    points[j+5] = Math.sin(angle);
  }
  return points;
}
