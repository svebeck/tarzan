import { pixelRig } from './forest-enemies.ts';
import { arrowPixels } from './castle-enemies.ts';
import { KEEP } from './wizard-duel.ts';
import { hallLayout, hatchWidth, axeLength, type CastleHall } from './castle.ts';
import type { UpperPlan } from './upper-castle.ts';
import { upperArt } from './upper-art.ts';

const key=[
  '....kkkkk','...kyhhyyk','..kyyokoyyk','..khok.koyk','..kyyokoyyk',
  '...koyyyok','....kkhyk','.....khyk','.....khyyyyk','.....khyook',
  '.....khyyyk','.....koyook','......kkk'
];
const blade=[
  '....kk.........kk','...kihk.......khik','..kihhwkk...kkwhhik','.kihhiliikkkiilihhik',
  'kiwiiatggyyggtaiiiwik','kwiaattfoyyofttaaiiwk','khaattffgyygffttaahk',
  'ktaffggkkrrkkggffatk','kaigkkkkyRRykkkkgiak','klikk...kook...kkilk',
  'khik....kkkk....kihk','khk..............khk','kk................kk'
];
const spikesRow=['...k','..kwk','..kwk','.kiihk','.kiahk','.kiatk','kiafttk','kaftttk','kftttvk','ktvvvvk','krRRrrk','kkkkkkk'];

export function castleArt(upper?:UpperPlan) {
  const layout=hallLayout(upper);
  const {group,piece}=pixelRig();
  if(upper) upperArt(group,upper);
  const base=KEEP.floor*22;
  const doors=layout.doors.map((gate,i)=>{
    const keyHeight=gate.keyY;
    const x=gate.x*22;
    const trim=(pixels:string[])=>i ? pixels.map(row=>row.replaceAll('y','i').replaceAll('o','a')) : pixels;
    const rows=['kkkkkkkkkkkkkkkkkkkkkkkk','kyhhyyyyyyyyyyyyyyyyyyok'];
    for(let j=0;j<84;j++) rows.push(j%21<4 ?
      ['kmmmmmmmmmmmmmmmmmmmmmmk','kgyoggggggggggggggggoygk','kffffffssssssssssffffffk','kkkkkkkkkkkkkkkkkkkkkkkk'][j%21] :
      'kfdcccdkdccdkdccdkdcccdfk');
    rows.push('kyyyyyyyyyyyyyyyyyyyyyyk','kkkkkkkkkkkkkkkkkkkkkkkk');
    const door=piece(trim(rows),x,base+88,.55,12);
    const lock=piece(trim([
      '.....kkkkkkk','....kyyhhhyyk','...kyokkkkkoyk','...khk.....kyk','...kyk.....kok','...kyk.....kok',
      '..kkkkkkkkkkkkk','.kyhhhhhhhhhhyyk','.khyyyyyyyyyyyok','.kyyyyykkkyyyyok',
      '.koyyykkkkkyyyok','.koyyyykkkyyyyok','.koyyyykkkyyyyok','.kooooookooooook','..kkkkkkkkkkkkk'
    ]),x,base+43,.62,8);
    const token=piece(trim(key),gate.key*22,keyHeight*22,1.35,6,6);
    token.scale.setScalar(1.62);
    const glint=piece(['..w','..h','whwhw','..h','..w'],gate.key*22+13,keyHeight*22,1.38,2,2);
    for(const side of [-1,1]) {
      const stones=['koyyyyyyok','khhhhhhhyk','koyyyyyyok','kkkkkkkkkk'];
      for(let j=0;j<8;j++) stones.push('kllmmmgkk','kmgfffbkk',...Array(7).fill('kgfffbbsk'),'kkkkkkkkk');
      stones.push('koyyyyyyok','khhhhhhhyk','koyyyyyyok','kkkkkkkkkk');
      piece(trim(stones),x+side*16,base+88,.5,5);
    }
    piece(trim(['kkkkkkkkkkk','kooyyyyyyok','khhhhhhhhyk','koooooooook','kkkkkkkkkkk']),
      x,base+92,1.3,5.5).scale.x=4.4;
    return {door,lock,token,glint};
  });
  const cabinets=layout.coffins.map(gate=>{
    const cx=gate.key*22;
    const cabinet=['........kkkkkkkkk','......kkoyhhydyyokk','....kkjgggfofgggjkk',
      '...kjmfbffgggffbfmjk','..kjmfffgggggggfffmjk','.kgffkkkgggggkkkffggk',
      '.kgfbkRokgggkorkbfggk','.kggbkkkkgggkkkkbgggk','..kffbbggfgggfbbffgk',
      '..kgffbgfkkkfgbfffgk','..kgffbggfffggbfffgk','..kkffbbbbbbbbfffkk',
      '.koyyyyooyyyoyyyyoook','kggggggggggggggggggggk'];
    for(let j=0;j<34;j++) cabinet.push([
      'kgffrkkkkkkkkkkrrfffgk','kgfbkdrRRrRRrrrdkbfgk','kgfbkkdrRrRrrrdkkbfgk',
      'kgfbkhhkdrrrdkhhkbfgk','kgfbklllhkdkhlllkgfgk','kgfbkmkkdrrrdkkmkbfgk','kgfbkdrRRrRRrrrdkbfgk'
    ][j%7]);
    cabinet.push('kggggggggggggggggggggk','koyyyyyyyyyyyyyyyyyyok','kkkkkkkkkkkkkkkkkkkkkk');
    piece(cabinet,cx,base+51,.42,11);
    const leaves=[-1,1].map(side=>{
      const rows=['kkkkkkkkkkkk','kjjjjjgggggk','kgygffbffygk'];
      for(let j=0;j<30;j++) rows.push([
        'kjgggjgggggk','kggggggggggk','kglffggfbmgk','kgoffggffogk','kgmffggffmgk','kggbbggbbggk'
      ][j%6]+['','kk','klhkk','klhhwwk','klhkk','kk'][j%6]);
      rows.push('kgygffbffygk','kggggggggggk','kkkkkkkkkkkk');
      const leaf=piece(rows,cx+side*11,base+36,.51,0,0);
      return {leaf,side};
    });
    return leaves;
  });
  for(const s of layout.spikes) {
    const count=Math.round(s.width*22/7);
    piece(spikesRow.map(row=>row.padEnd(7,'.').repeat(count)),s.x*22,s.y*22+12,1.18,count*3.5);
  }
  const panels=layout.hatches.map(x=>[-1,1].map(side=>{
    const plank=piece(['kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk','kgggggggggggggggggggggggggggggggk',
      'kyykggdcccccccccckggkdcccccccgyyk','koofgfdccdccccccckffkdcccccccgoak',
      'kfffgfdddddddddddkgfkddddddddfgfk','kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '......koyyk.............koyyk','.......kok...............kok','........k.................k'],
      (side===1 ? x : x+hatchWidth)*22,base,1.05);
    plank.scale.x=side;
    return {plank,side};
  }));
  const axes=layout.axes.map(()=>{
    const rod=piece(['kggk','kmmk','kbbk','kggk','kffk'],0,base+66,.7,2,0);
    rod.scale.y=axeLength*22/5;
    const head=piece(blade,0,0,1.23,10,6);
    head.scale.setScalar(1.18);
    const mount=piece(['...kkkkkkk','..kyyyyyyyk','.kgffgggffgk','kgffkoyokffgk','kffkoyhyokffk',
      'kgffkoyokffgk','.kgffgggffgk','..kgggggggk','...kkkkkkk'],0,base+66,1.24,6,4);
    return {rod,head,mount};
  });
  const arrows:ReturnType<typeof piece>[]=[];
  return {group,update(hall:CastleHall,time:number) {
    doors.forEach(({door,lock,token,glint},i)=>{
      const gate=hall.doors[i];
      door.visible=lock.visible=gate.lift<1;
      door.scale.y=1-gate.lift;
      lock.position.y=KEEP.floor+43/22+gate.lift*4;
      lock.visible=gate.lift<.54;
      token.visible=glint.visible=!gate.taken;
      token.position.y=gate.keyY+.1*Math.sin(time*4);
      glint.position.y=token.position.y+.26;
      glint.scale.setScalar(.7+.6*Math.sin(time*7));
    });
    cabinets.forEach((leaves,i)=>{
      const c=hall.coffins[i];
      for(const {leaf,side} of leaves) {
        leaf.scale.x=side*(1-2*c.shut);
        leaf.rotation.z=c.elapsed>=0 && c.elapsed<.2 ? Math.sin(c.elapsed*95)*.09 : 0;
        leaf.position.z=c.shut>.55 ? 1.53 : .51;
      }
    });
    panels.forEach((pair,i)=>{
      const panel=hall.panels[i];
      for(const {plank,side} of pair)
        plank.rotation.z=-side*(panel.open*1.52+(panel.timer>0 && !panel.open ? .06*Math.sin(panel.timer*84) : 0));
    });
    axes.forEach(({rod,head,mount},i)=>{
      const {x,angle}=hall.axes[i];
      rod.position.x=mount.position.x=x;
      rod.rotation.z=head.rotation.z=angle;
      head.position.set(x+axeLength*Math.sin(angle),rod.position.y-axeLength*Math.cos(angle),1.23);
    });
    while(arrows.length<hall.arrows.length) arrows.push(piece(arrowPixels,0,0,1.38,17,2));
    arrows.forEach((mesh,i)=>{
      const shot=hall.arrows[i];
      mesh.visible=!!shot;
      if(!shot) return;
      mesh.scale.x=Math.sign(shot.vx);
      mesh.position.set(shot.x,shot.y,1.38);
    });
  }};
}
