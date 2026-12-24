import {rect,polygon} from './terrain-art.js';

const square=(c,color,x,y,size)=>rect(c,color,Math.round(x),Math.round(y),size,size);
const spark=(c,color,x,y,r)=>{
  rect(c,color,Math.round(x-r),Math.round(y),r*2+1,1);
  rect(c,color,Math.round(x),Math.round(y-r),1,r*2+1);
};
function flame(c,x,y,t,size){
  for(let i=0;i<8;i++){
    const px=x+(i-4)*6*size+Math.sin(i+t*3)*7;
    const py=y-t*(28+i*3)+(i%3)*8;
    polygon(c,i%2?'#f39a5b':'#c75240',[[px-5,py+6],[px,py-9],[px+5,py+7]]);
    square(c,'#ffdfa2',px,py+2,2);
  }
}
function water(c,x,y,t,size){
  for(let i=0;i<5;i++){
    const px=x-38+t*67+i*9,py=y+Math.sin(i+t*5)*12*size;
    rect(c,i%2?'#a4dddf':'#5baac9',px,py,20,2);
    square(c,'#d1eeee',px+21,py-5,2);
  }
}
function wind(c,x,y,t,size){
  for(let n=0;n<3;n++)for(let i=0;i<9;i++){
    const a=i*.19+t*7+n*2;
    square(c,i%2?'#e2e8be':'#a8c9a9',x+Math.cos(a)*(19+23*t)*size,y+Math.sin(a)*14+n*5,2);
  }
}
function earth(c,x,y,t,size){
  for(let i=0;i<7;i++){
    const px=x+(i-3)*(4+t*12)*size;
    const py=y+12-Math.sin(t*Math.PI)*(40-i%3*8);
    square(c,i%2?'#dca664':'#a27757',px,py,4+i%3);
    square(c,'#f4c889',px+1,py,2);
  }
  rect(c,'#d9bc89',x-35*t,y+15,70*t,2);
}
function light(c,x,y,t,size){
  spark(c,'#fff0c4',x,y,Math.floor(8+15*t));
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    spark(c,i%2?'#f3d880':'#fff5ce',x+Math.cos(a)*(18+30*t)*size,y+Math.sin(a)*(15+18*t),2);
  }
}
function dark(c,x,y,t,size){
  for(let i=0;i<16;i++){
    const a=i*.54+t*3, r=9+23*(1-t)+i%3;
    square(c,i%2?'#9a77b5':'#523f72',x+Math.cos(a)*r*size,y+Math.sin(a)*r,3+i%4);
  }
}
const elements={火:flame,水:water,風:wind,土:earth,光:light,闇:dark};
function slash(c,x,y,t,size){
  const shift=t*13;
  polygon(c,'#f5d5a0',[[x-26*size+shift,y+13],[x+2,y-7],[x+26*size+shift,y-20],[x+5,y-2]]);
  polygon(c,'#faedcf',[[x-10+shift,y+7],[x+25+shift,y-16],[x+14,y-3]]);
}
export function enemyPosition(b,index){
  const count=b.enemies.length;
  return [192+(index-(count-1)/2)*(count===3?96:134),b.ground-(count===1?0:index%2*7)];
}
export function cuePosition(b,e){
  if(e.side==='enemy'){
    const [x,y]=enemyPosition(b,e.index);
    return [x,y-(b.boss?45:32)];
  }
  const count=b.party.length;
  return [56+(e.index+.5)*272/count,b.ground+4];
}
export function drawBattleCue(c,b,event,t){
  const [x,y]=cuePosition(b,event);
  const power=event.powerful?1.62:1;
  c.save();
  c.globalAlpha=Math.max(0,1-t)*.91;
  switch(event.kind){
    case 'hit':
      (elements[event.element]??slash)(c,x,y,t,power);
      if(event.critical)light(c,x,y,t,1.16);
      if(event.affinity<1)rect(c,'#89adcc',x-21,y+9,42,2);
      break;
    case 'miss':
      for(let i=0;i<4;i++)rect(c,'#bfc8c9',x-17+t*20+i*5,y-12+i*6,12,1);
      break;
    case 'heal':
    case 'buff':
      for(let i=0;i<5;i++)spark(c,event.kind==='heal'?'#c6dfa5':'#f0d38c',x-20+i*10,y+18-t*(30+i*5),2);
      break;
    case 'debuff':
      dark(c,x,y,t,.7);break;
    case 'guard':
      rect(c,'#85b4c1',x-14,y-5,29,2);rect(c,'#e0e0ca',x-14,y-3,2,11);rect(c,'#e0e0ca',x+13,y-3,2,11);
      break;
    case 'charge':
      earth(c,x,y+12,t,1.15);break;
  }
  c.restore();
}
export function dissolve(c,x,y,t,boss){
  const count=boss?25:12;
  c.save();
  c.globalAlpha=Math.max(0,1-t);
  for(let i=0;i<count;i++){
    const a=i*2.4;
    square(c,i%2?'#dca17c':'#8c7f9c',x+Math.cos(a)*t*(14+i*2),y+Math.sin(a)*t*31-i%9,2+(i%3));
  }
  c.restore();
}
