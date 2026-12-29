import type * as T from 'three';
import { panel } from './woodland-art.ts';
import { pixelRig } from './forest-enemies.ts';
import { ENTRY, ARMOURY, THRONE, LIFT, gateSeal, stairWindow, spinGaps, type UpperPlan } from './upper-castle.ts';

export function upperArt(group:T.Group,plan:UpperPlan) {
  const rig=pixelRig();
  group.add(rig.group);
  const {piece}=rig;
  for(const {x,y} of plan.beams??[]){
    // A brass eye and two straps identify the underside that takes the hook.
    const {rect:r}=panel(group,x,y-.22,1.07,4,1.22,22);
    for(const a of [9,40,70]){
      r(a,4,9,23,'#201326');r(a+2,5,5,21,'#935134');r(a+2,6,2,19,'#ffb137');
      for(const v of [8,20])r(a+3,v,3,3,'#fff1ab');
    }
    r(38,0,13,9,'#201326');r(40,1,9,7,'#ffb137');r(42,3,5,3,'#201326');
  }
  // Back-wall details sit behind both the miner and the moving machinery.
  if(plan.map.id===226){
    // Lancet windows frame the bell, leaving the central rope unobstructed.
    for(const x of [25.8,29.5,33.2]){
      const {rect:r}=panel(group,x,27,-.82,3,9,22);
      for(let j=0;j<198;j++){
        const w=30-Math.floor(30*Math.pow(Math.max(0,j-149)/49,1.55));
        r(33-w,j,w*2,1,'#21152c');
        if(w<6)continue;
        r(35-w,j,w*2-4,1,'#643449');
        r(36-w,j,w*2-8,1,'#20162e');
        for(let i=7-w;i<w-6;i++){
          const a=Math.abs(i);
          const edge=(a+j)%28<2 || (j+28-a)%28<2;
          const amber=(j%56)<28;
          const color=edge||a<2 ? '#271933' : a>19 ? '#ab5d41' :
            amber ? a<10 ? '#ce6243' : '#87374c' : a<10 ? '#544271' : '#37305b';
          r(33+i,j,1,1,color);
        }
      }
      for(const j of [0,71,143]){
        r(2,j,62,7,'#221224');r(4,j+4,58,2,'#733747');r(5,j+5,37,1,'#ad6249');
      }
    }
  }
  if(plan.map.id===231 || plan.map.id===234){
    // Put a recessed grille behind the silver edges so fire in the far
    // hall cannot swallow the silhouette during the low sweep.
    for(const x of plan.axes??[]){
      const {rect:r}=panel(group,x,27,-.63,3.5,3.2,22);
      r(0,0,77,70,'#231121');
      for(let u=0;u<77;u+=11){
        r(u,0,8,66,'#341d31');r(u+6,0,2,66,'#412237');
      }
      for(const v of [3,56]){
        r(0,v,77,6,'#160e20');r(0,v+2,77,3,'#562d37');
        for(let u=4;u<77;u+=11)r(u,v+2,2,2,'#98604b');
      }
    }
  }
  if(plan.map.id===231){
    // Recessed organ bays flank the low blade passages. Each bank marks
    // a high ceiling where the player can safely stand between swings.
    for(const x of [15,29,39,57,71]){
      const {rect:r}=panel(group,x,27,-.78,5,8,22);
      for(let u=0;u<110;u++){
        const d=Math.abs(54.5-u),h=174-Math.round(d*d/74);
        r(u,0,1,h,'#201321');r(u,0,1,h-3,'#733845');r(u,0,1,h-6,'#27172d');
      }
      for(let i=0;i<9;i++){
        const u=6+11*i,h=151-Math.abs(4-i)*12;
        r(u,14,10,h-14,'#170e21');
        r(u+1,19,8,h-21,'#61313b');r(u+2,19,5,h-22,'#ac5934');
        r(u+3,19,2,h-22,'#dc9249');r(u+3,h-14,1,10,'#ffcc6d');
        for(const y of [h-7,35,43]){
          r(u,y,10,4,'#512b35');r(u+1,y+1,8,2,'#ad5938');r(u+2,y+2,4,1,'#ffb554');
        }
        r(u+2,39,6,4,'#281629');r(u+3,40,4,3,'#110e1a');
      }
      for(const u of [0,103]){
        r(u,0,7,137,'#311527');r(u+2,0,3,136,'#783342');r(u+3,0,1,131,'#a94e37');
      }
      r(0,0,110,24,'#341d30');
      for(let u=5;u<106;u+=15){
        r(u,10,10,8,'#180f21');r(u+1,11,8,6,'#582939');r(u+2,15,6,2,'#7d3c37');
      }
      for(const y of [3,20,94]){
        r(0,y,110,6,'#241423');r(1,y+2,108,3,'#753539');r(2,y+4,106,1,'#ca7041');
        for(let u=4;u<110;u+=11)r(u,y+2,2,2,'#ffb452');
      }
    }
  }
  if(plan.map.id===235){
    // Moonlit arrow windows show the change of elevation on the return flight.
    for(const [x,y] of [[31,36],[stairWindow.x,stairWindow.y],[24,45],[14,51]]){
      const {rect:base}=panel(group,x,y-1.1,-.82,4,.9,22);
      base(0,0,88,20,'#251321');
      for(let i=0;i<4;i++){
        base(i*22+1,0,20,16,'#552a39');base(i*22+1,13,20,3,'#753b42');
      }
      base(0,15,88,5,'#301728');base(1,16,86,1,'#ae5841');
      const {rect:r}=panel(group,x,y-.3,-.81,4,5,22);
      for(let u=0;u<88;u++){
        const d=Math.abs(u-43.5),h=109-Math.floor(d*d/47);
        r(u,0,1,h,'#201323');r(u,0,1,h-3,'#9b554b');r(u,0,1,h-6,'#482337');
        if(d>36)continue;
        r(u,0,1,h-11,'#23203e');
        r(u,0,1,h-15,'#44306a');r(u,0,1,54,'#654583');r(u,0,1,33,'#965181');
        const moon=Math.sqrt(15**2-(u-38)**2);
        if(moon>0)r(u,67-Math.floor(moon),1,1+2*Math.floor(moon),'#ffd999');
        const ridge=14+Math.round(6*Math.sin(u/7+x)+3*Math.sin(u/4));
        r(u,0,1,ridge,'#372449');
      }
      for(const u of [17,67]){
        r(u,6,4,72,'#25192d');r(u+1,7,1,67,'#663247');
      }
      for(const v of [0,54]){
        r(6,v,76,5,'#201327');r(7,v+3,74,1,'#87434e');
      }
      r(0,0,88,7,'#281429');r(0,5,88,2,'#cc7650');r(1,2,86,3,'#763b42');
    }
  }
  if(plan.map.id===233){
    // Static stacks are darker than the brass-edged secret shelf.
    for(const x of [11,19,23,33,36,43,47,51]){
      const {rect:r}=panel(group,x,27,-.78,4,8,22);
      r(0,0,88,176,'#21111f');
      for(const u of [1,81]){
        r(u,0,6,176,'#542638');r(u+1,0,1,176,'#833c3a');
      }
      for(let row=0;row<8;row++){
        const v=22*row;
        r(3,v,82,5,'#492135');r(3,v+4,82,1,'#86453d');
        for(let k=0;k<14;k++){
          const n=k*7+row*9+x;
          if(n%11<2)continue;
          const u=9+5*k,h=10+n%7;
          r(u,v+5,4,h,['#6d3543','#3c4248','#744032','#3e2d4d'][n%4]);
          r(u,v+h+2,3,1,'#a86548');
          if(n%3===0)r(u,v+7,4,1,'#91543e');
        }
      }
    }
  }
  if(plan.map.id===229 || plan.map.id===235){
    const standards=plan.map.id===229 ? [[12,27],[21,27],[30,27],[46,27],[55,27]] :
      [[10,27],[27,35],[35,35],[28,44],[10,50]];
    for(const [x,y] of standards){
      const {rect:r}=panel(group,x,y+1,-.68,2,6,22);
      for(let i=0;i<36;i++){
        const d=Math.floor(Math.abs(17.5-i)*.86);
        r(i+4,d,1,132-d,'#281328');
        if(i>1 && i<34)r(i+4,d+3,1,129-d,i<6||i>=30 ? '#aa6336' : i<11||i>26 ? '#54162e' : '#812039');
      }
      for(let j=-22;j<=22;j++)for(const s of [-1,1])
        r(20+s*Math.floor((22-Math.abs(j))*.41),j+64,3,2,'#de8642');
      r(0,126,44,6,'#261528');r(1,129,42,2,'#b36337');
    }
  }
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
      '.kooyyRyyook','.kyyyyyyyyyk','..koooooook','..kkkkkkkkk'],gateSeal.x*22,gateSeal.y*22,-.4,6,5).scale.setScalar(3);
  }
  if(plan.map.id===ARMOURY.id || plan.map.id===228) {
    for(const x of plan.map.id===228 ? [12,23,37,46,53] : [14.25,42.5,73.5]) {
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
