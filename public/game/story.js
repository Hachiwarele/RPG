export const heroes = {
  hero: {name:'アサ', job:'勇者', art:'ranger', hp:72,mp:23,atk:16,def:8,spd:10, skills:['ember','mend','gust','rally','radiant','sunrise','oath']},
  kian: {name:'キアン', job:'戦士', art:'knight', hp:100,mp:15,atk:20,def:13,spd:7, skills:['cleave','cover','break','shale','provoke','laststand','meteor']},
  neri: {name:'ネリ', job:'魔法使い', art:'witch', hp:60,mp:42,atk:15,def:7,spd:12, skills:['torrent','gale','sleep','cinder','silence','quicksand','eclipse','tempest']},
  towa: {name:'トワ', job:'僧侶', art:'astralmonk', hp:78,mp:37,atk:14,def:9,spd:9, skills:['heal','purify','ward','revive','beacon','sanctuary','return','mercy']},
};
export const elements = ['火','水','風','土','光','闇'];
const sk=(name,mp,type,power,description,effect={})=>({name,mp,type,power,description,...effect});
export const skills = {
  ember:sk('手灯り',3,'magic',14,'敵一体に火属性ダメージ。',{element:'火'}),
  mend:sk('火守りの手',4,'heal',30,'味方一人のHPを回復。'),
  gust:sk('渡り風',4,'magic',23,'敵一体に風属性ダメージ。',{element:'風'}),
  rally:sk('旅路の誓い',5,'buff',1,'味方全員の攻撃力を強化。',{all:true,status:'猛攻'}),
  radiant:sk('継火の刃',8,'magic',45,'敵一体に強力な光属性ダメージ。',{element:'光'}),
  sunrise:sk('東雲',14,'magic',53,'敵全体に火属性ダメージ。',{element:'火',all:true}),
  oath:sk('帰り火',14,'heal',72,'味方全員のHPを回復。',{all:true}),
  cleave:sk('薙ぎ払い',3,'hit',11,'敵全体を物理攻撃。',{all:true}),
  cover:sk('盾の誓い',3,'buff',1,'味方全員の防御力を強化。',{all:true,status:'加護'}),
  break:sk('鎧砕き',4,'hit',22,'敵一体の守りを下げる。',{status:'脆弱'}),
  shale:sk('石畳割り',5,'hit',31,'敵一体に土属性ダメージ。',{element:'土'}),
  provoke:sk('殿の盾',3,'buff',1,'敵の単体攻撃を引き受ける。',{status:'庇護'}),
  laststand:sk('鉄の踏ん張り',7,'heal',57,'キアン自身のHPを回復。',{self:true}),
  meteor:sk('落星撃',12,'hit',50,'敵全体に土属性ダメージ。',{element:'土',all:true}),
  torrent:sk('水糸',4,'magic',24,'敵一体に水属性ダメージ。',{element:'水'}),
  gale:sk('窓鳴らし',6,'magic',20,'敵全体に風属性ダメージ。',{element:'風',all:true}),
  sleep:sk('眠り砂',5,'debuff',0,'敵一体を眠らせる。',{status:'眠り'}),
  cinder:sk('炭の雨',8,'magic',32,'敵全体に火属性ダメージ。',{element:'火',all:true}),
  silence:sk('無音の鐘',5,'debuff',0,'敵一体の魔法を封じる。',{status:'沈黙'}),
  quicksand:sk('砂の手',6,'magic',28,'敵一体に土属性ダメージ。麻痺を与えることがある。',{element:'土',status:'麻痺'}),
  eclipse:sk('隠れ月',9,'magic',49,'敵一体に闇属性ダメージ。',{element:'闇'}),
  tempest:sk('白波の嵐',13,'magic',47,'敵全体に水属性ダメージ。',{element:'水',all:true}),
  heal:sk('縫い灯',4,'heal',48,'味方一人のHPを回復。'),
  purify:sk('露払い',4,'cure',0,'味方全員の状態異常を回復。',{all:true}),
  ward:sk('巡礼の祈り',5,'buff',1,'味方全員の防御力を強化。',{status:'加護',all:true}),
  revive:sk('息合わせ',9,'revive',40,'戦闘不能の仲間一人を蘇生。'),
  beacon:sk('灯標',7,'magic',32,'敵全体に光属性ダメージ。',{element:'光',all:true}),
  sanctuary:sk('聖域',12,'heal',67,'味方全員のHPを回復。',{all:true}),
  return:sk('遠灯渡り',0,'travel',0,'探索中に発見済みの街へ転移。'),
  mercy:sk('夜明けの鐘',18,'revive',60,'戦闘不能の仲間を全員蘇生。',{all:true}),
};

export const regions = [
  {town:'ヨスガ村',site:'風根の祠',biome:'meadow',element:'風',marker:'windmill',boss:'風根の番人',art:'treant', goal:'ヨスガ村の東、風根の祠で消えかけた風の灯を探す。',seal:'風の灯',mechanic:'風車の羽根を回せば、祠の古い閂が外れる。'},
  {town:'イサナ砦',site:'水声の導水路',biome:'water',element:'水',marker:'waterwheel',boss:'堰を食むもの',art:'kraken',goal:'イサナ砦から水声の導水路へ。堰を塞ぐ魔物を退ける。',seal:'水の灯',mechanic:'水門を開くと排水が始まり、低い通路を渡れる。'},
  {town:'鐘枝の市',site:'玻璃書庫',biome:'forest',element:'光',marker:'well',boss:'忘却の蔵書官',art:'eyebook',goal:'鐘枝の市に向かい、玻璃書庫で灯火の記録を読む。',seal:'光の灯',mechanic:'真鍮の鐘を鳴らすと、音を遮る扉が開く。'},
  {town:'トバリ港',site:'潮葬の浜穴',biome:'coast',element:'闇',marker:'lighthouse',boss:'潮底の葬送者',art:'lanternfish',goal:'トバリ港の潮葬の浜穴で闇の灯を迎える。',seal:'闇の灯',mechanic:'浮標の綱を引いて、潮待ちの橋を架ける。'},
  {town:'硝子砂の宿',site:'日輪の窯',biome:'desert',element:'火',marker:'observatory',boss:'灼砂の暦竜',art:'sanddragon',goal:'トバリ港から船で南東へ。日輪の窯で火の灯を探す。',seal:'火の灯',mechanic:'遮熱板を下ろすと、焼けた敷石が冷える。'},
  {town:'冬燈の里',site:'白鯨の氷窟',biome:'snow',element:'土',marker:'lodge',boss:'氷窟の白い鯨',art:'icetortoise',goal:'砂の宿から北へ。白鯨の氷窟に眠る土の灯を起こす。',seal:'土の灯',mechanic:'氷の楔を抜くと、崩れた岸に流氷が引っ掛かる。'},
  {town:'夜針の宿場',site:'断鐘の塔',biome:'ruins',element:'闇',marker:'drawbridge',boss:'焼印の執政官',art:'gargoyle',goal:'夜針の宿場を通り、断鐘の塔で行方不明者の名簿を探す。',seal:'名を刻んだ銅板',mechanic:'鐘楼の重りを外すと、閂が外れる。'},
  {town:'環火城下',site:'灰環城',biome:'citadel',element:'火',marker:'castle',boss:'灰冠王イリオ',art:'phoenix',goal:'環火城下から灰環城へ。集めた灯火をイリオに届ける。',seal:'夜明けの火種',mechanic:'六つの色が一つになる。王の間への扉が開く。'},
  {town:null,site:'名なしの墓海',biome:'coast',element:'闇',boss:'空白を喰らうもの',art:'hauntedmirror',goal:'環火城の東の浜で、白い花を調べて墓海への道を探す。',seal:'名もなき火',mechanic:'刻まれなかった名を読むと、最後の潮門が開く。'},
  {town:null,site:'星を覆う炉',biome:'citadel',element:'光',boss:'原初の白炉',art:'starspider',goal:'墓海のさらに東。星を覆う炉の火を鎮める。',seal:'星炉の心臓',mechanic:'二つの火を混ぜると、封印がほどける。'},
];

export const fieldNotes = [
  ['サビ婆','灯が弱ると、帰る方角を忘れる者がいる。小さな火でいい。道の途中にも置いておくれ。'],
  ['堰番','水の灯は毎朝、堰の柱に今日の水位を照らしていた。暗くなって分かったよ。あれは暮らしの道具だったんだ。'],
  ['古書商','灯を持ち出した者は裏切り者と書かれている。しかし、同じ日付の炊き出しの記録には、その者の名前がある。'],
  ['舟守','潮が名前を消すとは思わなかった。鐘の音だけは残る。だから毎夕、沖に向かって鐘を鳴らす。'],
  ['窯元','王都に火を納めた年、ここでは一冬、土器を焼けなかった。ひびのある器でも、水は汲めるんだがね。'],
  ['ウノ','凍った年に拾った布には、子ども一人ぶんの名前が刺繍してあった。凍えたのは城を憎んだ人ばかりじゃない。'],
  ['元鐘守','あの塔で一度だけ、鐘が逆に鳴った。死者を送る音ではなく、誰かを呼び戻そうとする音だった。'],
  ['城番','王が窓を塞いだのは、外が見たくなかったからじゃない。窓に、戻らない者の顔が映ると言っていた。'],
];
export const recruits = {
  1:{id:'kian',dialog:[['キアン','イサナ砦のキアンだ。門番をしていたが、もう門は壊れた。守るものを選び直す旅なら、同行させてくれ。'],['キアン','敵が大技を溜めたら、盾を構えろ。先に構えた盾ほど頼りになる。']]},
  2:{id:'neri',dialog:[['ネリ','あたしが書庫の記録を写した。消された頁の裏側だけね。あんたたち、原本を見に行くなら連れていって。'],['ネリ','炎の魔物は、水糸で洗えば案外もろい。見た目と違うこともあるから、図鑑をつけておこう。']]},
  3:{id:'towa',dialog:[['トワ','船が沈んだ夜も、灯りだけは岸に見えていました。返事が届かなかった人のために、僕も港を出ます。'],['トワ','港の沖には遠灯の道があります。遠灯渡りを覚えたら、以前に訪ねた街に帰れます。']]},
};
export const afterBoss = [
  ['古い風車の影に、小さな火が留まった。金属板の裏に「火は道の途中にも置け」と刻んである。'],
  ['堰の水位が下がる。キアンは門に置いてきた名札と同じ印を、沈んだ避難船の舷側に見つけた。'],
  ['ネリが破れた頁を灯す。イリオ王は六つの灯を一度城に集め、私費で凍えた港に舟を送っていた。舟は一艘も帰らなかった。'],
  ['海面に灯が揺れる。トワの師の鐘が、船底から鳴った。海は返せるものから少しずつ返している。'],
  ['窯の壁に、灯を運ばせた王の印と、その下に焼き込まれた村の子どもの手形が並ぶ。'],
  ['土の灯が氷の底の道を照らす。かつて渡った人の足跡の間隔は、一つずつ違っている。'],
  ['銅板に刻まれた名前の列に、王の名はない。だが板を留めた釘には、一本ごとに王の紋が打たれている。'],
  ['イリオは冠を外し、銅板を手に取った。「私が憶えているだけでは足りなかった」。六つの灯が城の外へ流れ、街道の辻に一つずつ留まった。'],
  ['鏡が砕け、あらゆる名前を拒んでいた波が静まる。トワは水の上に白い花を置いた。'],
  ['星を覆っていた火は消え、炉には煮炊きに使えるほどの火が残った。ネリは最後の一行を「これを絶やさぬよう」と記す。'],
];
export const epilogue = [
  ['春の初め、ヨスガ村では見送りのための火と、帰りを待つ火を、別々の鉢で焚くようになった。'],
  ['キアンは橋を架け、ネリは残った頁を版に起こし、トワは港の鐘を新しい綱で吊った。'],
  ['王の名は板に加えられた。新しい板は、雨の日にも読める高さに打ち付けられた。'],
  ['城の東、灯火の届かなかった浜に、小さな返事がある。旅を続けるなら、夜明けの道は開いている。'],
];
const quest=(name,want,reward,person,open,done)=>({name,want,reward,person,open,done});
export const quests = [
  quest('火皿の手入れ','m0','tonic','サビ婆','風の祠で風鳴りの種が拾えたら、一つ持ってきておくれ。濡れた火皿でも火花が散るよ。','これで雨の日も焚ける。旅荷に温かい瓶を入れておくね。'),
  quest('門番の名札','m1','e1-1','キアン','堰の魔物が流れ杭を抱えている。門番の名札を掛け直す板にしたい。','並べた名前の分だけ席を空けておこう。いつ帰ってきてもいいように。'),
  quest('紙に戻した声','m2','e2-2','ネリ','玻璃書庫の魔物が頁の切れ端を持っている。最後の頁が欲しい。','「冬の頁」と呼ぶことにした。誰が破いたかより、誰が書いたかを伝えたい。'),
  quest('帰港の鐘','m3','e3-1','トワ','浜穴で沈鐘の欠片を見つけたら、僕にください。新しい鐘に鋳込むつもりです。','これで新しい船も、古い船も同じ鐘を聞けます。'),
  quest('手形の小鉢','m4','e4-3','窯元','赤い炉滓をひとつ。昔焼いた小鉢の釉薬に、いちばん似た色が出るんだ。','よし。次の窯は、子どもたちの好きな温度で焼こう。'),
  quest('雪の裏側','m5','e5-4','ウノ','白鯨の氷窟に氷綿が残っていれば、冬服の詰め物に使える。','今日は風の音を聞きながら眠れそうだ。'),
  quest('鐘守の仕事','m6','e6-1','元鐘守','古い銅釘を一つ持ってきてくれ。宿場に小さな鐘を吊るすよ。','鳴らすのは日没に一度だけ。迷っている人が振り返れるように。'),
  quest('雨の手紙','m7','e7-3','城番','灰環城に灰印が残っていれば、濡れても読める封蝋が作れる。','手紙は今度こそ、出した相手の手まで届けるよ。'),
];
