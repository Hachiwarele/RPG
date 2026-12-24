import {maps,cell,terrain,entityVisible,worldLocations,W,H} from './maps.js';
import {sprites} from './sprite-data.js';

const palettes={
  meadow:['#456553','#648168','#354d42','#bc9e76','#387485'],
  water:['#3b5e59','#63837a','#354a49','#aba183','#367c8f'],
  forest:['#365849','#58765e','#29473d','#a68e68','#376d81'],
  coast:['#415c5a','#5c7777','#33454b','#ba9e80','#366c7b'],
  desert:['#a58662','#c6a57e','#826950','#dfbf91','#397481'],
  snow:['#82999e','#c1cacc','#5c7785','#a9afb0','#467484'],
  ruins:['#605a67','#807582','#463f50','#a79383','#456678'],
  citadel:['#65505a','#8c737c','#453947','#b29a89','#516779'],
};
const TILE=24,COLS=16,ROWS=12;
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
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const rand=(x,y,s=0)=>((Math.imul(x+s+53,10000381)^Math.imul(y+7*s+89,333375749))>>>0)%97;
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
function tile(c,map,code,x,y,gx,gy,frame){
  const p=palettes[map.biome], [base,light,dark,sand,water]=p;
  const n=rand(gx,gy), darkFloor=map.mode==='dungeon';
  if(code==='~'){
    rect(c,water,x,y,TILE,TILE);
    for(let i=0;i<3;i++){
      const a=(n+i*7+frame)%20,b=(n+i*11)%22;
      rect(c,i%2?'#54869a':'#316475',x+a,y+b,Math.min(5,TILE-a),1);
    }
    return;
  }
  rect(c,darkFloor?dark:code==='.'?sand:base,x,y,TILE,TILE);
  if(darkFloor&&code!=='#'&&code!=='?'){
    rect(c,base,x+1,y+1,TILE-2,TILE-3);
    rect(c,light,x+n%7+4,y+n%10+3,3,1);
    rect(c,dark,x+13,y+16,6,1);
  }else if(code==='v'){
    rect(c,'#924c46',x,y,TILE,TILE);
    rect(c,'#c77953',x+3,y+n%16,14,2);
    rect(c,'#e5a26b',x+4+frame%4,y+(n+8)%20,8,1);
  }else if(code==='#'||code==='?'){
    rect(c,dark,x,y,TILE,TILE);
    for(let i=0;i<3;i++){
      rect(c,i===0?base:light,x+1,y+i*8+1,22,6);
      rect(c,dark,x+(i%2?8:15),y+i*8,2,7);
      rect(c,dark,x+1,y+i*8+6,22,1);
    }
  }else if(code==='R'||code==='h'){
    rect(c,'#443840',x,y,TILE,TILE);
    if(code==='R'){
      rect(c,'#84544f',x+1,y+2,22,19);
      for(let offset=3;offset<22;offset+=5)rect(c,'#ad7162',x,y+offset,24,2);
    }else{
      rect(c,'#c9a178',x+2,y+1,20,19);
      rect(c,'#7b5d52',x+2,y+20,20,3);
      rect(c,'#544650',x+8,y+6,8,9);
      rect(c,'#e7bd7e',x+9,y+7,6,6);
    }
  }else if(code==='T'){
    rect(c,'#423e39',x+10,y+14,4,10);
    rect(c,dark,x+3,y+6,18,12);
    rect(c,dark,x+6,y+2,12,19);
    rect(c,base,x+5,y+6,14,9);
    rect(c,light,x+8,y+4,7,4);
    rect(c,light,x+6,y+9,4,3);
  }else if(code==='^'){
    c.fillStyle=dark;c.beginPath();c.moveTo(x,y+22);c.lineTo(x+12,y+2);c.lineTo(x+24,y+22);c.fill();
    c.fillStyle=light;c.beginPath();c.moveTo(x+5,y+15);c.lineTo(x+12,y+2);c.lineTo(x+19,y+15);c.lineTo(x+11,y+11);c.fill();
  }else if(code==='p'){
    rect(c,'#594c42',x,y+2,24,20);
    for(let i=1;i<23;i+=5)rect(c,'#a58a67',x+i,y+4,3,15);
  }else{
    for(let i=0;i<4;i++){
      const a=(n+11*i)%22,b=(n+17*i)%22;
      rect(c,code==='.'?'#9f8464':i%2?light:dark,x+a,y+b,i%2?2:1,1);
    }
    if(code!=='g'&&code!=='.')rect(c,light,x+2+n%16,y+2,3,1);
    if(code==='g'&&n%5===0){rect(c,'#ccac7b',x+7,y+11,2,2);rect(c,light,x+7,y+13,1,2);}
  }
}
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
function object(c,e,state,x,y,frame,region){
  if(e.art){
    paintSprite(c,e.art,frame,x+12,y+23,e.kind==='entrance'?30:22,29);
    return;
  }
  switch(e.kind){
    case 'entrance':
      rect(c,'#3b343a',x+3,y+4,18,18);rect(c,'#b28d71',x+6,y+6,12,14);rect(c,'#2a282d',x+8,y+8,8,12);
      if(e.tier===state.chapter)rect(c,'#f2c080',x+11,y+3+frame%2,2,3);
      break;
    case 'chest':
      rect(c,'#2a2629',x+4,y+8,16,13);rect(c,'#aa704e',x+5,y+9,14,10);
      rect(c,state.flags[e.id]?'#463936':'#d6a061',x+6,y+9,12,state.flags[e.id]?5:3);
      rect(c,'#e7c986',x+11,y+13,3,3);
      break;
    case 'gate':
      if(state.flags[e.id]){rect(c,'#332f35',x+2,y+4,3,18);rect(c,'#332f35',x+19,y+4,3,18);break;}
      rect(c,'#211f26',x+2,y+3,20,21);for(let i=4;i<22;i+=5)rect(c,'#aa8970',x+i,y+5,2,17);
      break;
    case 'lore':
    case 'lever':
    case 'spring':
      rect(c,'#302d33',x+5,y+9,14,13);rect(c,e.kind==='spring'?'#73aeb5':'#a28c73',x+7,y+11,10,7);
      rect(c,e.kind==='spring'?'#9fd3ca':'#e2b977',x+10,y+8,3,8);
      break;
    case 'shop':
      drawShopSign(c,e.sign,x,y);
      break;
    case 'exit':
      if(region.mode==='dungeon'){
        rect(c,'#24262f',x+4,y+7,16,14);
        for(let i=0;i<3;i++)rect(c,'#a08d7a',x+6,y+9+i*4,12,2);
      }
      break;
  }
}
export function renderField(c,state,frame){
  const map=maps[state.map];
  const left=Math.max(-2,Math.min(state.x-7,map.grid[0].length-COLS+2));
  const top=Math.max(-2,Math.min(state.y-5,map.grid.length-ROWS+4));
  const reg=map.mode==='field'?{...map,biome:state.x>30&&state.y>21?'desert':state.x>30&&state.y<12?'snow':state.x>40?'citadel':'meadow'}:map;
  const points=[];
  for(let iy=0;iy<ROWS;iy++)for(let ix=0;ix<COLS;ix++){
    const gx=left+ix,gy=top+iy;
    let code=terrain(state,map,gx,gy);
    if(code==='?'&&state.flags[`${map.id}:${gx}:${gy}`])code='.';
    tile(c,reg,code,ix*TILE,iy*TILE,gx,gy,frame);
  }
  for(const e of map.entities){
    if(entityVisible(state,e)&&e.x>=left&&e.x<left+COLS&&e.y>=top&&e.y<top+ROWS){
      points.push({y:e.y,draw:()=>object(c,e,state,(e.x-left)*TILE,(e.y-top)*TILE,frame,reg)});
    }
  }
  points.push({y:state.y+.2,draw:()=>{
    const x=(state.x-left)*TILE+12,y=(state.y-top)*TILE+23;
    c.globalAlpha=.52;rect(c,'#141e25',x-8,y-1,17,3);c.globalAlpha=1;
    const art=cell(map,state.x,state.y)==='~'?'ship':state.art;
    paintSprite(c,art,frame,x,y,28,29,state.face[0]<0);
  }});
  points.sort((a,b)=>a.y-b.y).forEach(p=>p.draw());
}
export function renderBattle(c,b,frame){
  const bg=landArt(c,b.biome);
  if(bg)c.drawImage(bg,0,0);
  const active=b.enemies.filter(e=>e.hp>0);
  const impact=performance.now()-(b.impact??-1000);
  const strike=impact<210&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const e of active){
    const n=b.enemies.length;
    const x=192+(e.index-(n-1)/2)*(n===3?101:135);
    const y=b.ground-(n===1?0:e.index%2*7);
    const room=Math.max(20,y-b.spriteCeiling);
    c.globalAlpha=.49;c.fillStyle='#111822';c.beginPath();c.ellipse(x,y-2,b.boss?41:28,5,0,0,2*Math.PI);c.fill();c.globalAlpha=1;
    paintSprite(c,e.art,frame%frameCount(e.art),x+(strike?(frame%2?3:-3):0),y,b.boss?148:93,Math.min(b.boss?137:82,room));
    if(strike){
      const h=y-Math.min(b.boss?74:51,Math.round(room*.7));
      rect(c,'#f0c37a',x-13,h,25,2);
      rect(c,'#f5dbaf',x-4,h-5,3,12);
      rect(c,'#d69169',x+11,h-8,3,3);
    }
    if(e.statuses.溜め)rect(c,'#f2b16b',x-3,y+1,6,2);
    rect(c,'#24212b',x-24,y+5,48,4);
    rect(c,e.hp/e.maxHp>.3?'#bad29a':'#ed9875',x-23,y+6,Math.ceil(46*e.hp/e.maxHp),2);
  }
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
