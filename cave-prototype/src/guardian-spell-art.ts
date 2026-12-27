import {Group,MathUtils,type MeshBasicMaterial} from 'three';
import {pixelRig} from './forest-enemies.ts';
import {pieces,spellPiece,type Spell} from './guardian-attacks.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {BossIntro} from './boss-intro.ts';

// Keep the original texture grid as the creature sinks. Clipping is local
// to this rig, so it also works on a raised ledge and after a mine shift.
export function groundCut(materials:MeshBasicMaterial[]){
  const ground={value:-1e5};
  for(const mat of materials){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.ground=ground;
      shader.vertexShader='varying float groundY;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\ngroundY=(modelMatrix*vec4(transformed,1.)).y;');
      shader.fragmentShader='varying float groundY; uniform float ground;\n'+shader.fragmentShader.replace(
        '#include <alphatest_fragment>','#include <alphatest_fragment>\nif(groundY<ground)discard;');
    };
  }
  return (body:Group,y:number,travel:number,depth:number)=>{
    ground.value=travel ? y : -1e5;
    const below=MathUtils.smoothstep(travel,0,.36)*(1-MathUtils.smoothstep(travel,.62,1));
    body.position.y-=Math.round(below*depth*22)/22;
  };
}

const sheet={
  hart:['.........w..','........wi..','.......wii..','..i....wiab.','..wi..wiiab.','..wi..wiaab.','..wiiwiiaab.',
    '..wiiwiaaab.','.wwiiwiaabb.','.wiwiiaaabiw','.wiawiaabiia','wiiawiabiiab','wiaaaibiiaab','iaababbiaabb','abbbaaabbabb'],
  beetle:['......y......','...o..wy..o..','...yy.yww.o..','..oywwwwyyo..','..oywwwyyyor.','.oywwwwwwyyo.',
    '.oyyywwwwwyyr','royyywwwwyyor','royyyyyyyyoor','.rooyyyyyoor.','..rrooooorrr.','...drrrrrdd..','.....ddd.....'],
  toad:['......w......','.....iw......','.....iwi.....','..i.iwwwi.i..','...iwyyywi...','.iiwyywyywii.',
    'wwwwywwwywwww','..iwyywyywi..','...iwyyywi...','..i.iwwwi.i..','.....iwi.....','......w......','......w......'],
  moth:['...www...','..wPPPw..','.wPVwVPw.','.wPVwVPw.','..wPwPw..','..wPwPw..','..wPwPw..','...wPw...','...wPw...','....w....'],
  knocker:['....kkk....','..kklhlkk..','.klhhllmmk.','klhlmmmbbkk','klmmmbbmbbk','kmlmbbmmbsk','kmbbbmmbssk','.kbssbbssk.','..kkssssk..','....kkkk...'],
  bell:['.....iwi.....','....iwwwi....','...iwPPPw....','...iwVVVwi...','..iwVwwVwi...','..iwVPwVwi...','.iwPVPPVPwi..','iwPPVVVVPPwi.','iwwwwwwwwwwi.','.....wPw.....','......w......'],
  elder:['..L...Y...L..','..GL.YYL.LG..','...GLYLLLG...','...kLLFLFk...','..kYGFFFGFk..','LLGYFFooFGGLL',
    '.kGLFoyyoFGk.','..kGFoyoFFk..','..LGFFoFFGL..','.L..kGGGk..L.','.....kGk.....','......L......'],
  wyrm:['.....Y.....','...YYwL....','..YYwwLL...','..YwwYYLL..','.YwwwYYLLL.','LYYYwYYLLLF','LYYYYYYLLLF','FLYYYYLLLFF','.FLLLLLLFF.','..FFFFFFF..','....GGG....']
};
const spark=['..w..','..w..','wwwww','..w..','..w..'];
const foam=['..www..','.wi..i.','wi....i','i.....a','.i...aa','..iaaa.'];
const soil=['..cc..','.cppck','kcccdk','.kddk.','..kk..'];
const flame=['..y.','.wy.','oyyo','roo.','.r..'];

type View={group:Group;update:(m:PatrolMonster|null,time:number,acc:number,intro?:BossIntro)=>void};
export function spellArt(style:Spell,actor:View){
  const rig=pixelRig(),{group,piece}=rig;
  group.add(actor.group);
  const rows=sheet[style];
  const art=piece(rows,0,0,1.42,Math.floor(rows[0].length/2),Math.floor(rows.length/2));
  function copies(template:typeof art,count:number){
    rig.body.add(template);
    return Array.from({length:count},(_,i)=>{
      if(!i)return template;
      const mesh=template.clone();
      rig.body.add(mesh);
      return mesh;
    });
  }
  const bolts=copies(art,pieces[style]);
  const fire=style==='beetle' ? copies(art.clone(),10) : [];
  const mote=style==='elder' || style==='knocker' ? soil : style==='wyrm' ? foam : style==='beetle' ? flame : spark;
  const dust=copies(piece(mote,0,0,1.45,2,2),24);
  return {group,update(m:PatrolMonster|null,time:number,acc:number,intro?:BossIntro){
    actor.update(m,time,acc,intro);
    group.visible=actor.group.visible;
    if(!m || !group.visible)return;
    const travel=style==='elder' ? m.travel?.progress : style==='wyrm' && m.dive ? m.divingProgress : 0;
    rig.body.visible=!!m.hearts && (!!travel || !!m.spell);
    if(!rig.body.visible)return;
    let used=0;
    const scatter=(x:number,y:number,n:number,width:number,height:number)=>{
      for(let j=0;j<n && used<dust.length;j++){
        const s=dust[used++];
        const u=(time*2+j*.389)%1;
        s.visible=true;
        s.position.set(x+Math.sin(j*34)*width*(u+.3),y+height*4*u*(1-u),1.46);
      }
    };
    if(travel){
      const target=style==='elder' ? m.travel?.destination : m.diveTo;
      scatter(m.x,m.spawnPoint.y,14,1.68,style==='elder' ? .74 : 1.24);
      if(target!==undefined && travel>.27)scatter(target,m.spawnPoint.y,10,1.1,travel>.61 ? 1.72 : .5);
    }
    for(const f of fire)f.visible=false;
    bolts.forEach((v,i)=>{
      const h=spellPiece(m,i);
      v.visible=!!h;
      if(!h)return;
      const vent=style==='beetle' && i<2;
      if(vent){
        // Sparks at the grate before the jet. Stack full-resolution flames.
        scatter(h.x,m.spawnPoint.y,6,.45,.45+h.h*2);
        v.visible=false;
        for(let j=0;j<5 && j*.62<2*h.h;j++){
          const f=fire[5*i+j];
          f.visible=h.live;
          f.position.set(h.x+.08*Math.sin(29*time+j),m.spawnPoint.y+j*.62+.28,1.42);
        }
        return;
      }
      v.position.set(h.x,h.y,1.42);
      if(!h.live && !vent)scatter(h.x,h.y-.27,3,.32,.6);
      if(h.live && style==='hart')scatter(h.x,h.y-.32,5,.44,.68);
      if(h.live && (style==='wyrm' || style==='toad' || style==='beetle' && !vent))
        scatter(h.x,h.y-.12,3,.28,.32);
    });
    for(;used<dust.length;used++)dust[used].visible=false;
  }};
}
