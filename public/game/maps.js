import {monsters} from './catalog.js';
import {errands} from './errand-data.js';
import {dungeons,gateOpen,stoneAt,puzzleState} from './dungeon.js';
import {regions,fieldNotes,quests,recruits} from './story.js';

export const worldLocations = [
  [[5,19],[9,16]],[[13,13],[13,8]],[[8,6],[4,4]],[[20,18],[20,24]],
  [[35,25],[43,28]],[[40,10],[45,5]],[[33,8],[32,4]],[[40,17],[48,15]],
  [null,[51,20]],[null,[51,8]],
];
const worldPaths = [
  [[5,19],[5,17],[9,17],[9,16],[13,16],[13,8],[13,6],[8,6],[8,4],[4,4]],
  [[13,16],[17,16],[17,18],[23,18]],
  [[20,18],[20,24]],
  [[30,18],[32,18],[32,25],[35,25],[35,28],[43,28]],
  [[35,25],[40,25],[40,10],[45,10],[45,5]],
  [[40,10],[33,10],[33,8],[32,8],[32,4]],
  [[40,17],[48,17],[48,15],[51,15],[51,20]],
  [[48,15],[48,8],[51,8]],
];
export const W=55, H=34;
const noise=(x,y)=>((x*73856093 ^ y*19349663)>>>0)%100;
const grid=(w,h,fn)=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>fn(x,y)));
const world=grid(W,H,(x,y)=>{
  const bank=22+(y%9<4?1:0);
  if(x<2||x>52||y<2||y>31)return '~';
  if(x>=bank&&x<=29)return '~';
  if(x>29&&y>21)return noise(x,y)<14?'^':'s';
  if(x>30&&y<12)return noise(x,y)<27?'^':'i';
  if(x>=39&&y<=21)return noise(x,y)<12?'^':'r';
  if(x<16&&y<11)return noise(x,y)<53?'T':'g';
  if(noise(x,y)<13)return '^';
  return noise(x,y)>69?'T':'g';
});
for(const line of worldPaths){
  for(let i=1;i<line.length;i++){
    let [x,y]=line[i-1]; const [ex,ey]=line[i];
    for(;;){
      if(world[y][x]!=='~'||x===23||x===29)world[y][x]='.';
      if(x===ex&&y===ey)break;
      x+=Math.sign(ex-x); y+=Math.sign(ey-y);
    }
  }
}
world[18][23] = 'p';
world[18][29] = 'p';
const marker=(kind,x,y,data={})=>({kind,x,y,...data});
export const maps={world:{id:'world',name:'アウレの街道',biome:'meadow',grid:world,entities:[],mode:'field'}};
const add=(id,name,biome,mode,grid,spawn,entities,tier)=>maps[id]={id,name,biome,mode,grid,spawn,entities,tier};

const townPlans=[
  {size:[18,13],doors:[[3,3],[7,3],[13,3],[14,8],[5,8]], square:[8,6],water:[[1,9],[2,9],[3,9],[2,10],[3,10],[4,10]], start:[9,11]},
  {size:[19,14],doors:[[3,4],[8,4],[14,4],[4,9],[14,9]],square:[10,8],water:[[16,8],[16,9],[16,10],[16,11]],start:[9,12]},
  {size:[20,13],doors:[[4,3],[9,3],[15,3],[4,8],[16,8]],square:[10,7],water:[],start:[10,11]},
  {size:[20,14],doors:[[3,3],[8,3],[15,3],[3,8],[8,9]],square:[12,7],water:Array.from({length:25},(_,i)=>[14+i%5,8+Math.floor(i/5)]),start:[10,12]},
  {size:[19,13],doors:[[4,3],[9,3],[15,3],[4,8],[14,8]],square:[10,7],water:[[6,7],[7,7],[6,8],[7,8]],start:[9,11]},
  {size:[18,14],doors:[[3,4],[8,3],[14,4],[3,9],[13,9]],square:[9,8],water:[[14,6],[15,6]],start:[8,12]},
  {size:[18,13],doors:[[3,3],[8,3],[13,3],[3,8],[13,8]],square:[9,7],water:[[1,8],[1,9]],start:[8,11]},
  {size:[20,14],doors:[[3,4],[8,4],[15,4],[5,9],[14,9]],square:[10,7],water:[[2,7],[2,8],[17,7],[17,8]],start:[10,12]},
];
export const services=['武器屋','防具屋','道具屋','宿屋','鍛冶屋'];
const signs=['sword','shield','bottle','bed','anvil'];
const shopStyles=[
  {size:[12,9],shelf:[2,3,4,7,8,9],goods:'rack'},
  {size:[12,9],shelf:[2,3,4,7,8,9],goods:'armor'},
  {size:[13,9],shelf:[2,3,4,5,8,9,10],goods:'bottles'},
  {size:[14,10],shelf:[2,4,9,11],goods:'bed'},
  {size:[13,9],shelf:[2,3,8,9,10],goods:'forge'},
];
const townLandmarks=[
  ['flower',7,5,'well',11,8],['flag',5,7,'barrel',15,6],['stall',7,6,'lamp',13,8],['crate',11,8,'flag',16,7],
  ['awning',7,6,'urn',12,9],['pine',5,7,'fire',12,7],['lamp',7,7,'flag',11,7],['fountain',11,6,'arch',9,2],
];
function addShop(tier,biome,i,doorX,doorY){
  const id=`s${tier}-${i}`, [w,h]=shopStyles[i].size;
  const tiles=grid(w,h,(x,y)=>x===0||x===w-1||y===0||y===h-1?'#':y===1?'h':'.');
  const mid=Math.floor(w/2);
  tiles[h-1][mid]='.';
  const entities=[marker('exit',mid,h-1,{name:'外へ出る',to:`t${tier}`,at:[doorX,doorY+1]})];
  for(const x of shopStyles[i].shelf){
    tiles[2][x]='k';
    entities.push(marker('decor',x,2,{prop:shopStyles[i].goods}));
  }
  for(const x of [mid-1,mid+1]){
    tiles[4][x]='k';
    entities.push(marker('decor',x,4,{prop:'counter'}));
  }
  entities.push(marker('shop',mid,4,{id:services[i],name:['武器屋の店員','防具屋の店員','道具屋の店員','宿屋の主人','鍛冶職人'][i],
    art:['knight','smith','alchemist','minstrel','smith'][i],sign:signs[i]}));
  add(id,services[i],biome,'interior',tiles,[mid,h-2],entities,tier);
  return id;
}
townPlans.forEach((plan,tier)=>{
  const r=regions[tier], [tw,th]=plan.size;
  const base=({'desert':'s','snow':'i','citadel':'r','ruins':'r'})[r.biome]??'g';
  const tiles=grid(tw,th,(x,y)=>x===0||y===0||x===tw-1||y===th-1?'T':x===plan.square[0]||y===plan.square[1]||x===plan.start[0]?'.':base);
  const entities=[];
  plan.water.forEach(([x,y])=>{tiles[y][x]='~';});
  plan.doors.forEach(([x,y],i)=>{
    for(let dx=-1;dx<=1;dx++)for(let dy=-2;dy<0;dy++)tiles[y+dy][x+dx]=dy===-2?'R':'h';
    tiles[y][x]='.';
    tiles[y+1][x]='.';
    entities.push(marker('door',x,y,{name:services[i],sign:signs[i],to:addShop(tier,r.biome,i,x,y)}));
  });
  entities.push(marker('npc',plan.square[0]+2,plan.square[1],{
    name:fieldNotes[tier][0],lines:[[fieldNotes[tier][0],fieldNotes[tier][1]]],art:tier===4?'smith':'woodcutter',
  }));
  const companion=recruits[tier]?.id;
  const host={name:quests[tier].person,art:['miko','knight','witch','astralmonk','smith','alchemist','minstrel','ranger'][tier],companion};
  const [qx,qy]=companion?[plan.square[0],plan.square[1]-1]:[plan.square[0]-2,plan.square[1]+1];
  entities.push(marker('quest',qx,qy,host));
  if(companion)entities.push(marker('recruit',qx,qy,host));
  const [sx,sy]=plan.start;
  tiles[sy+1][sx]='.';
  entities.push(marker('exit',sx,sy+1,{name:'街道へ',to:'world',at:worldLocations[tier][0]}));
  const [prop,x,y,extra,ex,ey]=townLandmarks[tier];
  for(const [asset,px,py] of [[prop,x,y],[extra,ex,ey]]){
    if(!entities.some(e=>e.x===px&&e.y===py)&&!['~','R','h','T'].includes(tiles[py][px])){
      entities.push(marker('decor',px,py,{prop:asset}));
    }
  }
  add(`t${tier}`,r.town,r.biome,'town',tiles,plan.start,entities,tier);
  maps[`t${tier}`].buildings=plan.doors;
});

// Entry, switches, inscriptions, routes and treasure are laid out per floor.
const plans=[
[
  [
    '###############','#..C...#....A.#','#.###..#.##..##','#...#....#....#',
    '#...##...#.#..#','#..T.....#....#','###.####.#.####','#...#....#....#',
    '#.#.#.##...#..#','#.#...##......#','#E...C....?C..#','###############',
  ],[
    '###############','#......#...B..#','#..C...#...G..#','#..#...##.....#',
    '####.........##','#....#....T...#','#.####.#...##.#','#.H....#......#',
    '#....###.##..C#','#...L....##...#','#E..##........#','###############',
  ],
],[
  [
    '#################','#..C#~~~~~~#...A#','#...#~~~~~~#....#','#...#~~.~~~#.####',
    '#.TS###G####....#','#...............#','#.#####.#######.#','#....#...#......#',
    '###.##.#.#.###..#','#E.....#...#....#','#...C......#..?C#','#################',
  ],[
    '#################','#..L..#~~~#....B#','#.....#~~~#....G#','#.#####~~~####..#',
    '#...............#','###.###...###.#.#','#C....#...#...#.#','#...#.....#.#...#',
    '#.#.#####.#.###.#','#E......T.......#','#################',
  ],
],[
  [
    '#################','#C...#...#.....A#','#.##.#.#.#.###.##','#.##...#...#....#',
    '#.#####.###.#...#','#.......T...##..#','#.####..###..#.##','#....#..#C...#..#',
    '####.#..#.####..#','#E...#.........?#','#################',
  ],[
    '#################','#....C#..#.....B#','#..##.#..#.###.G#','#.......T#.#....#',
    '###.#..#...#....#','#...#..#..##.##.#','#.#....#..##..#.#','#.#.####...L.H#.#',
    '#.#....#.######.#','#E..............#','#################',
  ],
],[
  [
    '#################','#~~..C#~~...#..A#','#~....#~....#...#','#~.#..#..##.G...#',
    '#~.#..#..#~~~...#','#~.##...T#~~~...#','#...#....#~~~##.#','#...###..#~~~#..#',
    '#.E..C........S.#','#~.....#..?C....#','#################',
  ],[
    '#################','#~~~~..L.#...B..#','#~~~..####...G..#','#~~..#......##..#',
    '#..T.#.~~~#.....#','#.#..#~~~~##.##.#','#.#....~~.....#.#','#.##.#..~.##..#.#',
    '#E...#........C.#','#################',
  ],
],[
  [
    '#################','#E...........#..#','#.##.#.#####.#..#','#....#.....#.#..#',
    '#.##.###.#.#.S..#','#.##.....#...#..#','#....##..#.##.###','###..##..#..#...#',
    '#.C..T...##.G.A.#','#...?C..........#','#################',
  ],[
    '#################','#B...G..........#','########.#.#.##.#','#...T....#.#..L.#',
    '#.##.#####.#.##.#','#....#C....#....#','#....#.#######..#','#.##.........#..#',
    '#E...#..........#','#################',
  ],
],[
  [
    '#################','#.....A.G..#...C#','#.......#..#....#','#~~~~~###..#.##.#',
    '#~~~~~#....#..S.#','#~...~#.##.#....#','#~.T.##....#..#.#','#~......##....#.#',
    '#E..##.....##?C.#','#################',
  ],[
    '#################','#.C..#....B.#..L#','#....#....G.#...#','#.####......##..#',
    '#......###...#..#','#..~...#T.....H.#','#.~.~~.#.###....#','#.~.~~...#......#',
    '#E..~~#....##...#','#################',
  ],
],[
  [
    '#################','#E.....#........#','######.#.######.#','#......#...C....#',
    '#.######..#.###.#','#...T..#..#...#.#','#.####.#..#.#.#.#','#....#....#.#...#',
    '#....#####..G...#','#?C........S#..A#','#################',
  ],[
    '#################','#...#....B......#','#...#....G......#','#...##..###.#####',
    '#...#..T..#.....#','#.C.#.....#..#L.#','#...###.###..#..#','#.#.....#..H.#..#',
    '#E..............#','#################',
  ],
],[
  [
    '#################','#...........C...#','#.#####.#######.#','#.#...#.#...S.#.#',
    '#.#...#.#.#.#.#.#','#.#.T.....#.#.#.#','#.#########.#.#.#','#.......A.G.#.#.#',
    '#.######..###.#.#','#E...........?#.#','#################',
  ],[
    '#################','#......B........#','#.#####G#######.#','#.#...........#.#',
    '#.#.##.T...##.#.#','#.#.##.....##C#.#','#.#...........#.#','#.######.######.#',
    '#E.......L......#','#################',
  ],
],[
  [
    '#################','#C...#........A.#','#~~..#..###.##G.#','#~~~.#..#.......#',
    '#......##...#S..#','#..?C..#..T.#...#','#......#....#...#','#..E............#','#################',
  ],[
    '#################','#B.....G...#..L.#','#..##..#####....#','#..#T........~..#',
    '#....#..###..~..#','#.##....#.....C.#','#E......#.......#','#################',
  ],
],[
  [
    '#################','#E..#.....#..C..#','#.#...###.#.###.#','#.###...#...#...#',
    '#...#.#.###.#.#.#','#.#.#.#.....#S#.#','#.#...#.#.T...#.#','#.#####.#####.#.#',
    '#...?C......#..G#','#...........#..A#','#################',
  ],[
    '#################','#....#...B......#','#.##...##G#####.#','#...###....#....#',
    '###...#..T...##.#','#...#.#.###...#.#','#.###....#..L#..#','#C..####.#......#',
    '#E.......##.....#','#################',
  ],
],
];
export const dungeonNames=[
  ['風止まり','根の寝床'],['貯水区','下流の堰'],['貸出回廊','綴じ紐の間'],['退潮棚','鐘貝の底'],
  ['冷まし廊下','太陽炉'],['凍った潮目','骨の広間'],['割鐘階段','針の鐘楼'],
  ['六環の前庭','灰冠の間'],['墓標の砂洲','返事のない浜'],['星滓の回廊','白炉心'],
];
for(let tier=0;tier<regions.length;tier++){
  const r=regions[tier], [town,site]=worldLocations[tier];
  if(town) maps.world.entities.push(marker('entrance',...town,{to:`t${tier}`,name:r.town,art:r.marker,tier,town:true}));
  maps.world.entities.push(marker('entrance',...site,{to:`d${tier}-0`,name:r.site,art:tier===7?'castle':null,tier,hidden:tier>=8,secret:tier===8?'grave-coast':null}));
  for(let floor=0;floor<2;floor++){
    const id=`d${tier}-${floor}`,entities=[];
    let spawn=[1,1];
    const tiles=plans[tier][floor].map((row,y)=>[...row].map((c,x)=>{
      const point=(type,data={})=>entities.push(marker(type,x,y,data));
      if(c==='E'){
        spawn=[x,y];
        point('exit',{name:floor?'上層へ':'街道へ',to:floor?`d${tier}-0`:'world',at:floor?'stair':site,onStep:false});
      }
      if(c==='A')point('exit',{name:'下層へ',to:`d${tier}-1`,stair:true,onStep:false});
      if(c==='C')point('chest',{id:`${id}-${x}-${y}`,item:floor?`m${tier}`:x%3===0?`e${tier}-${x%8}`:'tonic',count:floor?2:1});
      if(c==='G')point('gate',{id:`gate-${id}`,name:'閉ざされた扉'});
      if(c==='S'||c==='L')point('lever',{id:`gate-${id}`,name:floor?'火皿の支柱':'古い仕掛け'});
      if(c==='T')point('lore',{name:'古い石碑',text:floor?(tier===7?'イリオ。「火を集めれば、一度に皆を助けられると思った。」':`${r.seal}の記録。次の間に入る者は、敵が溜めを始めたら防御せよ。`):r.mechanic+' 壁のすすが途切れる場所には、横道が残っている。'});
      if(c==='B')point('boss',{id:`b${tier}`,name:r.boss,art:monsters[`b${tier}`].art});
      if(c==='?')return '?';
      if(c==='H')point('spring',{id:`spring-${id}`,name:'旅人の泉'});
      return '#~'.includes(c)?c:'.';
    }));
    if(!entities.some(e=>e.kind==='lever'))entities.find(e=>e.kind==='lore').secretSwitch=entities.some(e=>e.kind==='gate')?`gate-${id}`:null;
    if(dungeons[id]){
      const mechanism=entities.find(e=>e.kind==='lever')??entities.find(e=>e.kind==='lore');
      mechanism.kind='puzzle';
      mechanism.name=dungeons[id].title;
      const lore=entities.find(e=>e.kind==='lore');
      if(lore)lore.text=dungeons[id].hint+' 壁のすすが途切れる場所には、横道が残っている。';
    }
    add(id,dungeonNames[tier][floor],r.biome,'dungeon',tiles,spawn,entities,tier);
  }
}

for(const [x,y,prop] of [[7,18,'flower'],[11,15,'well'],[17,17,'flag'],[21,20,'crate'],[32,21,'urn'],[39,13,'pine'],[43,18,'lamp'],[47,8,'arch']]){
  if(!['~','^','T'].includes(world[y][x]))maps.world.entities.push(marker('decor',x,y,{prop}));
}

maps.world.entities.push(marker('lore',49,20,{
  name:'浜の白い花',text:'浜に流れ着いた花の下から、墓海へ下りる石段が現れた。',
  hidden:true,tier:8,reveals:'grave-coast',
}));

const changedTerrain={
  'd1-0':{'7,3':'f','8,3':'f','9,3':'f'},
  'd3-0':{'10,4':'f','11,4':'f','12,4':'f'},
  'd4-0':{'14,7':'v','15,7':'v','14,8':'v','15,8':'v'},
  'd5-0':{'1,6':'f','1,7':'f','1,5':'f'},
};
for(const [id,cells] of Object.entries(changedTerrain)){
  for(const [position,type] of Object.entries(cells)){
    const [x,y]=position.split(',').map(Number);
    maps[id].grid[y][x]=type;
  }
}

for(const map of Object.values(maps).filter(m=>m.mode==='town'||/^s[1-3]-3$/.test(m.id))){
  const [x,y]=map.spawn;
  map.entities.push(marker('commission',x+2,y-1,{name:map.mode==='town'?'依頼掲示板':'宿の伝言板'}));
}
for(const q of errands){
  for(const [index,goal] of q.goals.entries()){
    if(goal.kind!=='lead')continue;
    maps[goal.map].entities.push(marker('lead',goal.x,goal.y,{name:goal.name,art:goal.art,errand:q.id,index}));
  }
}

export function cell(map,x,y){return map.grid[y]?.[x]??'#';}
export function terrain(state,map,x,y){
  const tile=cell(map,x,y);
  if(tile==='f'){
    if(gateOpen(state,map))return '.';
    const stage=puzzleState(state,map).position;
    if(map.id==='d1-0'&&stage===1)return 'p';
    if(map.id==='d1-0'&&stage===2||map.id==='d3-0'&&stage===1)return 'q';
    return '~';
  }
  if(tile==='v')return gateOpen(state,map)?'.':'v';
  return tile;
}
export function unlocked(state,tier){return tier<=state.chapter;}
export function entityVisible(state,e){
  if(e.hidden&&!unlocked(state,e.tier)||e.secret&&!state.flags[e.secret])return false;
  if(e.companion&&['quest','recruit'].includes(e.kind)){
    return state.party.some(member=>member.id===e.companion)===(e.kind==='quest');
  }
  if(e.kind==='boss'&&state.flags[e.id])return false;
  if(e.kind==='lead'){
    const progress=state.errands?.[e.errand];
    return progress?.step===e.index&&!progress.done;
  }
  return true;
}
export function facingEntity(state){
  const map=maps[state.map], [dx,dy]=state.face;
  const find=(x,y,predicate)=>map.entities.find(e=>e.x===x&&e.y===y&&predicate(e)&&entityVisible(state,e));
  return find(state.x+dx,state.y+dy,e=>e.kind!=='decor')??find(state.x,state.y,e=>['entrance','exit','lead','commission'].includes(e.kind));
}
export function passable(state,map,x,y){
  const tile=terrain(state,map,x,y);
  if('#TRh^vkq'.includes(tile)||stoneAt(state,map,x,y))return false;
  if(tile==='~'&&(map.id!=='world'||!state.inventory.boat))return false;
  if(tile==='?'&&!state.flags[`${map.id}:${x}:${y}`])return false;
  return !map.entities.some(e=>e.x===x&&e.y===y&&entityVisible(state,e)&&(
    ['npc','quest','recruit','shop','door','chest','lever','boss','spring','lore','puzzle'].includes(e.kind)||
    e.kind==='gate'&&!gateOpen(state,map,e.id)
  ));
}
export function worldTier(x,y,chapter){
  const nearest=worldLocations.slice(0,Math.max(1,Math.min(chapter+1,10)))
    .map(([town,site],tier)=>({tier,d:Math.min(...[town,site].filter(Boolean).map(([a,b])=>(a-x)**2+(b-y)**2))}))
    .sort((a,b)=>a.d-b.d);
  return nearest[0].tier;
}
