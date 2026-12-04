/* Braided garden: three public entrances, plazas, a protected vault and an inside-only exit. */
(function(root){'use strict';
class ForestMaze{
 constructor(seed=2601137){
  Object.assign(this,{left:5200,top:650,n:9,cell:200,thickness:46,seed});this.size=this.n*this.cell;
  this.cells=Array.from({length:this.n*this.n},()=>({walls:[true,true,true,true],visited:false}));
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]],random=()=>{this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;};
  const connect=(i,d)=>{const x=i%this.n+dirs[d][0],y=Math.floor(i/this.n)+dirs[d][1];if(x<0||y<0||x>=this.n||y>=this.n)return;this.cells[i].walls[d]=false;this.cells[y*this.n+x].walls[(d+2)%4]=false;};
  const stack=[0];this.cells[0].visited=true;while(stack.length){const i=stack.at(-1),available=[];for(let d=0;d<4;d++){const x=i%this.n+dirs[d][0],y=Math.floor(i/this.n)+dirs[d][1];if(x>=0&&y>=0&&x<this.n&&y<this.n&&!this.cells[y*this.n+x].visited)available.push([d,y*this.n+x]);}if(!available.length){stack.pop();continue;}const [d,j]=available[Math.floor(random()*available.length)];connect(i,d);this.cells[j].visited=true;stack.push(j);}
  this.plazas=[];for(const [x,y,name]of [[2,2,'Fonte seca'],[5,4,'Marco antigo'],[2,6,'Pátio das raízes']]){const i=y*this.n+x;connect(i,1);connect(i,2);connect(i+1,2);connect(i+this.n,1);this.plazas.push({x:this.left+(x+1)*this.cell,y:this.top+(y+1)*this.cell,name,r:145});}
  let added=0;for(let tries=0;tries<400&&added<10;tries++){const i=Math.floor(random()*this.cells.length),d=random()<.5?1:2,x=i%this.n,y=Math.floor(i/this.n);if((d===1&&x===this.n-1)||(d===2&&y===this.n-1)||!this.cells[i].walls[d])continue;connect(i,d);added++;}
  const entries=[{index:1*this.n,side:3,name:'Trilha do bosque'},{index:7*this.n,side:3,name:'Passagem das raízes'},{index:8*this.n+4,side:2,name:'Entrada do jardim'}];
  this.start=entries[2].index;for(const e of entries)this.cells[e.index].walls[e.side]=false;
  this.entrances=entries.map(e=>{const c=this.center(e.index),d=dirs[e.side];return{...e,x:c.x+d[0]*(this.cell/2+125),y:c.y+d[1]*(this.cell/2+125),r:145};});this.entrance=this.entrances[2];
  const search=start=>{const queue=[start],prev=new Map([[start,null]]),dist=new Map([[start,0]]);for(let q=0;q<queue.length;q++){const i=queue[q];for(let d=0;d<4;d++){if(this.cells[i].walls[d])continue;const x=i%this.n+dirs[d][0],y=Math.floor(i/this.n)+dirs[d][1];if(x<0||y<0||x>=this.n||y>=this.n)continue;const j=y*this.n+x;if(!prev.has(j)){prev.set(j,i);dist.set(j,dist.get(i)+1);queue.push(j);}}}return{prev,dist};};
  const searches=entries.map(e=>search(e.index));this.end=Array.from({length:this.n},(_,y)=>y*this.n+this.n-1).sort((a,b)=>Math.min(...searches.map(s=>s.dist.get(b)))-Math.min(...searches.map(s=>s.dist.get(a))))[0];
  this.cells[this.end].walls[1]=false;this.exit=this.center(this.end);this.room={left:this.left+this.size,top:this.exit.y-230,width:460,height:460};this.goal={x:this.room.left+this.room.width-115,y:this.room.top+115};this.walls=[];
  for(let i=0;i<this.cells.length;i++){const x=i%this.n,y=Math.floor(i/this.n),c=this.cells[i];if(c.walls[0])this.wall(this.left+x*this.cell+this.cell/2,this.top+y*this.cell,true);if(c.walls[3])this.wall(this.left+x*this.cell,this.top+y*this.cell+this.cell/2,false);if(y===this.n-1&&c.walls[2])this.wall(this.left+x*this.cell+this.cell/2,this.top+(y+1)*this.cell,true);if(x===this.n-1&&c.walls[1])this.wall(this.left+(x+1)*this.cell,this.top+y*this.cell+this.cell/2,false);}
  const r=this.room,edge=(x,y,length,horizontal)=>{const count=Math.ceil(length/this.cell);for(let i=0;i<count;i++){const d=(i+.5)*length/count-length/2;this.wall(x+(horizontal?d:0),y+(horizontal?0:d),horizontal,length/count);}};
  edge(r.left+r.width/2,r.top,r.width,true);edge(r.left+r.width/2,r.top+r.height,r.width,true);const half=(r.height-this.cell)/2;
  for(const x of [r.left,r.left+r.width]){edge(x,r.top+half/2,half,false);edge(x,r.top+r.height-half/2,half,false);}
  this.gate=this.wall(r.left+r.width,this.exit.y,false,this.cell);this.gate.gate=true;this.shortcut={x:r.left+r.width+180,y:this.exit.y};
  this.routes=searches.map((s,i)=>{const route=[];for(let at=this.end;at!==null;at=s.prev.get(at))route.push(this.center(at));return[this.entrances[i],...route.reverse(),{x:r.left+100,y:this.exit.y},{x:r.left+230,y:this.exit.y},{x:r.left+230,y:this.goal.y},this.goal];});this.route=this.routes[2];this.solutionLength=Math.min(...searches.map(s=>s.dist.get(this.end)));
  let links=0;for(let i=0;i<this.cells.length;i++){if(i%this.n<this.n-1&&!this.cells[i].walls[1])links++;if(i<this.cells.length-this.n&&!this.cells[i].walls[2])links++;}this.cycleCount=links-this.cells.length+1;
 }
 center(i){return{x:this.left+(i%this.n+.5)*this.cell,y:this.top+(Math.floor(i/this.n)+.5)*this.cell};}
 wall(x,y,horizontal,length=this.cell){const wall={kind:'hedge',x,y,w:horizontal?length+this.thickness:this.thickness,h:horizontal?this.thickness:length+this.thickness,solid:true,radius:0};this.walls.push(wall);return wall;}
 contains(x,y,pad=0){return(x>=this.left-pad&&x<=this.left+this.size+pad&&y>=this.top-pad&&y<=this.top+this.size+pad)||(x>=this.room.left-pad&&x<=this.room.left+this.room.width+pad&&y>=this.room.top-pad&&y<=this.room.top+this.room.height+pad);}
}
root.ForestMaze=ForestMaze;
})(window);
