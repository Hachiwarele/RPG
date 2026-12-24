// The trail is presentation state. It never changes collision or the save format.
const trails=new WeakMap();
const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
const time=()=>globalThis.performance?.now()??Date.now();
export function resetFormation(state){
  trails.set(state,{map:state.map,steps:[],length:1,at:0,previous:[],slide:null});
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
  trail.length=Math.min(state.party.length,trail.length+1);
  trail.steps.unshift(from);
  trail.steps.length=Math.min(24,trail.steps.length);
  trail.at=time();
}
export function formation(state){
  const trail=trails.get(state);
  const head={member:state.party[0],x:state.x,y:state.y,face:state.face};
  const result=[head];
  if(!trail||trail.map!==state.map)return result;
  const recent=[...new Map(trail.steps.slice().reverse().map(p=>[p.x+','+p.y,p])).values()].reverse();
  // Prefer a full line on already traversed tiles. A dead end stacks the tail
  // on the final reached tile until there is space to spread out again.
  function trace(line){
    if(line.length>=trail.length)return line;
    let best=line;
    for(const point of recent){
      if(!adjacent(point,line.at(-1))||line.some(p=>p.x===point.x&&p.y===point.y))continue;
      const attempt=trace([...line,point]);
      if(attempt.length>best.length)best=attempt;
      if(best.length===trail.length)break;
    }
    return best;
  }
  const line=trace([head]);
  for(let i=1;i<trail.length;i++){
    const point=line[Math.min(i,line.length-1)];
    const front=line[Math.min(i-1,line.length-1)];
    const stacked=i>=line.length;
    const face=stacked?result.at(-1).face:[front.x-point.x,front.y-point.y];
    result.push({...point,member:state.party[i],face,stacked:stacked?i-line.length+1:0});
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
