import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {SealGuardian} from './seal-guardian.ts';
import type {Guardian} from './seal-guardian.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const inks={
  k:'#100f24',s:'#242041',b:'#33327b',v:'#4155ad',l:'#739bd9',
  d:'#54283a',r:'#983e23',a:'#da7226',g:'#ffa831',y:'#ffdf70',w:'#fffbd5',
  n:'#073842',t:'#087378',c:'#32c6c2',i:'#9bffdb',f:'#f53117',
  m:'#541037',q:'#9b1551',p:'#ec305c',h:'#ff6680',j:'#ffb793',
  u:'#163339',e:'#285048',o:'#478336',x:'#81af39',z:'#d2f856'
};

const shell=[
 '...........................kkkkkkkkkkk',
 '......................kkkkkyggyyyyyyggkkkkk',
 '...................kkkyygaarniciiiicnragyygkk',
 '................kkkygallvggartccccctraggvllgakk',
 '..............kkygavlvvvaabggrtttttrggbbagvvgak',
 '............kkygavvvvbggbvvragggggggarbbbagbvagk',
 '..........kkygacgvvbbagbbvgarbgbvvragabbbaagbbagk',
 '.........kygacticgvbagbvlgabbagbvbbgaavbbbargbsak',
 '........kygaticcgvbagbvvgabbagbvvlvagbbvbbbrgbkrk',
 '.......kygatictgvbagvvvgbbbagbbvlvvagbbvvbbbgsksk',
 '......kggvtcttgvbagbvlgabbbggbvbbvbbagbbbsbbrskdk',
 '.....kgavtcttgbsbbbbagbbbssarrraagggaarrrrrbskdk',
 '....kagvniccgbbraggyyyyyyyyyywyyggagggyyyyggggak',
 '...kgrbtnicggyyggaarrrrrrrrragggaggggrrrraggyggak',
 '..kgvvntgyyggrrddkkkssbbbbskgyygrkddddkkkrraggak',
 '.kgbbtgygarrkssbvvlllvvvvbbkygrakkkkkkkkkkkrrrak',
 '.kgvgygakbbbtgabbvvvbbbrrbbbkrakdrgggggggrdkkk',
 '.kgygraabbvtctgvvvbbbgagbbbbkkkragrrdddddark',
 'kgygrbbvvgtictgvbbbagabbvvvbbkrarkkggagkkdrak',
 'kgrbbvvvvgtctgbbbbagvbvvvbbbkrgrkdggkyggkkak',
 'krbbbsbbgtictgbbbagbbvbbbsskrgrkdgykkkggkak',
 'ksbbbsbagtctgbbbagbbbbssraaggggakdaggagakak',
 'kbbbssagtictgbbagbssraggyyyyyggrkddrrgrrdkk',
 'ksbssagtictgbssraggyyyggarrrrrrkkkrrdddkk',
 'ksbsagtctgbraggyyggarrrddkkkkkkkkkkkkkk',
 'ksbagtctgrgyyggarrddkkkkkk',
 'ksagtctggyygarrrkkkkk',
 'kagtctgyyarrdkkk',
 'kgntgygarrkkk',
 'kgyggarrkk',
 'kgarrrkk',
 'karrkk',
 'krkk',
 'kk'
];
const hinge=[
 '........kkkkkkkkkkkkkkkk',
 '......kkraaggrrdraagggrrkk',
 '....kkdgyrkkyggyakkkgygrrdkk',
 '...kdagrkssskaagkkssskrrgrrdk',
 '..kdagrksskkaaggakkssskrrgrrdk',
 '.kdarrksskaggyyygarkssskrrgrrdk',
 'kdggggggagrygnctgyraggggggggrrdk',
 'kdarrkksskgagateagakssskrrgrrdkk',
 '.krrkkssskkraaaarakkssskrrgrrdk',
 '..kkrrrdddkkyggykkkddrrrkk',
 '....kkkkkkrrdddddrrkkkkk',
 '..........kkkkkkkkk'
];
const shutter=[
 '....kkkkkkkkkkkkk',
 '..kkggyyyyyyyyyggkk',
 '.kgagrrrrrgrrrrrgagk',
 'kgrabbvbbygybbvbbargk',
 'kgabvvvbgtttgbvvvbagk',
 'krbbvvbgctictgbvvbbrk',
 'kabbvbgctciictgbvbbak',
 'krbbbbrgttictgrbbbbrk',
 '.kgbbbbrgcttgrbbbbgk',
 '..kgbbbbrygyrbbbbgk',
 '...kagbbbrgrbbbgak',
 '....kragggggggark',
 '......krrararrk',
 '........kkkkk'
];
const abdomen=[
 '...........kkkkkkkkkk',
 '........kkkbbvvvvvbssk',
 '.....kkkbvllllvvvbgask',
 '...kkgbvvvvvbbbkgggrdk',
 '..kryagbbbssskkgaabssk',
 '.kbbkyggkkkkkagabvbssk',
 'kbvbbraygggggabbvbsssk',
 'ksbbbsddraaardbbsssddk',
 'kssbsdkbbsksdssssddrak',
 '.kssdkbbskddrrraaaark',
 '..kkkssskdagggagrddk',
 '....kkkkrraarrddkkk',
 '.......kkkkkkkkk'
];
const kiln=[
 '.......kkkkkkkkkkkkkkkkkkkkkkkkk',
 '....kkkdrrdddkggaaaaaggggakrrrddkk',
 '..kkdraaggadkargggyyyyyggrakggarrdk',
 '.krrardrradkagrkkkkkkkkkkrgkddrrrkk',
 'ksrdkkkddkkarkfrfrrrfrrrfkkakkkrrdk',
 'ksksbbkdkrdakrfafafafffafrkakvskrrk',
 'ksksvskdkrdkkfgagfgfgggafakakbbkddk',
 'kdbkbskdkrdkafgyggygyyyggfkdksbkkdk',
 'kddkkkddkrdkfgyyyywywyyggfkdkkkddk',
 '.kddrggakrrkfayyywwwwyygafkrkaargk',
 '..krdrardkrakfgyyywwyyyafkarkdrdk',
 '...ksdkkdkrrakffaggggafkkarkdkkk',
 '....kkddkkdrrakkkkkkkkkkarkkdk',
 '......krrraagggaggggggggaarrk',
 '.......kkkddrrrrrrrrrrddkkkk',
 '..........kkkkkkkkkkkkk'
];
const horn=[
 '...............kkkkk',
 '................kyyykkk',
 '..................kgywykk',
 '...................krgywykk',
 '.....................kagywykk',
 '......................kragyyyk',
 '.......................kraggyyk',
 '........................kragyygk',
 '.........................kraagygk',
 '..........................krgagyyk',
 '..........................krgagygk',
 '...........................kraggak',
 '...........................krggygk',
 '...........................kargygk',
 '...........................kargygk',
 '.......kkkkkk..............kragygk',
 '.....kkyggggakk.............krgayk',
 '...kkgacttcagrgkk...........kagggk',
 '..kygtnciictggagakk........kragyak',
 '.kygnctatttgygbvggakk.....kaggyrk',
 '.kgncaaggggagggbvvgarkkkkkygggark',
 'kgntgabbvvvggtcgagavvvgyyygctgak',
 'kgtcgvvvbbvgciccgagvvvragtccgak',
 'kgtgvbbbssbggctagragbbgrtcctgak',
 'kgagbbsrraggaggggaagbbgarttgak',
 'kgaagygggrrrrrragyyggbgrrrgak',
 '.kgggarrkdkkkhkkrragygagggak',
 '..krrkkdkrkfggafkkkkagyygak',
 '...kkkddkkrgywygrfkkkragak',
 '.....kddrrkffgyyygfrddkkk',
 '......kkdrrkkkfrfrkdgakk',
 '........kkkrragkkkdkyggk',
 '...........kgyyakkk.kgygk',
 '............kgygak...kgak',
 '.............krggk...krak',
 '..............krak...kak',
 '...............kak...kk',
 '................kk'
];
const leg=[
 '.........kkkkkk',
 '........kyyyyggk',
 '.......kygctcgak',
 '......kyggtnagrrk',
 '.....kgrraayggadk',
 '....kgabvbkrardk',
 '...kygvvbskkkkk',
 '..kagbvbak',
 '.kyvbbgaryk',
 'kgygtggrrak',
 'kkgctagrkk',
 '..kkyrak',
 '...kagrk',
 '..kagak',
 '..kgyak',
 '.kagraakk',
 '.kygggayk',
 'kyarkkagrk',
 'kark..krrk',
 'kk.....kk'
];
const spark=[
 '.....y.....y',
 '....gy..y.yg',
 '..y.ga.yy.gg',
 '..gfag.gggyaf',
 '.yafyygyyygf',
 '.gggywyywgyag',
 'fgaywwwwwyggaf',
 'fagywwwwyyygf',
 'afggyyyyyygaf',
 '.faggggggaf',
 '..fffffff'
];

const coil=[
 '..................kkkkkkkkkkkkk.......................kkkkkkkk',
 '...............kkkoxxoeeoqqpppoekk.................kkkxxoexxoookk',
 '.............kkoxxxoxookqphhpqkoeukk............kkkoxxooeoeooxxokk',
 '...........kkoxoeueeukqphhqqkkexooeukk........kkoxeoeuueeukkmqoeeok',
 '..........kxoeuueukkqphpqqkkueeoxeueuukk...kkkoxoeeuueukkmqphppqeuk',
 '.....kkk.koxoeuxokmppqqkkuueuoeeuuuuuuukkkkoeoeeeeukkkmppqqmpphqkek',
 '....kyykkoxeouoxkmppkkueeoxxouuuukkkkkkuuuexoeuuuukmpqkkueeukmqpkuk',
 '...kygkkxoeukoxkmqkkuueeoxouuueeeuueeuuuuuexoeuukmqkkuueeooeukmpkuek',
 '..kyk.kxoeueuukkuueeoexxouueoxxxouuxxxouuueeeukkkuuukkkkkkuueeukuueuk',
 '..kk.kxxooeuueuueoxxoeeuuueexxoeuueoxoeueuuuuuuuukkxxxoxoxokkuueuuuk',
 '..kkkxoeuuueeeeeueeuueuuuuuueeuuuuueeueuuukkkkkkkoxxooeeuoxookkkkuuk',
 '.kxoxooeeuuuuuuuuuuuukkkkkkkkkkkkkkkkkkkkkkexxxooxoeukkppqeooeoookkkk',
 'kxxoeukkkkkuuukkkkkkkoxxooeekmmqkkukmpppqkueexxouueukkkqphpqkuexxoook',
 'kxoeukqppphqkukqqppqkuueexxxokqphqkpphqkkeuxoxeukkkqqpkukqphqkuexoeuuk',
 'koeukpphqmkkekqphhhpqkoxooekkqphpqphhqkuexxoeukkqphhqkekmppqkkueeuuuk',
 'keukppqmkkeoxqphhpqmkooxooekkqhqkpphqkkeuxoxeukqphhppkkueukmqkuuueuuk',
 'kuukqkkueooeukkqphpqqmqooeuueukqpphpqkuueexoeukqppqqqpkukueekkuuueeuk',
 'kuukuueexeeukqkkuqphpqkuexoeukmpphqkkueeueukqphhqkekmpqkuexxoeeuueuk',
 '.keuexooeuukppqqkkqpqkuexouuueukmqkkueeueukqppqqppkkukmkuueoxxxeeuk',
 '.kueeoeuuukqpphppqmkkueeueeeuuuuukkueuueukppqkuekqmkuuueuueeexouuuk',
 '..kuuuueuuukkmqppkuueeuuuuuuukkuuuuueukmqkuuuuukkuueuueeeeeuuuuukk',
 '...kkkkuuueuuukmkuuuuuuukkkkkkkkkkkuuuukkuuuuuuueuukkkkuuuuuuukk',
 '.......kkkkkkkkkkkkkkkkk...........kkkkkkkkkkkkkkkk....kkkkkkk'
];
const scale=[
 '...kuueeouueeooeek',
 '..kuoexoouuexooxxook',
 '.kuoexxoeueeoxxxooxok',
 'keooxxeeueuuuoooxxxook',
 'koxxoueueexouuueooxxok',
 'keeueuexxoxeeuueeeoouk',
 'kueuueexoeeueuuueeeuk',
 '.kuueeoueuuuueeueeuk',
 '..kuuuueeuueeeuuukk',
 '...kuuuueuuuukkkk'
];
// One swept hood. The outer ridge and the throat overlap the neck even
// at maximum flare, so the membranes never separate into floating parts.
const hood=[
 '...................kkkkk........kk',
 '..................kywwygkk.....kygkk',
 '............kkkkk...kgyyygkk....kyygkk',
 '..........kwwyyggkk..kkgyygk..kkkgyyakk',
 '.........kykkkyyyggkkkoxkyggkkuxxokyygkk',
 '........kk.....kgyxoxxxoooggxoeeeoxoggoekk',
 '.......kkkk....kgyxoxoeuukkueeeuueeeoxxoeuk',
 '.....kywwyykkkkooxoeuukkkmmkkkuuuueeoxxxoeukk',
 '....kyykkkgaxxxoeuukkmqqqqmmkkkmqmkuueeeexoeuk',
 '...kgk...kxoeeukkkmmqqqqpppqmkkmpppqkkkuuueeeuk',
 '...k....kxouukmqqqqqppppphhpqkmpphhpppqmkkuueeuk',
 '.......kxoekkkkkmmmqppphhhpppqphhppqqqqqmkkueeuk',
 '......kxoekmqqqkkkkkmqppphpqpphpqqmmmkkkkkkueeuk',
 '.....kxoekqpppppqqmkkkmqppphpqmmkkkmmqqqqmkueuk',
 '..kkkxoeukqphhhhhppqqmkkmqphpmkkkmqqpppppqmkueuk',
 '.kywyoxoukmphhpqphhpppqmkkqmkkmqpphhhhppqqmkueuk',
 'kygkkxoeukppqqqmqppphhpqmkkkmqpphppqqmmmmkkueeuk',
 'kk..kooekmqqkkkkmqpphhpqkkkqphhpqmkkkkuueeeeeuk',
 '....koeukkkkkkkkmmmqpphhpqphhhpqmkkueeeoxxxoeuk',
 '....koeukmqqppppqmkkmqphphhhpqmkkueeoxxxooeeuk',
 '....koeukqpphhhhhppmkkqphhpqmkkueexxooeuuueuk',
 '....kxeukppqqqqpphhpqkkmphpmkkueoxooeuuueeuk',
 '...kyxoukqkkkkkkmqphpqkkqmkkuexxoeuueeeoxxok',
 '..kygkoeukmqqmkkkmqphpqkkkueeooouuuexooeeuk',
 '.kyk.kxoukqppppqmkkqphpqkueoxouueeoxxoeuuk',
 '.kk...kxoukqphhppqmkmphpkueoouuuexxooeuuk',
 '.......kxoekqqpphhpqmqqkueeeuuexoouueeuk',
 '.......kyxeukkkmqphpqkmkueouuuooeeeouuk',
 '......kygkoeukkmmqphpqkueoouuueeoxxouk',
 '......kk..kxeukqqmmqhpkuoeueeuuexoeuuk',
 '...........kxoukpppqmkkueuuuueeoxoeuk',
 '............kxookqphpqkueeuueeeouuek',
 '............kyxookqqppkueuexooeueek',
 '............kgkkxoukmmkuueooeeueek',
 '............k...kxoeukkueeeueeuuk',
 '.................kxoeeuuuuueeeuk',
 '..................kkueeuueeuukk',
 '....................kkkuuuuuk',
 '.......................kkkkk'
];
const vine=[
 '.............kk.........k',
 '.............kyk......kkyk',
 '.............kygk..kkkoxxk',
 '.........kkkkoxxkkkoxxoekk',
 '.......kkoxxxoooxxxoekk',
 '....kkkoxxoeekkkkeek',
 '....koxoekk',
 '...kxook',
 '..kxoek',
 'kygook',
 'kkxoeek',
 '..koxxok',
 '...kkoxxok',
 '.....kkeyyk',
 '........kkk'
];
const head=[
 '.kkkkkkkkkk',
 '..kuueexxxokkk',
 '...kuooxzzxoxxokk',
 '....kueooxxzzxxxokkk',
 'kkkkuuueeeooxzzxxooxkk',
 'kxooxoeuuueueeoxzzxxooxkk',
 'kueeoxxoeeeeuuueoxxxxoooxokk',
 '.kuueeooouukkkkkueexxoexxxookkk',
 '..kooeeueeukagyykkkueeooeoxxxoxkk',
 '...kexxoueukgywkyykkueouukxoeexxk',
 '....keooueeukgykyggkueeuuuueeeouk',
 '.....kuoeeuukraaaakueooeeooeouuk',
 '......kueouuukkkkkueoxxxoeeoeyyk',
 '.......kueuuuuueeoxooeeuukgyykk',
 '........kkkkmmmkkkkkkkwwykgyyk',
 '...........kqqk......kwwyk.gyk',
 '...........kpk.......kyygk.gyk',
 '...........kk........kyygk.yk',
 '.....................kygk.kyk',
 '....................kyyk..kk',
 '....................kyk',
 '....................kk'
];
const jaw=[
 'kkkkkkkkkkk',
 'kuueeooukmqk',
 '.kxooooxkqpqk',
 '..keueexokphqk',
 '...kuueoxkqphk',
 '....kueoxokqphk',
 '.....kueoxokppqk',
 '......kueoxokqqpk..kk',
 '.......kuooxokmmqkkyk',
 '........kueoxxoooyyk',
 '.........kkueeoxxok',
 '...........kkkkkkk'
];
const throat=[
 '.......kkkkkkkkk',
 '.....kkooxxxooeuk',
 '...kkoxxooeeeuuk',
 '..koxooeuuueeook',
 '.koeeuueeoxxxoek',
 'kueuueoxxooeeuk',
 'kueoooxeeuueeok',
 'koxoeuuueexxook',
 'kueuueoxxxooek',
 'kuueoxxooeuuk',
 '.koxoeuueeok',
 '..keuuexxok',
 '...kuueeuk',
 '....kkkkk'
];
const gland=[
 '........kkkkkkkk',
 '.....kkkoxzzzxok',
 '...kkoxzzzzzyxok',
 '..koxzzyywwwyzzk',
 '.koxzywwwwyyzzxk',
 'koxzywwwyyzzzxok',
 'kxzywwyyyzzzxxok',
 'kxzyyyzzzzxxook',
 'koxzzzzxxxooek',
 'koxzzxxxxooek',
 '.koxxxooeekk',
 '..koxoeekk',
 '...kookk',
 '....kk'
];
const venom=[
 '.....kk',
 '....kzxk',
 '...kzyxok',
 '..kzywzxok',
 '.kzywwyzxok',
 'kxzwyzzzxok',
 'koxzzzzxxok',
 'koxzzzxxoek',
 '.kooxxxoek',
 '..keeeeuk',
 '...kkkkk'
];

// The same silhouette rears up in colour during the reveal.
export function orchidStatue(){
  const rig=pixelRig({
    k:'#101624',s:'#14202b',b:'#1e363e',v:'#355052',l:'#65847c',
    d:'#1a2631',r:'#294046',a:'#48615b',g:'#648476',y:'#9cb99a',w:'#dfd9a1',
    n:'#15252f',t:'#334f51',c:'#547469',i:'#98b492',f:'#bd9651',
    m:'#172833',q:'#263a44',p:'#3f5557',h:'#658075',j:'#92a385',
    u:'#1b3035',e:'#304643',o:'#42564c',x:'#687f59',z:'#abb779'
  });
  const pose=orchid(rig);
  pose(new SealGuardian('orchid'),0,.32);
  rig.body.scale.x=-1;
  return rig.group;
}

export function sealGuardianModel(kind:Guardian){
  const rig=pixelRig(inks);
  const {group,body,materials,piece}=rig;
  const animate=kind==='scarab'?scarab(rig):orchid(rig);
  const skin=materials.slice();
  for(const mat of skin)mat.transparent=true;
  const shots=[0,1,2].map(()=>{
    const art=piece(kind==='scarab'?spark:venom,0,0,.24,6,6);
    group.add(art);
    return art;
  });
  return {group,update(m:PatrolMonster|null,time:number,_acc:number,intro?:BossIntro){
    const boss=m?.guardian;
    group.visible=!!m?.visible && !!boss && (boss.active || !!intro);
    if(!m || !boss || boss.kind==='bellwing' || boss.kind==='locksmith' || !group.visible)return;
    group.position.set(m.x,m.y,.74);
    body.scale.x=m.facing;
    const rise=intro?.landing ?? 1;
    body.position.y=-Math.round(((1-rise)*.78+m.collapse*.93)*px)/px;
    for(const material of skin){
      material.opacity=(1-m.fade)*(.25+.75*rise);
      material.color.setScalar(1+m.hitFlash*2.7+m.blockFlash*.65);
    }
    animate(boss,time,intro?.pose ?? 0);
    shots.forEach((art,index)=>{
      const s=boss.shots[index];
      art.visible=!!s && !!m.hearts;
      if(!s)return;
      art.position.x=s.x-m.x;
      art.position.y=m.spawnPoint.y+s.y-m.y;
      art.scale.x=Math.floor(time*12)%2 ? 1 : -1;
    });
  }};
}

type Rig=ReturnType<typeof pixelRig>;
type Motion=(boss:NonNullable<PatrolMonster['guardian']>,time:number,pose:number)=>void;
function scarab({piece}:Rig):Motion{
  const stance=[-25,-8,17];
  const rear=[-17,7,23].map(x=>piece(leg,x,20,.01,11));
  const link=piece(hinge,-17,40,.017);
  const tail=piece(abdomen,-32,30,.015);
  const fire=piece(kiln,-20,31,.02);
  const gate=piece(shutter,-10,30,.035);
  const lid=piece(shell,-41,48,.04);
  const face=piece(horn,3,55,.06);
  const feet=stance.map(x=>piece(leg,x,20,.08,11));
  feet[2].scale.x=-1;
  for(const foot of rear){foot.material.color.setScalar(.43);foot.scale.x=-1;}
  return (boss,time,pose)=>{
    const {phase,age,progress:t}=boss;
    const run=phase==='rush',paw=phase==='paw';
    const beat=Math.sin(time*(run?35:13));
    const height=run ? -10 : paw ? -Math.round(7*t) : 0;
    const flare=boss.open?Math.min(1,age*5):pose*.5;
    const lower=Math.round(height*.66);
    link.position.y=(40+lower)/px;
    tail.position.y=(30+lower)/px;
    fire.position.y=(31+lower)/px;
    gate.position.y=(30+lower+Math.round(13*flare))/px;
    fire.material.color.setScalar(1+flare*(1+.45*Math.sin(time*10)));
    lid.position.y=(48+height+Math.round(9*flare))/px;
    lid.position.x=(-41-Math.round(4*flare))/px;
    face.position.y=(55+height+Math.round(5*flare+(phase==='lift'?9*t:0)))/px;
    face.position.x=(3+Math.round(5*flare))/px;
    const light=phase==='lift'?t:paw?t*.8:flare;
    face.material.color.setScalar(1+light*.48);
    for(const [i,foot] of feet.entries()){
      const pump=run || paw && i===2 ? Math.round((i%2?-1:1)*beat*4):0;
      foot.position.y=(20+Math.max(0,pump)+Math.round(height*.46))/px;
      foot.position.x=(stance[i]+pump)/px;
      rear[i].position.y=(20+Math.max(0,-pump)+Math.round(height*.46))/px;
      rear[i].material.color.setScalar(.43);
    }
  };
}

function orchid({piece}:Rig):Motion{
  piece(coil,-36,23,.03);
  const spine=Array.from({length:13},(_,i)=>piece(scale,0,0,.04+i*.003,11,5));
  piece(vine,-26,15,.079);
  const briar=piece(vine,0,0,.08,12,7);
  const mantle=piece(hood,0,0,.10,41,26);
  const chin=piece(jaw,0,0,.14);
  const skull=piece(head,0,0,.16);
  const armoured=piece(throat,0,0,.17,8,7);
  const sac=piece(gland,0,0,.18,8,7);
  const drop=piece(venom,0,0,.20,5,5);
  return (boss,time,pose)=>{
    const {phase,progress:t,weakPoint}=boss;
    const swell=phase==='bloom';
    const gape=Math.max(pose,swell || phase==='coil' ? t : phase==='snap' ? 1 : 0);
    // Rear up for the introduction, then settle before the first volley.
    const x=Math.round(weakPoint.x*px),y=Math.round((weakPoint.y+1.4*pose)*px);
    const flare=Math.round(gape*4);
    spine.forEach((mesh,i)=>{
      const u=i/(spine.length-1);
      mesh.position.x=Math.round(5+(x-10)*u-(boss.open?11:20)*Math.sin(u*Math.PI))/px;
      mesh.position.y=Math.round(15+(y-15)*u)/px;
    });
    briar.visible=y>32;
    briar.position.x=spine[5].position.x;
    briar.position.y=spine[5].position.y;
    mantle.position.x=(x-flare)/px;
    mantle.position.y=(y+Math.round(gape*2))/px;
    skull.position.x=(x-4)/px;
    skull.position.y=(y+17+Math.round(gape*2))/px;
    chin.position.x=(x+4)/px;
    chin.position.y=(y+8-flare)/px;
    // The armoured scales part only for the actual damage window.
    armoured.position.x=sac.position.x=x/px;
    armoured.position.y=sac.position.y=y/px;
    armoured.visible=!boss.open;
    sac.visible=boss.open;
    sac.material.color.setScalar(1.5+.45*Math.sin(time*10));
    drop.visible=swell && t>.4;
    drop.position.x=(x+18)/px;
    drop.position.y=(y-3)/px;
  };
}
