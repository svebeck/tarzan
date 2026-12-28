import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const inks={
  k:'#0c0a23',d:'#1d1b43',b:'#33366c',v:'#5864a1',s:'#929cd1',l:'#cccff2',w:'#fffbfe',
  n:'#183764',a:'#3477aa',t:'#56bedc',i:'#98f2ff',f:'#eaffff',
  r:'#64332a',o:'#b46a2f',g:'#efa941',y:'#ffe38b',h:'#fff8ca',e:'#fd601b'
};

// One side of the mantle. The overlapping flights sit behind the brass cuffs.
const flight=[
 '....................kkkk',
 '.....................kiikkk',
 '......................kiffikk',
 '.......................kifffikk',
 '........................kiifffikk',
 '.........................ktiifffikk',
 '.........................katiiiiffikk',
 '.........................kattiitiffikk',
 '........................kattiiitaiffikk',
 '.......................katiiiiittaiifikk',
 '......................katiifikittnaiffikk',
 '.....................katiiffikittknaiiifk',
 '....................katiiffikiiitk.natiikk',
 '...................klwtiiffikiiitk..knatik',
 '..................kslwwtiffkitiitk...knatk',
 '.................kslwwwwtikaitiitnk....knk',
 '................kslwwwwwlkavtiitank.....kk',
 '...............kslwwwllsknvtitakntak',
 '..............kslwllsskknsvtiktnattiik',
 '............kklwllsskkbbnvlskitkntiiitk',
 '...........klwllsskkbbvsllskittiantiiitk',
 '.........kklwlsskkbbvslwlskatititantiiitk',
 '.......kklwllskkbvslwwllskntitittnkntiiitk',
 '.....kkllwsskkbvslwwlsskbkattitittknatiitk',
 '...kklwllskkbvsllwlsskkbnkattitiiitknatiitk',
 '.kklwllskkbvslwlsskkbbvanknttitiiftkknattiik',
 'klwllskkbvsllsskkbbvvtttanknttiiiifk.knaatik',
 'kllskkbvsllskkbbvvatttitttnkntiiiffk..knaatk',
 'kskkbvslssknbbvaatttiitiitankntiiffk...knatk',
 'kkbvsllskbnkvaatttitiitiiitankntiffk....kntk',
 'kbvslsknbnakattitiitiiftiiitankkiifk.....knk',
 'kvlsknbnatankaatiiftiifftiiitank.kkk......kk',
 'ksknbnaattankatttiikiiiffiiiitank',
 'kbbnaatiitankbatiifkkaiiffiiiitank',
 'knaatiiiitanknbatifknkatiiifiiitank',
 'kattiiifiitanknbaiikbnkatiiifiiitak',
 'kttiiifkiiiitanknaikbbnkatiiiffiitak',
 'ktifffkntiiiitak.knkdbbnkatiifffitak',
 'kifffkbkntiiiitak.kkdbbbnkatiifffitk',
 'kifknbdbkntiiiftak..kdbbbnkatiiffftk',
 'kkkbbdbbnkntiiiffk..kdbbbbnkatiffftik',
 'kbbddbvvbnknatiifk...kdbbbbnkatiifftk',
 'kddbvvvbbbnknatiik...kdbvvbbnkatiiftk',
 'kdbvvvbbbdbnknattk...kdbvvvbbnkatiitk',
 'kdbvvbbbbdbbnknatk....kdbvvvbnnkatitk',
 'kdbvbbbdkdbbbnknk.....kdbvvvbbnkntitk',
 '.kdbbbdk.kdbbbnkk.....kdbbvvbbnk.kntk',
 '.kdbbdk...kdbbaank.....kdbbvbbnk..knk',
 '..kbdk....kdbbaatk.....kdbbvbantk..kk',
 '..kdk......kdbvatk......kdbbaattk',
 '...k.......kdbvatk......kdbbaatik',
 '............kdbatk......kdbvaatik',
 '............kdbank.......kbvatiik',
 '.............kbak........kbatiik',
 '.............knk.........katifk',
 '..............k..........ktifk',
 '.........................kifk',
 '.........................kik',
 '.........................kk'
];
const cuff=[
 '........kkkkk',
 '......kkyyyggk',
 '....kkygorkygok',
 '...kygorkrokggk',
 '..kygokrgygkrogk',
 '.kygokroyhygkrgk',
 'kygokrgokogykrogk',
 'kgokrgokkkgykrogk',
 'gokrgygggggokrogk',
 'gkrrgyooorrkroogk',
 'gkrrookkkkkrroggk',
 'okrorogyygorroggk',
 'okrgogyrrygrrogk',
 'rkrogggrrgokrogk',
 'kkrrooogoorrggk',
 'kbbkrrroooggok',
 'kkbbkkyyggokk',
 '..kbbkrookkk',
 '...kbkkk',
 '....kk'
];
const breast=[
 'kkkkkkkkkkkkkk',
 'wwwwwwwwwwwwllkkk',
 'llwwwwwwwwllllwwwkk',
 'sslllllllssllwwwwwlkk',
 'vvsssssllwwwwwwwwwwwlkk',
 'bbvvvskywwwwwwwwwwwwwwlk',
 'ddbbbkglwwwwwwwlllwwwwwwkk',
 'kkkddkyslwwwwllllvvslwwwwwk',
 'vvvkkkgssllllssvvbvvssllwwwk',
 'sssvvkkvsssvvblwwlbvvssssllwk',
 'llssvbbbbbwwllwwwwlbbvssvvvsk',
 'wwwwssvbbslwllwwwwwlkbvkkkksk',
 'wwwwllsbvlwwllwwwwwllkbsvvk.kk',
 'wwwwwllbslwwslwwwlwwlkbllsvk',
 'wwwwwwsvlwwwslwwllwwlsklwwlsk',
 'wwwwwlsllwwlsswwlslllskslwwllk',
 'wwwwlsllwwllvslwlsblssvkslwwllk',
 'wwwlsllwwllvvsllsvbksvvk.slwwllk',
 'wwlsllwwllvblsssvbllkbvk..kslwwlk',
 'wlsllwwlsvblwlsvbllwlkbk...ksslllk',
 'lsllwwlsvblwlskblwwwwlkk....kksslk',
 'sllwwlsvblwwlskvlwwwwlsk......kkvk',
 'llwwlsvblwwwlskslwwwlllsk.......kk',
 'lwwlsvvslwwllbkslwwlslllvk',
 'wwlsvslwwwllvkslwwlsvssllsk',
 'wlsvslwwllsskvlwwlsvkbvssssk',
 'lsvslwwlssvkvlwwllvsk.kvsssvk',
 'svslwwlsvbkvlwwllbbsk..kkbsvk',
 'vslwwlsvblssllslwllsk....kkbk',
 'slwwlsvblwlsvblwwllsk......kk',
 'lwwlsvblwlsvblwwllssvk',
 'wwlsvblwlsvblwwlsvvssvk',
 'wlsvblwlsbbvllssbbkvssvk',
 'lsvblwlsbvslssvbbdk.kvbvk',
 'svblwlsbvvssvbbbbk...kkbk',
 'vblwlsbsvvbdbbdkk......kk',
 'blwlsbvvbdbbdkk',
 'lwlsbvvbdbdkk',
 'wlsbvbbbkkk',
 'lsbvbkkk',
 'sbvkk',
 'bkk',
 'k'
];
const leg=[
 '...kkkkkkkkkk',
 '..ksllllllssvk',
 '.kslwwwllsssvk',
 'klwwwwlsslvvbk',
 'kslwllsslwlvbk',
 'kvsllsslwlsbbk',
 'kbvssvlwlsvbk',
 'kdbvblwlsvbkk',
 '.kdbvllsvbdk',
 '.kkbvsbvbdk',
 '..kbbvbddk',
 '...kbdddk',
 '....kkkk'
];
const foot=[
 '......kkkkkkkk',
 '.....kbvvvvbbkk',
 '....kbvvbbddbbbk',
 '..kkbvbbdkbbbbdkk',
 '.kbvvbbkkbvvvbbdbk',
 'kbvbbdkhykkbbdkgyyk',
 'kbyygkkhgokddkkohyk',
 'kyygokrggokkk.kroygk',
 'kygokkrogk....kkrogk',
 'kgok..krgk......krok',
 'kok...kok........krk',
 'kk....kk..........kk'
];
const mask=[
 '........k......................................k',
 '.......kik...................................kik',
 '......kfik..................................kfik',
 '.....kfiktk................................kfiik',
 '....kfiikik..............................kkfiitk',
 '....kfiitik..........................k.kkffiiak',
 '...kffiitk......................k..kklkffiiitk',
 '...kfiitk..k..................kkkklwllwffiiak..k',
 '..kffiitkkik...............kkkllwwwwwwffiitk.kkik',
 '..kfiitkiik............kkkkllwwwwwwwwffittkkkiik',
 '.kwfitkiik.........kkkkllwwwwwlllwwwfiitakiiitk',
 '.kwftkiik...kk.kkkkllwwwwllslllwwwfiitkkiiiitk',
 'klwfkiik..kklkkllwwwwwllsllwwwwfiiitkkttttak',
 'klwwllkkkkllwwwwwwlllssllwwwwwfiittknaaaakk',
 'kslwwlllwwwwwwllllssllwwwwwffiittkkkkkkkk',
 'kblwwwwwwwwllssllwwwwwwwwllsskkllwwwwllkk',
 '.kblwwwwwllssllwwwwwwwlllskkkslwwwwwllsk',
 '.kkblwwllssllwwwwwwllsskkdbslwwwwllsskk',
 'kllkblwlssllwwwwllsskkddbbslwwwwllsk',
 'klwlkblssllwwllsskkdddkkkslwwwwwllskk',
 'klwwkdbsllwlsskkddkkgggkslwwwwwwwwllk',
 'klwlkogkkllskkkkgyyhgokslwwwwwwwllssvk',
 'klwskrygkkkddkgghyygokslwwwwwwllsvkkk',
 'klwlvkokkyggkkogggokkvlwwwwwwllsvbk',
 '.klwlvkkyhyogkkkkkkbslwwwwwwllsvklk',
 '.klllvkyygoorkbvslwwwwwwwwllsvblllk',
 'ksllllkgorrrkllwwwwwwwwlllsvbllwwllk',
 'klwllskgrkkkllwwwwwwllssvbvllwwwwlsk',
 'klwllskokllwwwwwwllssvbbvslwwwwllsvk',
 '.klsllkrlwwwwwwllssvbbvslwwlllsvbbk',
 '.kvslwkkwwwwllssvbbvvslwwllsvbbbkk',
 '.kksllwwwwllssvbbvvlwwllsvbbkdkk',
 '...kvslwwlsvbbvvslllssvbbkdk.k',
 '...kkvsllsvbvsllssvvbbkkk.kk',
 '.....kvsvbsllssvbbkkk',
 '......kvslssvbbkkk',
 '.......kssvbkkk',
 '........kvkk',
 '.........k'
];
const bell=[
 '........kkkkk',
 '......kkgyyggkk',
 '.....kyokgygkggk',
 '.....kgkkogokkrk',
 '.....kkgyhhyygkk',
 '....kgyhhyygggork',
 '...kkggggggggooork',
 '...kgorrrygorrrogk',
 '...krokggygogggkrk',
 '...kogkyoygogogkrk',
 '..kkogkygygrggrrok',
 '..kgorrrgygrrrroggk',
 '.kyggyyyyyyyggggook',
 'kyhhyyyyyygggggoooork',
 'kgggookkkkkkkkrroogok',
 'korkkrrrrokrrrrkkkrok',
 'krkdddrrokogrrrdddkok',
 '.kkrrrrroggorrrrrokk',
 '...kkkrooogoorrkkk',
 '......kkkkkkkkk'
];
const clapper=[
 '...eee',
 '..egyyge',
 '.egyhhyge',
 'egyhhhyyge',
 'egyhhyyyge',
 'egyyyyygge',
 '.eggyggge',
 '..egggge',
 '...eeee'
];
const crest=[
 '.............kk',
 '............kfk',
 '...........kffk',
 '..........kffik',
 '..........kfitk',
 '...k.....kffitk',
 '...kk....kfitak',
 '...kik..kffitk',
 '...kik..kfitak',
 '...kfk..kfitk',
 '...kik..kfitk',
 '...kik..kfftk',
 '..kfik.kffitk.k',
 '..kfik.kffitkik',
 '..kfitkffitakik',
 'k.kfitkfiitkfik',
 'kikfitkfitakftk',
 'kfikittitakfitk',
 'kfiitttitkfitak',
 '.kiittatttitak',
 'kfiittattitak',
 'kiittatiifitkk',
 'kaatitifffitatk',
 '.kkkkkkkkkkkkk'
];

export function bellwingModel(){
  const {group,body,materials,piece}=pixelRig(inks);
  const wings=[-1,1].map(side=>{
    const feathers=piece(flight,side*16,60,0);
    const band=piece(cuff,side*17,41,.02);
    const half=piece(breast,0,49,.03);
    const shin=piece(leg,side*16,21,.05,7);
    const claw=piece(foot,side*17,12,.06,10);
    for(const mesh of [feathers,band,half,shin,claw])mesh.scale.x=side;
    return {feathers,band,half,shin,claw};
  });
  const face=piece(mask,-26,79,.09);
  const brass=piece(bell,-6,39,.11,10);
  const ember=piece(clapper,-6,22,.12,5,4);
  const plumage=materials.slice();
  for(const mat of plumage)mat.transparent=true;
  const ice=[-1,1].map(side=>{
    const shard=piece(crest,0,0,.14,8,12);
    shard.scale.x=side;
    group.add(shard);
    return shard;
  });
  return {group,update(m:PatrolMonster|null,time:number,_acc:number,intro?:BossIntro){
    const owl=m?.guardian;
    group.visible=!!m?.visible && owl?.kind==='bellwing' && (owl.active || !!intro);
    if(!m || owl?.kind!=='bellwing' || !group.visible)return;
    group.position.set(m.x,m.y,.74);
    body.scale.x=-m.facing;
    const {phase,progress:t}=owl;
    const landing=intro?.landing ?? 1;
    const dive=phase==='swoop';
    const flying=phase==='rise' || phase==='return' || landing<1;
    const tuck=owl.open ? Math.min(1,owl.age*5) : 0;
    const beat=flying ? Math.sin(time*15) : Math.sin(time*3)*.17;
    const breath=Math.round(beat*3-5*tuck);
    const draw=phase==='toll'?t : phase==='frost'?Math.max(0,1-t*6) : 0;
    const sweep=Math.round(5*draw);
    body.position.y=Math.round((1-landing)*55-19*m.collapse)/px;
    for(const {feathers,band,half,shin,claw} of wings){
      const side=half.scale.x;
      // Slide at overlapping feather joints, keeping the pixel grid intact.
      feathers.position.x=side*Math.round(15+beat*3-8*tuck+(dive?5:0))/px;
      feathers.position.y=Math.round(60+beat*9+draw*6-tuck+(dive?7:0))/px;
      band.position.x=side*Math.round(17+beat*2-5*tuck+(dive?4:0))/px;
      band.position.y=Math.round(42+beat*5+draw*3-5*tuck)/px;
      half.position.y=(49+breath)/px;
      shin.position.x=(side*16-(dive?3:0))/px;
      claw.position.x=(side*17-(dive?6:0))/px;
      claw.position.y=(12+(flying?3:0))/px;
    }
    face.position.y=(78+breath+sweep-(dive?5:0))/px;
    face.position.x=(-26-(dive?5:0))/px;
    brass.position.x=(-6+sweep)/px;
    brass.position.y=(39+sweep)/px;
    ember.visible=owl.open && !!m.hearts;
    for(const mat of plumage){
      mat.opacity=1-m.fade;
      mat.color.setScalar(1+m.hitFlash*2.7+m.blockFlash*.65);
    }
    if(ember.visible)ember.material.color.setScalar(1.3+.28*Math.sin(time*11));
    ice.forEach((shard,i)=>{
      const s=owl.shots[i];
      shard.visible=!!s && !!m.hearts;
      if(!s)return;
      shard.scale.x=Math.sign(s.vx);
      shard.position.x=s.x-m.x;
      shard.position.y=m.spawnPoint.y+s.y-m.y;
    });
  }};
}
