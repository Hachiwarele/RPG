import {travelerName} from './name.js';
import {maps,cell} from './maps.js';
import {items} from './catalog.js';
import {heroes,skills} from './story.js';
import {settingsDefault} from './state.js';

export const saveKey='legacy-of-the-flame.save';
const version=1;
const checksum=s=>{
  let hash=2166136261;
  for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619);
  return (hash>>>0).toString(16);
};
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const table=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validate(s){
  return table(s)&&Object.hasOwn(maps,s.map)&&Object.hasOwn(maps,s.lastTown)&&maps[s.lastTown].mode==='town'&&
    integer(s.x)&&integer(s.y)&&cell(maps[s.map],s.x,s.y)!=='#'&&Array.isArray(s.face)&&s.face.length===2&&
    s.face.reduce((n,v)=>n+Math.abs(v),0)===1&&s.face.every(n=>[-1,0,1].includes(n))&&
    typeof s.name==='string'&&s.name.length<=48&&['ranger','knight','miko','minstrel'].includes(s.art)&&integer(s.chapter,0,10)&&integer(s.gold)&&
    ['inventory','found','visited','seen','flags','quests','records','settings'].every(k=>table(s[k]))&&
    integer(s.steps)&&integer(s.repel)&&integer(s.victories)&&
    Object.entries(s.inventory).every(([k,v])=>Object.hasOwn(items,k)&&integer(v,1))&&
    Array.isArray(s.pending)&&s.pending.every(line=>Array.isArray(line)&&line.length===2&&line.every(v=>typeof v==='string'))&&
    Array.isArray(s.party)&&s.party.length>=1&&s.party.length<=4&&s.party[0].id==='hero'&&new Set(s.party.map(h=>h.id)).size===s.party.length&&s.party.every(h=>
      Object.hasOwn(heroes,h.id)&&integer(h.level,1,60)&&['xp','sp','hp','mp'].every(k=>integer(h[k]))&&
      table(h.gear)&&table(h.ranks)&&Object.entries(h.ranks).every(([id,v])=>Object.hasOwn(items,id)&&integer(v,0,3))&&
      Object.entries(h.gear).every(([k,v])=>Object.hasOwn(items,v)&&items[v].slot===k&&items[v].jobs?.includes(h.id))&&
      Array.isArray(h.known)&&h.known.every(id=>Object.hasOwn(skills,id)&&heroes[h.id].skills.includes(id)));
}
function decode(raw){
  if(!raw)return null;
  try{
    const data=JSON.parse(raw);
    if(data.version>version)return {future:true};
    if(data.version!==1||typeof data.body!=='string'||checksum(data.body)!==data.checksum)return null;
    const state=JSON.parse(data.body);
    if(!validate(state))return null;
    state.name=travelerName(state.name);
    state.settings={...settingsDefault,...state.settings};
    for(const id of ['bgm','sfx'])if(!integer(state.settings[id],0,100))state.settings[id]=settingsDefault[id];
    if(![1,2,3].includes(state.settings.speed))state.settings.speed=1;
    for(const id of ['mute','auto'])if(typeof state.settings[id]!=='boolean')state.settings[id]=false;
    return {state};
  }catch{return null;}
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
    const body=JSON.stringify(state), raw=JSON.stringify({version,checksum:checksum(body),body});
    if(existing!==raw){
      if(previous?.state)storage.setItem(saveKey+'.backup',existing);
      storage.setItem(saveKey,raw);
    }
    return true;
  }catch{return false;}
}
