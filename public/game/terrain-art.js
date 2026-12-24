export const TILE=24;
export const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
export function polygon(c,color,points){
  c.fillStyle=color;c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.fill();
}
const themes={
  meadow:['#4b735b','#658c63','#345342','#be9a70','#388090','#ad5d50','#753a38','#dcb888'],
  water:['#467369','#609287','#2e5755','#ae9d78','#36788c','#547a79','#314d52','#c9b391'],
  forest:['#355b4c','#4e7658','#203f38','#a99168','#367e80','#557049','#354c37','#b78e66'],
  coast:['#45716d','#6a9390','#305657','#c4a984','#387d96','#69889b','#3f5c73','#dcc09a'],
  desert:['#b79763','#d2ae72','#91764f','#dfba81','#477e89','#c78250','#8c5038','#e8c88d'],
  snow:['#a5bcc4','#cce0e0','#66828f','#b4b6a8','#4b8399','#6686a0','#3f526e','#b99a83'],
  ruins:['#686478','#89839a','#484856','#9c8c88','#3a6681','#765a61','#513f4c','#bf9d91'],
  citadel:['#705e68','#9a8183','#4f3f50','#bd9d84','#4c7e99','#915b59','#553945','#dfbfa0'],
};
const underground=[
  ['#536756','#384b46','#849073','#a8ab83'],['#486474','#314955','#6c8f96','#9ab3ae'],
  ['#685667','#413a50','#8e7590','#b49791'],['#475971','#313f55','#71879a','#a0a8a4'],
  ['#70504a','#463439','#9c755b','#c58f65'],['#7595a4','#496979','#9bc4c9','#cfe4dc'],
  ['#555765','#373644','#767681','#a39c98'],['#695760','#443746','#917279','#c39e8d'],
  ['#4f6071','#3a4454','#789095','#a4b8ad'],['#55506b','#343345','#857496','#b4a1b3'],
];
export const colorFor=(biome)=>themes[biome]??themes.meadow;
export function biomeAt(map,x,y){
  if(map.mode!=='field')return map.biome;
  if(x>=30&&y>21)return 'desert';
  if(x>=30&&y<=12)return 'snow';
  if(x>=39)return 'citadel';
  if(x>=30)return 'ruins';
  if(x>=17&&y>=15)return 'coast';
  if(y<12&&x<12)return 'forest';
  if(x>=11&&y<16)return 'water';
  return 'meadow';
}
export function noise(x,y,s=0){
  const bits=Math.imul(x+101,374761393)^Math.imul(y+97,668265263)^Math.imul(s,1664525);
  return ((Math.imul(bits^(bits>>>13),1274126177)>>>0)>>>12)%97;
}
const neighbors=[[0,-1],[1,0],[0,1],[-1,0]];
function shoreline(c,x,y,edge,light,dark){
  for(let i=0;i<24;i+=4){
    const depth=i%8===0?3:2;
    if(edge%2){
      const xx=x+(edge===1?24-depth:0);
      rect(c,dark,xx,y+i,depth,4);
      rect(c,light,edge===1?xx:xx+depth,y+i,1,3);
    }else{
      const yy=y+(edge===2?24-depth:0);
      rect(c,dark,x+i,yy,4,depth);
      rect(c,light,x+i,edge===2?yy:yy+depth,3,1);
    }
  }
}
function tree(c,x,y,biome,base,light,dark,n){
  rect(c,'#3c3634',x+10,y+13,4,10);rect(c,dark,x+5,y+20,15,3);
  if(['forest','snow','ruins'].includes(biome)){
    for(let i=0;i<3;i++){
      const w=6+4*i,b=y+4+i*5;
      polygon(c,dark,[[x+12,b-5],[x+12+w,b+7],[x+12-w,b+7]]);
      polygon(c,biome==='snow'?'#d5e2dd':base,[[x+12,b-5],[x+12+w-2,b+3],[x+12,b+1],[x+13-w,b+4]]);
    }
  }else{
    rect(c,dark,x+2,y+6,20,12);rect(c,dark,x+6,y+2,13,18);
    rect(c,base,x+4,y+6,15,10);rect(c,light,x+7,y+4,10,4);
    rect(c,n%3?'#688151':'#be955e',x+7,y+10,2,2);
    rect(c,dark,x+14,y+15,5,2);
  }
}
function mountain(c,x,y,biome,base,light,dark){
  polygon(c,dark,[[x,y+21],[x+4,y+15],[x+11,y+2],[x+15,y+6],[x+24,y+22]]);
  polygon(c,base,[[x+3,y+20],[x+11,y+3],[x+14,y+10],[x+12,y+19]]);
  polygon(c,biome==='snow'?'#e0e9df':light,[[x+7,y+10],[x+11,y+2],[x+16,y+11],[x+12,y+10],[x+10,y+13]]);
  rect(c,light,x+17,y+19,4,1);
}
export function paintTile(c,map,code,x,y,gx,gy,read){
  const biome=biomeAt(map,gx,gy);
  const [base,light,dark,sand,water,roof,shade,wall]=colorFor(biome);
  const dungeon=map.mode==='dungeon', indoor=map.mode==='interior';
  const outside=gy<0||gy>=map.grid.length||gx<0||gx>=map.grid[0].length;
  if(outside&&(dungeon||indoor)){rect(c,'#1a2330',x,y,24,24);return;}
  if(outside&&map.mode==='town')code='T';
  const n=noise(gx,gy), adjacent=neighbors.map(([dx,dy])=>read(gx+dx,gy+dy));
  if(code==='~'||code==='q'){
    rect(c,code==='q'?'#648f94':water,x,y,24,24);
    rect(c,'#28667b',x+2,y+3+n%13,12,1);
    rect(c,'#468f9c',x+5,y+6+n%12,11,1);
    adjacent.forEach((cell,i)=>{if(!['~','q'].includes(cell))shoreline(c,x,y,i,'#80adb0',map.mode==='dungeon'?dark:sand);});
    return;
  }
  if(code==='#'||code==='?'){
    const [stone,grout,ledge,highlight]=dungeon?underground[map.tier]:[wall,shade,base,light];
    rect(c,grout,x,y,24,24);
    if(!dungeon&&!indoor)return;
    for(let i=0;i<3;i++){
      const join=(i%2?8:15)+n%3;
      rect(c,stone,x,y+i*7,24,6);
      rect(c,ledge,x,y+i*7,24,i===0?2:1);
      rect(c,grout,x+join,y+i*7,1,6);
      if(n%3===0)rect(c,highlight,x+2+i*5,y+i*7+1,4,1);
    }
    if(!['#','?'].includes(adjacent[2]))rect(c,'#262836',x,y+20,24,4);
    if(code==='?')rect(c,highlight,x+17,y+2,4,2);
    return;
  }
  if(indoor){
    rect(c,code==='h'?shade:'#927354',x,y,24,24);
    if(code==='h'){rect(c,wall,x,y+1,24,3);rect(c,'#584139',x+2,y+17,22,5);}
    else for(let row=2;row<24;row+=6){
      rect(c,'#624c42',x,y+row,24,1);
      rect(c,'#ab8861',x+(n+row)%14,y+row+2,8,1);
    }
    if(gx>=5&&gx<8&&gy>=5&&code==='.'){
      rect(c,roof,x+1,y+1,22,22);rect(c,wall,x+2,y+2,2,20);rect(c,wall,x+20,y+2,2,20);
      if((gx+gy)%2===0)rect(c,shade,x+9,y+9,6,6);
    }
    return;
  }
  if(dungeon){
    const [stone,grout,ledge]=underground[map.tier];
    rect(c,grout,x,y,24,24);
    rect(c,code==='v'?'#874837':stone,x+1,y+1,22,22);
    rect(c,code==='v'?'#d58457':ledge,x+1,y+1,21,1);
    rect(c,grout,x+4+n%14,y+7+n%13,6,1);
    if(n%3===0)rect(c,ledge,x+13,y+14,7,1);
    if(map.tier===2||map.tier===7||map.tier===9){
      rect(c,ledge,x+12,y+1,1,10);
      rect(c,grout,x+1,y+11,22,1);
    }
    return;
  }
  rect(c,base,x,y,24,24);
  if(code==='.'){
    rect(c,sand,x+4,y+3,16,18);
    adjacent.forEach((type,i)=>{
      if(type!=='.'&&type!=='p')return;
      if(i%2)rect(c,sand,x+(i===1?17:0),y+4,7,16);
      else rect(c,sand,x+4,y+(i===2?18:0),16,6);
    });
    [[0,3,0,0,-1,-1],[0,1,20,0,1,-1],[1,2,20,20,1,1],[2,3,0,20,-1,1]].forEach(([a,b,px,py,dx,dy])=>{
      if(adjacent[a]==='.'&&adjacent[b]==='.'&&read(gx+dx,gy+dy)==='.')rect(c,sand,x+px,y+py,4,4);
    });
    rect(c,sand,x+3,y+7,18,10);
    for(let i=0;i<3;i++)rect(c,i===1?'#8f7359':wall,x+5+(n+i*7)%14,y+5+(n+i*11)%14,3,1);
    if(['citadel','ruins','water'].includes(biome)&&map.mode==='town'){
      rect(c,shade,x+6,y+10,13,1);rect(c,shade,x+12,y+4,1,7);rect(c,wall,x+9,y+15,7,2);
    }
  }else if(code==='p'){
    rect(c,'#584447',x,y+2,24,20);
    for(let i=0;i<24;i+=5){rect(c,'#ad885e',x+i,y+4,4,15);rect(c,'#d4b17a',x+i,y+4,3,1);}
    rect(c,'#604d45',x,y+2,24,2);rect(c,'#604d45',x,y+20,24,2);
  }else if(code==='T')tree(c,x,y,biome,base,light,dark,n);
  else if(code==='^')mountain(c,x,y,biome,base,light,dark);
  else{
    for(let i=0;i<5;i++){
      const px=x+2+(n+i*11)%20,py=y+2+(n+i*17)%20;
      rect(c,i%2?light:dark,px,py,2+i%3,1);
      if(code==='g'&&i%2)rect(c,light,px+1,py-2,1,2);
    }
    if(code==='s')rect(c,light,x+n%12+4,y+13,6,1);
    if(code==='i')rect(c,'#d6e3e0',x+n%12+3,y+6,5,2);
  }
}
export function ambientTile(c,map,code,x,y,gx,gy,frame){
  const n=noise(gx,gy);
  if(code==='~'||code==='q'){
    const xx=x+3+(n+frame)%13, yy=y+5+n%14;
    rect(c,'#75aeb4',xx,yy,5+(frame+n)%3,1);
  }else if(code==='g'&&n%7===0){
    const bend=(frame+n)%4<2?0:1;
    rect(c,'#52674d',x+9,y+13,1,4);
    rect(c,n%2?'#eacab0':'#e3b56e',x+8+bend,y+12,3,2);
  }else if(code==='g'&&n%9===0){
    rect(c,colorFor(biomeAt(map,gx,gy))[1],x+13+frame%2,y+13,1,3);
  }else if(code==='v'){
    rect(c,frame%2?'#f1ac62':'#dc8a51',x+3+(n+frame)%12,y+9,6,2);
  }
}
export function building(c,x,y,tier,index,biome){
  const [,light,dark,, ,roof,shade,wall]=colorFor(biome);
  const variant=(tier+index)%4;
  rect(c,dark,x+1,y+30,71,21);
  rect(c,wall,x+4,y+20,64,27);
  for(let i=0;i<6;i++)rect(c,i%2?shade:roof,x+5,y+23+i*4,62,1);
  if(variant===0||variant===2){
    polygon(c,shade,[[x,y+26],[x+10,y+7],[x+34,y-2],[x+65,y+8],[x+72,y+26]]);
    polygon(c,roof,[[x+2,y+23],[x+11,y+7],[x+34,y],[x+64,y+8],[x+70,y+23]]);
    for(let i=0;i<3;i++)rect(c,wall,x+12-i*4,y+9+i*5,48+i*8,1);
  }else{
    rect(c,shade,x,y+3,72,24);
    rect(c,roof,x+3,y+5,66,16);
    for(let i=5;i<65;i+=8)rect(c,variant===1?light:wall,x+i,y+7,5,2);
    rect(c,wall,x+2,y+22,68,2);
  }
  if(tier===5)rect(c,'#dbe4df',x+8,y+5,55,3);
  if(tier===3||tier===4){
    for(let i=0;i<7;i++)rect(c,i%2?wall:roof,x+4+i*9,y+29,9,5);
  }
  for(const dx of [11,53]){
    rect(c,shade,x+dx,y+34,9,9);
    rect(c,'#e6b571',x+dx+2,y+36,5,5);
    rect(c,shade,x+dx+4,y+35,1,7);
  }
  rect(c,shade,x+30,y+31,12,17);rect(c,'#483e43',x+32,y+34,8,14);rect(c,'#e6b571',x+37,y+41,1,2);
  if(index===3||index===4){rect(c,shade,x+56,y+2,7,13);rect(c,wall,x+55,y+1,9,2);}
}
export function fixture(c,prop,x,y,frame,biome){
  const [,light,dark,,,roof,shade,wall]=colorFor(biome);
  const box=(color,a,b,w,h)=>rect(c,color,x+a,y+b,w,h);
  if(['lamp','flag','arch'].includes(prop)){
    box(dark,11,3,3,19);box(shade,8,21,9,2);
    if(prop==='lamp'){box(shade,7,3,11,8);box(frame%2?'#edb867':'#f7d38b',9,5,7,4);}
    else{box(wall,11,3,12,2);box(roof,13,5,9,9);box(wall,13,5,8,2);}
  }else if(['flower','pine','fire'].includes(prop)){
    box(shade,2,16,20,6);
    for(let i=0;i<4;i++){
      box(prop==='fire'?'#d18853':light,4+4*i,9+i%2,4,8);
      box(prop==='pine'?dark:prop==='flower'?'#e9bd95':frame%2?'#f5d885':'#edb76c',5+4*i,7+(i+frame)%3,3,3);
    }
  }else if(['well','fountain'].includes(prop)){
    box(shade,4,12,16,11);box(wall,6,13,12,3);box('#5f9a9d',6,16,12,4);
    box('#b3d0c2',11,8+frame%2,2,9);
  }else{
    box(dark,2,17,20,5);box(shade,3,13,18,8);box(wall,3,12,18,3);
    if(prop==='bed'){box(roof,5,6,15,12);box('#ead2aa',5,6,5,11);}
    else if(prop==='counter'){box(wall,2,13,20,5);box('#5f4a43',4,18,16,4);}
    else if(prop==='forge'){box(shade,6,6,13,11);box('#d0754d',9,8,7,6);box('#efba70',10,9+frame%2,4,3);}
    else for(let i=0;i<3;i++){
      box(i%2?roof:wall,5+i*5,6+i%2,4,7);
      box(shade,6+i*5,5+i%2,2,2);
    }
    if(['awning','stall'].includes(prop)){
      for(let i=0;i<5;i++)box(i%2?wall:roof,2+i*4,3,4,6);
    }
  }
}
