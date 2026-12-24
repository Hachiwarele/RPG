import {regions, skills, elements} from './story.js';

const rosters = [
  '風灯狐:fox 山鳴きコウモリ:bat 野雫:jelly 苔ふくら:thornsnail 枝狩り:mimicflower 風渡りの子:florabbit 鈴芽:chestnutimp',
  '堰の泥鬼:golem 流れエラ:reedlurker 鉄脚ガニ:clockcrab 波紋ガエル:cannonfrog 水底の貝守:shellknight 流れ骨:bonefish 水弦の魔女:jellymage',
  'ことば食い:eyebook 白鈴の精:bellfairy 書棚の眠り茸:mushroommimic 石墨ナメクジ:quartzslug 灯紙の鬼:paperoni 大角の苔鹿:mossdeer 綴じ針蜘蛛:starspider',
  '浜の牙:rockshark 沖待ちの亡霊:ghost 砂隠れヤドカリ:hermit 沈んだ鐘:hauntedmirror 底潮クラゲ:jellymage 酸潮の骨魚:bonefish 泡の化け箱:chestling',
  '赤砂バサミ:scorpion 炭火犬:cinderhound 窯の小鬼:lavaimp 山吹トカゲ:wyvern 赤冠の蛇:basilisk 裏砂の大口:sandworm 灯芯獣:candlebeast',
  '白い大蛾:frostmoth 霜覗き:frosteye 雪山の番人:snowyeti 吹雪の渦:cyclone 凍り殻の亀:icetortoise 凍原の雷羊:stormram 白毛の月狼:moonwolf',
  'さかさ面:onimask 灰鐘コウモリ:bat 塔守の石像:gargoyle 戻り火:wisp 戸のうら鏡:hauntedmirror 野晒し王:slimeking 銅さびの獅子:rockshark',
  '赤い彗星:wyvern 石段の黒獣:cinderhound 封蝋の鬼:candlebeast 戦旗蜂:bellfairy 火粉の狐:fox 炉番石像:golem 城門の長老:treant',
  '底なし雫:jelly 墓潮の枯骨:bonefish ほどけた名簿:eyebook 波枕の怪魚:lanternfish いびつな冠:slimeking 銀の亡霊:ghost 墓標の草鹿:mossdeer',
  '炉鳴きの巨鳥:phoenix 星食い蛾:frostmoth 白熱の獄竜:sanddragon 星座の仮面:onimask 流星の王蛇:basilisk 遠雷の石羊:stormram 月影ゴーレム:golem',
];
const profiles = [
  {hp:.8,spd:4,attack:'quick'}, {hp:.84,spd:3,attack:'ailment'}, {hp:1,spd:0,attack:'spell'},
  {hp:1.2,spd:-2,attack:'shell'}, {hp:.91,spd:2,attack:'ailment'}, {hp:1.1,spd:-1,attack:'sweep'},
  {hp:1.12,spd:1,attack:'spell'},
];
const opposing = {'火':'水','水':'土','風':'火','土':'風','光':'闇','闇':'光'};
const statuses = ['毒','眠り','沈黙','麻痺'];
const illustration = {
  "f7-4": "carbuncle",
  "f6-1": "geodebat",
  "f8-0": "gelatinouscube",
  "f7-6": "dryad",
  "f7-5": "irongolem",
  "f9-6": "crystalgolem",
  "f3-5": "acidfin",
  "f8-1": "skeleton",
  "f3-4": "jellyfish",
  "f2-0": "hungrybook",
  "f8-2": "wanderingledger",
  "f7-3": "bee",
  "f2-4": "paperoni",
  "f9-3": "starmask",
  "f8-6": "deer",
  "b9": "magmagolem",
  "f6-6": "lion",
  "f8-5": "wraith",
  "f3-3": "drownedbell",
  "b8": "voidboss",
  "f8-3": "lionfish",
  "f7-1": "shadowpanther",
  "f7-0": "dragon",
  "f9-4": "hydra",
  "f7-2": "fireelemental",
  "f9-2": "elderdragon",
  "f9-1": "luna_moth",
  "b5": "puffcastle",
  "f9-5": "stonehorn",
  "b6": "deathknight",
  "f8-4": "goblinking",
  "f9-0": "griffin"
};
export const monsters = {};
regions.forEach((r,tier)=>{
  rosters[tier].split(' ').forEach((entry,n)=>{
    const [name, art]=entry.split(':');
    const p=profiles[n];
    const own=n===6?elements[(elements.indexOf(r.element)+2)%6]:r.element;
    const id=`f${tier}-${n}`;
    monsters[id]={id,name,art:illustration[id]??art,tier,element:own,weak:opposing[own],resist:own,
      hp:Math.round((31+tier*13)*p.hp),atk:10+tier*5+Math.floor(n/2),def:4+tier*2+(p.attack==='shell'?4:0),
      spd:8+tier*2+p.spd,xp:12+tier*7+n,gold:9+tier*4+n,pattern:p.attack,status:statuses[(tier+n)%4],
      drop:`m${tier}`,rare:`r${tier}`,
    };
  });
  const id=`b${tier}`;
  monsters[id]={id,name:r.boss,art:illustration[id]??r.art,tier,element:r.element,weak:opposing[r.element],resist:r.element,
    hp:[105,180,280,390,485,580,685,830,980,1180][tier],atk:13+tier*5,def:6+tier*2,
    spd:8+tier*2,xp:105+tier*55,gold:85+tier*68,pattern:'boss',status:statuses[tier%4],
    drop:`b${tier}`,
  };
});
export const formations = [
  [[0],[1],[2],[0,2],[3],[1,4],[5],[6],[3,5]],
  [[0],[1,0],[2],[3,1],[4],[5,2],[6],[0,3,1]],
  [[0,1],[2],[3,0],[4],[1,2,3],[5,1],[6],[6,0]],
  [[0,2],[1,4],[5],[6],[2,3],[3,0,4],[5,1,2]],
  [[0,1],[2,6],[3],[1,4],[0,5],[5,4,1],[2,3,6]],
  [[0,1],[2],[3,6],[4,0],[5,1],[4,2,3],[5,6,1]],
  [[0,1],[2,3],[4],[0,5],[2,6],[5,0,3],[2,4,1]],
  [[0,1],[2,4],[3,5],[5,6],[0,2,4],[1,3,6],[3,4,2]],
  [[0,1],[2,3],[4,5],[5,6],[0,2,4],[1,3,6],[3,4,2]],
  [[0,1],[2,3],[4,5],[5,6],[0,2,4],[1,3,6],[3,4,2]],
];
export const slots = ['武器','盾','頭','体','飾り'];
const allJobs=['hero','kian','neri','towa'];
const make=(name,type,price,description,data={})=>({name,type,price,description,...data});
export const items = {
  herb:make('薬草','消耗品',12,'HPを38回復。',{effect:'heal',power:38}),
  tonic:make('野蜜瓶','消耗品',32,'HPを90回復。',{effect:'heal',power:90}),
  ether:make('月露','消耗品',32,'MPを28回復。',{effect:'mp',power:28}),
  antidote:make('澄み塩','消耗品',19,'毒・眠り・麻痺・沈黙を回復。',{effect:'cure',power:0}),
  feather:make('返り羽','消耗品',65,'戦闘不能の仲間を半分のHPで蘇生。',{effect:'revive',power:50}),
  lure:make('旅人の香','消耗品',24,'48歩の間、通常戦闘を避ける。',{effect:'repel',power:48}),
  lantern:make('ヨスガの火皿','重要品',0,'サビばあさんに渡された火皿。灯火を移して持ち歩ける。'),
  boat:make('トバリの舟札','重要品',0,'港の小舟を使うための舟札。'),
};
const names = ['柳','流木','鈴枝','黒珊瑚','赤硝子','霜銀','鐘銅','環金','墓海','星鋼'];
const materials = ['風鳴りの種','流れ杭','ページの切れ端','沈鐘の欠片','赤い炉のかけら','氷綿','古い銅釘','灰印','鏡の砂','星火の煤'];
const rareNames = ['狐火の鈴','堰の真珠','筆先の眼','泡影の羅針盤','砂竜の鱗環','白鯨の呼子','逆さの鐘舌','灰冠の留め金','無銘の指輪','炉主の星冠'];
const bossNames = ['風守の指輪','堰食みの大盾','蔵書官の眼鏡','弔い人の外套','暦竜の長剣','白鯨の骨髪飾り','執政官の鉄面','イリオの小冠','無名の白衣','原初の星杖'];
const baseEquipment = [
  ['の剣','武器',['hero','kian'],{atk:8},'丈夫な片手剣。'],
  ['の盾','盾',['hero','kian','towa'],{def:5},'打撃を受け止める盾。'],
  ['の額当て','頭',allJobs,{def:3,spd:1},'軽い額当て。'],
  ['の旅装','体',allJobs,{def:5,hp:9},'街道を行く者の上着。'],
  ['の小守','飾り',allJobs,{mp:6,spd:1},'遠出の無事を祈るお守り。'],
  ['の杖','武器',['neri','towa'],{atk:6,mp:5},'魔力を通しやすい杖。'],
  ['の手甲','盾',['neri','hero','kian'],{def:3,spd:3},'身軽に動ける手甲。'],
  ['の鎖衣','体',['hero','kian'],{def:8,hp:10,spd:-1},'重い鎖を編んだ防具。'],
];
const statsFor=(base,tier)=>Object.fromEntries(Object.entries(base).map(([stat,v])=>[stat,v+Math.floor(tier*({atk:3,def:2,hp:4,mp:2,spd:.45}[stat]))]));
regions.forEach((r,tier)=>{
  items[`m${tier}`]=make(materials[tier],'素材',10+tier*5,`${r.site}で集まる合成用素材。`);
  items[`r${tier}`]=make(rareNames[tier],'装備',100+tier*48,`${r.site}の魔物がまれに落とす。`,{slot:'飾り',jobs:allJobs,stats:{hp:14+tier*5,mp:5+tier*2,spd:3+tier}});
  const slot=['飾り','盾','頭','体','武器','頭','頭','飾り','体','武器'][tier];
  const stats=slot==='武器'?{atk:14+tier*4,mp:7}:slot==='飾り'?{hp:12+tier*6,mp:7+tier*2}: {def:7+tier*3,hp:14+tier*5};
  const jobs=tier===4?['hero','kian']:tier===9?['neri','towa']:allJobs;
  items[`b${tier}`]=make(bossNames[tier],'装備',0,`${r.boss}が遺した固有装備。`,{slot,jobs,stats});
  baseEquipment.forEach(([suffix,slot, jobs,base,description],n)=>{
    items[`e${tier}-${n}`]=make(names[tier]+suffix,'装備',40+tier*34+[10,0,0,14,4,12,0,20][n],description,{slot,jobs,stats:statsFor(base,tier)});
  });
});
export const recipes = [
  {out:'tonic',needs:{herb:2,m0:1}},
  {out:'ether',needs:{m1:1,m2:1}},
  {out:'feather',needs:{m3:1,m4:1}},
  {out:'r5',needs:{m5:4,m6:2}},
  {out:'e8-7',needs:{m7:3,m8:2}},
  {out:'e9-5',needs:{m8:3,m9:2}},
];
export const gearStats = (item, rank=0) => Object.fromEntries(Object.entries(item.stats).map(([key,value])=>[
  key,value+(value>0?rank*(key==='hp'?5:key==='spd'?1:2):0),
]));
export const shopStock = (tier)=>({
  '武器屋':[`e${tier}-0`,`e${tier}-5`],
  '防具屋':Array.from({length:8},(_,i)=>i).filter(i=>i!==0&&i!==5).map(i=>`e${tier}-${i}`),
  '道具屋':['herb','tonic','ether','antidote','feather','lure'],
});
export const skillFor = id=>skills[id];
