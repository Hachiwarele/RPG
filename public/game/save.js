import {travelerName} from './name.js';
import {maps,cell} from './maps.js';
import {items,monsters} from './catalog.js';
import {heroes,skills} from './story.js';
import {settingsDefault,stats} from './state.js';
import {errandById} from './errand-data.js';

export const saveKey='legacy-of-the-flame.save';
export const priorRestoreKey=saveKey+'.before-restore';
export const backupLimit=1_500_000;
const version=2;
const game='legacy-of-the-flame';
const checksum=s=>{
  let hash=2166136261;
  for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619);
  return (hash>>>0).toString(16);
};
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const table=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const entries=(value,predicate)=>table(value)&&Object.entries(value).every(([key,n])=>predicate(key,n));
const within=(map,x,y)=>integer(y,0,map.grid.length-1)&&integer(x,0,map.grid[0].length-1);
function puzzleValue(key,value){
  if(!key.startsWith('puzzle:'))return typeof value==='boolean';
  const map=maps[key.slice(7)];
  if(!map||map.mode!=='dungeon'||!table(value))return false;
  return entries(value,(k,v)=>{
    if(k==='stone')return Array.isArray(v)&&v.length===2&&within(map,...v);
    if(k==='sequence')return Array.isArray(v)&&v.length<=3&&v.every(index=>integer(index,0,2));
    return ['position','left','right'].includes(k)&&integer(v,0,2);
  });
}
function validParty(party,inventory){
  if(!Array.isArray(party)||party.length<1||party.length>4||party[0]?.id!=='hero'||
    !party.every(h=>table(h)&&Object.hasOwn(heroes,h.id)&&integer(h.level,1,60)&&['xp','sp','hp','mp'].every(k=>integer(h[k]))&&
      entries(h.ranks,(id,n)=>Object.hasOwn(items,id)&&Boolean(items[id].slot)&&integer(n,0,3))&&
      entries(h.gear,(slot,id)=>Object.hasOwn(items,id)&&items[id].slot===slot&&items[id].jobs?.includes(h.id))&&
      Array.isArray(h.known)&&new Set(h.known).size===h.known.length&&h.known.every(id=>Object.hasOwn(skills,id)&&heroes[h.id].skills.includes(id))))return false;
  if(new Set(party.map(h=>h.id)).size!==party.length)return false;
  const assigned={};
  for(const h of party){
    const full=stats(h);
    if(h.hp>full.hp||h.mp>full.mp)return false;
    for(const id of Object.values(h.gear)){
      assigned[id]=(assigned[id]??0)+1;
      if(assigned[id]>(inventory[id]??0))return false;
    }
  }
  return true;
}
function validate(s){
  if(!table(s)||!Object.hasOwn(maps,s.map)||!Object.hasOwn(maps,s.lastTown)||maps[s.lastTown].mode!=='town'||
    !within(maps[s.map],s.x,s.y)||cell(maps[s.map],s.x,s.y)==='#')return false;
  return Array.isArray(s.face)&&s.face.length===2&&s.face.every(n=>[-1,0,1].includes(n))&&s.face.reduce((n,v)=>n+Math.abs(v),0)===1&&
    typeof s.name==='string'&&s.name.length<=48&&['ranger','knight','miko','minstrel'].includes(s.art)&&integer(s.chapter,0,10)&&integer(s.gold)&&
    integer(s.steps)&&integer(s.repel)&&integer(s.victories)&&table(s.settings)&&
    entries(s.inventory,(k,v)=>Object.hasOwn(items,k)&&integer(v,1))&&
    entries(s.found,(k,v)=>Object.hasOwn(items,k)&&v===true)&&
    entries(s.visited,(k,v)=>Object.hasOwn(maps,k)&&v===true)&&
    entries(s.seen,(k,v)=>Object.hasOwn(monsters,k)&&integer(v))&&
    entries(s.flags,puzzleValue)&&entries(s.records,(k,v)=>['levers','secrets','chests'].includes(k)&&integer(v))&&
    entries(s.quests,(k,v)=>/^[0-7]$/.test(k)&&['open','done'].includes(v))&&
    (s.explored===undefined||entries(s.explored,(id,tiles)=>Object.hasOwn(maps,id)&&Array.isArray(tiles)&&
      new Set(tiles).size===tiles.length&&tiles.every(n=>integer(n,0,maps[id].grid.length*maps[id].grid[0].length-1))))&&
    (s.errands===undefined||entries(s.errands,(id,v)=>Object.hasOwn(errandById,id)&&table(v)&&
      integer(v.step,0,errandById[id].goals.length)&&typeof v.done==='boolean'&&(!v.done||v.step===errandById[id].goals.length)))&&
    (s.tracked===undefined||typeof s.tracked==='string'&&(Object.hasOwn(errandById,s.tracked)||/^legacy-[0-7]$/.test(s.tracked)))&&
    Array.isArray(s.pending)&&s.pending.length<=30&&s.pending.every(line=>Array.isArray(line)&&line.length===2&&line.every(v=>typeof v==='string'&&v.length<=1500))&&
    validParty(s.party,s.inventory);
}
function decode(raw){
  if(typeof raw!=='string'||!raw.length||raw.length>backupLimit)return null;
  try{
    const data=JSON.parse(raw);
    if(!table(data))return null;
    if(data.version>version)return {future:true};
    if(![1,2].includes(data.version)||typeof data.body!=='string'||checksum(data.body)!==data.checksum)return null;
    if(data.version===2&&(data.game!==game||typeof data.savedAt!=='string'||!Number.isFinite(Date.parse(data.savedAt))))return null;
    const state=JSON.parse(data.body);
    if(!validate(state))return null;
    state.name=travelerName(state.name);
    state.settings={...settingsDefault,...state.settings};
    for(const id of ['bgm','sfx'])if(!integer(state.settings[id],0,100))state.settings[id]=settingsDefault[id];
    if(![1,2,3].includes(state.settings.speed))state.settings.speed=1;
    for(const id of ['mute','auto','minimap'])if(typeof state.settings[id]!=='boolean')state.settings[id]=settingsDefault[id];
    return {state,savedAt:data.savedAt??null,version:data.version,body:data.body};
  }catch{return null;}
}
function encode(body,now){
  return JSON.stringify({game,version,savedAt:now.toISOString(),checksum:checksum(body),body});
}
export function readBackup(raw){
  const result=decode(raw);
  if(result?.future)return {problem:'このファイルには新しいバージョンが必要です。'};
  if(!result)return {problem:'継火の旅路の記録を読み取れません。ファイルの形式か内容を確認してください。'};
  return result;
}
export function exportBackup(state,now=new Date()){
  if(!validate(state))return null;
  const date=now.toISOString().slice(0,19).replaceAll(':','-');
  return {name:`継火の旅路_${date}Z.json`,text:encode(JSON.stringify(state),now)};
}
export function restoreBackup(storage,raw){
  const result=readBackup(raw);
  if(!result.state)return result;
  try{
    const current=storage.getItem(saveKey);
    const encoded=encode(JSON.stringify(result.state),result.savedAt?new Date(result.savedAt):new Date());
    if(current)storage.setItem(priorRestoreKey,current);
    storage.setItem(saveKey,encoded);
    return result;
  }catch{return {problem:'端末に書き込めませんでした。現在の記録はそのままです。'};}
}
export function loadGame(storage){
  try{
    const raw=storage.getItem(saveKey);
    const primary=decode(raw);
    if(primary?.future)return {problem:'この記録には新しいバージョンが必要です。',readonly:true};
    if(primary)return primary;
    const previous=decode(storage.getItem(saveKey+'.backup'));
    if(previous?.state)return {...previous,problem:'前回の保存が壊れていたため、予備の記録を復元しました。'};
    return raw?{problem:'保存データを読み取れません。'}:{};
  }catch{return {problem:'端末の保存領域にアクセスできません。'};}
}
export function saveGame(storage,state){
  try{
    const existing=storage.getItem(saveKey);
    const previous=decode(existing);
    if(previous?.future)return false;
    const body=JSON.stringify(state);
    if(previous?.body!==body){
      if(previous?.state)storage.setItem(saveKey+'.backup',existing);
      storage.setItem(saveKey,encode(body,new Date()));
    }
    return true;
  }catch{return false;}
}
