import {items} from './catalog.js';
import {heroes,regions,elements} from './story.js';
import {personName} from './state.js';
import {bookRecords,bookTotals,knownRegions,itemSources} from './book-data.js';
import {paintSprite,previewSprite} from './render.js';
import {rect} from './terrain-art.js';

const glyphs={
  sword:['.......##','......#*#','.....#*#.','....#*#..','#..#*#...','###*#....','.###.....','##.#.....','###......'],
  wand:['.....#...','....#*#..','...#***#.','....#*#..','....##...','...#*....','..#*.....','.#*......','##.......'],
  shield:['#########','#*******#','#**###**#','#***#***#','.***#***.','.#*****#.','..#***#..','...#*#...','....#....'],
  helm:['..#####..','.#*****#.','#***#***#','#***#***#','#**###**#','#*#...#*#','###...###','.........','.........'],
  robe:['.###.###.','#**###**#','#***#***#','.*******.','..*****..','..**#**..','.***#***.','.***#***.','#########'],
  ring:['...###...','..#***#..','...###...','..##*##..','.#*...*#.','.#*...*#.','.#*...*#.','..#***#..','...###...'],
  potion:['...###...','...#*#...','...###...','..##*##..','.#*****#.','.#**#**#.','.#*****#.','.#*****#.','..#####..'],
  leaf:['....##...','...#**#..','..#***#..','.#****#..','#***##...','#**#.....','.###.....','.##......','##.......'],
  feather:['......##.','....##*#.','...#***#.','..#***#..','.#***#...','.#**#....','..##.....','.#.......','#........'],
  ore:['...###...','..#***#..','.#*##**#.','#***#***#','#*******#','.#***#*#.','..#####..','.........','.........'],
  key:['..###....','.#***#...','.#*.*#...','..###....','...#*#...','....#*#..','.....###.','......#*.','.......##'],
};
const stats={hp:'HP',atk:'攻撃',def:'防御',spd:'素早さ',mp:'MP'};
const pad=n=>String(n).padStart(3,'0');
function icon(canvas,id,item){
  const c=canvas.getContext('2d'), digit=Number(id.match(/\d+/)?.[0]??0);
  const key=item.slot==='武器'?(item.name.endsWith('杖')?'wand':'sword'):({盾:'shield',頭:'helm',体:'robe',飾り:'ring'})[item.slot]
    ??({herb:'leaf',feather:'feather',antidote:'ore',boat:'key',lantern:'key'})[id]??(item.type==='素材'?'ore':'potion');
  const colors=['#9fbb84','#8fc3b7','#cbb58c','#9eb3d3','#dc9473','#b8d5da','#c7a18b','#e2c47b','#baacc7','#a2bfdc'];
  glyphs[key].forEach((row,y)=>Array.from(row).forEach((pixel,x)=>{
    if(pixel!=='.')rect(c,pixel==='*'?colors[digit]??colors[0]:'#544052',11+x*3,11+y*3,3,3);
  }));
}
function artView(el,record,mode,animated=false){
  const c=el('canvas','book-icon');
  c.width=c.height=50;c.setAttribute('aria-hidden','true');
  if(mode==='items'){icon(c,record.id,record.data);return c;}
  if(!animated){previewSprite(c,record.data.art);return c;}
  const ctx=c.getContext('2d');
  let started=0,prev=-1;
  const draw=now=>{
    if(!c.isConnected&&started)return;
    started||=now;
    const frame=Math.floor((now-started)/155);
    if(frame!==prev){prev=frame;ctx.clearRect(0,0,50,50);paintSprite(ctx,record.data.art,frame,25,48,46,46);}
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return c;
}
export function createJournal(state,ui){
  const {el,button,row,panel}=ui;
  const labels={monsters:'魔物図鑑',items:'武器・防具・道具図鑑'};
  const filters={monsters:{},items:{}};
  const page={monsters:0,items:0};
  const LIMIT=12;
  const count=mode=>bookRecords(state,mode,{stage:'known'}).length+bookRecords(state,mode,{stage:'defeated'}).length;
  const fraction=mode=>`${count(mode)} / ${bookTotals[mode]}`;
  function open(){
    panel('旅の図鑑',body=>{
      body.classList.add('folio');
      for(const mode of ['monsters','items'])body.append(row(labels[mode],fraction(mode),()=>index(mode)));
    },ui.back);
  }
  function select(label,options,value,update){
    const field=el('select');
    field.setAttribute('aria-label',label);
    for(const [id,name] of options){
      const option=el('option','',name);option.value=id;field.append(option);
    }
    field.value=value??'';
    field.addEventListener('change',()=>update(field.value));
    return field;
  }
  function index(mode){
    const creature=mode==='monsters', current=filters[mode];
    panel(labels[mode],body=>{
      body.classList.add('folio','folio-index');
      const head=el('div','folio-summary',`収集 ${fraction(mode)}　${Math.round(count(mode)/bookTotals[mode]*100)}%`);
      if(creature)head.append(el('span','',`討伐済み ${bookRecords(state,mode,{stage:'defeated'}).length}種`));
      const controls=el('div','folio-filters');
      const search=el('input');
      search.type='search';search.placeholder='名前で検索';search.setAttribute('aria-label','名前で検索');search.value=current.query??'';
      const sheet=el('div','folio-sheet'),nav=el('div','folio-nav');
      body.append(head,search,controls,sheet,nav);
      const update=(key,value)=>{current[key]=value;page[mode]=0;paint();};
      search.addEventListener('input',()=>update('query',search.value));
      const labelsByStage=creature?[['','発見・討伐'],['unknown','未発見'],['known','発見済み'],['defeated','討伐済み']]:[['','入手状況'],['known','入手済み'],['unknown','未入手']];
      controls.append(select('記録の状態',labelsByStage,current.stage,value=>update('stage',value)));
      if(creature){
        controls.append(select('地域',[['','全地域'],...knownRegions(state)],current.region,value=>update('region',value)),
          select('属性',[['','全属性'],...elements.map(v=>[v,v])],current.element,value=>update('element',value)));
      }else controls.append(select('種類',[['','全種類'],...['武器','防具','アクセサリー','消耗品','素材','重要品'].map(v=>[v,v])],current.type,value=>update('type',value)));
      function paint(){
        const all=bookRecords(state,mode,current);
        const max=Math.max(1,Math.ceil(all.length/LIMIT));
        page[mode]=Math.min(page[mode],max-1);
        sheet.replaceChildren();nav.replaceChildren();
        if(!all.length)sheet.append(el('p','folio-empty','該当する記録はありません。'));
        const grid=el('div','folio-grid');
        for(const record of all.slice(page[mode]*LIMIT,(page[mode]+1)*LIMIT)){
          const card=button('',()=>detail(record,mode),'folio-entry',!record.data);
          card.append(el('small','entry-number',pad(record.index)));
          card.append(record.data?artView(el,record,mode):el('span','entry-unknown','？'));
          card.append(el('span','entry-name',record.data?.name??(creature?'未発見':'未入手')));
          if(record.data)card.append(el('small','entry-state',creature?(record.stage==='defeated'?`討伐 ${state.seen[record.id]}`:'発見済み'):'入手済み'));
          grid.append(card);
        }
        sheet.append(grid);
        const change=n=>{page[mode]+=n;paint();};
        nav.append(button('前へ',()=>change(-1),'folio-turn',page[mode]===0),
          el('span','',`${page[mode]+1} / ${max}`),button('次へ',()=>change(1),'folio-turn',page[mode]>=max-1));
      }
      paint();
    },open);
  }
  function detail(record,mode){
    if(!record.data)return;
    const data=record.data,id=record.id,creature=mode==='monsters';
    panel(data.name,body=>{
      body.classList.add('folio');
      const heading=el('div','folio-detail-head');
      heading.append(artView(el,record,mode,creature));
      const caption=el('div');
      caption.append(el('small','',`No. ${pad(record.index)}`),el('p','',creature?`討伐数 ${state.seen[id]??0}`:`所持 ${state.inventory[id]??0}個`));
      heading.append(caption);body.append(heading);
      const fact=(label,value)=>{
        if(!value)return;
        const line=el('div','folio-fact');
        line.append(el('strong','',label),el('span','',value));body.append(line);
      };
      if(creature){
        fact('生息地',regions[data.tier].site);
        fact('能力',`HP ${data.hp}　攻撃 ${data.atk}　防御 ${data.def}　素早さ ${data.spd}`);
        fact('属性',`${data.element}　弱点 ${data.weak}　耐性 ${data.resist}`);
        if(data.drop)fact('ドロップ',items[data.drop].name);
        if(data.rare)fact('レアドロップ',items[data.rare].name);
      }else{
        fact('種類',data.slot==='飾り'?'アクセサリー':data.slot??data.type);
        fact('効果',data.description);
        if(data.stats)fact('能力',Object.entries(data.stats).map(([k,v])=>`${stats[k]} ${v>0?'+':''}${v}`).join('　'));
        if(data.jobs)fact('装備できる職業',data.jobs.map(job=>heroes[job].job).join('、'));
        if(data.jobs)fact('装備中',state.party.filter(member=>Object.values(member.gear).includes(id)).map(member=>personName(state,member)).join('、')||'なし');
        const {shops,drops,synthesis,treasure,rewards,story}=itemSources(state,id);
        if(shops.length)fact('購入',shops.map(([town,shop])=>town+'の'+shop).join('、'));
        if(drops.length)fact('ドロップ',drops.map(d=>d.name+(d.rare?'（レア）':'')).join('、'));
        if(synthesis.length)fact('合成',synthesis.map(parts=>parts.map(([name,n])=>`${name} × ${n}`).join('、')).join(' / '));
        if(treasure.length)fact('宝箱',treasure.join('、'));
        if(rewards.length)fact('依頼の報酬',rewards.join('、'));
        fact('入手',story);
      }
    },()=>index(mode));
  }
  return open;
}
