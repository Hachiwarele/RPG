const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'grapheme'}):null;

export function travelerName(input){
  const cleaned=input.normalize('NFC').replace(/[\p{Cc}\p{Cs}\u200B\u202A-\u202E\u2066-\u2069\uFFFD]/gu,'').trim();
  const characters=segmenter?Array.from(segmenter.segment(cleaned),part=>part.segment):Array.from(cleaned);
  let name='';
  for(const part of characters.slice(0,12)){
    if(name.length+part.length>48)break;
    name+=part;
  }
  return name||'アサ';
}
