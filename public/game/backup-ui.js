import {maps} from './maps.js';
import {backupLimit,exportBackup,priorRestoreKey,readBackup,restoreBackup} from './save.js';

function saveFile(file){
  const url=URL.createObjectURL(file);
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=file.name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}

export function backupSettings(ui,back){
  const {panel,el,row,list,text,storage,current,restored}=ui;
  const recoverable=()=>{
    try{return storage.getItem(priorRestoreKey);}catch{return null;}
  };
  function notice(message,go=show){
    panel('セーブデータ',body=>text(body,message),go);
  }
  function restoreDialog(raw,go=show){
    const result=readBackup(raw);
    if(!result.state){notice(result.problem,go);return;}
    const {state,savedAt}=result;
    panel('復元内容を確認',body=>{
      text(body,`${state.name}　Lv ${state.party[0].level}　·　${maps[state.map].name}`);
      text(body,`本編 ${Math.min(8,state.chapter)} / 8　後日譚 ${Math.max(0,state.chapter-8)} / 2　仲間 ${state.party.length} 人`,'hint');
      const date=savedAt?new Date(savedAt).toLocaleString('ja-JP'):'記録なし';
      text(body,`保存日時　${date}`,'hint');
      text(body,'この端末の記録を予備に残し、選んだ記録に切り替えます。');
      const actions=list(body);
      actions.append(row('取り消す','',go),row('この記録に復元する','',()=>{
        const restoredSave=restoreBackup(storage,raw);
        if(!restoredSave.state){notice(restoredSave.problem,go);return;}
        restored(restoredSave);
      }));
    },go);
  }
  function importPage(){
    panel('ファイルから復元',body=>{
      const picker=el('input','backup-picker');
      picker.type='file';picker.accept='.json,application/json';
      picker.setAttribute('aria-label','セーブファイルを選ぶ');
      const status=el('p','hint','このゲームから出力したJSONファイルを選んでください。');
      body.append(status,picker);
      picker.addEventListener('change',async()=>{
        const file=picker.files[0];
        if(!file)return;
        if(file.size>backupLimit){status.textContent='ファイルが大きすぎます。';return;}
        try{
          const raw=await file.text();
          if(picker.isConnected)restoreDialog(raw,importPage);
        }catch{if(picker.isConnected)status.textContent='ファイルを開けませんでした。';}
      });
    },show);
  }
  function show(){
    panel('セーブデータ',body=>{
      const actions=list(body);
      function file(){
        const state=current();
        const backup=state&&exportBackup(state);
        return backup?new File([backup.text],backup.name,{type:'application/json'}):null;
      }
      actions.append(row('JSONファイルを保存','',()=>{
        const data=file();
        if(data)saveFile(data);
        else notice('保存できる旅の記録がありません。');
      },!current()));
      if(navigator.share&&navigator.canShare){
        actions.append(row('共有してファイルに保存','',()=>{
          const data=file();
          if(!data)return;
          if(!navigator.canShare({files:[data]})){saveFile(data);return;}
          navigator.share({files:[data]}).catch(error=>{
            if(error.name!=='AbortError')notice('共有できませんでした。JSONファイルを保存できます。');
          });
        },!current()));
      }
      actions.append(row('JSONファイルから復元','',importPage));
      const previous=recoverable();
      if(previous)actions.append(row('復元前の記録を確認','',()=>restoreDialog(previous)));
    },back);
  }
  show();
}
