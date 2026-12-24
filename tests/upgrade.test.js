import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {maps,passable,services} from '../public/game/maps.js';
import {newJourney,walk,interact,transition,starter,healAll,give,buy,sell,craft,upgrade,defeat,canTravel} from '../public/game/state.js';
import {dungeons,gateOpen,operateDungeon,puzzleState,stoneAt} from '../public/game/dungeon.js';
import {formation} from '../public/game/formation.js';
import {loadGame,saveGame,saveKey} from '../public/game/save.js';
import {bookRecords,bookTotals,knownRegions,itemSources} from '../public/game/book-data.js';
import {startBattle,resolveRound,autoCommand} from '../public/game/battle.js';
import {recipes} from '../public/game/catalog.js';

const save=readFileSync(new URL('./fixtures/save-pre-1.1.json',import.meta.url),'utf8');
const legacyStorage=()=>{
  const data=new Map([[saveKey,save.trim()]]);
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
};

test('the published pre-1.1 save retains equipment, party, flags, book and travel',()=>{
  const storage=legacyStorage(),{state:s}=loadGame(storage);
  assert.equal(s.name,'ユキ');
  assert.equal(s.chapter,9);
  assert.equal(s.gold,892);
  assert.equal(s.party.length,4);
  assert.equal(s.party[0].gear.武器,'e0-0');
  assert.equal(s.inventory.r8,1);
  assert.equal(s.seen['f0-1'],0);
  assert.equal(s.quests[0],'done');
  assert.ok(s.flags['d0-0-5-10']);
  assert.ok(gateOpen(s,maps['d8-0']));
  assert.ok(canTravel(s,'t7'));
  const gold=s.gold;
  defeat(s);
  assert.equal(s.gold,Math.floor(gold/2));
  assert.equal(s.map,'t7');
  transition(s,'t0');
  assert.equal(formation(s).length,1);
  assert.equal(s.chapter,9);
  assert.equal(s.inventory.r8,1);
  assert.ok(saveGame(storage,s));
  assert.deepEqual(loadGame(storage).state,s);
});

test('four members follow a turn without duplicating tiles and reset at a door or defeat',()=>{
  const s=newJourney('ヒナ','ranger');
  s.party.push(starter('kian'),starter('neri'),starter('towa'));
  healAll(s);
  transition(s,'s0-4');
  for(const step of [[0,-1],[0,-1],[-1,0],[-1,0],[-1,0]])walk(s,...step);
  const result=formation(s);
  assert.deepEqual(result.map(e=>e.member.id),['hero','kian','neri','towa']);
  assert.equal(new Set(result.map(p=>`${p.x},${p.y}`)).size,4);
  for(let i=1;i<result.length;i++){
    const a=result[i],b=result[i-1];
    assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1);
    assert.ok(passable(s,maps[s.map],a.x,a.y));
  }
  walk(s,1,0);
  assert.equal(new Set(formation(s).map(p=>`${p.x},${p.y}`)).size,formation(s).length);
  transition(s,'world',[23,18]);
  give(s,'boat');
  walk(s,1,0);
  assert.equal(s.x,24);
  defeat(s);
  assert.equal(formation(s).length,1);
});

test('every storefront leads to a shopkeeper, preserves last town, and returns outdoors',()=>{
  const s=newJourney('アサ','ranger');
  for(let tier=0;tier<8;tier++){
    for(const [index,door] of maps['t'+tier].entities.filter(e=>e.kind==='door').entries()){
      transition(s,'t'+tier,[door.x,door.y+1]);s.face=[0,-1];
      assert.equal(interact(s).transition,true);
      assert.equal(s.map,`s${tier}-${index}`);
      assert.equal(s.lastTown,'t'+tier);
      const keeper=maps[s.map].entities.find(e=>e.kind==='shop');
      while(s.y>keeper.y+1)assert.equal(walk(s,0,-1).type,'move');
      assert.equal(interact(s).name,services[index]);
      assert.equal(interact(s).tier,tier);
      while(s.map.startsWith('s'))assert.equal(walk(s,0,1).type,'move');
      assert.deepEqual([s.map,s.x,s.y],['t'+tier,door.x,door.y+1]);
    }
  }
  transition(s,'s0-2');
  assert.ok(buy(s,'herb','道具屋'));
  assert.ok(sell(s,'herb'));
  transition(s,'s0-4');
  give(s,'m0',3);
  assert.ok(upgrade(s,s.party[0],'e0-0'));
  assert.ok(craft(s,recipes[0]));
});

test('puzzle reset restores an unsolved rock and a failed book sequence without touching rewards',()=>{
  const s=newJourney('アサ','ranger');
  const wind=maps['d0-1'];
  transition(s,wind.id,[1,8]);
  assert.equal(stoneAt(s,wind,2,8),true);
  walk(s,1,0);
  assert.equal(stoneAt(s,wind,3,8),true);
  operateDungeon(s,wind,'reset');
  assert.equal(stoneAt(s,wind,2,8),true);
  const library=maps['d2-1'];
  operateDungeon(s,library,1);
  assert.deepEqual(puzzleState(s,library).sequence,[1]);
  operateDungeon(s,library,0);
  assert.deepEqual(puzzleState(s,library).sequence,[]);
  for(const command of [1,2,0])operateDungeon(s,library,command);
  assert.ok(gateOpen(s,library));
  assert.deepEqual(operateDungeon(s,library,'reset'),{});
  assert.ok(gateOpen(s,library));
  assert.equal(s.inventory.herb,5);
  assert.equal(Object.keys(dungeons).length,10);
});

test('book shows 80 and 118 slots but does not disclose names or attributes of blank entries',()=>{
  const s=newJourney('ヒナ','miko');
  assert.deepEqual(bookTotals,{monsters:80,items:118});
  assert.ok(bookRecords(s,'monsters').every(entry=>entry.data===null));
  assert.equal(bookRecords(s,'monsters',{query:'原初'}).length,0);
  assert.equal(bookRecords(s,'monsters',{element:'光',region:'9'}).length,0);
  assert.ok(knownRegions(s).every(([region])=>region!=='9'));
  s.seen['f0-1']=0;
  s.seen['f0-0']=4;
  assert.equal(bookRecords(s,'monsters',{query:'こうもり'})[0].id,'f0-1');
  assert.equal(bookRecords(s,'monsters',{stage:'known'}).length,1);
  assert.equal(bookRecords(s,'monsters',{stage:'defeated',region:'0'}).length,1);
  assert.ok(bookRecords(s,'items',{type:'武器',stage:'known'}).some(e=>e.id==='e0-0'));
  assert.deepEqual(itemSources(s,'herb').shops,[['ヨスガ村','道具屋']]);
  assert.deepEqual(itemSources(s,'b9'),{});
});

test('combat events record the actual HP, affinity, miss and defence without altering turns',()=>{
  const s=newJourney('ヒナ','miko');
  const b=startBattle(s,0,true,()=>.65);
  const target=b.enemies[0];
  resolveRound(b,[{type:'skill',id:'ember',target:0}]);
  const event=b.events.find(e=>e.kind==='hit'&&e.side==='enemy');
  assert.equal(event.element,'火');
  assert.ok(event.affinity>1);
  assert.equal(target.maxHp-event.amount,target.hp);
  assert.equal(event.hp,target.hp);
  assert.match(b.log[event.line-1],/弱点/);
  resolveRound(b,[{type:'guard'}]);
  assert.ok(b.events.some(e=>e.kind==='guard'));
  const command=autoCommand(b,b.party[0]);
  resolveRound(b,[command]);
  assert.ok(b.log.length);
});
