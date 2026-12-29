import { pixelRig } from './forest-enemies.ts';
import { snapActor } from './render-scale.ts';
import { throne } from './abyss-art.ts';
import { panel } from './woodland-art.ts';
import { KEEP, keepGates } from './wizard-duel.ts';
import { hallLayout, hatchWidth, axeLength, type CastleHall } from './castle.ts';
import type { UpperPlan } from './upper-castle.ts';
import { upperArt } from './upper-art.ts';
import type { KeyDoor } from './key-door.ts';

export const brassKeyPixels=[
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

export function keyDoorArt(sapphire=false) {
  const {group,piece}=pixelRig();
  const trim=(rows:string[])=>sapphire ? rows.map(row=>row.replaceAll('y','i').replaceAll('o','a')) : rows;
  const rows=['kkkkkkkkkkkkkkkkkkkkkkkk','kyhhyyyyyyyyyyyyyyyyyyok'];
  for(let j=0;j<84;j++) rows.push(j%21<4 ?
    ['kmmmmmmmmmmmmmmmmmmmmmmk','kgyoggggggggggggggggoygk','kffffffssssssssssffffffk','kkkkkkkkkkkkkkkkkkkkkkkk'][j%21] :
    'kfdcccdkdccdkdccdkdcccdfk');
  rows.push('kyyyyyyyyyyyyyyyyyyyyyyk','kkkkkkkkkkkkkkkkkkkkkkkk');
  const door=piece(trim(rows),0,88,.55,12);
  const lock=piece(trim([
    '.....kkkkkkk','....kyyhhhyyk','...kyokkkkkoyk','...khk.....kyk','...kyk.....kok','...kyk.....kok',
    '..kkkkkkkkkkkkk','.kyhhhhhhhhhhyyk','.khyyyyyyyyyyyok','.kyyyyykkkyyyyok',
    '.koyyykkkkkyyyok','.koyyyykkkyyyyok','.koyyyykkkyyyyok','.kooooookooooook','..kkkkkkkkkkkkk'
  ]),0,43,.62,8);
  for(const side of [-1,1]) {
    const stones=['koyyyyyyok','khhhhhhhyk','koyyyyyyok','kkkkkkkkkk'];
    for(let j=0;j<8;j++) stones.push('kllmmmgkk','kmgfffbkk',...Array(7).fill('kgfffbbsk'),'kkkkkkkkk');
    stones.push('koyyyyyyok','khhhhhhhyk','koyyyyyyok','kkkkkkkkkk');
    piece(trim(stones),side*16,88,.5,5);
  }
  piece(trim(['kkkkkkkkkkk','kooyyyyyyok','khhhhhhhhyk','koooooooook','kkkkkkkkkkk']),
    0,92,1.3,5.5).scale.x=4.4;
  const uv=door.geometry.attributes.uv;
  const vertical=Array.from({length:uv.count},(_,i)=>uv.getY(i));
  let lastLift=-1;
  return {group,update(gate:KeyDoor) {
    group.position.set(gate.x,gate.y,0);
    if(lastLift===gate.lift)return;
    lastLift=gate.lift;
    const remaining=1-gate.lift;
    door.visible=remaining>0;
    door.scale.y=remaining;
    // Reveal the lower rows as the same gate slides into the lintel.
    for(let i=0;i<uv.count;i++) uv.setY(i,vertical[i]*remaining);
    uv.needsUpdate=true;
    lock.position.y=43/22+gate.lift*4;
    lock.visible=gate.lift<.49;
  }};
}

export function castleArt(upper?:UpperPlan) {
  const layout=hallLayout(upper);
  const {group,piece}=pixelRig();
  if(upper) upperArt(group,upper);
  else group.add(throne(KEEP.seat,KEEP.throne));

  const wards=upper ? [] : keepGates.map(({x,y})=>{
    const {rect:r,mesh}=panel(group,x,y,.62,1,5,22);
    const ink='#180f21',iron='#49405a',gold='#de8b38',light='#ffdf86';
    for(const u of [1,9,17]){
      r(u,5,4,105,ink);r(u+1,5,2,105,iron);r(u+1,5,1,105,'#9991ab');
      for(let j=0;j<4;j++)r(u+1-j,2*j,2+j*2,2,ink);
      r(u,5,4,2,gold);r(u+1,2,2,3,light);
    }
    for(const v of [8,46,84]){
      r(0,v,22,7,ink);r(0,v+2,22,4,'#743539');r(0,v+5,22,1,gold);
      for(const u of [2,10,18])r(u,v+3,2,2,light);
    }
    const {rect:b}=panel(group,x,y+4.9,.7,1.64,1.27,22);
    b(7,10,22,18,ink);b(9,10,18,17,iron);b(11,10,14,16,'#342138');
    b(0,0,36,12,ink);b(1,2,34,8,iron);b(2,8,32,2,gold);b(4,2,28,1,gold);
    for(const u of [5,15,25]){
      b(u,3,6,6,ink);b(u+1,4,4,4,gold);b(u+2,6,2,2,light);
    }
    return {mesh,base:mesh.position.y};
  });
  const base=KEEP.floor*22;
  const doors=layout.doors.map((gate,i)=>{
    const keyHeight=gate.keyY;
    const trim=(pixels:string[])=>i ? pixels.map(row=>row.replaceAll('y','i').replaceAll('o','a')) : pixels;
    const view=keyDoorArt(i>0);
    group.add(view.group);
    const token=piece(trim(brassKeyPixels),gate.key*22,keyHeight*22,1.35,6,6);
    token.scale.setScalar(1.62);
    const glint=piece(['..w','..h','whwhw','..h','..w'],gate.key*22+13,keyHeight*22,1.38,2,2);
    return {view,token,glint};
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
    const plank=piece([
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'klllllkyyyyyyyyykyyyyyyyyyklllllk',
      'kgggggkpppcppccckppcppppcckmgggmk',
      'kgyyygkccccccccckccccccccckgoyogk',
      'kgywogkccdcccdcckcdcccdccckgywygk',
      'kggoogkdddddddddkdddddddddkgooogk',
      'kbbbbbkssssssssskssssssssskbbbbbk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '.kgmgk.....................koyyk.',
      '..kkk.......................kok..',
      '.............................k...'],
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
    const flash=upper?.map.id===231 ? piece(['..y..','.ywy.','ywwwy','.ywy.','..y..'],0,base+66,1.25,2,2) : undefined;
    return {rod,head,mount,flash};
  });
  return {group,update(hall:CastleHall,time:number) {
    wards.forEach(({mesh,base},i)=>{
      const lift=Math.round(hall.wards[i].lift*110)/110;
      mesh.visible=lift<1;
      mesh.position.y=base+lift*2.5;
      // Crop the bars at the lintel without stretching their pixel art.
      mesh.scale.y=mesh.material.map!.repeat.y=1-lift;
    });
    doors.forEach(({view,token,glint},i)=>{
      const gate=hall.doors[i];
      view.update(gate);
      token.visible=glint.visible=!gate.taken;
      token.position.y=gate.keyY+.1*Math.sin(time*4);
      snapActor(token);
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
    axes.forEach(({rod,head,mount,flash},i)=>{
      const {x,angle}=hall.axes[i];
      if(flash){
        flash.position.x=x;
        flash.visible=Math.abs(angle)<.32;
      }
      rod.position.x=mount.position.x=x;
      rod.rotation.z=head.rotation.z=angle;
      head.position.set(x+axeLength*Math.sin(angle),rod.position.y-axeLength*Math.cos(angle),1.23);
    });
  }};
}
