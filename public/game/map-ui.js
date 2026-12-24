import {maps} from './maps.js';
import {paintMiniMap,discoveredEntities,markerKey,mapDirection} from './exploration.js';

export function mapWidget(el,button,open){
  const node=button('',open,'map-widget');
  const picture=el('canvas');
  picture.setAttribute('aria-hidden','true');
  const compass=el('span','mini-compass','▲');
  compass.setAttribute('aria-hidden','true');
  node.setAttribute('aria-label','ミニマップを拡大');
  node.append(picture,compass);
  return node;
}
export function updateMapWidget(node,state,target){
  if(!node)return;
  const heading=mapDirection(state,target);
  const compass=node.querySelector('.mini-compass');
  compass.hidden=heading===null;
  if(heading!==null)compass.style.transform=`rotate(${heading}deg)`;
  paintMiniMap(node.querySelector('canvas'),state,{target});
}
const kinds={store:'施設',entry:'出入口・階段',person:'人物・記録',task:'依頼',switch:'仕掛け',chest:'宝箱'};
export function expandedMap(state,target,objective,ui){
  const {panel,el,list,row,text}=ui;
  const map=maps[state.map];
  panel('周辺地図',body=>{
    const floor=map.mode==='dungeon'?(map.id.endsWith('-0')?' · 上層':' · 下層'):'';
    text(body,map.name+floor,'map-caption');
    const c=el('canvas','expanded-map');
    c.setAttribute('aria-label','色のある場所は探索済み');
    paintMiniMap(c,state,{large:true,target});
    body.append(c);
    const angle=mapDirection(state,target);
    if(angle!==null){
      const label=el('div','map-target');
      const arrow=el('span','','▲');
      arrow.style.transform=`rotate(${angle}deg)`;
      label.append(arrow,el('span','',objective));
      body.append(label);
    }
    const byType=new Map();
    for(const e of discoveredEntities(state)){
      const key=markerKey(e);
      if(!e.name&&!['chest','entry'].includes(key))continue;
      if(!byType.has(key))byType.set(key,new Set());
      byType.get(key).add(e.name??(e.kind==='chest'?(state.flags[e.id]?'開いた宝箱':'宝箱'):'出入口'));
    }
    if(byType.size){
      const legend=el('dl','map-legend');
      for(const [type,names] of byType){
        const name=el('dt','',kinds[type]);
        name.dataset.kind=type;
        legend.append(name,el('dd','',[...names].join('、')));
      }
      body.append(legend);
    }
    list(body).append(row(state.settings.minimap?'小地図を隠す':'小地図を表示','',()=>{
      ui.toggle();
      expandedMap(state,target,objective,ui);
    }));
  },ui.back);
}
