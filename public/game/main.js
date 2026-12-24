import {backupSettings} from './backup-ui.js';
import {transactionPanel,recommendationPanel} from './market-ui.js';
import {mapWidget,updateMapWidget,expandedMap} from './map-ui.js';
import {questUI} from './quest-ui.js';
import {trackedQuest,advanceErrands} from './errands.js';
import {revealMap} from './exploration.js';
import {createJournal} from './book.js';
import {dungeons,dungeonOptions,operateDungeon} from './dungeon.js';
import {cuePosition} from './battle-art.js';
import {heroes,skills,regions,quests} from './story.js';
import {items,recipes,shopStock,gearStats,slots} from './catalog.js';
import {maps,facingEntity} from './maps.js';
import {
  newJourney,stats,personName,learn,equip,upgrade,craft,tradeQuote,equippedCount,restoreWithItem,
  transition,walk,interact,defeat,victory,canTravel,towns,achievements,xpFor,healAll,settingsDefault,
} from './state.js';
import {startBattle,targetsFor,usableSkill,autoCommand,livingParty,resolveRound,tryFlee} from './battle.js';
import {loadGame,saveGame} from './save.js';
import {renderField,renderBattle,renderTitle,previewSprite,renderWorldChart} from './render.js';
import {createSound} from './audio.js';

const $=id=>document.getElementById(id);
const scene=$('scene'),overlay=$('overlay'),canvas=$('view'),paint=canvas.getContext('2d');
const consoleUI=$('console'),saveIndicator=$('save-indicator'),objective=$('objective');
paint.imageSmoothingEnabled=false;
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
const preferenceKey='legacy-of-the-flame.settings';
let profile={...settingsDefault};
try{
  const saved=JSON.parse(storage.getItem(preferenceKey));
  if(saved){
    for(const k of ['bgm','sfx'])if(Number.isInteger(saved[k])&&saved[k]>=0&&saved[k]<=100)profile[k]=saved[k];
    for(const k of ['mute','auto','minimap'])if(typeof saved[k]==='boolean')profile[k]=saved[k];
    if([1,2,3].includes(saved.speed))profile.speed=saved.speed;
  }
}catch{}
let loaded=loadGame(storage),state=null,battle=null,dialog=null,page=null;
let locked=false,autoTimer=0,resolution=0,progressTimer=0;
const sound=createSound(()=>profile);
const appearances=['ranger','knight','miko','minstrel'];
const statNames={hp:'HP',mp:'MP',atk:'攻撃',def:'防御',spd:'素早さ'};
function el(tag,cls,content){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(content!==undefined)e.textContent=content;
  return e;
}
function button(label,fn,cls,disabled=false){
  const b=el('button',cls,label);
  b.type='button';b.disabled=disabled;
  b.addEventListener('click',()=>{sound.unlock();fn();});
  return b;
}
function row(label,detail,fn,disabled=false){
  const b=button('',fn,'row',disabled);
  b.append(el('span','',label));
  if(detail)b.append(el('span','',detail));
  return b;
}
function list(body,columns=false){
  const box=el('div',columns?'list cols':'list');
  body.append(box);
  return box;
}
function text(parent,content,cls){parent.append(el('p',cls,content));}
function msg(content,warn=false){
  saveIndicator.textContent=content;
  saveIndicator.toggleAttribute('data-warn',warn);
}
function persist(){
  if(!state)return;
  if(loaded.readonly||!saveGame(storage,state)){msg('保存できません。端末の空き容量とブラウザ設定を確認してください。',true);return;}
  msg('◆ 端末に保存済み');
}
function updateSoundButton(){
  const control=$('sound-toggle');
  control.setAttribute('aria-pressed',String(profile.mute));
  control.textContent=profile.mute?'消音中':'音声';
  control.setAttribute('aria-label',profile.mute?'消音を解除':'消音');
  control.title=control.getAttribute('aria-label');
}
function saveProfile(){
  try{storage.setItem(preferenceKey,JSON.stringify(profile));}catch{msg('設定を保存できません。',true);}
  if(state){state.settings={...profile};if(!battle)persist();}
  updateSoundButton();
  sound.update();
}
function closePanel(){
  page=null;overlay.replaceChildren();overlay.hidden=true;
}
function panel(title,build,onBack){
  page={back:onBack??closePanel};
  overlay.className='overlay';
  overlay.hidden=false;
  overlay.replaceChildren();
  const box=el('section','panel'),header=el('header','panel-head'),body=el('div','panel-body');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',title);
  const close=button('×',()=>page?.back());
  close.setAttribute('aria-label','閉じる');
  header.append(el('h2','',title),close);
  box.append(header,body);overlay.append(box);
  build(body);
  const focus=body.querySelector('input:not(:disabled),button:not(:disabled)');
  if(matchMedia('(pointer:fine)').matches&&focus?.tagName==='BUTTON')focus.focus({preventScroll:true});
  return body;
}
function showTitle(){
  closePanel();dialog=null;state=null;battle=null;
  clearTimeout(progressTimer);
  ++resolution;locked=false;clearTimeout(autoTimer);
  consoleUI.hidden=true;
  objective.hidden=true;
  sound.scene('field');
  scene.replaceChildren();
  const title=el('section','title'),logo=el('div','title-lockup');
  const mark=el('span','title-mark','◆');mark.setAttribute('aria-hidden','true');
  logo.append(mark,el('h1','','継火の旅路'),el('p','subtitle','LEGACY OF THE FLAME'));
  const entries=el('div','title-list');
  if(loaded.state){
    const resume=button('旅をつづける',()=>{
      const saved=loaded.state;
      panel('旅の記録',body=>{
        text(body,`${saved.name}　Lv${saved.party[0].level}　·　${maps[saved.map].name}`);
        text(body,`本編 ${Math.min(saved.chapter,8)} / 8　　${saved.gold} G　　仲間 ${saved.party.length} 人`,'hint');
        list(body).append(row('記録を開く','',()=>{
          state=saved;
          profile={...state.settings,...profile};
          state.settings={...profile};
          closePanel();
          showField();
          if(state.pending.length)showDialog(state.pending,true);
        }));
      });
    });
    resume.setAttribute('aria-label','旅をつづける');
    resume.dataset.default='';entries.append(resume);
  }
  const start=button('はじめから',()=>{
    if(loaded.state||loaded.readonly){
      panel('新しい旅',body=>{
        text(body,loaded.readonly?'この端末の記録は別のバージョンで保存されています。':'新しい旅を始めると、現在の旅の続きは上書きされます。');
        list(body).append(row('新しい旅を始める','',createHero,loaded.readonly));
      });
    }else createHero();
  });
  start.setAttribute('aria-label','はじめから');
  if(!loaded.state)start.dataset.default='';
  entries.append(start,button('設定',()=>settings(closePanel)));
  title.append(logo,entries);scene.append(title);
  if(loaded.problem)msg(loaded.problem,true);
  else msg('Ver. 1.2');
}
function createHero(){
  let art='ranger';
  panel('旅人を選ぶ',body=>{
    const form=el('form');
    const label=el('label','form-label','名前'),input=el('input');
    input.type='text';input.maxLength=48;input.placeholder='アサ';input.autocomplete='off';input.name='hero-name';
    label.append(input,el('small','hint','12文字まで。空欄ならアサ。'));
    const looks=el('div','appearances');
    for(const [i,key] of appearances.entries()){
      const b=button('',()=>{
        art=key;
        for(const x of looks.children)x.setAttribute('aria-pressed',String(x===b));
      });
      b.setAttribute('aria-label',['森の旅人','緋羽の旅人','鈴の旅人','歌の旅人'][i]);
      b.setAttribute('aria-pressed',String(key===art));
      const c=el('canvas','sprite-preview');c.width=c.height=50;b.append(c);looks.append(b);previewSprite(c,key);
    }
    const go=el('button','row','旅立つ');go.type='submit';
    form.append(label,looks,go);body.append(form);
    form.addEventListener('submit',event=>{
      event.preventDefault();sound.unlock();
      state=newJourney(input.value,art);
      state.settings={...profile};
      loaded={state};
      closePanel();persist();showField();showDialog(state.pending,true);
    });
  });
}
function bar(name,current,max,type){
  const line=el('div',`barline ${type}`);
  const meter=el('i');meter.style.setProperty('--value',`${Math.round(100*current/max)}%`);
  meter.setAttribute('role','meter');meter.setAttribute('aria-label',name);
  meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',max);meter.setAttribute('aria-valuenow',current);
  line.append(el('span','',name),meter,el('small','',current));
  return line;
}
function ribbon(actor=-1){
  const root=el('div','party-ribbon');
  root.style.setProperty('--members',state.party.length);
  for(const [i,h] of state.party.entries()){
    const st=stats(h), unit=battle?.party[i];
    const block=el('div',i===actor?'member chosen-actor':'member');
    const head=el('div','member-head',personName(state,h));
    head.append(el('span','',h.hp<=0?'戦闘不能':`Lv${h.level}`));
    if(unit)head.append(statusTags(unit.statuses));
    block.title=`HP ${h.hp}/${st.hp} MP ${h.mp}/${st.mp} EXP ${h.xp}/${xpFor(h.level+1)}`;
    block.append(head,bar('HP',h.hp,st.hp,'hp'),bar('MP',h.mp,st.mp,'mp'));root.append(block);
  }
  return root;
}
function showField(){
  const map=maps[state.map];
  const heading=el('div','field-heading');
  const action=button('',confirm,'field-action');
  heading.append(el('div','zone',map.name),action);
  revealMap(state);
  const mapControl=mapWidget(el,button,()=>nearby());
  mapControl.hidden=!profile.minimap;
  scene.replaceChildren(heading,ribbon(),mapControl);
  updateFieldAction();
  updateMapWidget(mapControl,state,trackedQuest(state));
  consoleUI.hidden=false;
  objective.hidden=false;
  objective.textContent=trackedQuest(state)?.label??goal();
  sound.scene(map.mode==='interior'?'town':map.mode);
  drawFrame(Math.floor(performance.now()/164));
}
function updateFieldAction(){
  const action=scene.querySelector('.field-action');
  if(!action)return;
  const target=facingEntity(state);
  const label=target?.name??(target?.kind==='chest'?(state.flags[target.id]?'開いた宝箱':'宝箱'):'');
  action.hidden=!label;
  if(label&&action.textContent!==label){
    action.textContent=label;
    action.setAttribute('aria-label',label);
  }
}
function showDialog(lines,persistent=false,after){
  if(!lines.length){after?.();return;}
  if(overlay.hidden===false)closePanel();
  dialog={lines:[...lines],persistent,after};
  drawDialog();
}
function drawDialog(){
  overlay.replaceChildren();overlay.hidden=false;overlay.className='overlay dialog-back';
  const [who,sentence]=dialog.lines[0];
  const node=button('',advance,'dialog');
  node.setAttribute('aria-live','polite');
  if(who)node.append(el('strong','',who));
  node.append(el('p','',sentence),el('i','','▼'));
  overlay.append(node);
}
function advance(){
  if(!dialog)return;
  dialog.lines.shift();
  if(dialog.persistent){
    state.pending=dialog.lines.slice();
    persist();
  }
  if(dialog.lines.length){drawDialog();return;}
  const after=dialog.after;dialog=null;closePanel();after?.();
}
function applyResult(result){
  if(result.type==='move'){
    if(result.transition){persist();showField();}
    else if(result.changed)persist();
  }else if(result.type==='dialog'){
    if(result.changed){persist();showField();}
    if(result.chest)sound.effect('chest');
    showDialog(result.lines??state.pending,!result.lines);
  }else if(result.type==='shop')shop(result.name,result.tier);
  else if(result.type==='commissions')currentQuestUI().board();
  else if(result.type==='puzzle')puzzlePanel();
  else if(result.type==='battle')beginBattle(result.tier,result.boss);
}
function step(dx,dy){
  if(!state||battle||dialog||page)return;
  const result=walk(state,dx,dy);
  if(advanceErrands(state))result.changed=true;
  applyResult(result);
  if(battle)return;
  if(result.type==='move'&&!result.transition){
    clearTimeout(progressTimer);
    progressTimer=setTimeout(()=>{if(state&&!battle)persist();},420);
  }
  updateFieldAction();
  const tracked=trackedQuest(state);
  updateMapWidget(scene.querySelector('.map-widget'),state,tracked);
  objective.textContent=tracked?.label??goal();
}
function confirm(){
  if(dialog){advance();return;}
  if(page){(overlay.contains(document.activeElement)&&document.activeElement.matches('button:not(:disabled)')?document.activeElement:overlay.querySelector('.panel-body button:not(:disabled)'))?.click();return;}
  const chosen=scene.contains(document.activeElement)&&document.activeElement.matches('button:not(:disabled)')?document.activeElement:null;
  if(battle){if(chosen)chosen.click();else if(!locked)autoPickOne();return;}
  if(state){applyResult(interact(state));return;}
  (chosen??scene.querySelector('[data-default]'))?.click();
}
function cancel(){
  if(dialog){advance();return;}
  if(page){page.back();return;}
  if(battle){ undo();return;}
}
function applyAndRedraw(run,again,message='操作できなかった。'){
  if(run()){advanceErrands(state);persist();showField();again();}
  else msg(message,true);
}
function openMenu(){
  if(!state||battle||dialog)return;
  if(page){closePanel();return;}
  menu();
}
function goal(){return state.chapter===regions.length?'すべての灯火と星炉の記録を集めた。':regions[state.chapter].goal;}
function menu(){
  panel('旅の支度',body=>{
    text(body,`${state.gold} G　·　${goal()}`);
    const l=list(body,true);
    l.append(row('仲間・育成','',partyList),row('道具袋','',bag),row('装備','',()=>partyList(true)),
      row('地図・転移','',chart),row('図鑑','',bestiary),row('依頼・称号','',journal),
      row('設定','',()=>settings(menu)),row('タイトルに戻る','',()=>{persist();loaded=loadGame(storage);showTitle();}));
  });
}
function partyList(gear=false){
  panel(gear?'装備する仲間':'仲間・育成',body=>{
    const l=list(body);
    for(const h of state.party)l.append(row(personName(state,h),`${heroes[h.id].job} Lv${h.level}`,()=>gear?equipment(h):training(h)));
  },menu);
}
function training(h){
  panel(personName(state,h),body=>{
    const st=stats(h);
    text(body,`${heroes[h.id].job} Lv${h.level}　HP ${h.hp}/${st.hp}　MP ${h.mp}/${st.mp}`);
    text(body,`攻撃 ${st.atk}　防御 ${st.def}　素早さ ${st.spd}　経験値 ${h.xp}/${xpFor(h.level+1)}`,'hint');
    text(body,`使えるスキルポイント ${h.sp}`);
    const l=list(body);
    heroes[h.id].skills.forEach((id,i)=>{
      const s=skills[id], learned=h.known.includes(id),cost=i>4?2:1;
      const label=learned?`習得済 · MP ${s.mp}`:`Lv${i+1} · ${cost} SP`;
      l.append(row(s.name,label,()=>panel(s.name,info=>{
        text(info,s.description);
        list(info).append(row('習得する',`${cost} SP`,()=>applyAndRedraw(()=>learn(h,id),()=>training(h)),learned||h.level<i+1||h.sp<cost));
      },()=>training(h))));
    });
  },()=>partyList());
}
const marketUI=()=>({panel,el,text,list,row,button,finish:applyAndRedraw});
function equipment(h){
  panel(`${personName(state,h)}の装備`,body=>{
    const l=list(body);
    l.append(row('おすすめ装備','',()=>recommendationPanel(state,h,marketUI(),()=>equipment(h))));
    for(const slot of slots)l.append(row(slot==='飾り'?'アクセサリー':slot,items[h.gear[slot]]?.name??'空き',()=>equipmentSlot(h,slot)));
  },()=>partyList(true));
}
function gearDescription(id,h,slot){
  const item=items[id], old=items[h.gear[slot]];
  const a=gearStats(item,h.ranks[id]??0),b=old?gearStats(old,h.ranks[h.gear[slot]]??0):{};
  return Object.keys(statNames).filter(key=>(a[key]??0)!==(b[key]??0)).map(key=>{
    const d=(a[key]??0)-(b[key]??0);
    return `${statNames[key]} ${d>0?'+':''}${d}`;
  }).join('　')||'能力差なし';
}
function equipmentSlot(h,slot){
  panel(slot==='飾り'?'アクセサリー':slot,body=>{
    const previous=h.gear[slot], l=list(body);
    if(previous)l.append(row('外す','',()=>{
      delete h.gear[slot];
      const st=stats(h);h.hp=Math.min(h.hp,st.hp);h.mp=Math.min(h.mp,st.mp);
      persist();showField();equipment(h);
    }));
    let count=0;
    for(const id of Object.keys(state.inventory)){
      const item=items[id];
      if(item.slot!==slot||!item.jobs.includes(h.id)||id===previous||equippedCount(state,id)>=state.inventory[id])continue;
      l.append(row(item.name,gearDescription(id,h,slot),()=>applyAndRedraw(()=>equip(state,h,id),()=>equipment(h))));
      count++;
    }
    if(count===0)text(body,'装備できる空きの品はありません。','hint');
  },()=>equipment(h));
}
function bag(){
  panel('道具袋',body=>{
    const l=list(body);
    for(const [id,n] of Object.entries(state.inventory)){
      const item=items[id];if(item.type==='装備')continue;
      l.append(row(item.name,`× ${n}`,()=>itemDetail(id)));
    }
  },menu);
}
function itemDetail(id){
  const item=items[id];
  panel(item.name,body=>{
    text(body,item.description);
    const l=list(body);
    if(item.effect==='repel')l.append(row('使う','',()=>applyAndRedraw(()=>restoreWithItem(state,id),bag)));
    else if(['heal','mp','revive'].includes(item.effect)){
      for(const h of state.party){
        const st=stats(h), valid=item.effect==='revive'?h.hp===0:h.hp>0&&(item.effect==='mp'?h.mp<st.mp:h.hp<st.hp);
        l.append(row(personName(state,h),`HP ${h.hp}/${st.hp} · MP ${h.mp}/${st.mp}`,()=>applyAndRedraw(()=>restoreWithItem(state,id,h),bag),!valid));
      }
    }
    if(item.effect==='cure')text(body,'戦闘中に道具コマンドから使う。','hint');
  },bag);
}
function chart(){
  panel('アウレの地図',body=>{
    const c=el('canvas');
    c.setAttribute('aria-label','大陸全図');
    list(body).append(row('周辺地図','',()=>nearby(chart)));
    body.append(c);renderWorldChart(c,state);
    const l=list(body,true);
    for(const id of towns.filter(id=>state.visited[id])){
      const can=canTravel(state,id);
      l.append(row(maps[id].name,can?'転移':'訪問済',()=>{
        panel('遠灯渡り',b=>{
          text(b,`${maps[id].name}へ転移する。`);
          list(b).append(row('転移する','',()=>{closePanel();applyResult(transition(state,id));}));
        },chart);
      },!can));
    }
    const visited=Object.keys(state.visited).filter(id=>maps[id].mode==='dungeon');
    if(visited.length)text(body,`踏破記録　${visited.map(id=>maps[id].name).join('、')}`,'hint');
  },menu);
}
function bestiary(){
  createJournal(state,{el,button,row,panel,back:menu})();
}
function puzzlePanel(message=''){
  const map=maps[state.map], info=dungeons[map.id], options=dungeonOptions(state,map);
  if(!options)return;
  panel(info.title,body=>{
    text(body,info.hint);
    if(options.status)text(body,options.status,'puzzle-status');
    if(message)text(body,message,'hint');
    const choices=list(body,true);
    function act(choice){
      const result=operateDungeon(state,map,choice);
      if(result.changed){advanceErrands(state);persist();}
      if(result.solved){
        showField();
        showDialog([[info.title,'仕掛けが動き、奥の扉が開いた。']]);
      }else puzzlePanel(result.message);
    }
    for(const [value,label] of options.choices)choices.append(row(label,'',()=>act(value)));
    choices.append(row('元に戻す','',()=>act('reset')));
  });
}
function nearby(back=closePanel){
  const target=trackedQuest(state);
  expandedMap(state,target,target?.label??goal(),{panel,el,list,row,text,back,toggle:()=>{
    profile.minimap=!profile.minimap;
    saveProfile();
    showField();
  }});
}
function currentQuestUI(){
  return questUI(state,{panel,el,row,list,text,button,save:persist,refresh:showField,dialog:showDialog,back:menu,achievements});
}
function journal(){currentQuestUI().journal();}
function saveData(back){
  backupSettings({panel,el,row,list,text,storage,current:()=>state??loaded.state,restored:record=>{
    clearTimeout(progressTimer);
    loaded=record;
    profile={...record.state.settings};
    showTitle();
    saveProfile();
    msg('旅の記録を復元しました。');
  }},back);
}
function settings(back){
  panel('設定',body=>{
    for(const [key,label] of [['bgm','BGM'],['sfx','効果音']]){
      const l=el('label','slider'),input=el('input'),out=el('output','',profile[key]);
      input.type='range';input.value=profile[key];input.min=0;input.max=100;
      input.addEventListener('input',()=>{sound.unlock();profile[key]=Number(input.value);out.textContent=input.value;saveProfile();});
      l.append(el('span','',label),input,out);body.append(l);
    }
    const l=list(body);
    l.append(row('消音',profile.mute?'オン':'オフ',()=>{profile.mute=!profile.mute;saveProfile();settings(back);}),
      row('戦闘速度',`${profile.speed}×`,()=>{profile.speed=profile.speed%3+1;saveProfile();settings(back);}),
      row('オート戦闘',profile.auto?'オン':'オフ',()=>{profile.auto=!profile.auto;saveProfile();settings(back);}),
      row('ミニマップ',profile.minimap?'表示':'非表示',()=>{
        profile.minimap=!profile.minimap;saveProfile();
        if(state)showField();
        settings(back);
      }),
      row('セーブデータ','',()=>saveData(()=>settings(back))));
    text(body,'移動　矢印キー / WASD　　決定　Z / Enter　　戻る　X　　メニュー　Esc','hint');
  },back);
}
function shop(name,tier,tab='main'){
  const go=mode=>shop(name,tier,mode);
  panel(name,body=>{
    text(body,`所持金 ${state.gold} G`);
    const l=list(body);
    if(name==='宿屋'){
      const fee=12+tier*7;
      l.append(row('一晩休む',`${fee} G`,()=>applyAndRedraw(()=>{
        if(state.gold<fee)return false;
        state.gold-=fee;healAll(state);return true;
      },()=>showDialog([['宿屋','おはよう。HPとMPが全回復した。']])),state.gold<fee));
      return;
    }
    if(name==='鍛冶屋'){
      l.append(row('装備強化','',()=>forge(tier)),row('アイテム合成','',()=>alchemy(tier)));return;
    }
    if(tab==='main'){
      l.append(row('買う','',()=>go('buy')),row('売る','',()=>go('sell')));return;
    }
    const stock=tab==='buy'?shopStock(tier)[name]:Object.keys(state.inventory).filter(id=>tradeQuote(state,id,'sell').max>0);
    if(!stock.length)text(body,'売れる品はありません。','hint');
    for(const id of stock){
      const quote=tradeQuote(state,id,tab,name);
      const quantity=state.inventory[id]??0;
      l.append(row(items[id].name,`${quote.unit} G · 所持 ${quantity}`,()=>transactionPanel(state,marketUI(),{id,shop:name,method:tab,back:()=>go(tab)})));
    }
  },tab==='main'?closePanel:()=>go('main'));
}
function forge(tier){
  panel('装備強化',body=>{
    const l=list(body);
    for(const h of state.party)for(const id of Object.values(h.gear)){
      const rank=h.ranks[id]??0, material=`m${tier}`,price=(rank+1)*35;
      l.append(row(`${personName(state,h)} · ${items[id].name}`,`+${rank}`,()=>panel('強化する',b=>{
        text(b,`${items[id].name} +${rank}　→　+${rank+1}`);
        text(b,`${items[material].name} × ${rank+1}　${price} G`);
        list(b).append(row('強化する','',()=>applyAndRedraw(()=>upgrade(state,h,id),()=>forge(tier)),rank>=3||state.gold<price||(state.inventory[material]??0)<rank+1));
      },()=>forge(tier)),rank>=3));
    }
  },()=>shop('鍛冶屋',tier));
}
function alchemy(tier){
  panel('アイテム合成',body=>{
    const l=list(body);
    for(const recipe of recipes){
      const needs=Object.entries(recipe.needs);
      l.append(row(items[recipe.out].name,'',()=>panel(items[recipe.out].name,b=>{
        needs.forEach(([id,n])=>text(b,`${items[id].name}　${state.inventory[id]??0} / ${n}`));
        list(b).append(row('合成する','',()=>applyAndRedraw(()=>craft(state,recipe),()=>alchemy(tier)),needs.some(([id,n])=>(state.inventory[id]??0)<n)));
      },()=>alchemy(tier))));
    }
  },()=>shop('鍛冶屋',tier));
}
function beginBattle(tier,boss){
  closePanel();
  battle=startBattle(state,tier,boss);
  battle.biome=regions[tier].biome;
  battle.enteredAt=performance.now();
  battle.introSpeed=profile.speed;
  battle.log=[`${battle.enemies.map(e=>e.name).join('、')}が現れた。`];
  const current=battle;
  locked=true;
  sound.scene(boss?'boss':'battle');showBattle();drawFrame(Math.floor(performance.now()/164));
  setTimeout(()=>{
    if(battle!==current)return;
    locked=false;
    showBattle();
    scheduleAuto();
  },(boss?550:340)/profile.speed);
}
function nextActor(){return livingParty(battle).find(p=>!battle.commands[p.index]);}
function showBattle(){
  const b=battle, actor=nextActor();
  scene.replaceChildren();
  const labels=el('div','battle-labels');
  for(const enemy of b.enemies.filter(e=>(b.visualEnemies?.[e.index]??e.hp)>0)){
    const badge=el('span',enemy.statuses.溜め?'charging':'',enemy.name);
    if(enemy.statuses.溜め)badge.append(el('small','charge-warning','力をためている'));
    badge.append(statusTags(enemy.statuses));
    labels.append(badge);
  }
  const inter=el('div','battle-interface'),log=el('div','battle-log');
  log.setAttribute('aria-live','polite');
  const last=b.log.slice(-2).join(' ');
  log.textContent=locked||!actor?last:`${personName(state,actor.h)} · ${last||'コマンドを選ぶ'}`;
  inter.append(log);
  const actions=el('div','battle-actions');
  actions.append(button('攻撃',()=>chooseTarget(actor,{type:'attack'}),null,locked||!actor),
    button('魔法・特技',()=>abilityMenu(actor),null,locked||!actor),
    button('防御',()=>submitCommand(actor,{type:'guard'}),null,locked||!actor),
    button('道具',()=>battleItems(actor),null,locked||!actor),
    button('逃げる',flee,null,locked||b.boss),
    button('速度 '+profile.speed+'×',()=>{profile.speed=profile.speed%3+1;saveProfile();showBattle();}),
    button('戦況',battleLog,null,locked),
  );
  const auto=button('オート',()=>{
    profile.auto=!profile.auto;saveProfile();showBattle();scheduleAuto();
  });
  auto.setAttribute('aria-pressed',String(profile.auto));actions.append(auto);
  inter.append(actions);
  scene.append(labels,inter,ribbon(locked?-1:actor?.index));
  log.scrollTop=log.scrollHeight;
  fitBattleStage();
  const duration=(b.boss?550:340)/b.introSpeed;
  if(locked&&performance.now()-b.enteredAt<duration){
    const intro=el('div',b.boss?'battle-intro boss-intro':'battle-intro',b.boss?b.enemies[0].name:'魔物が現れた');
    intro.style.setProperty('--intro',`${duration}ms`);
    if(b.boss)intro.prepend(el('small','','強敵'));
    scene.append(intro);
  }
  const visible=b.visual??[];
  const numbers=new Map(visible.filter(event=>['hit','heal','miss'].includes(event.kind)).map(event=>[event.side+event.index,event]));
  for(const event of numbers.values()){
      const [x,y]=cuePosition(b,event);
      const fx=el('div',`number-pop ${event.kind}${event.critical?' critical':''}`);
      const label=event.critical?'会心':event.affinity>1?'弱点':event.affinity<1?'耐性':event.kind==='miss'?'回避':'';
      if(label)fx.append(el('small','',label));
      if(event.amount!==undefined)fx.append(el('strong','',`${event.kind==='heal'?'+':''}${event.amount}`));
      const aspect=canvas.clientHeight/canvas.clientWidth*4/3;
      const horizontal=matchMedia('(max-width: 540px)').matches?Math.max(1,aspect):1;
      fx.style.left=`${50+(x-192)/3.84*horizontal}%`;
      fx.style.top=`${Math.max(10,y/2.88)}%`;
      fx.style.setProperty('--pop',`${b.visualDuration}ms`);
      scene.append(fx);
  }
}
const statusSymbols={毒:'●',眠り:'Z',麻痺:'!',沈黙:'×',加護:'◇',猛攻:'↑',庇護:'◆',脆弱:'↓',防御:'◇',溜め:'▲'};
function statusTags(statuses){
  const icons=el('span','status-icons');
  for(const name of Object.keys(statuses??{})){
    const icon=el('i','status-icon',statusSymbols[name]??'•');
    icon.dataset.status=name;
    icon.title=name;
    icon.setAttribute('aria-label',name);
    icons.append(icon);
  }
  return icons;
}
function fitBattleStage(){
  if(!battle)return;
  const area=canvas.getBoundingClientRect();
  const commands=scene.querySelector('.battle-interface').getBoundingClientRect();
  const labels=scene.querySelector('.battle-labels').getBoundingClientRect();
  const scale=canvas.height/area.height;
  battle.ground=Math.min(193,Math.floor((commands.top-area.top-13)*scale));
  battle.spriteCeiling=Math.max(30,Math.ceil((labels.bottom-area.top+5)*scale));
}
function battleLog(){
  panel('戦況',body=>{
    battle.log.forEach(line=>text(body,line));
    for(const p of battle.party)if(Object.keys(p.statuses).length){
      text(body,`${personName(state,p.h)}　${Object.keys(p.statuses).join('、')}`,'hint');
    }
    for(const e of battle.enemies)if(e.hp>0){
      text(body,`${e.name}　${Object.keys(e.statuses).join('、')}`,'hint');
    }
  });
}
function abilityMenu(actor){
  panel('魔法・特技',body=>{
    const l=list(body);
    for(const id of actor.h.known){
      const s=skills[id];if(s.type==='travel')continue;
      const action={type:'skill',id};
      const targets=targetsFor(battle,actor,action);
      l.append(row(s.name,`MP ${s.mp}`,()=>chooseTarget(actor,action,()=>abilityMenu(actor)),!targets.length||!usableSkill(actor,id)));
    }
  });
}
function battleItems(actor){
  panel('戦闘道具',body=>{
    const l=list(body);
    for(const [id,n] of Object.entries(state.inventory)){
      if(!items[id].effect||items[id].effect==='repel')continue;
      const reserved=battle.commands.filter(c=>c?.type==='item'&&c.id===id).length;
      const action={type:'item',id};
      l.append(row(items[id].name,`× ${n-reserved}`,()=>chooseTarget(actor,action,()=>battleItems(actor)),n<=reserved||!targetsFor(battle,actor,action).length));
    }
    if(l.children.length===0)text(body,'使える道具がありません。','hint');
  });
}
function chooseTarget(actor,action,back=closePanel){
  const move=action.type==='skill'?skills[action.id]:null, t=targetsFor(battle,actor,action);
  if(t.length===1&&!move){submitCommand(actor,{...action,target:t[0].index});return;}
  panel(move?.name??items[action.id]?.name??'敵を選ぶ',body=>{
    if(move?.description)text(body,move.description,'hint');
    if(action.type==='item')text(body,items[action.id].description,'hint');
    const l=list(body);
    if(move?.all&&t.length){l.append(row('全員に使う','',()=>submitCommand(actor,{...action,target:t[0].index})));return;}
    for(const target of t){
      const label=target.side?personName(state,target.h):target.name;
      l.append(row(label,target.side?`HP ${target.h.hp}/${stats(target.h).hp}`:'',()=>submitCommand(actor,{...action,target:target.index})));
    }
  },back);
}
function submitCommand(actor,command){
  if(!battle||!actor||locked)return;
  closePanel();battle.commands[actor.index]=command;
  if(!nextActor())runRound(()=>resolveRound(battle,battle.commands));
  else {showBattle();scheduleAuto();}
}
function autoPickOne(){
  const actor=nextActor();
  if(actor)submitCommand(actor,autoCommand(battle,actor,battle.commands));
}
function scheduleAuto(){
  clearTimeout(autoTimer);
  if(battle&&profile.auto&&!locked){
    autoTimer=setTimeout(()=>{
      if(page){scheduleAuto();return;}
      if(battle&&!locked)autoPickOne();
    },260/profile.speed);
  }
}
function undo(){
  if(!battle||locked)return;
  const queued=battle.commands.map((a,i)=>a?i:-1).filter(i=>i>=0);
  if(queued.length){delete battle.commands[queued.at(-1)];showBattle();}
}
function flee(){if(battle&&!battle.boss&&!locked)runRound(()=>tryFlee(battle));}
function runRound(action){
  const b=battle, stamp=++resolution;
  locked=true;clearTimeout(autoTimer);closePanel();
  b.visualEnemies=b.enemies.map(e=>e.hp);
  b.fading={};
  action();
  const log=[...b.log];
  let count=0;
  const tick=()=>{
    if(stamp!==resolution||b!==battle)return;
    if(count>=log.length){
      locked=false;b.visual=[];b.visualEnemies=null;
      if(b.outcome){endBattle();return;}
      b.commands=[];b.log=log;showBattle();scheduleAuto();return;
    }
    const last=count;
    count=Math.min(log.length,count+(profile.speed>1?3:2));
    b.log=log.slice(0,count);
    b.visualAt=performance.now();
    b.visual=b.events.filter(e=>e.line>last&&e.line<=count);
    const defeated=b.visual.some(e=>e.side==='enemy'&&e.hp===0);
    b.visualDuration=(defeated?(b.boss?440:340):270)/profile.speed;
    for(const event of b.visual){
      if(event.side!=='enemy')continue;
      b.visualEnemies[event.index]=event.hp;
      if(event.hp===0)b.fading[event.index]=b.visualAt;
    }
    if(b.visual.some(e=>e.kind==='hit'))sound.effect('hit');
    showBattle();
    setTimeout(tick,b.visualDuration+28);
  };
  tick();
}

function endBattle(){
  const finished=battle;
  battle=null;
  if(finished.outcome==='defeat'){
    defeat(state);persist();showField();showDialog(state.pending,true);return;
  }
  if(finished.outcome==='fled'){
    persist();showField();showDialog([['','戦闘から逃れた。']]);return;
  }
  const report=victory(state,finished);
  persist();showField();
  const finish=()=>{
    closePanel();
    if(state.pending.length)showDialog(state.pending,true);
  };
  panel(finished.boss?'強敵を撃破':'勝利',body=>{
    const summary=el('div','victory-totals');
    summary.append(el('div','','経験値'),el('strong','',`+${report.xp}`),
      el('div','','お金'),el('strong','',`+${report.gold} G`));
    body.append(summary);
    if(Object.keys(report.loot).length){
      const spoils=el('div','victory-loot');
      spoils.append(el('h3','','戦利品'));
      for(const [id,n] of Object.entries(report.loot)){
        spoils.append(el('div',/^r\d/.test(id)?'rare-loot':'',`${items[id].name} × ${n}`));
      }
      body.append(spoils);
    }
    for(const [name,level] of report.levels)body.append(el('p','level-up',`${name}　レベルアップ！　Lv ${level}`));
    list(body).append(row('旅を続ける','',finish));
  },finish);
}

let hold=0;
function stopHold(){clearTimeout(hold);hold=0;document.querySelectorAll('[data-down]').forEach(b=>delete b.dataset.down);}
for(const b of document.querySelectorAll('[data-move]')){
  const [x,y]=b.dataset.move.split(',').map(Number);
  b.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();sound.unlock();stopHold();b.setPointerCapture(e.pointerId);b.dataset.down='';
    step(x,y);
    const repeat=()=>{step(x,y);hold=setTimeout(repeat,122);};
    hold=setTimeout(repeat,250);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stopHold);
  b.addEventListener('click',e=>{if(e.detail===0)step(x,y);});
}
$('menu-key').addEventListener('click',()=>{sound.unlock();openMenu();});
$('ok-key').addEventListener('click',()=>{sound.unlock();confirm();});
$('back-key').addEventListener('click',()=>{sound.unlock();cancel();});
$('sound-toggle').addEventListener('click',()=>{sound.unlock();profile.mute=!profile.mute;saveProfile();});
const keys={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
let lastStep=0;
document.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  if(event.target.matches('input,textarea,select')){
    if(key==='escape'&&page){event.preventDefault();page.back();}
    return;
  }
  if((key==='enter'||key===' ')&&event.target.matches('button'))return;
  if(!(key in keys)&&!['z','x','enter',' ','escape'].includes(key))return;
  event.preventDefault();sound.unlock();
  if(keys[key]){
    if(page||!state&&!dialog||battle){
      if(!['arrowup','arrowdown','arrowleft','arrowright'].includes(key))return;
      const target=page?overlay:scene;
      const options=[...target.querySelectorAll('button:not(:disabled)')];
      if(!options.length)return;
      const offset=['arrowup','arrowleft'].includes(key)?-1:1;
      const current=options.indexOf(document.activeElement);
      options[(current<0?0:(current+offset+options.length)%options.length)]?.focus();
    }else if(!event.repeat||performance.now()-lastStep>95){
      lastStep=performance.now();step(...keys[key]);
    }
    return;
  }
  if(event.repeat)return;
  if(key==='x')cancel();
  else if(key==='escape'){if(page||dialog||battle)cancel();else openMenu();}
  else confirm();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopHold();if(state&&!battle)persist();}
});
window.addEventListener('pagehide',()=>{if(state&&!battle)persist();});
window.addEventListener('resize',fitBattleStage);
let lastFrame=-1;
function drawFrame(count){
  paint.fillStyle='#192530';
  paint.fillRect(0,0,canvas.width,canvas.height);
  if(battle)renderBattle(paint,battle,count);
  else if(state)renderField(paint,state,count);
  else renderTitle(paint,count);
}
function animate(now){
  const count=Math.floor(now/(battle?32:58));
  if(count!==lastFrame){
    lastFrame=count;
    drawFrame(Math.floor(now/164));
  }
  requestAnimationFrame(animate);
}
updateSoundButton();
showTitle();
requestAnimationFrame(animate);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
