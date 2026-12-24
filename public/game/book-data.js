import {items,monsters,recipes,shopStock} from './catalog.js';
import {regions,quests} from './story.js';
import {maps} from './maps.js';

const pages=[Object.entries(monsters),Object.entries(items)];
export const bookTotals={monsters:pages[0].length,items:pages[1].length};
export const knownMonster=(state,id)=>Object.hasOwn(state.seen,id);
export const knownItem=(state,id)=>Boolean(state.found[id]||state.inventory[id]);
const groupedType=item=>item.slot==='武器'?'武器':item.slot==='飾り'?'アクセサリー':item.slot?'防具':item.type;
const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)+96));
export function bookRecords(state,mode,filters={}){
  const monstersMode=mode==='monsters';
  const input=normalize(filters.query?.trim()??'');
  return pages[monstersMode?0:1].flatMap(([id,data],index)=>{
    const known=monstersMode?knownMonster(state,id):knownItem(state,id);
    const stage=monstersMode&&state.seen[id]>0?'defeated':known?'known':'unknown';
    if(filters.stage&&filters.stage!==stage)return [];
    if(input&&(!known||!normalize(data.name).includes(input)))return [];
    if(filters.region!==undefined&&filters.region!==''&&(!known||data.tier!==Number(filters.region)))return [];
    if(filters.element&&(!known||data.element!==filters.element))return [];
    if(filters.type&&(!known||groupedType(data)!==filters.type))return [];
    return [{id,index:index+1,stage,data:known?data:null}];
  });
}
export function knownRegions(state){
  const encountered=new Set(Object.values(monsters).filter(m=>knownMonster(state,m.id)).map(m=>m.tier));
  return regions.flatMap((r,tier)=>{
    const floor=state.visited[`d${tier}-0`]||state.visited[`d${tier}-1`];
    if(!floor&&!encountered.has(tier)&&!state.visited[`t${tier}`])return [];
    return [[String(tier),floor||encountered.has(tier)?r.site:r.town]];
  });
}
export function itemSources(state,id){
  if(!knownItem(state,id))return {};
  const shops=regions.flatMap((r,index)=>{
    if(!r.town||!state.visited[`t${index}`])return [];
    return Object.entries(shopStock(index)).filter(([,stock])=>stock.includes(id)).map(([shop])=>[r.town,shop]);
  });
  const drops=Object.values(monsters).filter(m=>knownMonster(state,m.id)&&(m.drop===id||m.rare===id))
    .map(m=>({name:m.name,rare:m.rare===id}));
  const synthesis=recipes.filter(r=>r.out===id).map(r=>Object.entries(r.needs).map(([part,count])=>[knownItem(state,part)?items[part].name:'未入手の素材',count]));
  const treasure=[...new Set(Object.values(maps).filter(m=>m.mode==='dungeon'&&state.visited[m.id]&&m.entities.some(e=>e.kind==='chest'&&e.item===id))
    .map(m=>regions[m.tier].site))];
  const rewards=quests.flatMap((q,index)=>q.reward===id&&state.quests[index]==='done'?[q.name]:[]);
  const story=id==='lantern'?'旅立ちのとき':id==='boat'?'トバリ港の物語':'';
  return {shops,drops,synthesis,treasure,rewards,story};
}
