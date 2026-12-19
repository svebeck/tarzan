import * as T from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import {PatrolMonster} from '../../src/patrol-monster.ts';
import {patrolSpiderModel} from '../../src/spider-art.ts';
import {worldBossArt} from '../../src/world-boss-art.ts';
import {miner} from '../../src/art.ts';
import {emberdeepMiner} from '../../src/emberdeep.ts';
import {positionPixelCamera} from '../../src/render-scale.ts';
import {applyConvertedArt} from './converted.ts';

const load=name=>new T.ImageLoader().loadAsync('/src/assets/emberdeep/'+name+'.png');
const [cave,forest,rock,source]=await Promise.all([load('fortress'),load('forest'),load('basalt'),new T.ImageLoader().loadAsync('./beasts.png'),RAPIER.init()]);
const width=180,height=80,floor=66;
const gl=new T.WebGLRenderer({antialias:false,alpha:true});
gl.setSize(width,height,false);
const camera=new T.OrthographicCamera(-width/44,width/44,height/44,-height/44,.1,100);
positionPixelCamera(camera,0,(floor-height/2)/22);
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xffeed4,0x6d8486,2.1));
const hero=miner(true),outfit=emberdeepMiner(hero);
outfit.equip('hearthkeeper');
hero.group.position.set(-46/22,.8,1);
hero.poseLeg(0,0,-.24,-.22,-.8,0,true);
hero.poseLeg(1,0,-.24,.23,-.8,0,true);
hero.arm.rotation.z=-.66;
hero.backArm.rotation.z=hero.freeArmRest;
scene.add(hero.group);

const views=Array.from(document.querySelectorAll('canvas'),(canvas,i)=>{
  canvas.width=width;
  canvas.height=height;
  const bear=i>1;
  const enemy=new PatrolMonster(bear?'wolf':'spider',{x:28/22,y:0,left:-5,right:5,boss:bear?'bear':undefined});
  const rig=bear?worldBossArt('bear'):patrolSpiderModel();
  if(i%2===0)applyConvertedArt(rig.group,source);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const bg=bear?forest:cave;
  const plate=document.createElement('canvas');
  plate.width=width;plate.height=height;
  const p=plate.getContext('2d');
  p.drawImage(bg,bg.width*.22,bg.height*.36,bg.width*.48,bg.height*.32,0,0,width,floor);
  p.fillStyle=bear?'#110d1b59':'#110d1b33';
  p.fillRect(0,0,width,floor);
  p.drawImage(rock,0,0,360,28,0,floor,width,height-floor);
  p.fillStyle=bear?'#89b53d':'#bb746b';
  p.fillRect(0,floor,width,2);
  return {ctx,plate,rig,enemy,bear};
});
const params=new URLSearchParams(location.search);
let pose=location.hash.slice(1)||'loop',mirror=params.has('mirror'),zoom=params.has('zoom'),paused=false,clock=0,last=0;
const button=id=>document.getElementById(id);
function choose(value){
  pose=value;
  for(const b of document.querySelectorAll('[data-pose]'))b.setAttribute('aria-pressed',b.dataset.pose===pose);
}
for(const b of document.querySelectorAll('[data-pose]'))b.onclick=()=>choose(b.dataset.pose);
choose(pose);
button('flip').setAttribute('aria-pressed',mirror);
button('zoom').setAttribute('aria-pressed',zoom);
button('pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Resume':'Pause';};
button('flip').onclick=e=>e.target.setAttribute('aria-pressed',mirror=!mirror);
button('zoom').onclick=e=>e.target.setAttribute('aria-pressed',zoom=!zoom);
let rendered='';
function frame(ms){
  if(!paused)clock+=Math.min(.06,(ms-last)/1000);
  last=ms;
  const t=pose==='wind'||pose==='hit'?0:clock;
  const key=[pose,mirror,zoom,t].join('/');
  requestAnimationFrame(frame);
  if(key===rendered)return;
  rendered=key;
  hero.group.visible=!zoom;
  hero.group.scale.x=mirror?-1:1;
  hero.group.position.x=hero.group.scale.x*(-46/22);
  outfit.update(t,0,0,0,false,false,0,false,false);
  for(const {ctx,plate,rig,enemy,bear} of views){
    const facing=mirror?1:-1;
    const {windup,duration}=enemy.rules;
    // Align the contacts without stretching either attack.
    const elapsed=t%4.5-1.7+windup;
    const phase=elapsed<0 || elapsed>=duration ? null : elapsed;
    enemy.facing=facing;
    enemy.x=-28*facing/22;
    enemy.stride=t*12;
    enemy.attackElapsed=pose==='walk'?null:pose==='wind'?windup-.07:pose==='hit'?windup+.035:phase;
    rig.update(enemy,t,0);
    scene.add(rig.group);
    gl.render(scene,camera);
    scene.remove(rig.group);
    const scale=zoom?(bear?1.5:2.4):1;
    ctx.setTransform(scale,0,0,scale,Math.round(width/2-(width/2+(zoom?-28*facing:0))*scale),Math.round((floor+6)*(1-scale)));
    ctx.drawImage(plate,0,0);
    ctx.drawImage(gl.domElement,0,0);
  }
}
button('info').textContent='05 · The Long Seam  /  85 · Grizzly Clearing';
frame(0);
