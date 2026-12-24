import {advanceErrands,discoverLead} from './errands.js';
import {revealMap} from './exploration.js';
import {dungeons,gateOpen,stoneAt,pushStone,dungeonStep} from './dungeon.js';
import {formation,recordStep,recordSlide,resetFormation} from './formation.js';
import {travelerName} from './name.js';
import {heroes,skills,regions,recruits,quests,afterBoss,epilogue} from './story.js';
import {items,slots,gearStats,recipes,monsters,shopStock} from './catalog.js';
import {maps,cell,passable,worldLocations,worldTier,unlocked,entityVisible,facingEntity} from './maps.js';

export const xpFor=level=>level<2?0:Math.round(34*(level-1)**1.48);
export const settingsDefault={bgm:55,sfx:65,mute:false,speed:1,auto:false,minimap:true};
export const starter=(id,level=1)=>({
  id,level,xp:xpFor(level),sp:Math.max(0,level-1),hp:999,mp:999,
  known:heroes[id].skills.slice(0,2),gear:{},ranks:{},
});
export function stats(member){
  const h=heroes[member.id], grow=member.level-1;
  const current={hp:h.hp+grow*(member.id==='kian'?12:9),mp:h.mp+grow*(member.id==='neri'?5:3),
    atk:h.atk+grow*3,def:h.def+Math.floor(grow*1.8),spd:h.spd+grow};
  for(const id of Object.values(member.gear)){
    if(!items[id]?.stats)continue;
    for(const [key,n] of Object.entries(gearStats(items[id],member.ranks[id]??0)))current[key]+=n;
  }
  return current;
}
export function healAll(state){
  for(const member of state.party){
    const full=stats(member);
    member.hp=full.hp;
    member.mp=full.mp;
  }
}
export function newJourney(name, art){
  const [x,y]=maps.t0.spawn;
  const s={name:travelerName(name),art,map:'t0',x,y,face:[0,-1],lastTown:'t0',chapter:0,steps:0,repel:0,
    gold:95,inventory:{herb:5,ether:1,lantern:1,'e0-0':1},found:{herb:true,ether:true,lantern:true,'e0-0':true},
    visited:{t0:true},seen:{},flags:{},party:[starter('hero')],pending:[
      ['サビばあさん','村の大樹から、消えかけた火をこの皿に移したよ。東にある風根の祠の火も、もうじき消えそうだ。'],
      ['サビばあさん','村を出たら、北へ少し歩いて東の道に入るんだよ。祠で灯を見つけたら、この火皿をかざしておくれ。'],
    ],quests:{},victories:0,records:{},settings:{...settingsDefault}};
  s.party[0].gear.武器='e0-0';
  healAll(s);
  revealMap(s);
  return s;
}
export const personName=(state,h)=>h.id==='hero'?state.name:heroes[h.id].name;
export function give(state,id,n=1){
  state.inventory[id]=(state.inventory[id]??0)+n;
  state.found[id]=true;
}
export function spend(state,id,n=1){
  if((state.inventory[id]??0)<n)return false;
  state.inventory[id]-=n;
  if(!state.inventory[id])delete state.inventory[id];
  return true;
}
export function awardXp(member,xp){
  const start=member.level;
  member.xp+=xp;
  while(member.level<60&&member.xp>=xpFor(member.level+1)){
    const before=stats(member);
    member.level++;
    member.sp++;
    const after=stats(member);
    if(member.hp>0)member.hp=Math.min(after.hp,member.hp+after.hp-before.hp);
    member.mp=Math.min(after.mp,member.mp+after.mp-before.mp+2);
  }
  return member.level-start;
}
export function equippedCount(state,id){
  return state.party.filter(h=>Object.values(h.gear).includes(id)).length;
}
export function equip(state,h,id){
  const item=items[id];
  if(!item?.jobs?.includes(h.id)||equippedCount(state,id)>=(state.inventory[id]??0)){
    return false;
  }
  h.gear[item.slot]=id;
  h.hp=Math.min(h.hp,stats(h).hp);
  h.mp=Math.min(h.mp,stats(h).mp);
  return true;
}
export function learn(h,id){
  const index=heroes[h.id].skills.indexOf(id);
  const cost=index>4?2:1;
  if(index<0||h.level<index+1||h.sp<cost||h.known.includes(id))return false;
  h.known.push(id);
  h.sp-=cost;
  return true;
}
const townService=map=>map.mode==='town'||map.mode==='interior';
export function upgrade(state,h,id){
  const tier=maps[state.map].tier;
  if(!townService(maps[state.map])||!Object.values(h.gear).includes(id))return false;
  const rank=h.ranks[id]??0, price=35*(rank+1);
  if(rank>=3||state.gold<price||!spend(state,`m${tier}`,rank+1))return false;
  state.gold-=price;
  h.ranks[id]=rank+1;
  return true;
}
export function craft(state,recipe){
  if(!townService(maps[state.map])||!recipes.includes(recipe)||Object.entries(recipe.needs).some(([id,n])=>(state.inventory[id]??0)<n))return false;
  for(const [id,n] of Object.entries(recipe.needs))spend(state,id,n);
  give(state,recipe.out);
  return true;
}
export function tradeQuote(state,id,method,shop){
  const item=items[id], map=maps[state.map], owned=state.inventory[id]??0;
  if(!item?.price||item.type==='重要品'||!townService(map))return {unit:0,max:0};
  const stock=shopStock(map.tier)[shop];
  if(method==='buy'&&Array.isArray(stock)&&stock.includes(id)){
    return {unit:item.price,max:Math.min(Number.MAX_SAFE_INTEGER-owned,Math.floor(state.gold/item.price))};
  }
  if(method==='sell'){
    const unit=Math.floor(item.price/2);
    const unequipped=owned-equippedCount(state,id);
    return {unit,max:Math.max(0,Math.min(unequipped,Math.floor((Number.MAX_SAFE_INTEGER-state.gold)/unit)))};
  }
  return {unit:0,max:0};
}
const validTrade=(n,quote)=>Number.isSafeInteger(n)&&n>0&&n<=quote.max;
export function buy(state,id,shop,n=1){
  const quote=tradeQuote(state,id,'buy',shop);
  if(!validTrade(n,quote))return false;
  state.gold-=quote.unit*n;
  give(state,id,n);
  return true;
}
export function sell(state,id,n=1){
  const quote=tradeQuote(state,id,'sell');
  if(!validTrade(n,quote))return false;
  spend(state,id,n);
  state.gold+=quote.unit*n;
  return true;
}
export function buyAndEquip(state,id,shop,n,member){
  if(!state.party.includes(member)||!items[id]?.jobs?.includes(member.id))return false;
  if(!buy(state,id,shop,n))return false;
  return equip(state,member,id);
}

const roleWeights={
  hero:{hp:.45,mp:.72,atk:1.7,def:1.45,spd:.7},
  kian:{hp:.62,mp:.33,atk:1.53,def:2.22,spd:.43},
  neri:{hp:.29,mp:1.52,atk:1.83,def:.95,spd:1.18},
  towa:{hp:.41,mp:1.75,atk:.7,def:1.35,spd:1.08},
};
const takenByOthers=(state,member,id)=>state.party.reduce((n,h)=>n+(h!==member&&Object.values(h.gear).includes(id)?1:0),0);
const canAssign=(state,member,slot,id)=>slots.includes(slot)&&items[id]?.slot===slot&&items[id].jobs.includes(member.id)&&
  (state.inventory[id]??0)>takenByOthers(state,member,id);
export function recommendGear(state,member){
  const weights=roleWeights[member.id];
  function score(id){
    if(!id)return 0;
    return Object.entries(gearStats(items[id],member.ranks[id]??0)).reduce((n,[key,value])=>n+weights[key]*value,0);
  }
  const next={...member.gear};
  for(const id of Object.keys(state.inventory)){
    const slot=items[id].slot;
    if(slot&&canAssign(state,member,slot,id)&&score(id)>score(next[slot]))next[slot]=id;
  }
  return next;
}
export function equipBatch(state,member,plan){
  if(!state.party.includes(member)||Object.entries(plan).some(([slot,id])=>!canAssign(state,member,slot,id)))return false;
  member.gear={...plan};
  const full=stats(member);
  member.hp=Math.min(member.hp,full.hp);
  member.mp=Math.min(member.mp,full.mp);
  return true;
}
export function restoreWithItem(state,id,target,afterStatus=()=>{}){
  const item=items[id], full=target&&stats(target);
  if(!item?.effect||(state.inventory[id]??0)<=0)return false;
  if(item.effect==='repel'){
    state.repel=item.power;
  }else{
    if(!target||target.hp===0&&item.effect!=='revive'||item.effect==='revive'&&target.hp!==0)return false;
    if(item.effect==='heal')target.hp=Math.min(full.hp,target.hp+item.power);
    if(item.effect==='mp')target.mp=Math.min(full.mp,target.mp+item.power);
    if(item.effect==='revive')target.hp=Math.ceil(full.hp*item.power/100);
    if(item.effect==='cure')afterStatus();
  }
  spend(state,id);
  return true;
}

export function transition(state,to,at){
  const map=maps[to];
  const dest=at==='stair'?map.entities.find(e=>e.stair):null;
  [state.x,state.y]=dest?[dest.x,dest.y]:at??map.spawn;
  state.map=to;
  state.steps=0;
  resetFormation(state);
  if(map.mode==='town'){state.visited[to]=true;state.lastTown=to;}
  if(map.mode==='dungeon')state.visited[to]=true;
  revealMap(state);
  advanceErrands(state);
  return {type:'move',transition:true};
}
function recruit(state,tier){
  const data=recruits[tier];
  if(!data||state.party.some(h=>h.id===data.id))return null;
  const level=Math.max(1,state.party[0].level);
  const h=starter(data.id,level);
  const gear=`e${Math.max(0,tier-1)}-${data.id==='kian'?0:5}`;
  give(state,gear);
  h.gear.武器=gear;
  Object.assign(h,(({hp,mp})=>({hp,mp}))(stats(h)));
  state.party.push(h);
  state.pending=data.dialog.map(line=>[...line]);
  return {type:'dialog',changed:true};
}
export function defeat(state){
  state.gold=Math.floor(state.gold/2);
  healAll(state);
  transition(state,state.lastTown);
  state.pending=[['宿の主人','街道で倒れていたところを、灯火を辿った者が見つけたよ。手当ては済んだ。'],['','所持金が半分になった。']];
}
export function victory(state,battle){
  const tier=battle.tier;
  state.victories++;
  const report={xp:0,gold:0,loot:{},levels:[]};
  battle.enemies.forEach(enemy=>{
    const m=monsters[enemy.id];
    state.seen[m.id]=(state.seen[m.id]??0)+1;
    report.xp+=m.xp;report.gold+=m.gold;
    if(m.drop&&(battle.boss||battle.random()<.58))report.loot[m.drop]=(report.loot[m.drop]??0)+1;
    if(m.rare&&battle.random()<.035)report.loot[m.rare]=(report.loot[m.rare]??0)+1;
  });
  Object.entries(report.loot).forEach(([id,n])=>give(state,id,n));
  state.gold+=report.gold;
  for(const h of state.party){
    if(h.hp===0)h.hp=1;
    const gained=awardXp(h,report.xp);
    if(gained)report.levels.push([personName(state,h),h.level]);
  }
  if(battle.boss&&!state.flags[`b${tier}`]){
    state.flags[`b${tier}`]=true;
    state.chapter=Math.max(state.chapter,tier+1);
    if(tier===3)give(state,'boat');
    healAll(state);
    state.pending=[[regions[tier].seal,`${regions[tier].seal}を取り戻した。`],...afterBoss[tier].map(t=>['',t])];
    if(tier===7)state.pending.push(...epilogue.map(l=>['',l[0]]));
  }
  advanceErrands(state);
  return report;
}
function discuss(state,tier){
  const q=quests[tier];
  if(state.quests[tier]==='done')return {type:'dialog',lines:[[q.person,q.done]]};
  if(state.quests[tier]==='open'&&spend(state,q.want)){
    state.quests[tier]='done';
    if(state.tracked===`legacy-${tier}`)delete state.tracked;
    give(state,q.reward);
    state.gold+=30+tier*20;
    state.pending=[[q.person,q.done],['',`${items[q.reward].name}を手に入れた。`]];
    return {type:'dialog',changed:true};
  }
  state.quests[tier]='open';
  state.pending=[[q.person,q.open]];
  return {type:'dialog',changed:true};
}
const note=(name,message)=>({type:'dialog',lines:[[name,message]]});
export function interact(state){
  const map=maps[state.map];
  const [dx,dy]=state.face;
  const x=state.x+dx,y=state.y+dy;
  const entity=facingEntity(state);
  if(!entity){
    if(cell(map,x,y)!=='?')return {type:'none'};
    const flag=`${map.id}:${x}:${y}`;
    if(state.flags[flag])return {type:'none'};
    state.flags[flag]=true;
    state.records.secrets=(state.records.secrets??0)+1;
    return {...note('隠し通路','すすの切れ目に手を伸ばすと、石板が横へ滑った。'),changed:true};
  }
  const e=entity;
  switch(e.kind){
    case 'entrance':
      return enter(state,e);
    case 'exit':
      if(e.stair&&map.entities.some(g=>g.kind==='gate'&&!gateOpen(state,map,g.id)))return note('下層への扉','古い仕掛けが通路を押さえている。');
      return transition(state,e.to,e.at);
    case 'npc':
      return {type:'dialog',lines:e.lines};
    case 'quest':
      return discuss(state,map.tier);
    case 'recruit':
      return recruit(state,map.tier)??{type:'none'};
    case 'door':
      return transition(state,e.to);
    case 'commission':
      return {type:'commissions'};
    case 'lead': {
      const goal=discoverLead(state,e.errand,e.index);
      return goal?{...note(goal.name,goal.words),changed:true}:{type:'none'};
    }
    case 'shop':
      return {type:'shop',name:e.id,tier:map.tier};
    case 'chest':
      if(state.flags[e.id])return note('宝箱','ふたは開いている。');
      state.flags[e.id]=true;
      state.records.chests=(state.records.chests??0)+1;
      give(state,e.item,e.count);
      state.pending=[['宝箱',`${items[e.item].name} × ${e.count} を手に入れた。`]];
      return {type:'dialog',changed:true,chest:true};
    case 'lore':
      if(e.reveals&&!state.flags[e.reveals]){
        state.flags[e.reveals]=true;
        state.records.secrets=(state.records.secrets??0)+1;
        return {...note(e.name,e.text),changed:true};
      }
      if(e.secretSwitch&&!state.flags[e.secretSwitch]){
        state.flags[e.secretSwitch]=true;
        return {...note(e.name,e.text+' 石碑の裏のかんぬきを引いた。'),changed:true};
      }
      return note(e.name,e.text);
    case 'puzzle':
      return gateOpen(state,map)?note(e.name,'仕掛けはすでに動いている。'):{type:'puzzle'};
    case 'lever':
      if(state.flags[e.id])return note(e.name,'仕掛けはすでに動いている。');
      state.flags[e.id]=true;
      state.records.levers=(state.records.levers??0)+1;
      return {...note(e.name,'奥で石が動く音がした。'),changed:true};
    case 'gate':
      return note(e.name,'かんぬきが掛かっている。近くに仕掛けがありそうだ。');
    case 'boss':
      if(map.entities.some(g=>g.kind==='gate'&&!gateOpen(state,map,g.id)))return note('封印','灯火を包む封印が残っている。仕掛けを探そう。');
      return {type:'battle',tier:map.tier,boss:true};
    case 'spring':
      if(state.flags[e.id])return note(e.name,'水皿は空になった。');
      healAll(state);
      state.flags[e.id]=true;
      return {...note(e.name,'冷たい水でHPとMPが全回復した。'),changed:true};
    default: return {type:'none'};
  }
}
function enter(state,entity){
  if(!unlocked(state,entity.tier))return note(entity.name,'灯火の道がここまでは続いていない。');
  if(entity.to.startsWith('d')&&recruits[entity.tier]&&!state.party.some(h=>h.id===recruits[entity.tier].id)){
    return note(entity.name,`${regions[entity.tier].town}で、旅の仲間を探そう。`);
  }
  return transition(state,entity.to);
}
export function walk(state,dx,dy,random=Math.random){
  const map=maps[state.map], x=state.x+dx,y=state.y+dy;
  state.face=[dx,dy];
  const walkable=(tx,ty)=>passable(state,map,tx,ty);
  const move=(tx,ty,warp=false)=>{
    const [px,py]=[state.x,state.y];
    const previous=formation(state);
    state.x=tx;state.y=ty;
    revealMap(state);
    if(warp)resetFormation(state);
    else recordStep(state,px,py,previous);
  };
  const pressed=stoneAt(state,map,x,y)&&pushStone(state,map,dx,dy,walkable);
  if(!pressed&&!walkable(x,y))return {type:'blocked'};
  move(x,y);
  const solved=dungeonStep(state,map,dx,dy,walkable,move);
  if(dungeons[map.id]?.kind==='ice'&&(state.x!==x||state.y!==y))recordSlide(state,x-dx,y-dy);
  if(solved||pressed&&gateOpen(state,map))return {...note(dungeons[map.id].title,'仕掛けが動き、奥の扉が開いた。'),changed:true};
  const positionChanged=state.x!==x||state.y!==y;
  if(pressed||positionChanged)return {type:'move',changed:true};
  const entrance=map.entities.find(e=>e.x===x&&e.y===y&&entityVisible(state,e)&&(e.kind==='entrance'||e.kind==='exit'&&e.onStep!==false));
  if(entrance)return entrance.kind==='exit'?transition(state,entrance.to,entrance.at):enter(state,entrance);
  if(state.repel>0){state.repel--;return {type:'move'};}
  if(townService(map))return {type:'move'};
  const tier=map.tier??worldTier(x,y,state.chapter);
  const safe=map.mode==='field'&&cell(map,x,y)==='.';
  if(++state.steps<(safe?15:9))return {type:'move'};
  if(random()<(safe?.12:.24)||state.steps>=29){
    state.steps=0;
    return {type:'battle',tier,boss:false};
  }
  return {type:'move'};
}
export const canTravel=(state,id)=>Boolean(state.visited[id]&&(maps[id]?.mode==='town')&&state.party.some(h=>h.known.includes('return')));
export const towns=worldLocations.flatMap(([town],i)=>town?[`t${i}`]:[]);
export const achievements=[
  ['火皿を継ぐ者',s=>s.chapter>=1],['四人の歩幅',s=>s.party.length===4],['岐路を読む者',s=>s.records.secrets>=3],
  ['町の覚え書き',s=>Object.values(s.quests).filter(v=>v==='done').length===8],['夜明けを運ぶ者',s=>s.chapter>=8],
  ['星の番人',s=>s.chapter>=10],['博物誌の編者',s=>Object.keys(s.seen).length===Object.keys(monsters).length],
  ['道具の語り部',s=>Object.keys(s.found).length>=80],
];
