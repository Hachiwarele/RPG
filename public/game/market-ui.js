import {items,slots} from './catalog.js';
import {buy,buyAndEquip,sell,tradeQuote,stats,personName,recommendGear,equipBatch} from './state.js';

const names={hp:'HP',mp:'MP',atk:'攻撃',def:'防御',spd:'素早さ'};
const slotName=slot=>slot==='飾り'?'アクセサリー':slot;
const money=n=>`${n.toLocaleString('ja-JP')} G`;
const itemName=(member,id)=>id?items[id].name+((member.ranks[id]??0)>0?` +${member.ranks[id]}`:''):'なし';

function statTable(ui,before,after){
  const {el}=ui;
  const table=el('dl','stat-compare');
  for(const [key,label] of Object.entries(names)){
    const diff=after[key]-before[key];
    const line=el('dd',diff>0?'raise':diff<0?'lower':'',`${before[key]} → ${after[key]}`);
    if(diff)line.append(el('small','',`(${diff>0?'+':''}${diff})`));
    table.append(el('dt','',label),line);
  }
  return table;
}
export function transactionPanel(state,ui,{id,shop,method,back}){
  const {panel,el,row,button,list,text,finish}=ui;
  const item=items[id], buying=method==='buy';
  const {unit,max}=tradeQuote(state,id,method,shop);
  panel(item.name,body=>{
    text(body,item.description,'hint');
    const summary=el('dl','market-totals');
    const detail=(label,value)=>{
      const cell=el('dd','',value);
      summary.append(el('dt','',label),cell);
      return cell;
    };
    detail('所持金',money(state.gold));
    detail('現在の所持数',`${state.inventory[id]??0} 個`);
    detail(buying?'購入できる数':'売却できる数',`最大 ${max} 個`);
    const total=detail('合計','');
    const remaining=detail(buying?'購入後の所持金':'売却後の所持金','');
    body.append(summary);
    const bar=el('div','quantity-bar');
    const input=el('input');
    input.type='number';input.min='1';input.max=String(Math.max(1,max)); input.step='1';
    input.inputMode='numeric';input.value=max?'1':'0';
    input.disabled=!max;input.setAttribute('aria-label','数量');
    const quantity=()=>Math.min(max,Math.max(1,Math.trunc(Number(input.value))||1));
    const set=n=>{input.value=String(Math.min(max,Math.max(1,n)));update();};
    const typed=()=>{if(input.value!=='')update();};
    const recalc=()=>set(quantity());
    input.addEventListener('input',typed);
    input.addEventListener('change',recalc);
    const minus=button('−',()=>set(quantity()-1),'quantity-button');
    minus.setAttribute('aria-label','数量を減らす');
    const plus=button('+',()=>set(quantity()+1),'quantity-button');
    plus.setAttribute('aria-label','数量を増やす');
    const top=button('最大',()=>set(max),'quantity-button');
    top.setAttribute('aria-label','最大数量');
    bar.append(minus,input,plus,top);
    body.append(bar);
    const actions=list(body);
    const action=row(buying?'購入する':'売却する','',()=>{
      finish(()=>buying?buy(state,id,shop,quantity()):sell(state,id,quantity()),back);
    },!max);
    actions.append(action);
    function update(){
      const n=max?quantity():0;
      total.textContent=money(unit*n);
      remaining.textContent=money(state.gold+unit*n*(buying?-1:1));
      minus.disabled=n<=1;plus.disabled=n>=max;top.disabled=n>=max;
    }
    update();
    if(buying&&item.slot){
      const candidates=state.party.filter(h=>item.jobs.includes(h.id));
      const select=el('select','market-member');
      select.setAttribute('aria-label','比較する仲間');
      for(const h of candidates){
        const option=el('option','',personName(state,h));option.value=h.id;select.append(option);
      }
      if(!candidates.length){text(body,'今の仲間に装備できる人はいません。','hint');return;}
      const header=el('h3','','装備比較');
      header.classList.add('market-compare-title');
      const preview=el('div','market-diff');
      const equip=row('購入して装備','',()=>{
        const h=candidates.find(member=>member.id===select.value);
        finish(()=>buyAndEquip(state,id,shop,quantity(),h),back);
      },!max);
      body.append(header,select,preview,equip);
      const compare=()=>{
        const h=candidates.find(member=>member.id===select.value);
        const before=stats(h),after=stats({...h,gear:{...h.gear,[item.slot]:id}});
        preview.replaceChildren();
        text(preview,`装備中　${itemName(h,h.gear[item.slot])}`);
        text(preview,`候補　${itemName(h,id)}`,'hint');
        preview.append(statTable(ui,before,after));
      };
      select.addEventListener('change',compare);
      compare();
    }
  },back);
}
export function recommendationPanel(state,member,ui,back){
  const {panel,el,text,list,row,finish}=ui;
  const plan=recommendGear(state,member);
  const changes=slots.filter(slot=>plan[slot]!==member.gear[slot]);
  panel(`${personName(state,member)}のおすすめ装備`,body=>{
    if(!changes.length){text(body,'今の装備が最適です。');return;}
    const proposed=el('dl','market-totals');
    for(const slot of changes){
      proposed.append(el('dt','',slotName(slot)),el('dd','',`${itemName(member,member.gear[slot])} → ${itemName(member,plan[slot])}`));
    }
    body.append(proposed,statTable(ui,stats(member),stats({...member,gear:plan})));
    list(body).append(row('この装備に変更','',()=>finish(()=>equipBatch(state,member,plan),back)));
  },back);
}
