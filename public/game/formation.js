// The trail is presentation state. It never changes collision or the save format.
const trails=new WeakMap();
const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
const time=()=>globalThis.performance?.now()??Date.now();
export function resetFormation(state){
  trails.set(state,{map:state.map,steps:[],at:0,previous:[],slide:null});
}
export function recordStep(state,fromX,fromY,previous){
  let trail=trails.get(state);
  if(!trail||trail.map!==state.map){
    resetFormation(state);
    trail=trails.get(state);
  }
  const from={x:fromX,y:fromY,face:[state.x-fromX,state.y-fromY]};
  const next={x:state.x,y:state.y};
  if(!adjacent(from,next)){resetFormation(state);return;}
  trail.previous=previous.some(p=>p.x===next.x&&p.y===next.y)?[]:previous;
  trail.slide=null;
  trail.steps.unshift(from);
  trail.steps.length=Math.min(24,trail.steps.length);
  trail.at=time();
}
export function formation(state){
  const trail=trails.get(state);
  const head={member:state.party[0],x:state.x,y:state.y,face:state.face};
  const result=[head];
  if(!trail||trail.map!==state.map)return result;
  for(const point of trail.steps){
    if(result.length===state.party.length)break;
    if(result.some(p=>p.x===point.x&&p.y===point.y))continue;
    const previous=result.at(-1);
    if(!adjacent(point,previous))continue;
    result.push({...point,member:state.party[result.length],face:[previous.x-point.x,previous.y-point.y]});
  }
  return result;
}
export function recordSlide(state,x,y){
  const trail=trails.get(state);
  if(trail)trail.slide={x,y};
}
export function movementProgress(state,now=time()){
  const trail=trails.get(state);
  return Math.min(1,(now-(trail?.at??0))/(trail?.slide?260:104));
}
export function characterPosition(state,actor,progress){
  const trail=trails.get(state);
  const adjacentStep=trail?.previous.find(p=>p.member.id===actor.member.id);
  const from=actor.member.id==='hero'&&trail?.slide?trail.slide:
    adjacentStep&&adjacent(actor,adjacentStep)?adjacentStep:null;
  if(!from)return [actor.x,actor.y];
  return [from.x+(actor.x-from.x)*progress,from.y+(actor.y-from.y)*progress];
}
