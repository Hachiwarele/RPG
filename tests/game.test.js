import {dungeons,gateOpen,operateDungeon,puzzleState} from '../public/game/dungeon.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newJourney,transition,interact,victory,defeat,stats,equip,learn,craft,upgrade,buy,sell,canTravel,healAll,awardXp,give,achievements,walk} from '../public/game/state.js';
import {maps,passable,worldLocations,facingEntity} from '../public/game/maps.js';
import {monsters,items,recipes,formations} from '../public/game/catalog.js';
import {recruits,regions,skills,heroes} from '../public/game/story.js';
import {startBattle,resolveRound,autoCommand,livingParty,tryFlee} from '../public/game/battle.js';
import {saveKey,saveGame,loadGame} from '../public/game/save.js';
import {sprites} from '../public/game/sprite-data.js';

const headings=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y)=>x+','+y;
function path(state,start,goal){
  const map=maps[state.map], q=[[...start,[]]], checked=new Set([key(...start)]);
  for(const [x,y,steps] of q){
    if(goal(x,y))return steps;
    for(const d of headings){
      const tx=x+d[0],ty=y+d[1];
      if(!checked.has(key(tx,ty))&&passable(state,map,tx,ty)){
        checked.add(key(tx,ty));q.push([tx,ty,[...steps,d]]);
      }
    }
  }
  return null;
}
function approach(state,entity){
  assert.ok(entity,`missing object in ${state.map}`);
  const map=maps[state.map];
  const start=[state.x,state.y];
  const route=path(state,start,(x,y)=>Math.abs(entity.x-x)+Math.abs(entity.y-y)===1);
  assert.ok(route,`No path in ${map.id} from ${start} to ${entity.kind} at ${entity.x},${entity.y}`);
  for(const [dx,dy] of route){
    assert.ok(passable(state,map,state.x+dx,state.y+dy));
    state.x+=dx;state.y+=dy;
  }
  state.face=[entity.x-state.x,entity.y-state.y];
  return interact(state);
}
function randomSeed(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function automate(battle,limit=100){
  for(let i=0;i<limit&&!battle.outcome;i++){
    const cmds=[];
    for(const p of livingParty(battle))cmds[p.index]=autoCommand(battle,p,cmds);
    resolveRound(battle,cmds);
  }
  return battle.outcome;
}
function object(state,kind){return maps[state.map].entities.find(e=>e.kind===kind);}
function goTo(state,x,y){
  const steps=path(state,[state.x,state.y],(tx,ty)=>tx===x&&ty===y);
  assert.ok(steps,`No path in ${state.map} to ${x},${y}`);
  for(const [dx,dy] of steps){state.x+=dx;state.y+=dy;}
}
function unlockFloor(state){
  const map=maps[state.map], gate=object(state,'gate');
  if(!gate||gateOpen(state,map,gate.id))return;
  const puzzle=dungeons[map.id];
  if(!puzzle){
    const switcher=object(state,'lever')??object(state,'lore');
    assert.equal(approach(state,switcher).type,'dialog');
  }else{
    assert.equal(approach(state,object(state,'puzzle')).type,'puzzle');
    const commands={
      'd1-0':['forward','confirm'],'d2-1':[1,2,0],'d3-0':['wait','rope'],'d4-0':['forward','forward'],
      'd6-0':[1,0,0],'d7-1':[2,1,0],'d9-0':['left','right','right'],
    }[map.id];
    if(commands)for(const command of commands)assert.ok(operateDungeon(state,map,command).changed);
    if(map.id==='d0-1'){
      goTo(state,1,8);
      assert.notEqual(walk(state,1,0).type,'blocked');
      walk(state,1,0);
    }
    if(map.id==='d5-0'){
      goTo(state,2,7);
      walk(state,1,0);
      assert.deepEqual([state.x,state.y],[6,7]);
    }
    if(map.id==='d8-0'){
      goTo(state,2,7);walk(state,0,-1);
      assert.deepEqual([state.x,state.y],[8,7]);
      goTo(state,5,7);walk(state,0,-1);
      assert.deepEqual([state.x,state.y],[12,7]);
    }
  }
  assert.ok(state.flags[gate.id],map.id);
}

test('catalog contains distinct encounters, usable gear and 30 class skills',()=>{
  assert.equal(Object.keys(monsters).length,80);
  assert.equal(new Set(Object.values(monsters).map(e=>e.name)).size,80);
  assert.ok(Object.keys(items).length>=100);
  assert.equal(Object.keys(skills).length,30);
  Object.values(monsters).forEach(m=>{
    assert.ok(sprites[m.art]);
    assert.ok(items[m.drop]);
    if(m.rare)assert.ok(items[m.rare]);
  });
  formations.forEach((sets,i)=>sets.flat().forEach(n=>assert.ok(monsters[`f${i}-${n}`])));
  Object.values(maps).forEach(m=>assert.ok(m.grid.every(row=>row.length===m.grid[0].length),m.id));
});

test('the routes, switches and battles permit a complete journey through both superbosses',()=>{
  const state=newJourney('ユキ','miko');
  const random=randomSeed(18631);
  for(let tier=0;tier<10;tier++){
    const [town,site]=worldLocations[tier];
    if(town){
      const prev=worldLocations[Math.max(0,tier-1)][1];
      transition(state,'world',tier===0?town:prev);
      assert.ok(path(state,[state.x,state.y],(x,y)=>x===town[0]&&y===town[1]),`world → t${tier}`);
      transition(state,`t${tier}`);
      if(recruits[tier]){
        assert.equal(approach(state,object(state,'recruit')).type,'dialog');
        assert.equal(state.party.at(-1).id,recruits[tier].id);
      }
      state.pending=[];
      buy(state,'ether','道具屋');
      buy(state,'tonic','道具屋');
      for(const h of state.party){
        const gear=`e${tier}-${['hero','kian'].includes(h.id)?0:5}`;
        buy(state,gear,'武器屋');equip(state,h,gear);
        for(const n of ['2','3']){
          const armor=`e${tier}-${n}`;
          buy(state,armor,'防具屋');equip(state,h,armor);
        }
      }
      healAll(state);
      transition(state,'world',town);
    }else transition(state,'world',worldLocations[tier-1][1]);
    if(tier===8)assert.equal(approach(state,object(state,'lore')).changed,true);
    assert.ok(path(state,[state.x,state.y],(x,y)=>x===site[0]&&y===site[1]),`world → d${tier}`);
    assert.equal(approach(state,maps.world.entities.find(e=>e.to===`d${tier}-0`)).type,'move');
    assert.equal(state.map,`d${tier}-0`);
    unlockFloor(state);
    const stair=maps[state.map].entities.find(e=>e.stair);
    assert.equal(approach(state,stair).type,'move');
    assert.equal(state.map,`d${tier}-1`);
    unlockFloor(state);
    for(const h of state.party){
      for(const id of [...heroes[h.id].skills].reverse())learn(h,id);
    }
    const encounterCount=[5,6,6,6,7,7,7,7,8,8][tier];
    for(let n=0;n<encounterCount;n++){
      const b=startBattle(state,tier,false,random);
      assert.equal(automate(b),'victory',`ordinary fight ${tier}.${n}; party ${state.party.map(h=>h.level+':'+h.hp)}`);
      victory(state,b);
    }
    const healingSpring=object(state,'spring');
    if(healingSpring)approach(state,healingSpring);
    const boss=approach(state,object(state,'boss'));
    assert.equal(boss.type,'battle');
    const b=startBattle(state,boss.tier,true,random);
    assert.equal(automate(b,35),'victory',`boss ${tier}; party ${state.party.map(h=>h.level+':'+h.hp)}`);
    victory(state,b);
    assert.equal(state.chapter,tier+1);
    assert.equal(state.inventory[`b${tier}`],1);
    assert.ok(state.pending[0][1].includes(regions[tier].seal));
    if(tier===7)assert.ok(state.pending.some(([,line])=>line.includes('春の初め')));
    if(tier===3)assert.equal(state.inventory.boat,1);
  }
  assert.equal(state.party.length,4);
  assert.ok(achievements.find(([name])=>name==='星の番人')[1](state));
});

test('chests, quests and springs are single-use and locked terrain cannot be crossed on foot',()=>{
  const state=newJourney('アサ','ranger');
  transition(state,'d0-0');
  const chest=object(state,'chest');
  approach(state,chest);
  const count=state.inventory[chest.item];
  approach(state,chest);
  assert.equal(state.inventory[chest.item],count);
  assert.equal(state.records.chests,1);
  transition(state,'t0');
  assert.equal(approach(state,object(state,'quest')).type,'dialog');
  give(state,'m0',3);
  approach(state,object(state,'quest'));
  assert.equal(state.quests[0],'done');
  assert.equal(state.inventory.m0,2);
  approach(state,object(state,'quest'));
  assert.equal(state.inventory.m0,2);
  state.chapter=4;
  transition(state,'world',worldLocations[3][0]);
  const route=()=>path(state,[state.x,state.y],(x,y)=>x===35&&y===25);
  assert.equal(route(),null);
  give(state,'boat');
  assert.ok(route());
});

test('buy, equip, compare, strengthen, craft and sell maintain inventory and stats',()=>{
  const s=newJourney('リン','knight'),h=s.party[0];
  const original=stats(h);
  assert.ok(buy(s,'e0-1','防具屋'));
  assert.ok(equip(s,h,'e0-1'));
  assert.ok(stats(h).def>original.def);
  give(s,'m0',3);
  assert.ok(upgrade(s,h,'e0-1'));
  assert.equal(stats(h).def,original.def+7);
  assert.ok(!sell(s,'e0-1'));
  assert.ok(craft(s,recipes[0]));
  assert.equal(s.inventory.tonic,1);
  assert.ok(sell(s,'tonic'));
  assert.equal(s.inventory.tonic,undefined);
  awardXp(h,850);
  assert.ok(learn(h,'radiant'));
  assert.ok(!learn(h,'radiant'));
  assert.ok(!canTravel(s,'t0'));
});

test('boss cannot be escaped and a wipe restores the last town with half the gold',()=>{
  const s=newJourney('アサ','ranger');
  transition(s,'d0-0');
  s.chapter=3;s.gold=141;s.party[0].hp=1;
  const original={...s.inventory};
  const b=startBattle(s,5,true,()=>.5);
  assert.equal(tryFlee(b),false);
  for(let i=0;i<4&&!b.outcome;i++)resolveRound(b,[{type:'guard'}]);
  assert.equal(b.outcome,'defeat');
  defeat(s);
  assert.equal(s.gold,70);
  assert.deepEqual(s.inventory,original);
  assert.equal(s.map,'t0');
  assert.equal(s.party[0].hp,stats(s.party[0]).hp);
  assert.equal(s.chapter,3);
});

test('elemental weaknesses and silence affect actual combat resolution',()=>{
  const s=newJourney('アサ','ranger');
  const b=startBattle(s,0,true,()=>.5);
  const enemy=b.enemies[0];
  assert.equal(enemy.weak,'火');
  const before=enemy.hp, mp=s.party[0].mp;
  resolveRound(b,[{type:'skill',id:'ember',target:0}]);
  assert.ok(enemy.hp<before);
  assert.equal(s.party[0].mp,mp-3);
  assert.ok(b.log.some(line=>line.includes('弱点')));
  b.party[0].statuses.沈黙=3;
  resolveRound(b,[{type:'skill',id:'ember',target:0}]);
  assert.equal(s.party[0].mp,mp-3);
});

test('autosave restores exact progress, recovers a corrupted record and protects a future version',()=>{
  const s=newJourney('アサ','ranger');
  const store=new Map(), storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  assert.ok(saveGame(storage,s));
  const previous=s.gold;
  s.gold+=13;
  assert.ok(saveGame(storage,s));
  assert.deepEqual(loadGame(storage).state,s);
  store.set(saveKey,'{');
  assert.equal(loadGame(storage).state.gold,previous);
  assert.match(loadGame(storage).problem,/予備/);
  store.set(saveKey,'{"version":500}');
  assert.equal(loadGame(storage).readonly,true);
  assert.equal(saveGame(storage,s),false);
  assert.equal(saveGame({getItem:()=>null,setItem:()=>{throw new Error('full');}},s),false);
});

test('movement updates facing while a terrain collision does not change position',()=>{
  const s=newJourney('アサ','ranger');
  transition(s,'world',[2,2]);
  assert.equal(walk(s,-1,0,()=>0).type,'blocked');
  assert.deepEqual([s.x,s.y],[2,2]);
  assert.deepEqual(s.face,[-1,0]);
});

test('town exit and world entrances work through normal walking controls',()=>{
  const s=newJourney('アサ','ranger');
  for(const [dx,dy] of [[0,1],[0,-1],[0,-1],[1,0],[1,0],[1,0],[1,0],[0,-1]])walk(s,dx,dy,()=>.99);
  assert.equal(s.map,'d0-0');
});

test('treasure, levers and facilities are reachable once the necessary routes are open',()=>{
  const s=newJourney('アサ','ranger');
  s.chapter=10;
  for(const map of Object.values(maps).filter(m=>m.mode!=='field')){
    transition(s,map.id);
    for(const e of map.entities.filter(e=>e.kind==='gate'))s.flags[e.id]=true;
    for(const [y,row] of map.grid.entries())for(const [x,tile] of row.entries()){
      if(tile==='?')s.flags[`${map.id}:${x}:${y}`]=true;
    }
    for(const e of map.entities){
      assert.ok(path(s,map.spawn,(x,y)=>Math.abs(e.x-x)+Math.abs(e.y-y)<=1),`${map.id} at (${e.x},${e.y}): ${e.kind}`);
    }
  }
});

test('old save names with a broken character are repaired without losing progress',()=>{
  const s=newJourney('ヒナ','miko');
  const stored=new Map();
  const storage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
  s.name='ヒナ\uD83D';
  s.gold=217;
  saveGame(storage,s);
  assert.equal(loadGame(storage).state.name,'ヒナ');
  assert.equal(loadGame(storage).state.gold,217);
  const name=newJourney('  は\u3099'.trim()+'ア'.repeat(15),'miko').name;
  assert.equal(name,'ば'+'ア'.repeat(11));
  assert.equal(newJourney('🌱'.repeat(12),'miko').name,'🌱'.repeat(12));
});

test('the current field target matches the available companion interaction',()=>{
  const s=newJourney('アサ','ranger');
  transition(s,'t1');
  const recruit=maps.t1.entities.find(e=>e.kind==='recruit');
  s.x=recruit.x;
  s.y=recruit.y+1;
  s.face=[0,-1];
  assert.equal(facingEntity(s).kind,'recruit');
  assert.equal(facingEntity(s).name,'キアン');
  assert.equal(interact(s).changed,true);
  assert.equal(facingEntity(s).kind,'quest');
  assert.equal(facingEntity(s).name,'キアン');
});
