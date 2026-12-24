import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {items,slots,monsters,formations} from '../public/game/catalog.js';
import {sprites} from '../public/game/sprite-data.js';
import {maps,passable} from '../public/game/maps.js';
import {startBattle} from '../public/game/battle.js';
import {bookRecords} from '../public/game/book-data.js';
import {
  newJourney,transition,walk,interact,starter,healAll,give,victory,buy,sell,buyAndEquip,tradeQuote,recommendGear,equipBatch,stats,
} from '../public/game/state.js';
import {formation} from '../public/game/formation.js';
import {discoveredEntities,revealMap,cellIndex,mapDirection} from '../public/game/exploration.js';
import {errands} from '../public/game/errand-data.js';
import {acceptErrand,advanceErrands,claimErrand,currentErrand,questList,trackedQuest} from '../public/game/errands.js';
import {saveGame,loadGame,exportBackup,readBackup,restoreBackup,priorRestoreKey,saveKey} from '../public/game/save.js';

const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const fixture=name=>readFileSync(new URL('fixtures/'+name,import.meta.url),'utf8');
function memory(init={}){
  const data=new Map(Object.entries(init));
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
}
function party(){
  const s=newJourney('ルリ','ranger');
  s.party.push(starter('kian',8),starter('neri',8),starter('towa',8));
  healAll(s);
  return s;
}
function reach(s,x,y){
  const q=[[s.x,s.y]],seen=new Set([q[0].join()]);
  const map=maps[s.map];
  for(const [px,py] of q){
    if(Math.abs(px-x)+Math.abs(py-y)===1){
      s.x=px;s.y=py;s.face=[x-px,y-py];
      return;
    }
    for(const [dx,dy] of directions){
      const nx=px+dx,ny=py+dy,key=[nx,ny].join();
      if(!seen.has(key)&&passable(s,map,nx,ny)){seen.add(key);q.push([nx,ny]);}
    }
  }
  assert.fail(`No path to ${s.map} ${x},${y}`);
}

test('all 80 monster sheets are distinct, correctly sized PNGs and match the battle and book catalogs',()=>{
  const s=newJourney('ルリ','ranger');
  const hashes=new Set();
  for(const m of Object.values(monsters)){
    const bytes=readFileSync(new URL(`../public/assets/sprites/${m.art}.png`,import.meta.url));
    assert.equal(bytes.subarray(1,4).toString(),'PNG',m.id);
    const [w,h,frames]=sprites[m.art];
    assert.equal(bytes.readUInt32BE(16),w*frames);
    assert.equal(bytes.readUInt32BE(20),h);
    assert.equal(frames,12);
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
    const set=formations[m.tier];
    const n=set.findIndex(f=>f.includes(Number(m.id.at(-1))));
    const battle=startBattle(s,m.tier,m.pattern==='boss',()=>Math.max(0,n+.25)/set.length);
    assert.equal(battle.enemies.find(e=>e.id===m.id).art,m.art,m.id);
    if(m.pattern==='boss')assert.equal(maps[`d${m.tier}-1`].entities.find(e=>e.kind==='boss').art,m.art);
  }
  assert.equal(hashes.size,80);
  assert.equal(new Set(Object.values(monsters).map(m=>m.art)).size,80);
  assert.ok(bookRecords(s,'monsters').every(e=>e.data.art===monsters[e.id].art));
});

test('four party members remain visible during the reported series of reversals',()=>{
  const s=party();
  transition(s,'s0-4');
  for(const [dx,dy] of [[0,-1],[0,-1],[-1,0],[-1,0],[-1,0]])walk(s,dx,dy);
  for(const [dx,dy] of [[1,0],[-1,0],[1,0],[-1,0],[1,0],[1,0]]){
    assert.notEqual(walk(s,dx,dy).type,'blocked');
    const line=formation(s);
    assert.deepEqual(line.map(p=>p.member.id),['hero','kian','neri','towa']);
    for(const p of line)assert.ok(passable(s,maps[s.map],p.x,p.y));
    for(let i=1;i<line.length;i++){
      const distance=Math.abs(line[i].x-line[i-1].x)+Math.abs(line[i].y-line[i-1].y);
      assert.ok(distance===1||distance===0&&line[i].stacked);
    }
  }
});

test('exploration survives save and restore without exposing unseen chests and secret paths',()=>{
  const s=party(),map=maps['d0-0'],secret=cellIndex(map,10,10);
  transition(s,map.id);
  assert.ok(s.explored[map.id].includes(cellIndex(map,1,10)));
  assert.equal(s.explored[map.id].includes(secret),false);
  assert.equal(discoveredEntities(s).some(e=>e.kind==='chest'),false);
  walk(s,1,0);walk(s,1,0);walk(s,1,0);
  assert.ok(discoveredEntities(s).some(e=>e.kind==='chest'&&e.x===5));
  assert.equal(discoveredEntities(s).some(e=>e.kind==='chest'&&e.x===11),false);
  const storage=memory();
  saveGame(storage,s);
  const revived=loadGame(storage).state;
  assert.deepEqual(revived.explored,s.explored);
  assert.deepEqual(revived.face,[1,0]);
  assert.equal(revealMap(revived),false);
  transition(revived,'world',[5,19]);
  assert.equal(typeof mapDirection(revived),'number');
  assert.equal(discoveredEntities(revived).some(e=>e.hidden),false);
});

test('all 22 new quests can progress to a single reward and the eight old IDs remain',()=>{
  const records=party();records.chapter=10;
  assert.equal(questList(records).length,30);
  assert.deepEqual(questList(records).filter(q=>q.legacy).map(q=>q.id),Array.from({length:8},(_,i)=>'legacy-'+i));
  for(const q of errands){
    const s=party();s.chapter=q.chapter;
    transition(s,q.home);
    assert.ok(acceptErrand(s,q.id));
    s.tracked=q.id;
    assert.equal(acceptErrand(s,q.id),false);
    assert.ok(trackedQuest(s)?.label);
    for(const goal of q.goals){
      if(goal.kind==='lead'){
        const map=maps[goal.map];
        transition(s,goal.map);
        for(const e of map.entities.filter(e=>e.kind==='gate'))s.flags[e.id]=true;
        const shared=map.entities.filter(e=>e.x===goal.x&&e.y===goal.y&&e.kind!=='decor');
        assert.equal(shared.length,1,q.id);
        reach(s,goal.x,goal.y);
        const result=interact(s);
        assert.equal(result.lines[0][0],goal.name,q.id);
      }else if(goal.kind==='flag')s.flags[goal.id]=true;
      else if(goal.kind==='item')give(s,goal.id,goal.count);
      else{
        for(let i=0;i<goal.count;i++)victory(s,{tier:monsters[goal.id].tier,boss:false,random:()=>.99,enemies:[{id:goal.id}]});
      }
      advanceErrands(s);
    }
    assert.equal(currentErrand(s,q).status,'ready',q.id);
    transition(s,q.home);
    const gold=s.gold,itemsBefore=s.inventory[q.reward]??0;
    assert.equal(claimErrand(s,q.id).name,q.name);
    assert.equal(claimErrand(s,q.id),null);
    assert.equal(s.gold,gold+q.gold);
    assert.equal(s.inventory[q.reward],itemsBefore+1);
    assert.equal(currentErrand(s,q).status,'done');
    assert.equal(s.tracked,undefined);
  }
});

test('the companion arcs and epilogue requests stay locked until their conditions',()=>{
  const s=newJourney('ルリ','ranger');
  transition(s,'s1-3');
  s.chapter=1;
  assert.equal(acceptErrand(s,'kian-watch'),false);
  s.party.push(starter('kian'));
  healAll(s);
  assert.ok(acceptErrand(s,'kian-watch'));
  transition(s,'t7');
  s.chapter=7;
  assert.equal(acceptErrand(s,'last-embers'),false);
});

test('quantity limits, prices, immediately equipping and the equipment reserve are enforced',()=>{
  const s=party();transition(s,'s0-2');
  s.gold=37;
  assert.deepEqual(tradeQuote(s,'herb','buy','道具屋'),{unit:12,max:3});
  const inventory=s.inventory.herb;
  assert.equal(buy(s,'herb','道具屋',4),false);
  assert.equal(buy(s,'herb','道具屋',1.1),false);
  assert.ok(buy(s,'herb','道具屋',3));
  assert.equal(s.gold,1);
  assert.equal(s.inventory.herb,inventory+3);
  assert.ok(sell(s,'herb',2));assert.equal(s.gold,13);
  assert.equal(sell(s,'herb',inventory+2),false);
  assert.equal(sell(s,'lantern',1),false);
  assert.equal(sell(s,'e0-0',1),false);
  transition(s,'s0-0');s.gold=500;
  assert.equal(buyAndEquip(s,'e0-5','武器屋',1,s.party[1]),false);
  assert.equal(s.gold,500);
  assert.ok(buyAndEquip(s,'e0-5','武器屋',2,s.party[2]));
  assert.equal(s.party[2].gear.武器,'e0-5');
  assert.ok(sell(s,'e0-5',1));
  assert.equal(sell(s,'e0-5',1),false);
});

test('recommendations account for roles and never consume another member’s equipment or ranks',()=>{
  const s=party();
  give(s,'e0-5');give(s,'b0');give(s,'r0');
  const [,kian,mage,priest]=s.party;
  mage.gear.武器='e0-5';
  priest.gear.飾り='b0';
  const weaponPlan=recommendGear(s,priest);
  assert.equal(weaponPlan.武器,undefined);
  assert.equal(equipBatch(s,priest,{...weaponPlan,武器:'e0-5'}),false);
  const before=stats(mage);
  mage.ranks['e0-5']=2;
  const magePlan=recommendGear(s,mage);
  assert.ok(equipBatch(s,mage,magePlan));
  assert.equal(mage.ranks['e0-5'],2);
  assert.ok(stats(mage).mp>before.mp);
  assert.equal(priest.gear.飾り,'b0');
  assert.equal(magePlan.飾り,'r0');
  assert.equal(recommendGear(s,kian).飾り,undefined);
  assert.ok(Object.keys(mage.gear).every(k=>slots.includes(k)));
});

test('both old formats, portable JSON and rollback are safe through a failed write',()=>{
  for(const filename of ['save-pre-1.1.json','save-v1.1.json']){
    const old=fixture(filename);
    const stored=memory({[saveKey]:old});
    const legacy=loadGame(stored).state;
    assert.equal(legacy.party.length,4,filename);
    assert.ok(Object.keys(legacy.quests).length);
    assert.equal(readBackup(old).version,1);
    const moved=party();
    transition(moved,'t0');
    acceptErrand(moved,'orchard');
    const exported=exportBackup(moved,new Date('2026-05-23T01:02:03Z'));
    assert.match(exported.name,/継火の旅路_2026-05-23T01-02-03Z\.json/);
    assert.equal(readBackup(exported.text).version,2);
    assert.deepEqual(readBackup(exported.text).state,moved);
    const broken=exported.text.replace('ルリ','別人');
    assert.ok(restoreBackup(stored,broken).problem);
    assert.equal(stored.getItem(saveKey),old);
    const failing={getItem:stored.getItem,setItem:(key,value)=>{
      if(key===saveKey)throw new Error('quota');
      stored.setItem(key,value);
    }};
    assert.ok(restoreBackup(failing,exported.text).problem);
    assert.equal(stored.getItem(saveKey),old);
    assert.ok(restoreBackup(stored,exported.text).state);
    assert.equal(stored.getItem(priorRestoreKey),old);
    assert.deepEqual(loadGame(stored).state,moved);
    assert.ok(restoreBackup(stored,old).state);
    assert.deepEqual(loadGame(stored).state,legacy);
  }
});
