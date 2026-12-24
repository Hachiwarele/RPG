import {maps,terrain,entityVisible,worldLocations} from './maps.js';
import {rect,polygon} from './terrain-art.js';

export const cellIndex=(map,x,y)=>y*map.grid[0].length+x;
const inBounds=(map,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&y<map.grid.length&&x<map.grid[0].length;
const opaque=(state,map,x,y)=>{
  const tile=terrain(state,map,x,y);
  return '#TRh^k'.includes(tile)||tile==='?'&&!state.flags[`${map.id}:${x}:${y}`];
};
export function revealMap(state){
  const map=maps[state.map], radius=map.mode==='field'?3:2;
  if(!inBounds(map,state.x,state.y))return false;
  state.explored??={};
  const history=state.explored[map.id]??[];
  const seen=new Set(history);
  const reachable=new Set();
  const queue=[[state.x,state.y,0]];
  for(const [x,y,depth] of queue){
    if(!inBounds(map,x,y))continue;
    const id=cellIndex(map,x,y);
    if(reachable.has(id))continue;
    reachable.add(id);
    seen.add(id);
    if(depth>=radius||depth>0&&opaque(state,map,x,y))continue;
    for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]])queue.push([x+dx,y+dy,depth+1]);
  }
  if(seen.size===history.length)return false;
  state.explored[map.id]=[...seen];
  return true;
}
export function discoveredEntities(state,map=maps[state.map]){
  const seen=new Set(state.explored?.[map.id]);
  return map.entities.filter(e=>e.kind!=='decor'&&!(e.kind==='entrance'&&e.tier>state.chapter)&&
    entityVisible(state,e)&&seen.has(cellIndex(map,e.x,e.y)));
}
function directionTarget(state,map,objective){
  if(objective?.map===map.id)return inBounds(map,objective.x,objective.y)?[objective.x,objective.y]:null;
  if(map.mode==='town'&&maps[objective?.map]?.mode==='interior'){
    const door=map.entities.find(e=>e.kind==='door'&&e.to===objective.map);
    if(door)return [door.x,door.y];
  }
  if(map.mode==='dungeon'&&maps[objective?.map]?.tier===map.tier){
    const stair=map.entities.find(e=>e.stair);
    if(stair&&objective.map.endsWith('-1'))return [stair.x,stair.y];
  }
  if(map.id==='world'){
    const target=objective?.map;
    if(target&&target!=='world'){
      const place=maps[target];
      const location=worldLocations[place?.tier]?.[place.mode==='dungeon'?1:0];
      if(location)return location;
    }
    const [town,site]=worldLocations[state.chapter]??[];
    if(state.chapter===8&&!state.flags['grave-coast'])return [49,20];
    return town&&!state.visited[`t${state.chapter}`]?town:site;
  }
  if(map.mode==='dungeon'&&!objective&&map.tier===state.chapter){
    const path=map.entities.find(e=>(e.stair||e.kind==='boss')&&entityVisible(state,e));
    if(path)return [path.x,path.y];
  }
  const exit=map.entities.find(e=>e.kind==='exit'&&!e.stair);
  return exit?[exit.x,exit.y]:null;
}
export function mapDirection(state,objective){
  const target=directionTarget(state,maps[state.map],objective);
  if(!target)return null;
  const dx=target[0]-state.x,dy=target[1]-state.y;
  return dx||dy?Math.round(Math.atan2(dy,dx)*180/Math.PI+90):null;
}

const palette={'#':'#43515b',T:'#3f6957','^':'#67606c','~':'#356579',q:'#4f7d87',p:'#a38a65',
  s:'#9d7c58',i:'#8da8b0',g:'#53745a','R':'#885c56',h:'#725954',k:'#675051',v:'#9b5a4a',r:'#6c6069'};
const symbol={entrance:'◆',exit:'▲',door:'■',shop:'■',npc:'●',quest:'◇',recruit:'●',chest:'■',puzzle:'◇',lever:'◇',lore:'●',spring:'●',commission:'◇',lead:'◇'};
export const markerKey=e=>e.kind==='chest'?'chest':e.kind==='door'||e.kind==='shop'?'store':['exit','entrance'].includes(e.kind)?'entry':
  ['quest','commission','lead'].includes(e.kind)?'task':['puzzle','lever'].includes(e.kind)?'switch':'person';
const serviceColors={sword:'#f4c07e',shield:'#9ec7d6',bottle:'#94d4af',bed:'#d6aea9',anvil:'#c1b3d3'};
const markerColor={chest:'#e4a476',store:'#f4d090',entry:'#c8ded5',task:'#eac387',switch:'#a9bce4',person:'#9de0c0'};
export function paintMiniMap(canvas,state,{large=false,target}={}){
  const map=maps[state.map],w=map.grid[0].length,h=map.grid.length;
  const cols=large?w:Math.min(w,19),rows=large?h:Math.min(h,15);
  const startX=large?0:Math.max(0,Math.min(w-cols,state.x-Math.floor(cols/2)));
  const startY=large?0:Math.max(0,Math.min(h-rows,state.y-Math.floor(rows/2)));
  const scale=large?Math.max(4,Math.min(12,Math.floor(290/cols))):4;
  canvas.width=cols*scale;canvas.height=rows*scale;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  rect(c,'#17212b',0,0,canvas.width,canvas.height);
  const seen=new Set(state.explored?.[map.id]);
  const coordinates=(x,y)=>[(x-startX)*scale,(y-startY)*scale];
  for(let y=startY;y<startY+rows;y++)for(let x=startX;x<startX+cols;x++){
    if(!seen.has(cellIndex(map,x,y)))continue;
    const t=terrain(state,map,x,y);
    const tile=t==='?'?state.flags[`${map.id}:${x}:${y}`]?'.':'#':t;
    rect(c,palette[tile]??(map.mode==='dungeon'?'#8b8072':'#9f8d71'),...coordinates(x,y),scale,scale);
  }
  for(const e of discoveredEntities(state,map)){
    if(!symbol[e.kind])continue;
    const [x,y]=coordinates(e.x,e.y), inset=scale>5?2:1;
    const color=e.kind==='chest'&&state.flags[e.id]?'#958b7b':serviceColors[e.sign]??markerColor[markerKey(e)];
    if(e.kind==='exit'||e.kind==='entrance'){
      polygon(c,color,[[x+inset,y+scale-inset],[x+scale/2,y+inset],[x+scale-inset,y+scale-inset]]);
    }else if(scale>=8&&e.sign){
      const a=x+scale/2,b=y+scale/2;
      if(e.sign==='sword'){
        c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(a-2,b+2);c.lineTo(a+3,b-3);c.stroke();
        rect(c,color,a-3,b+1,4,1);
      }else if(e.sign==='shield'){
        polygon(c,color,[[a-3,b-3],[a+3,b-3],[a+3,b+1],[a,b+4],[a-3,b+1]]);
      }else if(e.sign==='bottle'){
        rect(c,color,a-1,b-3,2,2);rect(c,color,a-2,b-1,4,4);
      }else if(e.sign==='bed'){
        rect(c,color,a-3,b-2,2,5);rect(c,color,a-2,b,6,3);
      }else{
        rect(c,color,a-3,b-2,6,2);rect(c,color,a-1,b,2,2);rect(c,color,a-2,b+2,4,1);
      }
    }else rect(c,color,x+inset,y+inset,scale-inset*2,scale-inset*2);
  }
  if(target?.map===map.id&&seen.has(cellIndex(map,target.x,target.y))){
    const [x,y]=coordinates(target.x,target.y);
    c.strokeStyle='#fce398';c.strokeRect(x+.5,y+.5,scale-1,scale-1);
  }
  const [x,y]=coordinates(state.x,state.y),[dx,dy]=state.face;
  const mx=x+scale/2,my=y+scale/2,r=Math.max(2.5,scale*.64);
  const points=[[mx+dx*r,my+dy*r],[mx-dx*r*.85+dy*r*.67,my-dy*r*.85-dx*r*.67],[mx-dx*r*.85-dy*r*.67,my-dy*r*.85+dx*r*.67]];
  polygon(c,'#fff2cf',points);
  c.strokeStyle='#533643';c.lineWidth=1;c.closePath();c.stroke();
}
