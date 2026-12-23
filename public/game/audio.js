import {audioTracks} from './audio-data.js';

export function createSound(settings){
  const music=new Audio();
  const effect=new Audio();
  music.loop=true;
  music.preload='none';
  effect.preload='none';
  let scene='', opened=false;
  const path=id=>new URL(`../assets/audio/${id}.mp3`,import.meta.url).href;
  function update(){
    const s=settings();
    music.volume=s.mute?0:s.bgm/100*.68;
    effect.volume=s.mute?0:s.sfx/100*.8;
    if(!opened||!scene||s.mute||!s.bgm||document.hidden){music.pause();return;}
    const src=path(scene);
    if(music.src!==src)music.src=src;
    music.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',update);
  return {
    unlock(){if(!opened){opened=true;update();}},
    scene(key){const next=audioTracks.includes(key)?key:'';if(scene!==next){scene=next;update();}},
    update,
    effect(key){
      if(!opened||settings().mute||!settings().sfx||!audioTracks.includes(key)||document.hidden)return;
      const src=path(key);
      if(effect.src!==src)effect.src=src;
      else effect.currentTime=0;
      effect.play().catch(()=>{});
    },
  };
}
