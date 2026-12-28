import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';
import {pixelRig} from './forest-enemies.ts';
import {ART_PIXELS as px} from './render-scale.ts';

const inks={
  k:'#100f24',s:'#202041',b:'#34335b',m:'#514f7b',i:'#8484a4',
  d:'#53303b',r:'#9b5031',a:'#e2923a',g:'#ffce66',y:'#ffedac',
  c:'#14324b',t:'#16556b',v:'#16838c',j:'#22c9b0',l:'#74fbd4',
  h:'#bffff0',w:'#fffde5',p:'#aec8b0',n:'#5f8c93'
};

// The bent brim, gold anchor and sea-green whiskers stay legible in silhouette.
const hat=[
 '......................kkkkkk',
 '...................kkkgyyyyggkk',
 '.................kkgygaaaaagggak',
 '...............kkgagrrbmmmmbbrak',
 '..............kgaakakbmbbbbbbsakk',
 '......kkkk...kgabkgggkbbbbbbbsrak',
 '....kkggggkkkgabskgkgkbmbbbbbbsrak',
 '...kgyakragggabssskgksbbbbbbssbsrgk....j',
 '..kgakkbskaaarsskkgggkkbmbbbssssbrgkk.kl',
 '.kgabbmbskkkksssssagkbbbbbbbbssssbagggaj',
 '.kgmbbbbbssbbbbkkssgsskkssssssssssrrrakk',
 'kgmbbbssbsssssskgkkgkkgksskkkkkkkkkkkkk',
 'kabbssssssssssssagggggskkkctttttttcckk',
 'krsssssssssssssssskkkkkctvjjlljjvtck',
 'ksskkkkkkkkkkkkkkkctttvjjlllhhljtck',
 'ckkcttvjjjvvvvvjjjlllllljvvttttcck',
 '.tjjlljvtttjjjlljvtttccckkkkkkkk',
 '..vjvtcccvtjvtccccckkkk'
];
const face=[
 '...........ctvjllljjvtck',
 '.......ctvjlljvnnnpppnck',
 '.....ctjjlljvtpnppwhhpck',
 '...ctjlljvtcknnnppppnnnk',
 '..tjljvtcccknpnnckkkkcnpk',
 'ctjjvtcccctpnvkkkclhwljck',
 'tvtcttvjtctntnjjtklwhjknk',
 '.ctvjjvtctvtvjppnntccknppk',
 'ctjljvctjvjvjnppnnnccnnpppk',
 'tvjvtctljlljvnpjvttvttnpppk',
 'jvtctjljjljvnnjllljjjvckkk',
 'tctvjljlljvtvjlhljjljjjvtc',
 '.tvljljljvtvjlljvttvcvjjljt',
 '.vjvljjvtctjljvckkkkkccvjlvt',
 '.tctljvtctjlhjlvtvjjjvtctvj',
 '..tjjvtctjllhlljjjllljjvt',
 '.tvjvt.tjlhlhljjljljjlljvt',
 'ctjvt..tjllhlljljlllvtjljt',
 'tvjt...ctjllljvjllhhjvtvljt',
 '.t.......tvjljjvtjllljvtvjj',
 '..........ctvjllvtvjlljttvj',
 '............ctjljtctvjjlt.t',
 '..............tvtj..ctvjvt',
 '.................t....tvj',
 '.......................t'
];
const coat=[
 '.............kkk......kk',
 '.........kkkkraagkkk.kgakk',
 '......kkkagggakssabskaksggkk',
 '....kkgyygygakbbskgasakmmagggkk',
 '...kgaaaaarakmbbskgaakbmbkragggak',
 '..kgarrraarkmbbsskrgakbsskgkaaragk',
 '..kagagagakbbsssskagapksbkagagagak',
 '.kargagagrkskkssbkrgappkkbkrgagark',
 '.krkgarkrkbkkgakkbrgappnkskkgrkgrk',
 '.kskrkkkbsbkkagagkaganypksbkrkkkck',
 '.kkksssbsbsssrraggagapppkmbsbksck',
 '...ksbsbbmmbskksskrgannpkbmbbkkk',
 '...ksbskmbbkkggakkrgapnnkkbbsk',
 '..ckbsksbbsbkaggggagappnkbbsk',
 '..tkbksbbmsbskrrakagappnkmbsk',
 '.ctksksbmbbsskksskrgannkkbbsk',
 '.vjcksbmbbkskgagkkagackkbbbsk',
 '.jvksbmbbksskagaggggakksbbsk',
 'ctksbmbbkkssskrrrraagksbbbsk',
 'vksbmbbkskdddksskkggggkksssk',
 'tksbmbkkskrrrddddkgddgkddrrk',
 'ksbmbkbsksddrrrrrkggggkrrrdk',
 'ksbbkbbkkkakkddddkkkkkkddkkk',
 'ksbksmmkagksbssksttckskrakk',
 'ckksbmkagkbbssktvjjvcksbrak',
 'tksbmkagksbscktjllljvcksbark',
 'vsbbkgrksbscktjljvljjtcksbak',
 'jcbkrksbbskctjljtctvljtcksbak',
 'vckkksbbskcvtjvtc..ctvjtckbrk',
 'tcksbssktjvctvtc.....ctjtcksk',
 '.csskctjvt.ctvc........cttckb',
 '.ctctjvt...tt...........ctck',
 '...tvjt..................ct',
 '...jt'
];
const fire=[
 '........ctjvttctvljjtctvjt',
 '......ctvljvtctjllljtctjvc',
 '....ctjlljvttjlhhljvtcjvt',
 '...tvljjvtctjlhhljvtcjvt',
 '..tvjvtcctvjlhlljvtvjvt',
 '.tvjt.ctvjlhljljvtvjvt',
 'tvjt.ctvjhhljvjvtvjvt',
 'vjt.ctvjhljvvttvvjt',
 'tt..tvlljvtcctvjt',
 '....vjljtctvjjt',
 '....tvlvtvjjt',
 '.....tvjljjt....t',
 '......tvjlljttvjt',
 '.......ctvjjjjvt',
 '.........ctvvt',
 '............t'
];
const bell=[
 '.....kkk','....kagak','....krark','....krark','....krark',
 '...knpppwk','..knpwwppk','..kpnppnnk','...knpppk','....kkgkk',
 '....kagak','...kgyygak','..kgyaaaark','..kggardark','..kgaagdrrk',
 '..kygagdark','.kgyggagrrrk','.kggaaaaarrk','kgyyygggaaark',
 'kaarrddddddrk','.kkkkagakkkk','.....kgk','......k'
];
const arm=[
 '.................kkk',
 '...............kkpnk',
 '.............kkpnwnk',
 '..........kkkppwwnkk',
 '.......kkkbbknpnnkk',
 '.....kkmbmmmkppnkk',
 '...kkmbbmbbbknpkk',
 '.kkmbbbbbbsskpkk',
 'kmbbbsssssccknk',
 'kbbsssssccvtck',
 'kssscccccvtct',
 '.kccvjtctt',
 '..ctvt...t',
 '...vt'
];
const blade=[
 '...kkk','..kggak','..kagak','...kakkk........................kk',
 'kkkkgkknnkkkkkkkkkkkkkkkkkkkkkkhhk','kaakakppnniiiiiiiiiinnnnnnnphhhhk',
 'krkkakkkhppppppppppppphhhhhhhkk','..kagak.kkwwwwwwwwwwwwwwwwkkk',
 '..kgagk...kkkkkkkkkkkkkkkkk','...krk'
];
const crest=[
 '..............lhhhllj',
 '..........jlhhwwwwhhhlj',
 '.........jlwwwlllljllhhj',
 '........jlhhljjjvvvj.jll',
 '......jlhlljvvvttttv...j',
 '.....jlhhljvvttccttvj',
 '...jlhhljvttccttttvlj',
 '..jhlljjvvtctvjjjjllj',
 'ljlhlljvvttvljlllllj',
 'jlljvvttttvlljjvvjvvj',
 'lljvvtttvjljjvvttvvllj',
 'jjvtttvjlljvtttcctvjlllj',
 'vtctvjllljvvtttcctvvjjlljl',
 'tcctvjlljvttcccttttvjjlllhhj',
 'jlllhljlllhllllllllhhhlhhhwlhj'
];

export function helmsmanModel(){
  const {group,body,materials,piece}=pixelRig(inks);
  const tail=piece(fire,-14,18,.01);
  const wind=piece(fire,-25,54,.02);
  const sleeve=piece(arm,7,53,.03);
  const brass=piece(bell,21,59,.05);
  piece(coat,-19,48,.06);
  const beard=piece(face,-11,60,.08);
  const brim=piece(hat,-21,72,.10);
  const cuff=piece(arm,-23,41,.11);
  cuff.scale.y=-1;
  const steel=piece(blade,-14,30,.12);
  const waves=Array.from({length:4},()=>{
    const foam=piece(crest,0,0,.2,15,15);
    group.add(foam);
    return foam;
  });
  const robe=materials.slice(0,-waves.length);
  for(const mat of robe){mat.transparent=true;mat.alphaTest=.05;}
  return {group,update(m:PatrolMonster|null,time:number,_acc:number,intro?:BossIntro){
    const ghost=m?.ghost;
    group.visible=!!m?.visible && !!ghost && (ghost.active || !!intro);
    if(!m || !ghost || !group.visible)return;
    group.position.set(m.x,m.spawnPoint.y,.74);
    const {phase,age,open}=ghost;
    const rise=intro ? intro.landing : 1;
    const hovering=phase==='drift' || phase==='toll' || phase==='tide';
    const bob=hovering ? Math.round(2*Math.sin(time*4)) : 0;
    body.scale.x=m.facing;
    body.position.y=m.y-m.spawnPoint.y+(bob+(open?-5:0)-Math.round((1-rise)*24))/px;
    const ring=phase==='toll' ? Math.min(1,age*2.6) :
      phase==='tide' && age>.65 && ghost.waves.length && m.bossPhase===2 && age<1.35 ? Math.min(1,(age-.65)*3) : intro?.pose ?? 0;
    const lift=Math.round(10*ring)-(open ? 8 : 0);
    sleeve.position.y=(53+lift)/px;
    brass.position.y=(59+lift)/px;
    brass.position.x=(21+Math.round(ring*Math.sin(time*16)*2))/px;
    const aiming=phase==='draw' || phase==='cut';
    steel.position.x=(aiming ? phase==='cut'?2:-9 : -14)/px;
    steel.position.y=(aiming ? 37 : open ? 22 : 30)/px;
    cuff.position.x=steel.position.x-9/px;
    cuff.position.y=steel.position.y+11/px;
    steel.material.color.setScalar(phase==='draw' ? 1.4+age : 1);
    brim.position.y=(72-(open?3:0))/px;
    beard.position.y=(60-(open?2:0))/px;
    tail.position.x=(-14+Math.round(Math.sin(time*6)*3))/px;
    wind.position.x=(-25+Math.round(Math.cos(time*4)*2))/px;
    body.position.y-=m.collapse*.7;
    for(const mat of robe){
      mat.opacity=(ghost.ghostly ? .32 : open ? 1 : .86)*rise*(1-m.fade);
      if(mat!==steel.material)mat.color.setScalar(1+m.hitFlash*3+m.blockFlash*.8);
    }
    brass.material.color.setScalar(1+ring*.8+m.hitFlash*3);
    waves.forEach((mesh,i)=>{
      const w=ghost.waves[i];
      mesh.visible=!!w && !!m.hearts;
      if(!w)return;
      mesh.scale.x=w.dir;
      mesh.position.x=w.x-m.x;
      mesh.position.y=Math.round(Math.sin(time*17+i))/px;
    });
  }};
}
