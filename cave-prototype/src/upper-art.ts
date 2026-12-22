import type * as T from 'three';
import { panel } from './woodland-art.ts';
import { pixelRig } from './forest-enemies.ts';
import { ENTRY, ARMOURY, THRONE, LIFT, spinGaps, type UpperPlan } from './upper-castle.ts';

export function upperArt(group:T.Group,plan:UpperPlan) {
  const rig=pixelRig();
  group.add(rig.group);
  const {piece}=rig;
  if(plan.map.id===ENTRY.id) {
    // The miner has just slipped under a raised portcullis.
    const {rect:r}=panel(group,9,27,-.55,9,10,22);
    for(let i=0;i<198;i+=14) {
      r(i,95,8,125,'#160d20');r(i+1,96,4,124,'#4d3447');r(i+1,97,1,123,'#af7962');
      for(let j=0;j<4;j++) r(i+j,95-j*3,8-2*j,3,'#211223');
    }
    for(let v=103;v<220;v+=33) {
      r(0,v,198,10,'#180d1e');r(0,v+2,198,6,'#533045');
      for(let i=2;i<198;i+=14) r(i,v+4,3,3,'#e39747');
    }
    for(const x of [0,170]) {
      for(let j=0;j<14;j++) {
        r(x,j*16,28,16,'#180c1b');r(x+1,j*16+2,26,13,'#492135');
        r(x+1,j*16+14,26,1,'#965044');r(x+3,j*16+2,4,11,'#60283b');
      }
      for(const v of [0,76,87]) {
        r(x-3,v,34,10,'#1c1020');r(x-2,v+2,32,6,'#86382b');r(x-2,v+7,32,2,'#ee9a40');
      }
    }
    piece(['k...........k','ky....y....yk','kyy..yoy..yyk','koyyyyoyyyyok',
      '.kooyyRyyook','.kyyyyyyyyyk','..koooooook','..kkkkkkkkk'],9*22,116,-.4,6,5).scale.setScalar(3);
  }
  if(plan.map.id===ARMOURY.id) {
    for(const x of [14.25,42.5,73.5]) {
      const rack=panel(group,x,x===42.5 ? 34 : 27,-.55,2.5,2.75,22);
      for(const u of [3,45]) rack.rect(u,0,7,40,'#321321');
      for(const v of [6,33]) {
        rack.rect(1,v,52,7,'#250e1c');rack.rect(2,v+1,50,5,'#8e3d24');
        rack.rect(2,v+5,50,1,'#e68c3f');
      }
      for(const [u,height] of [[11,48],[24,54],[38,44]]) {
        rack.rect(u,10,4,height-10,'#241322');rack.rect(u+1,10,1,height-10,'#bb6533');
        for(let i=0;i<9;i++) rack.rect(u-2+Math.floor(i/2),height-4+i,8-2*Math.floor(i/2),1,
          i<2 ? '#fbb852' : '#aca2b5');
      }
    }
  }
  for(const {x,y,h} of plan.bars) {
    const height=h*22;
    const {rect:r}=panel(group,x+.5,y-.24,1.08,1.28,h+.5,22);
    for(const u of [1,11,21]) {
      r(u,0,6,height+11,'#140f21');r(u+1,0,4,height+11,'#43354b');
      r(u+1,0,1,height+11,'#998292');
    }
    for(let i=4;i<=height+6;i+=27) {
      r(0,i,28,8,'#180f20');r(1,i+1,26,6,'#54384a');r(1,i+6,26,1,'#97614e');
      for(const u of [3,13,23]) r(u,i+3,2,2,'#ffb954');
    }
  }
  // A sealed side gallery shows its intended tool before that part of the keep opens.
  const icon=plan.map.id===ENTRY.id ? [
    '.......hhhhh..','......hjjgjhh.','.....hjg...jj.','.....hg....gh.','......g..ghh..',
    '........hjg...','.......hjg....','......hjg.....','...y.yjg......','...oyy........',
    '..jgoy........','.jg...........','jg............'
  ] : ['.kkkkk...kkkkk','khiiihk.kiiihhk','kiatttkkktttaik','kiatttaaatttaik',
    'kiatttkkktttaik','kiatttk.ktttaik','kiatttk.ktttaik','.ktttk...ktttk','..kkk.....kkk',
    '..kyk.....kyk','..kok.....kok','...k.......k'];
  if(plan.map.id===ENTRY.id || plan.map.id===ARMOURY.id) {
    const x=plan.map.id===ENTRY.id ? 18.5 : 25.5;
    const y=plan.map.id===ENTRY.id ? 34 : 33;
    piece(['kkkkkkkkkkkkkkkkkk','koyyyyyyyyyyyyyyok',...Array(15).fill('kyssssssssssssssyk'),
      'koyyyyyyyyyyyyyyok','kkkkkkkkkkkkkkkkkk'],x*22,y*22,.25,9,10).scale.setScalar(1.7);
    piece(icon,x*22,y*22,.3,7,6).scale.setScalar(1.65);
  } else if(plan.map.id===THRONE.id) {
    for(const [x,end] of spinGaps) {
      for(const side of [0,1]) piece(['yyyyy..yyyyy..yyyyy','ooooo..ooooo..ooooo','kkkkk..kkkkk..kkkkk'],
        (side ? end : x-1)*22,34*22,1.2);
      piece(['.......kkkkk','.....kkLLLLLk','...kkLLkkkLLk','..kLLkk...kLk..k',
        '.kLLk.....kLkkLk','.kLk....kLLLLLk','kLk......kkLLk','kk.........kk'],
        (x+end)*11,36*22,-.1,8,3).scale.setScalar(1.65);
    }
    const {rect:r}=panel(group,(LIFT.left+LIFT.right)/2,0,-.45,LIFT.right-LIFT.left,27,15);
    r(0,0,165,405,'#100d1b');
    for(let i=0;i<405;i+=16) for(const x of [3,149]) {
      r(x,i,13,14,'#291729');r(x+1,i+13,11,1,'#643243');
      r(x+4,i,3,16,'#68404b');r(x+5,i+5,2,2,'#ffb262');
    }
    for(const x of [31,134]) for(let y=0;y<405;y+=9) {
      r(x,y,5,7,'#473449');r(x+1,y+1,3,5,'#110c18');r(x+2,y+5,1,5,'#716074');
    }
    // Lift chains, a skull at the lip, and a downward stair motif on the lintel.
    piece(['....kkkkkk','..kkhhhhhhkk','.kwhhhhhhhhlk','khhkkkkhkkkhk','khkrrrkkrrrkk',
      'klkkkkhlkkkhk','.klllhkkhhhk','..kkhlhhhlk','...khkhkhk','....kkkkk'],20.85*22,27*22,1.42,7);
    piece(['yy','yyyy','..yy','..yyyy','....yy','....yyyy','......yy','......yyyy','........yy','........yyyy'],
      THRONE.gate*22,32*22,1.3,6,6).scale.setScalar(1.8);
  }
}
