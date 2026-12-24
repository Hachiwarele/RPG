const puzzle=(title,hint,kind,data={})=>({title,hint,kind,...data});
export const dungeons={
  'd0-1':puzzle('風車のおもり','入口近くの丸石を、東の床にある丸いくぼみまで押す。石が角に寄ったら、風車の支柱で元に戻せる。','stone',
    {stone:[2,8],plate:[4,8]}),
  'd1-0':puzzle('水位調整','水位が高いと橋が沈む。水位を橋の高さに合わせてから、橋を固定する。下げすぎると橋が底に引っかかる。','dial',
    {labels:['深い','橋の高さ','浅い'],start:0,target:1,forward:'水を抜く',backward:'水を入れる',confirm:'橋を固定する'}),
  'd2-1':puzzle('三冊の本','貸し出し札には「朝に出発し、昼に休み、夜に帰る」とある。机の三冊をこの順に開く。','sequence',
    {labels:['夜の本','朝の本','昼の本'],order:[1,2,0]}),
  'd3-0':puzzle('潮待ちの橋','満ち潮で船が浮き、引き潮で桟橋に収まる。潮を待ってから綱を引く。','tide'),
  'd4-0':puzzle('炉の遮熱板','熱風は横に吹いている。遮熱板を横向きにそろえると、焼けた敷石が冷える。','dial',
    {labels:['縦向き','斜め向き','横向き'],start:0,target:2,forward:'右へ回す',backward:'左へ回す'}),
  'd5-0':puzzle('氷の滑走路','南の青い氷に、西から東へ乗る。止まるまで滑ると、対岸の床を踏める。','ice',
    {ice:[[3,7],[4,7],[5,7]],plate:[6,7]}),
  'd6-0':puzzle('弔いの鐘','石碑には「足元の土に一度、空に二度」と刻まれている。低い鐘を一度、高い鐘を二度鳴らす。','sequence',
    {labels:['高い鐘','低い鐘'],order:[1,0,0]}),
  'd7-1':puzzle('夜明けの灯皿','王の部屋に光を入れる。東の火を灯すと、西の鏡に届く。最後に鏡の火を中央へ移す。','sequence',
    {labels:['中央の皿','西の鏡','東の灯'],order:[2,1,0]}),
  'd8-0':puzzle('返事を渡す浜','波の輪は、白い輪を踏んでから青い輪を踏むと応える。どの輪からも浜に帰れる。','portal',
    {pads:[{from:[2,6],to:[8,7],color:0},{from:[5,6],to:[12,7],color:1}]}),
  'd9-0':puzzle('星明かりの鏡','左の鏡が光を受け、右の鏡が炉に向ける。左右それぞれの向きをそろえる。','mirror'),
};
const at=(point,x,y)=>point?.[0]===x&&point?.[1]===y;
const key=map=>'puzzle:'+map.id;
const gate=map=>'gate-'+map.id;
export const gateOpen=(state,map,id=gate(map))=>Boolean(state.flags[id]||state.flags['b'+map.tier]);
export function puzzleState(state,map){
  const p=dungeons[map.id];
  const progress=state.flags[key(map)]??{};
  return {stone:p?.stone,position:p?.start??0,sequence:[],right:0,left:0,...progress};
}
function complete(state,map){
  if(gateOpen(state,map))return false;
  state.flags[gate(map)]=true;
  state.records.levers=(state.records.levers??0)+1;
  return true;
}
export function dungeonOptions(state,map){
  const p=dungeons[map.id], v=puzzleState(state,map);
  if(!p||gateOpen(state,map))return null;
  switch(p.kind){
    case 'dial': {
      const choices=[['forward',p.forward],['backward',p.backward]];
      if(p.confirm)choices.push(['confirm',p.confirm]);
      return {status:p.labels[v.position],choices};
    }
    case 'sequence': return {status:v.sequence.map(i=>p.labels[i]).join('、'),choices:p.labels.map((label,i)=>[i,label])};
    case 'tide': return {status:v.position?'引き潮':'満ち潮',choices:[['wait','潮が変わるのを待つ'],['rope','綱を引く']]};
    case 'mirror': return {status:`左の鏡 ${['壁','右の鏡'][v.left]}　右の鏡 ${['天井','壁','炉'][v.right]}`,choices:[['left','左の鏡を回す'],['right','右の鏡を回す']]};
    default: return {status:'',choices:[]};
  }
}
export function operateDungeon(state,map,choice){
  const p=dungeons[map.id], options=dungeonOptions(state,map);
  if(!options)return {};
  if(choice==='reset'){
    delete state.flags[key(map)];
    return {changed:true,message:'仕掛けを元に戻した。'};
  }
  if(!options.choices.some(([value])=>value===choice))return {};
  const v=puzzleState(state,map);
  let solved=false,message='';
  switch(p.kind){
    case 'dial': {
      if(choice==='confirm'){
        solved=v.position===p.target;
        if(!solved)message='この水位では橋が固定できない。';
      }else{
        const next=v.position+(choice==='forward'?1:-1);
        v.position=p.confirm?Math.min(p.labels.length-1,Math.max(0,next)):(next+p.labels.length)%p.labels.length;
        solved=!p.confirm&&v.position===p.target;
      }
      break;
    }
    case 'sequence':
      if(p.order[v.sequence.length]===choice){
        v.sequence=[...v.sequence,choice];
        solved=v.sequence.length===p.order.length;
      }else{
        v.sequence=[];
        message='順番が違う。はじめからやり直せる。';
      }
      break;
    case 'tide':
      if(choice==='wait')v.position=1-v.position;
      else if(v.position)solved=true;
      else message='波が高く、綱はまだたるんでいる。';
      break;
    case 'mirror':
      if(choice==='left')v.left=(v.left+1)%2;
      else v.right=(v.right+1)%3;
      solved=v.left===1&&v.right===2;break;
  }
  state.flags[key(map)]=v;
  return {changed:true,solved:solved&&complete(state,map),message};
}
export function stoneAt(state,map,x,y){
  return dungeons[map.id]?.kind==='stone'&&!gateOpen(state,map)&&at(puzzleState(state,map).stone,x,y);
}
export function pushStone(state,map,dx,dy,walkable){
  const x=state.x+dx,y=state.y+dy;
  if(!stoneAt(state,map,x,y))return false;
  const nx=x+dx,ny=y+dy;
  if(!walkable(nx,ny))return false;
  state.flags[key(map)]={stone:[nx,ny]};
  if(at(dungeons[map.id].plate,nx,ny))complete(state,map);
  return true;
}
export function dungeonStep(state,map,dx,dy,walkable,move){
  const p=dungeons[map.id];
  if(!p)return false;
  if(p.kind==='ice'){
    const start=[state.x,state.y];
    while(p.ice.some(point=>at(point,state.x,state.y))&&walkable(state.x+dx,state.y+dy)){
      move(state.x+dx,state.y+dy);
    }
    if(!at(start,state.x,state.y)&&at(p.plate,state.x,state.y))return complete(state,map);
  }
  if(p.kind==='portal'){
    const pad=p.pads.find(pad=>at(pad.from,state.x,state.y));
    if(!pad)return false;
    const progress=puzzleState(state,map);
    if(pad.color===0&&!gateOpen(state,map))state.flags[key(map)]={position:1};
    move(...pad.to,true);
    return pad.color===1&&progress.position===1&&complete(state,map);
  }
  return false;
}
