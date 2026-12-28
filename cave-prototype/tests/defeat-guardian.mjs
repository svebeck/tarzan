export function defeatLocksmith(g,step){
 const m=g.activeBoss,b=m.guardian,phases=new Set();
 const start=g.respawns;
 for(let i=0;i<7200 && m.hearts && !g.dead && g.respawns===start;i++){
   const p=g.player.translation(),dx=m.x-p.x;
   phases.add(b.phase);
   const key=b.shots[0];
   let axis=0;
   if(b.phase==='mark' || b.phase==='drop'){
     if(Math.abs(key.x-p.x)<1.8)axis=key.x<m.x-4?1:-1;
   }else if(b.open){
     if(Math.abs(dx)>1.3)axis=Math.sign(dx);
     else if(m.ready)g.strikeMonster({x:Math.sign(dx)||1,y:0},'pickaxe',true);
   }else if(b.phase==='draw')axis=p.x>m.x-5?-1:0;
   else if(b.phase==='cast' && g.grounded && Math.abs(key.x-p.x)<2.9)g.jump();
   step(1,axis,{vertical:b.phase==='turn'||b.phase==='recall'?-1:0});
 }
 return phases;
}

export function defeatGuardian(g,kind,step){
 const m=g.monsters.find(a=>a.guardian?.kind===kind),b=m.guardian;
 const seen=new Set(),start=g.respawns;
 let dir=1;
 for(let f=0;f<7200 && m.hearts && g.respawns===start;f++){
   const p=g.player.translation(),dx=m.damageCenter.x-p.x,d=Math.abs(dx);
   seen.add(b.phase);
   let axis=0,duck=false;
   if(!g.activeBoss)axis=1;
   else if(b.open){
     axis=d>1.4?Math.sign(dx):0;
     if(f%17===2)g.strikeMonster({x:Math.sign(dx)||1,y:0},'pickaxe',true);
   }else if(b.phase==='lift'||b.phase==='paw'){
     dir=p.x>375?-1:1;
     if(b.phase==='paw'&&b.progress>.76 && g.grounded)g.jump();
   }else if(b.phase==='plunge'){
     if(dir>0 ? p.x<380 : p.x>369)axis=dir;
   }else if(b.phase==='pulse'){
     if(g.grounded && b.shots.some(s=>Math.abs(p.x-s.x)<2.6 && (p.x-s.x)*s.vx>0))g.jump();
   }else if(b.phase==='rush'){
     axis=0;
   }else if(b.phase==='coil'||b.phase==='snap')duck=true;
   else if(kind==='orchid'){
     if(b.phase==='bloom' && !b.shots.length && b.progress<.15)dir=p.x>447?-1:1;
     if(p.x<438.4)dir=1;
     if(p.x>454)dir=-1;
     axis=p.x<439 ? 1 : b.phase==='bloom' && !b.shots.length && b.progress<.88 ? 0 : dir*.48;
   }
   step(axis,{vertical:duck?-1:0});
 }
 return seen;
}
