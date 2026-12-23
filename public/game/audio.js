import {audioTracks} from './audio-data.js';

export function createSound(settings){
  const music=new Audio();
  const effect=new Audio();
  music.loop=true;
  music.preload='none';
  effect.preload='none';
  let scene='', opened=false, context=null, musicGain=null, effectGain=null;
  const path=id=>new URL(`../assets/audio/${id}.mp3`,import.meta.url).href;
  function update(){
    const s=settings();
    const bgm=s.mute?0:s.bgm/100*.68;
    const sfx=s.mute?0:s.sfx/100*.8;
    if(musicGain&&effectGain){
      musicGain.gain.setTargetAtTime(bgm,context.currentTime,.025);
      effectGain.gain.setTargetAtTime(sfx,context.currentTime,.012);
    }else{
      music.volume=bgm;
      effect.volume=sfx;
    }
    if(!opened||!scene||s.mute||!s.bgm||document.hidden){music.pause();return;}
    const src=path(scene);
    if(music.src!==src)music.src=src;
    music.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',update);
  return {
    unlock(){
      if(!opened){
        opened=true;
        const AudioEngine=window.AudioContext??window.webkitAudioContext;
        if(AudioEngine){
          try{
            context=new AudioEngine();
            musicGain=context.createGain();
            effectGain=context.createGain();
            context.createMediaElementSource(music).connect(musicGain).connect(context.destination);
            context.createMediaElementSource(effect).connect(effectGain).connect(context.destination);
          }catch{
            context?.close().catch(()=>{});
            context=null;
            musicGain=null;
            effectGain=null;
          }
        }
      }
      if(context&&context.state!=='running')context.resume().catch(()=>{});
      if(music.paused)update();
    },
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
