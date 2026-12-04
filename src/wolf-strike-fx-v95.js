/* Six original overhead claw frames. All cache work happens once, never during drawing. */
(function(root){'use strict';const fx=root.WolfStrikeFX={version:95,ready:false,frames:[],bytes:0,width:76};
fx.readyPromise=(async()=>{const im=new Image();im.src='art/effects/wolf-bite-v95/claws.png';await im.decode();const cw=im.width/3,ch=im.height/2,sourceWidth=400,k=fx.width/sourceWidth;
for(let i=0;i<6;i++){const image=document.createElement('canvas');image.width=Math.ceil(cw*k);image.height=Math.ceil(ch*k);const g=image.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.drawImage(im,i%3*cw,Math.floor(i/3)*ch,cw,ch,0,0,image.width,image.height);const data=g.getImageData(0,0,image.width,image.height);
// Suppress the generated translucent backdrop; preserve solid cuts and faint particle cores.
for(let j=3;j<data.data.length;j+=4)data.data[j]=data.data[j]<100?0:data.data[j];g.putImageData(data,0,0);
const shadow=document.createElement('canvas');shadow.width=image.width;shadow.height=image.height;const sg=shadow.getContext('2d');sg.drawImage(image,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#08150e';sg.fillRect(0,0,shadow.width,shadow.height);fx.frames.push({image,shadow});fx.bytes+=image.width*image.height*8;}
fx.ready=true;return fx;})();
fx.frameAt=function(age){return age<.035?0:age<.10?1:age<.14?2:age<.20?3:age<.26?4:5;};
fx.draw=function(g,a){if(!this.ready||!a||a.age>=a.duration)return;const p=this.frames[this.frameAt(a.age)],fade=Math.min(1,a.age/.018,(a.duration-a.age)/.055);g.save();g.translate(a.x,a.y);g.rotate(a.angle||0);g.imageSmoothingEnabled=true;g.globalAlpha*=Math.max(0,fade);g.save();g.globalAlpha*=.18;g.drawImage(p.shadow,-p.image.width/2+2,-p.image.height/2+3);g.restore();g.drawImage(p.image,-p.image.width/2,-p.image.height/2);g.restore();};
})(window);
