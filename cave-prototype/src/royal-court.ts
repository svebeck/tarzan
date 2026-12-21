import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { panel } from './woodland-art.ts';
import {courtLiftY,LIFT} from './upper-castle.ts';

// Draw half a robe or armour plate about its centre seam.
function mirror(rows:string[]) {
  return rows.map(row=>row+[...row].reverse().join(''));
}

export function kingRig() {
  const king=pixelRig();
  king.piece(mirror([
    '.....kkkkkkkkkk','...kkhhhhlhhhhh','..khhhkhhhhhkhh','.khklhhhlkhhhll',
    '.klhhlhkhlhlloy','kRkllhhhllloyRR','kRRrklllooyRRRR','kRrkkkooyRRRRRr',
    'krkkryoyRRRRRrr','kkppkyyRRRRrrrr','kpppkyyRRrrrrrr','kcpckoyrrrrkkkk',
    '.kkkroykkkkkyyy','..krroykkkkkyVy','..krroyrrrddyyy','..krroyrrrddddd',
    '.krrroyrrdddddd','.krddoydddddddk','kddddyoyyyyyyyk','kddkkkddddkkkkk',
    'kkk..kccccck...','....kkyyccck...','...kkkkkkkkk...'
  ]),0,23,0,15);
  const crown=king.piece(mirror([
    '........ky','ky...kykko','kyo.kkyyoy','.kyyoyoyyy','.koyyyyoVr',
    '.koyoyyyVr','.kcyyyyyyy','..kkdccccc','..kcpkkkpp','..kcppkykk',
    '.kppppccpp','.kcppkkkcp','..kcknnnkk','..knnkhhhh','...knnkkkk',
    '....knnsnn','.....knnsn','.......knn','.........k'
  ]),-2,20,.02,10,14);
  return {king,crown};
}

export function royalCourt() {
  const group=new T.Group();
  const passengers=new T.Group();
  group.add(passengers);
  const width=LIFT.right-LIFT.left;
  const {rect}=panel(group,(LIFT.left+LIFT.right)/2,-.65,0,width,.65,22);
  rect(0,0,width*22,14,'#140c1c');
  for(let i=0;i<width*22;i+=22) {
    rect(i+1,3,20,10,'#54273a');rect(i+1,12,20,1,'#ffb74c');
    rect(i+3,4,16,6,'#281629');rect(i+9,5,4,4,'#c77336');rect(i+10,7,2,2,'#ffdf76');
  }
  for(const x of [LIFT.left+.28,LIFT.right-.28]) {
    const chain=panel(group,x,-.4,-.3,.36,36,22);
    for(let i=0;i<792;i+=12) {
      chain.rect(0,i,8,10,'#160d20');chain.rect(1,i+1,6,8,'#807085');
      chain.rect(2,i+2,4,6,'#170f1c');chain.rect(3,i+6,2,10,'#54445b');
    }
  }
  const {king,crown}=kingRig();
  passengers.add(king.group);
  king.group.position.set(16.6,.1,.15);
  king.group.scale.setScalar(1.62);
  const knights=[14.45,18.75].map((x,i)=>{
    const {group:guard,piece}=pixelRig();
    passengers.add(guard);
    guard.position.set(x,.12,.1);
    guard.scale.set(i ? -1.54 : 1.54,1.54,1);
    piece(mirror([
      '..k......','..kgk....','..kufkkki','...kufggf','...kgfnun','....kknnn',
      '....kRerk','....kkuuk','....kfknk','....kunkn','..kggkukk','.kffunkkk',
      'kgfnuuyrr','kunnnnyrr','kkknnfuyy','.kfkkufun','.kukkunun','.knkkunun',
      '.kkkrkyyy','.knkrknnn','.knkrkuun','.knnrkunf','.knnrknun','.knnrkunu',
      'knnrrkuun','knnrrknnk','knrrrknfk','knrrkkunk','krrkkkuuk','krkkkggnk',
      'kk.kfuunk','..kkkkkkk'
    ]),0,32,0,9);
    const sword=piece(mirror([
      '.....ky','.....ko','.....kd','.....kd','.....kd','k....ky','koyyyyo',
      '.kkkkyV','....kyo','....kjf',...Array(15).fill('....kif'),'.....ki','.....kg','.....kk'
    ]),-5,19,.025,7,7);
    return sword;
  });
  return {group,update(t:number|null) {
    const y=courtLiftY(t);
    group.position.set(0,y,1);
    passengers.visible=t!==null && t<5.55;
    if(t===null)return y;
    crown.rotation.z=t<1.8 ? .05 : -.1+.075*Math.sin(13*t);
    for(const sword of knights) sword.rotation.z=-.2-.21*Math.sin(Math.PI*T.MathUtils.smoothstep(t,2.4,3.4));
    return y;
  }};
}
