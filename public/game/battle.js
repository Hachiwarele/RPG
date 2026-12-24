import {skills} from './story.js';
import {monsters,items,formations} from './catalog.js';
import {stats,personName,restoreWithItem} from './state.js';

const ailments=['毒','眠り','麻痺','沈黙'];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const alive=list=>list.filter(e=>e.hp>0);
const plain={type:'hit',name:'攻撃',power:0};
const defend={type:'guard',name:'防御',power:0};
export function startBattle(state,tier,boss=false,random=Math.random){
  const f=formations[tier];
  const ids=boss?[`b${tier}`]:f[Math.floor(random()*f.length)].map(n=>`f${tier}-${n}`);
  const enemies=ids.map((id,i)=>({...monsters[id],maxHp:monsters[id].hp,index:i,statuses:{}}));
  for(const e of enemies)state.seen[e.id]??=0;
  return {state,tier,boss,random,enemies,party:state.party.map((h,index)=>({h,index,statuses:{},side:'party'})),round:1,commands:[],log:[],events:[],outcome:null};
}
export const livingParty=b=>b.party.filter(p=>p.h.hp>0);
const name=(b,unit)=>unit.side?personName(b.state,unit.h):unit.name;
const powerOf=unit=>unit.side?stats(unit.h):unit;
const hpOf=unit=>unit.side?unit.h.hp:unit.hp;
const maxOf=unit=>unit.side?stats(unit.h).hp:unit.maxHp;
const modHp=(unit,value)=>{
  const box=unit.side?unit.h:unit;
  box.hp=clamp(box.hp+value,0,maxOf(unit));
};
const knows=(unit,id)=>unit.h.known.includes(id)&&unit.h.mp>=skills[id].mp&&(!unit.statuses.沈黙||skills[id].type==='hit');
const magic=type=>!['guard','hit','item'].includes(type);
export const usableSkill=(unit,id)=>Boolean(skills[id]&&skills[id].type!=='travel'&&knows(unit,id));
const recoveryTypes=['heal','revive','cure','buff'];
export function targetsFor(b,unit,action){
  if(action.type==='item'){
    const item=items[action.id];
    return b.party.filter(p=>item.effect==='revive'?p.h.hp===0:p.h.hp>0);
  }
  const skill=action.type==='skill'?skills[action.id]:plain;
  if(skill.self||skill.status==='庇護')return [unit];
  if(skill.type==='revive')return b.party.filter(p=>p.h.hp===0);
  return recoveryTypes.includes(skill.type)?livingParty(b):alive(b.enemies);
}
function elemental(target,skill){
  if(!skill.element)return 1;
  if(skill.element===target.weak)return 1.65;
  if(skill.element===target.resist)return .62;
  return 1;
}
function estimate(unit,target,move){
  const a=powerOf(unit), d=powerOf(target);
  const atk=a.atk*(unit.statuses.猛攻?1.32:1);
  const armor=d.def*(target.statuses.脆弱?.7:1);
  const type=move.type==='magic'?.53:.79;
  return Math.max(2,(atk*1.12+move.power-armor*type)*elemental(target,move));
}
export function autoCommand(b,unit,queued=[]){
  const known=unit.h.known.filter(id=>usableSkill(unit,id));
  const itemCount=id=>(b.state.inventory[id]??0)-queued.filter(cmd=>cmd?.type==='item'&&cmd.id===id).length;
  const unhealed=p=>!queued.some(cmd=>cmd&&((cmd.type==='item'&&cmd.target===p.index&&['revive','heal','mp','cure'].includes(items[cmd.id]?.effect))||
    (cmd.type==='skill'&&recoveryTypes.includes(skills[cmd.id]?.type)&&(skills[cmd.id].all||cmd.target===p.index))));
  const down=b.party.filter(p=>p.h.hp===0&&unhealed(p));
  if(down.length){
    const id=known.find(id=>skills[id].type==='revive');
    if(id)return {type:'skill',id,target:down[0].index};
    if(itemCount('feather')>0)return {type:'item',id:'feather',target:down[0].index};
  }
  const wounded=livingParty(b).filter(p=>unhealed(p)&&hpOf(p)/maxOf(p)<.46).sort((a,c)=>hpOf(a)/maxOf(a)-hpOf(c)/maxOf(c));
  if(wounded.length){
    const id=known.filter(id=>skills[id].type==='heal'&&!skills[id].self).sort((a,c)=>{
      const score=id=>Math.min(skills[id].power,maxOf(wounded[0])-hpOf(wounded[0]))*(skills[id].all?Math.min(wounded.length,3):1)-skills[id].mp*2;
      return score(c)-score(a);
    })[0];
    if(id)return {type:'skill',id,target:wounded[0].index};
    const pot=itemCount('tonic')>0?'tonic':itemCount('herb')>0?'herb':null;
    if(pot)return {type:'item',id:pot,target:wounded[0].index};
  }
  const afflicted=livingParty(b).find(p=>unhealed(p)&&ailments.some(a=>p.statuses[a]));
  if(afflicted){
    const id=known.find(id=>skills[id].type==='cure');
    if(id)return {type:'skill',id,target:afflicted.index};
    if(itemCount('antidote')>0)return {type:'item',id:'antidote',target:afflicted.index};
  }
  const mpLow=livingParty(b).find(p=>p.h.mp<5&&stats(p.h).mp>=30&&unhealed(p));
  if(b.boss&&mpLow&&itemCount('ether')>0)return {type:'item',id:'ether',target:mpLow.index};
  const threat=b.enemies.find(e=>e.statuses.溜め);
  if(threat&&!unit.statuses.加護&&hpOf(unit)/maxOf(unit)<.7){
    const id=known.find(id=>skills[id].status==='加護');
    if(id&&!queued.some(cmd=>cmd?.type==='skill'&&skills[cmd.id].status==='加護'))return {type:'skill',id,target:unit.index};
    return {type:'guard'};
  }
  let best={score:-Infinity,action:{type:'guard'}};
  const foes=alive(b.enemies);
  for(const [id,move] of [[null,plain],...known.filter(id=>['magic','hit'].includes(skills[id].type)).map(id=>[id,skills[id]])]){
    for(const target of foes){
      const victims=move.all?foes:[target];
      const score=victims.reduce((sum,e)=>sum+Math.min(estimate(unit,e,move),e.hp)+
        (estimate(unit,e,move)>=e.hp?8:0)+(move.status==='脆弱'&&b.boss&&!e.statuses.脆弱?19:0),0)-
        (move.mp??0)*(b.boss?1.05:2.35);
      if(score>best.score)best={score,action:id?{type:'skill',id,target:target.index}:{type:'attack',target:target.index}};
    }
  }
  return best.action;
}
function inscribe(b,value){b.log.push(value);}
function cue(b,unit,kind,details={}){
  b.events.push({line:b.log.length,side:unit.side??'enemy',index:unit.index,kind,hp:hpOf(unit),...details});
}
const statusKind=status=>['猛攻','加護','庇護'].includes(status)?'buff':'debuff';
function applyStatus(b,target,status,duration=3){
  if(!status)return;
  target.statuses[status]=duration;
  inscribe(b,`${name(b,target)}に${status}。`);
  cue(b,target,statusKind(status),{status});
}
function cast(b,unit,target,move){
  if(move.type==='guard')return;
  if(move.type==='heal'){
    const power=move.power+(unit.h.level-1)*3;
    const actual=Math.min(maxOf(target)-hpOf(target),power);
    modHp(target,actual);
    inscribe(b,`${name(b,target)}のHPが ${actual} 回復。`);
    cue(b,target,'heal',{amount:actual});
    return;
  }
  if(move.type==='revive'){
    modHp(target,Math.ceil(maxOf(target)*move.power/100));
    inscribe(b,`${name(b,target)}が立ち上がった。`);
    cue(b,target,'heal',{amount:hpOf(target)});
    return;
  }
  if(move.type==='cure'){
    ailments.forEach(status=>delete target.statuses[status]);
    inscribe(b,`${name(b,target)}の状態異常が消えた。`);
    cue(b,target,'buff');
    return;
  }
  if(move.type==='buff'){applyStatus(b,target,move.status,4);return;}
  if(move.type==='debuff'){
    if(b.random()<(target.pattern==='boss'?.36:.78))applyStatus(b,target,move.status);
    else inscribe(b,`${name(b,target)}には効かなかった。`);
    return;
  }
  const miss=move.type==='hit'?(target.pattern==='quick'?.13:.055):.025;
  if(b.random()<miss){inscribe(b,`${name(b,target)}がかわした。`);cue(b,target,'miss');return;}
  const crit=move.type==='hit'&&b.random()<.085;
  const scale=(target.statuses.防御?.48:1)*(target.statuses.加護?.73:1)*(crit?1.55:1);
  const damage=Math.max(1,Math.round(estimate(unit,target,move)*scale*(.91+b.random()*.18)));
  modHp(target,-damage);
  const affinity=elemental(target,move);
  inscribe(b,`${name(b,target)}に ${damage} ダメージ${crit?'！ 会心':affinity>1?'！ 弱点':affinity<1?'（耐性）':''}。`);
  cue(b,target,'hit',{element:move.element,amount:damage,critical:crit,affinity,powerful:move.powerful});
  if(target.statuses.眠り&&b.random()<.55)delete target.statuses.眠り;
  if(hpOf(target)>0&&move.status&&b.random()<(move.status==='脆弱'?.9:target.pattern==='boss'?.3:.58)){
    applyStatus(b,target,move.status);
  }
}
const bossTricks=[
  {cycle:5,at:0,name:'根の縄',type:'hit',status:'麻痺'},
  {cycle:3,at:2,name:'水門の押し返し',type:'hit',all:true,power:-4},
  {cycle:3,at:1,name:'返却印',type:'debuff',status:'沈黙'},
  {cycle:5,at:0,name:'塩のしぶき',type:'magic',element:'水',status:'毒',power:3},
  {cycle:3,at:2,name:'赤硝子の反射',type:'buff',status:'猛攻'},
  {cycle:3,at:1,name:'氷甲',type:'buff',status:'加護'},
  {cycle:5,at:4,name:'逆さの弔鐘',type:'debuff',status:'眠り',all:true},
  {cycle:4,at:0,name:'灰冠を捨てる',type:'buff',status:'猛攻',threshold:.58,once:true},
  {cycle:3,at:2,name:'消された署名',type:'magic',element:'闇',power:8,status:'沈黙'},
  {cycle:3,at:1,name:'白炉の再燃',type:'heal',threshold:.52,once:true},
];
function foeMove(b,foe){
  const phase=b.round+foe.index;
  if(foe.pattern==='boss'&&phase%4===2){
    foe.statuses.溜め=2;
    inscribe(b,`${foe.name}は力を溜めている……。`);
    cue(b,foe,'charge');
    return;
  }
  let move=plain;
  if(foe.pattern==='boss'&&foe.statuses.溜め){
    delete foe.statuses.溜め;
    move={type:'magic',name:['木枯らし','濁流','白紙の波','底潮','赤砂の陽','凍る夜','送り鐘','灰からの夜','名前のない波','星辰の落下'][foe.tier],
      power:7+Math.floor(foe.tier*1.8),element:foe.element,all:true,powerful:true};
  }else if(foe.pattern==='boss'){
    const trick=bossTricks[foe.tier];
    const ripe=phase%trick.cycle===trick.at&&(!trick.threshold||foe.hp/foe.maxHp<trick.threshold)&&(!trick.once||!foe.trickUsed);
    if(ripe&&(trick.type==='buff'||trick.type==='heal')&&(!foe.statuses.沈黙||trick.type==='buff')){
      foe.trickUsed=true;
      inscribe(b,`${foe.name}の${trick.name}。`);
      if(trick.type==='heal'){
        const before=foe.hp;
        modHp(foe,Math.floor(foe.maxHp*.16));
        cue(b,foe,'heal',{amount:foe.hp-before});
      }else applyStatus(b,foe,trick.status,3);
      return;
    }
    if(ripe&&trick.type!=='buff'&&trick.type!=='heal')move={power:0,...trick};
  }else if(foe.pattern==='spell'&&phase%3===0){
    move={type:'magic',name:`${foe.element}の火花`,power:5+foe.tier,element:foe.element};
  }else if(foe.pattern==='sweep'&&phase%3===0){
    move={type:'hit',name:'回り込み',power:-1,all:true};
  }else if(foe.pattern==='shell'&&phase%4===1){
    applyStatus(b,foe,'加護',2);return;
  }else if(foe.pattern==='ailment'&&phase%3===1){
    move={...plain,name:'不穏な一撃',status:foe.status};
  }
  if(foe.statuses.沈黙&&magic(move.type))move=plain;
  const party=livingParty(b), shield=party.find(p=>p.statuses.庇護);
  const victims=move.all?party:[shield??party[Math.floor(b.random()*party.length)]];
  inscribe(b,`${foe.name}の${move.name}。`);
  for(const p of victims)cast(b,foe,p,move);
}
function allyMove(b,unit,command){
  const destination=targetsFor(b,unit,command);
  const target=destination.find(t=>t.index===command.target)??destination[0];
  if(command.type==='item'){
    if(!target)return;
    const before=hpOf(target);
    if(restoreWithItem(b.state,command.id,target.h,()=>ailments.forEach(s=>delete target.statuses[s]))){
      inscribe(b,`${name(b,unit)}は${items[command.id].name}を使った。`);
      cue(b,target,hpOf(target)>before?'heal':'buff',{amount:hpOf(target)-before});
    }else inscribe(b,`${items[command.id].name}を使えなかった。`);
    return;
  }
  const move=command.type==='skill'&&usableSkill(unit,command.id)?skills[command.id]:plain;
  const valid=move===plain?alive(b.enemies):destination;
  const victims=move.all?valid:[valid.includes(target)?target:valid[0]].filter(Boolean);
  if(!victims.length)return;
  if(move.mp)unit.h.mp-=move.mp;
  inscribe(b,`${name(b,unit)}の${move.name}。`);
  for(const victim of victims)cast(b,unit,victim,move);
}
function setOutcome(b){
  if(livingParty(b).length===0)b.outcome='defeat';
  else if(alive(b.enemies).length===0)b.outcome='victory';
  return Boolean(b.outcome);
}
export function resolveRound(b,commands){
  if(b.outcome)return b.outcome;
  b.log=[];
  b.events=[];
  const queue=[...livingParty(b),...alive(b.enemies)].map(unit=>({unit,speed:powerOf(unit).spd+b.random()*3})).sort((a,c)=>c.speed-a.speed);
  for(const p of livingParty(b)){
    if(commands[p.index]?.type==='guard'&&!p.statuses.眠り&&!p.statuses.麻痺){
      p.statuses.防御=1;
      inscribe(b,`${name(b,p)}は身を守る。`);
      cue(b,p,'guard');
    }
  }
  for(const {unit} of queue){
    if(hpOf(unit)<=0)continue;
    if(unit.statuses.眠り||unit.statuses.麻痺&&b.random()<.57){
      inscribe(b,`${name(b,unit)}は${unit.statuses.眠り?'眠って':'痺れて'}動けない。`);
      continue;
    }
    if(unit.side){
      const command=commands[unit.index]??{type:'guard'};
      if(command.type==='guard')continue;
      allyMove(b,unit,command);
    }else foeMove(b,unit);
    if(setOutcome(b))return b.outcome;
  }
  for(const {unit} of queue){
    if(hpOf(unit)>0&&unit.statuses.毒){
      const poison=Math.max(1,Math.floor(maxOf(unit)*(unit.pattern==='boss'?.035:.075)));
      modHp(unit,-poison);
      inscribe(b,`${name(b,unit)}に毒ダメージ ${poison}。`);
      cue(b,unit,'hit',{amount:poison,element:'闇'});
    }
    for(const key of Object.keys(unit.statuses)){
      if(--unit.statuses[key]<=0)delete unit.statuses[key];
    }
  }
  b.round++;
  setOutcome(b);
  return b.outcome;
}
export function tryFlee(b){
  if(b.boss||b.outcome)return false;
  const party=livingParty(b), foe=alive(b.enemies);
  const diff=Math.max(...party.map(p=>stats(p.h).spd))-Math.max(...foe.map(e=>e.spd));
  if(b.random()<clamp(.62+diff*.022,.35,.87)){
    b.log=['逃げ道を見つけた。'];b.events=[];b.outcome='fled';return true;
  }
  resolveRound(b,[]);
  b.log.unshift('逃げ道を塞がれた。');
  b.events.forEach(event=>event.line++);
  return false;
}
