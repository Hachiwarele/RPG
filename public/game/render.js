import {enemyPosition,drawBattleCue,dissolve} from './battle-art.js';
import {heroes} from './story.js';
import {dungeons,gateOpen,stoneAt,puzzleState} from './dungeon.js';
import {formation,movementProgress,characterPosition} from './formation.js';
import {TILE,rect,polygon,colorFor,biomeAt,paintTile,ambientTile,building,fixture} from './terrain-art.js';
import {maps,cell,terrain,entityVisible,worldLocations,W,H} from './maps.js';
import {sprites} from './sprite-data.js';

const COLS=16,ROWS=12;
const images=new Map();
function image(key,path){
  if(!images.has(key)){
    const art=new Image();
    art.src=new URL(path,import.meta.url).href;
    images.set(key,art);
  }
  const art=images.get(key);
  return art.complete&&art.naturalWidth?art:null;
}
const frameCount=key=>sprites[key]?.[2]??1;
export function paintSprite(c,key,frame,x,y,maxW,maxH=maxW,flip=false){
  const data=sprites[key];
  if(!data)return;
  const img=image(key,`../assets/sprites/${key}.png`);
  if(!img)return;
  const [w,h]=data;
  const f=Math.min(maxW/w,maxH/h);
  const sw=Math.max(1,Math.round(w*f)),sh=Math.max(1,Math.round(h*f));
  c.save();
  c.imageSmoothingEnabled=false;
  if(flip){c.translate(x+sw/2,0);c.scale(-1,1);x=-sw/2;}
  c.drawImage(img,(frame%data[2])*w,0,w,h,Math.round(x-sw/2),Math.round(y-sh),sw,sh);
  c.restore();
}
export function previewSprite(canvas,key){
  const img=image(key,`../assets/sprites/${key}.png`);
  const draw=()=>paintSprite(canvas.getContext('2d'),key,0,25,48,44,44);
  if(img)draw();
  else images.get(key)?.addEventListener('load',draw,{once:true});
}
const landArt=(c,biome)=>image('land-'+biome,`../assets/${biome}.png`);
const shopSigns={
  sword:['.....##','....#.#','...#.#.','..#.#..','.#.#...','..#....','##.#...'],
  shield:['#######','#.....#','#.....#','#..#..#','.#...#.','..#.#..','...#...'],
  bottle:['..###..','...#...','..###..','.#...#.','.#.#.#.','.#...#.','..###..'],
  bed:['.......','#......','###....','#.#####','#######','#.....#','#.....#'],
  anvil:['.......','#######','.#####.','..###..','...#...','..###..','.#####.'],
};
function drawShopSign(c,sign,x,y){
  rect(c,'#433b42',x+3,y+3,18,20);
  rect(c,'#c5a179',x+5,y+5,14,16);
  for(const [row,pixels] of shopSigns[sign].entries()){
    for(const [col,pixel] of Array.from(pixels).entries()){
      if(pixel==='#')rect(c,'#342a30',x+5+2*col,y+6+2*row,2,2);
    }
  }
}
function place(c,e,state,x,y,frame,region){
  const [,light,dark,,,roof,shade,wall]=colorFor(biomeAt(region,e.x,e.y));
  if(e.town){
    rect(c,dark,x-5,y+13,34,10);
    for(const [dx,dy] of [[-3,3],[17,4]]){
      rect(c,wall,x+dx,y+dy+10,10,9);
      polygon(c,roof,[[x+dx-1,y+dy+11],[x+dx+5,y+dy+3],[x+dx+11,y+dy+11]]);
    }
    paintSprite(c,e.art,frame,x+12,y+21,27,27);
  }else if([2,6,7,9].includes(e.tier)){
    rect(c,shade,x+2,y+1,20,23);rect(c,light,x+3,y+5,18,4);
    rect(c,wall,x+6,y+7,12,16);rect(c,'#282736',x+9,y+13,6,10);
    for(const dx of [4,16])rect(c,roof,x+dx,y+1,4,5);
  }else{
    polygon(c,dark,[[x-2,y+22],[x+3,y+10],[x+8,y+4],[x+18,y+5],[x+25,y+21]]);
    rect(c,light,x+6,y+7,11,4);rect(c,shade,x+5,y+12,14,8);rect(c,'#23242c',x+8,y+11,8,12);
  }
  if(!e.town&&e.tier===state.chapter)rect(c,frame%2?'#f4d69b':'#d7a76c',x+11,y+2,2,3);
}
function object(c,e,state,x,y,frame,region){
  if(e.kind==='entrance'){place(c,e,state,x,y,frame,region);return;}
  if(e.art){
    if(e.kind==='shop')fixture(c,'counter',x,y+2,frame,region.biome);
    paintSprite(c,e.art,frame,x+12,y+(e.kind==='shop'?16:23),22,27);
    return;
  }
  switch(e.kind){
    case 'decor':
      fixture(c,e.prop,x,y,frame,region.biome);
      break;
    case 'puzzle':
      rect(c,'#302d33',x+4,y+10,16,12);
      rect(c,gateOpen(state,region)?'#8eb4a1':'#c8a578',x+6,y+11,12,6);
      rect(c,'#524858',x+11,y+4,3,12);
      rect(c,frame%2?'#ecbc79':'#d4a166',x+10,y+4,5,4);
      break;
    case 'commission':
      rect(c,'#53403b',x+4,y+5,16,12);
      rect(c,'#bd926a',x+5,y+6,14,9);
      rect(c,'#efce9d',x+8,y+7,8,6);
      rect(c,'#7c5d52',x+7,y+16,2,6);
      rect(c,'#7c5d52',x+15,y+16,2,6);
      break;
    case 'lead':
      rect(c,'#96785f',x+6,y+14,12,6);
      rect(c,'#e8cd9e',x+7,y+11,10,6);
      rect(c,'#f4dda4',x+11,y+8,2,4);
      break;
    case 'chest':
      rect(c,'#2a2629',x+4,y+8,16,13);rect(c,'#aa704e',x+5,y+9,14,10);
      rect(c,state.flags[e.id]?'#463936':'#d6a061',x+6,y+9,12,state.flags[e.id]?5:3);
      rect(c,'#e7c986',x+11,y+13,3,3);
      break;
    case 'gate':
      if(gateOpen(state,region,e.id)){rect(c,'#332f35',x+2,y+4,3,18);rect(c,'#332f35',x+19,y+4,3,18);break;}
      rect(c,'#211f26',x+2,y+3,20,21);for(let i=4;i<22;i+=5)rect(c,'#aa8970',x+i,y+5,2,17);
      break;
    case 'lore':
    case 'lever':
    case 'spring':
      rect(c,'#302d33',x+5,y+9,14,13);rect(c,e.kind==='spring'?'#73aeb5':'#a28c73',x+7,y+11,10,7);
      rect(c,e.kind==='spring'?'#9fd3ca':'#e2b977',x+10,y+8,3,8);
      break;
    case 'door':
      drawShopSign(c,e.sign,x,y);
      break;
    case 'exit':
      if(region.mode==='dungeon'||region.mode==='interior'){
        rect(c,'#24262f',x+4,y+7,16,14);
        for(let i=0;i<3;i++)rect(c,'#a08d7a',x+6,y+9+i*4,12,2);
      }
      break;
  }
}
let background=null;
function scenery(map,state,left,top){
  const signature=[map.id,left,top,gateOpen(state,map),puzzleState(state,map).position,state.records.secrets??0].join(':');
  if(background?.key===signature)return background;
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=288;
  const c=canvas.getContext('2d');
  const cells=[];
  const read=(x,y)=>terrain(state,map,x,y)==='?'&&state.flags[`${map.id}:${x}:${y}`]?'.':terrain(state,map,x,y);
  for(let iy=0;iy<ROWS;iy++)for(let ix=0;ix<COLS;ix++){
    const gx=left+ix,gy=top+iy,x=ix*TILE,y=iy*TILE,code=read(gx,gy);
    paintTile(c,map,code,x,y,gx,gy,read);
    cells.push({gx,gy,x,y,code});
  }
  map.buildings?.forEach(([x,y],i)=>building(c,(x-left-1)*TILE,(y-top-2)*TILE,map.tier,i,map.biome));
  background={key:signature,canvas,cells};
  return background;
}
function stagePuzzle(c,map,state,gx,gy,x,y,frame){
  const p=dungeons[map.id];
  if(!p)return;
  const on=point=>point?.[0]===gx&&point?.[1]===gy;
  if(on(p.plate)){
    rect(c,'#343b44',x+5,y+6,14,13);
    rect(c,gateOpen(state,map)?'#cab47b':'#8b8675',x+7,y+8,10,9);
  }
  if(p.ice?.some(on)){
    rect(c,'#54839a',x+1,y+1,22,22);
    rect(c,'#9bc6d0',x+3,y+5,17,2);
    rect(c,'#aad9dd',x+5+frame%4,y+11,9,1);
    rect(c,'#75aaba',x+4,y+18,12,1);
  }
  const portal=p.pads?.find(pad=>on(pad.from));
  if(portal){
    const color=portal.color?'#7bb9d2':'#eadbc0';
    rect(c,'#423c52',x+3,y+7,18,13);
    rect(c,color,x+6,y+6,12,1);
    rect(c,color,x+6,y+18,12,1);
    rect(c,color,x+4,y+8,1,9);
    rect(c,color,x+19,y+8,1,9);
    rect(c,color,x+8+frame%5,y+12,2,2);
  }
  if(stoneAt(state,map,gx,gy)){
    polygon(c,'#363941',[[x+3,y+17],[x+4,y+8],[x+9,y+5],[x+17,y+6],[x+21,y+11],[x+20,y+19],[x+8,y+22]]);
    rect(c,'#a39584',x+7,y+8,11,5);
    rect(c,'#787064',x+6,y+13,13,5);
    rect(c,'#b8a992',x+8,y+7,7,1);
  }
}
export function renderField(c,state,frame,now=performance.now()){
  const map=maps[state.map];
  const left=Math.max(-2,Math.min(state.x-7,map.grid[0].length-COLS+2));
  const centered=Math.floor((map.grid[0].length-COLS)/2);
  const viewLeft=map.mode==='interior'?centered:left;
  const top=Math.max(-2,Math.min(state.y-5,map.grid.length-ROWS+4));
  const {canvas,cells}=scenery(map,state,viewLeft,top);
  c.drawImage(canvas,0,0);
  for(const {gx,gy,x,y,code} of cells){
    ambientTile(c,map,code,x,y,gx,gy,frame);
    stagePuzzle(c,map,state,gx,gy,x,y,frame);
  }
  const points=[];
  for(const e of map.entities){
    if(entityVisible(state,e)&&e.x>=viewLeft&&e.x<viewLeft+COLS&&e.y>=top&&e.y<top+ROWS){
      points.push({y:e.y,draw:()=>object(c,e,state,(e.x-viewLeft)*TILE,(e.y-top)*TILE,frame,map)});
    }
  }
  const sailing=map.id==='world'&&cell(map,state.x,state.y)==='~';
  const progress=movementProgress(state,now);
  for(const [i,actor] of formation(state).entries()){
    if(i&&(sailing||cell(map,actor.x,actor.y)==='~'))continue;
    points.push({y:actor.y+.2,draw:()=>{
      const [ax,ay]=characterPosition(state,actor,progress);
      const offset=actor.stacked??0;
      const x=Math.round((ax-viewLeft)*TILE+12)+(offset%2?5:-4)*Number(offset>0),y=Math.round((ay-top)*TILE+23)-offset*4;
      const stepping=progress<1;
      const bounce=stepping?Math.floor(Math.sin(progress*Math.PI)*3):0;
      c.globalAlpha=.42;rect(c,'#181f26',x-8,y-1,17,3);c.globalAlpha=1;
      const art=sailing?'ship':i===0?state.art:heroes[actor.member.id].art;
      paintSprite(c,art,stepping?frame+i*2:frame,x+(actor.face[0]===0&&stepping?(frame%2?1:-1):0),y-bounce,sailing?35:24,29,actor.face[0]<0);
      if(sailing){
        state.party.slice(1).forEach((unit,n)=>rect(c,['#d99a70','#8782ac','#e9d5a1'][n],x-4+n*4,y-10,2,2));
      }
    }});
  }
  points.sort((a,b)=>a.y-b.y).forEach(p=>p.draw());
}
export function renderBattle(c,b,frame,now=performance.now()){
  const bg=landArt(c,b.biome);
  if(bg)c.drawImage(bg,0,0);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const events=b.visual??[];
  const elapsed=now-(b.visualAt??0);
  const duration=b.visualDuration??300;
  const progress=Math.min(1,elapsed/duration);
  const intro=reduced?1:Math.min(1,(now-b.enteredAt)/(b.boss?580:330)*b.introSpeed);
  for(const e of b.enemies){
    const current=b.visualEnemies?.[e.index]??e.hp;
    const [x,y]=enemyPosition(b,e.index);
    const fade=now-(b.fading?.[e.index]??-9999);
    if(current<=0){
      if(!reduced&&fade<440)dissolve(c,x,y-25,fade/440,b.boss);
      continue;
    }
    const hit=progress<.65&&events.some(ev=>ev.index===e.index&&ev.side==='enemy'&&ev.kind==='hit');
    const shoulder=Math.max(20,y-b.spriteCeiling);
    const drift=reduced||!hit?0:Math.round(Math.sin(elapsed/16)*4*(1-progress));
    c.save();c.globalAlpha=Math.max(.16,intro);
    if(hit&&!reduced&&Math.floor(elapsed/48)%2===0)c.globalAlpha*=.55;
    c.fillStyle='#111822';c.beginPath();c.ellipse(x,y-2,b.boss?41:28,5,0,0,2*Math.PI);c.fill();
    paintSprite(c,e.art,frame%frameCount(e.art),x+drift,y+Math.round((1-intro)*(b.boss?-17:11)),b.boss?148:93,Math.min(b.boss?137:82,shoulder));
    c.restore();
    if(e.statuses.溜め){
      rect(c,'#a35853',x-25,y+1,50,2);
      if(reduced||frame%3!==0)rect(c,'#e9ad69',x-22,y+1,44,2);
    }
    rect(c,'#24212b',x-24,y+5,48,4);
    rect(c,current/e.maxHp>.3?'#bad29a':'#ed9875',x-23,y+6,Math.ceil(46*current/e.maxHp),2);
  }
  if(progress<1&&!reduced)for(const event of events)drawBattleCue(c,b,event,progress);
}
export function renderTitle(c,frame){
  const bg=landArt(c,'title');
  if(bg)c.drawImage(bg,0,0);
  paintSprite(c,'ranger',frame,82,255,51,58);
  for(let i=0;i<8;i++){
    const x=109+((frame+7*i)%9)-4+i*2, y=253-(frame+11*i)%39;
    rect(c,i%2?'#d99b65':'#ffda9b',x,y,i%3?1:2,1);
  }
}
export function renderWorldChart(canvas,state){
  const c=canvas.getContext('2d'), scale=4;
  canvas.width=W*scale;canvas.height=H*scale;
  maps.world.grid.forEach((row,y)=>row.forEach((code,x)=>rect(c,({'~':'#3d6474','T':'#466759','^':'#8a8990','s':'#9f855f','i':'#a3aeb0','r':'#76646e','.':'#ab9777','p':'#d2ac75'})[code]??'#6a8064',x*scale,y*scale,scale,scale)));
  worldLocations.forEach(([town,site],tier)=>{
    if(tier>state.chapter||tier===8&&!state.flags['grave-coast'])return;
    for(const pos of [town,site].filter(Boolean)){
      const [x,y]=pos;
      rect(c,pos===town?'#eed1a0':'#e2a66c',scale*x+1,scale*y+1,3,3);
    }
  });
  if(state.map==='world')rect(c,'#fff6df',state.x*scale-1,state.y*scale-1,6,6);
}
