import {acceptErrand,claimErrand,errandValue,goalDescription,questList} from './errands.js';
import {maps} from './maps.js';
import {regions} from './story.js';
import {items} from './catalog.js';

const statusText={unstarted:'未受注',active:'進行中',ready:'報告できる',done:'達成済み'};
const innTalk={
  's1-3':{id:'kian',name:'キアン',early:'昔は夜番の交代を知らせる足音を聞き分けられた。この宿の床は、まだ同じ音がする。',
    late:'今ならあの門の灯を、町へ帰る人にも、ここを出てゆく人にも向けて置ける。'},
  's2-3':{id:'neri',name:'ネリ',early:'宿の帳面を見ると、名前の書き間違いをつい直したくなるの。あたしも昔はよく直されたけど。',
    late:'王の記録を書き写している。誰かの名前が消えたあとも、消されたことが残るように。'},
  's3-3':{id:'towa',name:'トワ',early:'夜の鐘は島まで届くそうです。船が戻らない日は、僕だけが聞いているような気がしていました。',
    late:'帰ってきた舟と、まだ帰ってこない舟のことを、港で聞いています。鐘を鳴らす前の小さな仕事です。'},
};
export function questUI(state,ui){
  const {panel,el,row,list,text,button,save,refresh,dialog,back,achievements}=ui;
  let filter='all';
  function journal(){
    panel('依頼と称号',body=>{
      const tabs=el('div','quest-tabs');
      for(const [id,label] of [['all','すべて'],['unstarted','未受注'],['active','進行中'],['done','達成済み']]){
        const tab=button(label,()=>{filter=id;journal();},'quest-tab');
        tab.setAttribute('aria-pressed',String(filter===id));
        tabs.append(tab);
      }
      body.append(tabs);
      const records=questList(state);
      const complete=records.filter(q=>q.status==='done').length;
      text(body,`達成 ${complete} / 30　　灯火の旅 ${Math.min(8,state.chapter)} / 8　　後日譚 ${Math.max(0,state.chapter-8)} / 2`,'hint');
      const selection=records.filter(q=>filter==='all'||filter===q.status||filter==='active'&&q.status==='ready');
      const rows=list(body);
      for(const q of selection){
        const title=state.tracked===q.id?'◆ '+q.name:q.name;
        rows.append(row(title,statusText[q.status],()=>detail(q.id,journal)));
      }
      if(!selection.length)text(body,'該当する依頼はありません。','hint');
      rows.append(row('称号と旅の記録','',titles));
    },back);
  }
  function titles(){
    panel('称号と旅の記録',body=>{
      text(body,`宝箱 ${state.records.chests??0}　隠し通路 ${state.records.secrets??0}　勝利 ${state.victories}`);
      for(const [name,earned] of achievements)body.append(el('div','record',earned(state)?`◆ ${name}`:`◇ ${name}`));
    },journal);
  }
  function board(){
    panel(maps[state.map].mode==='interior'?'宿の伝言':'依頼掲示板',body=>{
      const here=questList(state).filter(q=>!q.legacy&&q.home===state.map);
      if(!here.length)text(body,'新しい依頼はまだありません。','hint');
      const rows=list(body);
      for(const q of here)rows.append(row(q.name,statusText[q.status],()=>detail(q.id,board)));
      const talk=innTalk[state.map];
      if(talk&&state.party.some(p=>p.id===talk.id)){
        rows.append(row(talk.name+'と話す','',()=>dialog([[talk.name,state.chapter>=8?talk.late:talk.early]],false,board)));
      }
    });
  }
  function detail(id,from){
    const q=questList(state).find(q=>q.id===id);
    if(!q)return from();
    panel(q.name,body=>{
      const home=maps[q.home];
      const location=home.mode==='interior'?`${regions[home.tier].town}の${home.name}`:home.name;
      text(body,`${q.giver} · ${location} · ${statusText[q.status]}`,'quest-source');
      text(body,q.status==='done'?q.end:q.request);
      if((q.status==='active'||q.status==='unstarted')&&q.goal){
        const goal=q.goal;
        const label=goalDescription(goal);
        const count=goal.count;
        text(body,count?`${label}　${Math.min(count,errandValue(state,goal))} / ${count}`:label,'puzzle-status');
      }
      if(q.status==='ready')text(body,'依頼人に報告する。','puzzle-status');
      text(body,`報酬　${q.gold} G　${items[q.reward].name} × 1`,'hint');
      const actions=list(body);
      if(!q.legacy&&state.map===q.home&&q.status==='unstarted'){
        actions.append(row('引き受ける','',()=>{
          if(!acceptErrand(state,id))return;
          state.tracked??=id;
          save();refresh();detail(id,from);
        }));
      }
      if(!q.legacy&&state.map===q.home&&q.status==='ready'){
        actions.append(row('報告する','',()=>{
          if(!claimErrand(state,id))return;
          state.pending=[[q.giver,q.end],['依頼達成',`${q.gold} G と ${items[q.reward].name} を受け取った。`]];
          save();refresh();dialog(state.pending,true);
        }));
      }
      if(['active','ready'].includes(q.status)){
        const tracking=state.tracked===id;
        actions.append(row(tracking?'追跡をやめる':'地図で追跡','',()=>{
          if(tracking)delete state.tracked;
          else state.tracked=id;
          save();refresh();detail(id,from);
        }));
      }
    },from);
  }
  return {journal,board};
}
