import {errands,errandById} from './errand-data.js';
import {regions,quests} from './story.js';
import {maps} from './maps.js';
import {items,monsters} from './catalog.js';

export function available(state,q){
  return state.chapter>=q.chapter&&(!q.companion||state.party.some(h=>h.id===q.companion));
}
export function errandValue(state,goal){
  if(goal.kind==='hunt')return state.seen[goal.id]??0;
  if(goal.kind==='item')return state.inventory[goal.id]??0;
  if(goal.kind==='flag')return Number(Boolean(state.flags[goal.id]||goal.id.startsWith('gate-')&&state.flags['b'+maps[goal.map].tier]));
  return 0;
}
export function currentErrand(state,q){
  const record=state.errands?.[q.id];
  if(!record)return {status:'unstarted',goal:q.goals[0]};
  if(record.done)return {status:'done'};
  const goal=q.goals[record.step];
  if(goal)return {status:'active',goal};
  const missing=q.goals.find(g=>g.kind==='item'&&errandValue(state,g)<g.count);
  return missing?{status:'active',goal:missing}:{status:'ready'};
}
export function advanceErrands(state){
  let changed=false;
  for(const [id,record] of Object.entries(state.errands??{})){
    const q=errandById[id];
    if(!q||record.done)continue;
    while(record.step<q.goals.length){
      const goal=q.goals[record.step];
      if(goal.kind==='lead'||errandValue(state,goal)<(goal.count??1))break;
      record.step++;
      changed=true;
    }
  }
  return changed;
}
export function acceptErrand(state,id){
  const q=errandById[id];
  if(!q||state.map!==q.home||!available(state,q)||state.errands?.[id])return false;
  state.errands??={};
  state.errands[id]={step:0,done:false};
  advanceErrands(state);
  return true;
}
export function discoverLead(state,id,index){
  const record=state.errands?.[id], goal=errandById[id]?.goals[index];
  if(!record||record.done||record.step!==index||goal?.kind!=='lead'||state.map!==goal.map)return null;
  record.step++;
  advanceErrands(state);
  return goal;
}
export function claimErrand(state,id){
  const q=errandById[id];
  if(!q||state.map!==q.home||currentErrand(state,q).status!=='ready')return null;
  for(const goal of q.goals.filter(g=>g.kind==='item')){
    state.inventory[goal.id]-=goal.count;
    if(!state.inventory[goal.id])delete state.inventory[goal.id];
  }
  state.errands[id].done=true;
  if(state.tracked===id)delete state.tracked;
  state.gold+=q.gold;
  state.inventory[q.reward]=(state.inventory[q.reward]??0)+1;
  state.found[q.reward]=true;
  return q;
}
export const legacyId=tier=>'legacy-'+tier;
export function questList(state){
  const legacy=quests.flatMap((q,tier)=>tier<=state.chapter?[{
    ...q,id:legacyId(tier),home:'t'+tier,giver:q.person,request:q.open,gold:30+tier*20,end:q.done,legacy:true,
    status:state.quests[tier]==='done'?'done':state.quests[tier]==='open'?(state.inventory[q.want]?'ready':'active'):'unstarted',
    goal:{kind:'item',id:q.want,count:1,map:`d${tier}-0`},
  }]:[]);
  return [...legacy,...errands.filter(q=>available(state,q)).map(q=>({...q,...currentErrand(state,q)}))];
}
export function goalDescription(goal){
  if(!goal)return '';
  if(goal.kind==='hunt')return `${monsters[goal.id].name}を討伐`;
  if(goal.kind==='item')return `${items[goal.id].name}を集める`;
  if(goal.kind==='lead')return `${maps[goal.map].name}で手がかりを探す`;
  if(goal.id.startsWith('gate-'))return `${maps[goal.map].name}の仕掛けを解く`;
  if(goal.id.includes(':'))return `${maps[goal.map].name}の隠し通路を探す`;
  return `${regions[maps[goal.map].tier].site}の強敵を倒す`;
}
export function trackedQuest(state){
  if(!state.tracked)return null;
  const q=questList(state).find(quest=>quest.id===state.tracked&&quest.status!=='done'&&quest.status!=='unstarted');
  if(!q)return null;
  if(q.status==='ready'){
    const board=maps[q.home].entities.find(e=>e.kind===(q.legacy?'quest':'commission'));
    return {map:q.home,x:board?.x,y:board?.y,label:q.name+' · 報告する'};
  }
  const g=q.goal;
  const mechanism=g.kind==='flag'&&g.id.startsWith('gate-')?maps[g.map].entities.find(e=>e.kind==='puzzle'):null;
  return {map:g.map,x:g.x??mechanism?.x,y:g.y??mechanism?.y,label:q.name+' · '+goalDescription(g)};
}
