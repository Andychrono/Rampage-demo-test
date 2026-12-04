/* Runtime colour calibration. Source sheets, alpha and complete-pose geometry stay intact.
   No fades: drawing two bow/leg poses together would create ghost limbs. */
(()=>{'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const srgb=v=>Math.round(255*clamp(v<=.0031308?12.92*v:1.055*Math.max(0,v)**(1/2.4)-.055));
const channels=Array.from({length:256},(_,i)=>linear(i/255));
function lab(r,g,b){r=channels[r];g=channels[g];b=channels[b];
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
function rgb([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 return [srgb(4.0767416621*l-3.3077115913*m+.2309699292*s),srgb(-1.2684380046*l+2.6097574011*m-.3413193965*s),srgb(-.0041960863*l-.7034186147*m+1.707614701*s)];}
function material(r,g,b){
 if(g>r*.91&&g>b*1.16)return 'green';
 if(r>g*1.02&&g>b*1.18&&(g-b)>(r-g)*.64)return 'gold';
 if(r>g*1.14&&g>b*1.08)return 'brown';
 return 'silver';
}
const names=['green','gold','brown','silver'];
function pixels(im){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return{canvas:c,ctx:g,data:g.getImageData(0,0,c.width,c.height)};}
function stats(data,w,h,frame,rows=2){const bins=Object.fromEntries(names.map(n=>[n,[[],[],[]]])),cw=w/4,ch=h/rows,x0=frame%4*cw,y0=Math.floor(frame/4)*ch;
 for(let y=Math.ceil(y0);y<y0+ch;y+=2)for(let x=Math.ceil(x0);x<x0+cw;x+=2){const p=(y*w+x)*4;if(data[p+3]<240)continue;const r=data[p],g=data[p+1],b=data[p+2],v=lab(r,g,b);if(v[0]<.16)continue;const bin=bins[material(r,g,b)];for(let k=0;k<3;k++)bin[k].push(v[k]);}
 return Object.fromEntries(names.map(n=>[n,bins[n].map(v=>{v.sort((a,b)=>a-b);return [.1,.5,.9].map(q=>v[Math.floor(q*(v.length-1))]??0);})]));}
function transform(v,source,target){const out=v.slice();
 // Limited contrast change preserves engraved highlights and dark outlines.
 const side=v[0]<source[0][1]?0:2,spread=clamp((target[0][side]-target[0][1])/(source[0][side]-source[0][1]||1),.85,1.15);
 out[0]=source[0][1]+clamp(target[0][1]-source[0][1],-.035,.035)+(v[0]-source[0][1])*spread;
 for(let k=1;k<3;k++)out[k]=v[k]+clamp(target[k][1]-source[k][1],-.025,.025);
 // Leave the darkest outline untouched, with a continuous ramp into the paint.
 const weight=clamp((v[0]-.10)/.10);return out.map((x,k)=>v[k]+weight*(x-v[k]));}
function build(images,metadata={}){const corrected={},report={method:'Per-material OKLab colour calibration in renderer; complete poses, original alpha, no crossfade or geometry changes',frames:[]},reference={};
 for(const key of ['walk','run']){const p=pixels(images[key]);reference[key]=Array.from({length:8},(_,i)=>stats(p.data.data,p.canvas.width,p.canvas.height,i));}
 for(const [key,im]of Object.entries(images)){if(key==='walk'||key==='run')continue;
  const p=pixels(im),d=p.data.data,w=p.canvas.width,h=p.canvas.height,cw=w/4,rows=metadata[key]?.rows||2,ch=h/rows,base=key.startsWith('run')?'run':'walk';
  for(let i=0;i<rows*4;i++){const source=stats(d,w,h,i,rows),target=reference[base][key==='attack'||key==='idle'?0:i%8],cache=new Map();
   const x0=i%4*cw,y0=Math.floor(i/4)*ch;
   for(let y=Math.ceil(y0);y<y0+ch;y++)for(let x=Math.ceil(x0);x<x0+cw;x++){const at=(y*w+x)*4;if(!d[at+3])continue;const r=d[at],g=d[at+1],b=d[at+2],id=r*65536+g*256+b;let c=cache.get(id);if(!c){const n=material(r,g,b);c=rgb(transform(lab(r,g,b),source[n],target[n]));cache.set(id,c);}d[at]=c[0];d[at+1]=c[1];d[at+2]=c[2];}
   const after=stats(d,w,h,i,rows);report.frames.push({sheet:key,frame:i,base,source,target,after});
  }p.ctx.putImageData(p.data,0,0);corrected[key]=p.canvas;
 }return{corrected,report};}
window.DruidCPalette={build};
})();
