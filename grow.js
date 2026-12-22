'use strict';
const {PI,sin,cos,sqrt,pow,min,max,abs,exp}=Math;
const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a*(1-k)+b*k, smooth=x=>sat(x)**2*(3-2*sat(x));
importScripts('./bloom.js?v=15','./heart.js?v=16');
onmessage=({data})=>{
 const result=createRose(data.atlas,data.name,data.language);
 postMessage(result,[result.verts.buffer,result.normals.buffer,result.idx.buffer,result.heart.buffer]);
};
