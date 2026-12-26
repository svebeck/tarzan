import * as T from 'three';
import {spritePart,recolor} from './pixel-sheet.ts';
import {caches,stalls} from './forgotten-depths.ts';
import {stallStanding} from './mora.ts';
import type {Game} from './game.ts';
import type {Track} from './deep-transit.ts';
import {supplies} from './secret-rooms.ts';
import {arrowBundle,bombPixels} from './ranged-art.ts';

export const enhancements={
 wallJump:[
   '............kkk','....kkk.....kyk','...kLalk....kgk',
   '..kLaaTk..w.kyk','..kLkkTk.wy.kgk','...kgygkk...kyk',
   'k..kTTaalhk.kgk','kLkkhhLLLlk.kyk','.kLkkggyyyk.kgk',
   '..kLkkkkkk..kyk','k..kLk......kgk','.kk.k.......kkk'
 ],
 spade:['.........kyykk','........kywwgk','........kgyyk.','.......kckkk..','......kyk.....','..kk.kck......','.kLlkck.......','kLllcgk.......','kLlaTgk.......','kllTTk........','kaaok.........','kkk...........'],
 hammer:['...kkkk.......','..kshhhkk.....','..kkgyyhhkk...','....kcgkygwk..','.....kkBkyywk.','.....kykkmkMk.','....kyk..kMk..','...kgk...kMk..','..kck.....kk..','.kyk..........','kgk...........','kk............'],
 cable:['......kk...kk.','.....kwhkkkMk.','....khmwyhhk..','....kMkwygk...','....kkkkykk...','......kgkkhk..','.....klk.khMk.','....klk...kk..','...kgk........','..kLk.........','.kgk..........','kk............'],
 twin:['..kkk....kkk..','.kywyk..kywyk.','khaalkkkkllaak','kTllakyykallaT','kTllakkkkallaT','ktyygUQQUgyygt','kTallkukkllaak','kTlaak..kaaaTk','.kmmk....kmmk.','.kygk....kgyk.','..ko......ok..'],
 cooler:['....kk........','...kygkk......','..kgllalkk....','.kylLWLLalikk.','kglLWlaatihhhk','kglaattihhhMk.','kTatqyhhhMkk..','kktkgwhMkk....','..kygMkk......','...kkk........'],
 mask:['.kkk.......kyk','kgggkkkkkk.klk','kgyyygyyyykklk','kylWlgllWlkklk','kyaaTgTaaakklk','.kyykokyykkklk','..kkkMkkkk.klk','....kghk..kalk','....kMMkkkalk.','.....kTllllk..','......kkkkk...']
};
export const backpack=[
 '......kkkk......',
 '.....kyccgk.....',
 '....kkk..kkk....',
 '..kkyyyyyyggkk..',
 '.kywwwggggcccbk.',
 '.kgggBccccBbbbk.',
 '.kcBBbywwybBBbk.',
 'kkbbbbgyygbbbbkk',
 'kckkkkkyykkkkkck',
 'kgkBcckkkkccBkgk',
 'kBkbyyyyyyggbkBk',
 'kbkbgccBBccgbkbk',
 '.kkbgbBBBBbgbkk.',
 '..kbbccccccbbk..',
 '...kkkkkkkkkk...'
];
export const mora=[
 '..............kkkkkk.....',
 '............kkQQUuuvk....',
 '...........kUuuvkkvk.....',
 '..........kQUuvk..kgk....',
 '.........kQUuuvk..kyk....',
 '........kQUuuuvk...k.....',
 '.......kQUuuuvvvk........',
 '.......kgygyygcck........',
 '....kkkUuvkykvvvvkkk.....',
 '..kkQQUUuuvvvvvvvvuuuk...',
 '.kUuvvkkkddddkkkkvvvuk...',
 '..kkkkhMkkppssskMkkkk....',
 '.....khMskLskLsphMk......',
 '.....khMspnnsspphhk......',
 '.....kMhsbssspnnkMk......',
 '....kMhMkkbspkkhMMk......',
 '....khMkuuccccukhMhk.....',
 '....kMkuUvkykvvukMhk.....',
 '...kMkuUuvkLkvvuukMk.....',
 '...kkUuuvkvykvvuUuk......',
 '...kQQuvkUvvvUkvuUk......',
 '..kUuvkkUUuvvuukppk......',
 '..kpppkugyygyygkvvk......',
 '...kkkUUukgykvvvkk.......',
 '.....kUuuvkvvvvuk........',
 '....kQUuuvkvvvvuvk.......',
 '....kUUuuvgkvvvuvk.......',
 '...kUuUuuvvkvvvvuvk......',
 '..kUuvUuuvvgkvvvvuvk.....',
 '..kkvvUuvvvvkvvuvvkk.....',
 '...kkkvvvvvvuvvkkk.......',
 '....kbbkkkdkbbbk.........',
 '...kkkkk...kkkkkk........'
];
const cat=['.k...k...','kNkNkNk..','kLNNNLk..','kkNvNkk.k','..kkk..kk','..kNNk.k.','.kNNNkkk.','kkkkkkk..'];
const kettle=['....L..l.......','..a....LL..a...','..kkkkkkkkkkk..','.kALLLLlLlllak.','kkkhMMMMMMMkkkk','kNkMmmmmmNNNkNk','.kkhmNmNNNNNkk.','..kMmNNNNNNNk..','...kNNNNNNNk...','...ckkkkkkkc...','..kgcYrOYcggk..','..kbbBbbBBbbk..'];
const shelf=['..g.....g.....Fjj..Fj..','..h....kwk....jF..Fj...','.kQk...kLk..k..jf.jFj..','.kUk..kGlak.y..jFjj....','kkkkkkkkkkkkykkkkkkkkkk','yccBccBBBcBBycBccBBcBBc','kvbbvkkvbvbbvbkkvbbvbvk'];
export const chest=['..kkkkkkkkkkk..','.kygcBBBBBcgyk.','kggcBccccBcgggk','kygBbbbbbbbBgyk','kgggggwwwgggggk','kkkkkkygykkkkkk','kycbbbkkkbbbcgk','kggBcccccccBggk','kgbBBbbbbbBBbgk','kkkkkkkkkkkkkkk'];
const rail=['.kmk.','kMkmk','kMkmk','.khk.','.kmk.','kmkMk','kmkMk','.khk.'];
const wheel=['...kkkkk...','..kgyyyck..','.kyckkkcgk.','kyckkkkcbck','kgkkchckkbk','kykkywgkkck','kgkkcgckkbk','kgckkkkcbck','.kgbkkkbbk.','..kccbbbk..','...kkkkk...'];
const deck=['kkkkkkkkkkkkkkkk','yyywwwyyyyyywwyy','gccBBBBBccBBBccg','kckkkmmmmmkkkcck','kkygkmMhmmkgygkk','.kgckmmmmmkcgk..','..kkkNNNNNkkk...','.....kkkkk......'];
const decks={
 crumble:['llLWWllllllLLWll','lallaTllWlTllaLl','TlllTaalTllallla','.aTlTalaTlalTal.','..tTaTTalTaTTt..','...t.TaT..tT....','......T....t....'],
 chain:deck,press:deck,water:recolor(deck,{y:'l',g:'a',c:'T',B:'t'}),
 ice:recolor(deck,{y:'W',g:'l',B:'a',c:'h',m:'T',N:'t'}),
 wood:recolor(deck,{y:'p',m:'B',M:'c',h:'y',N:'b'})
};
function piece(parent:T.Group,rows:string[],x:number,y:number,z:number,scale=1){
  const w=Math.max(...rows.map(s=>s.length)),h=rows.length;
  const mesh=spritePart([rows,w,h,w/2,h]);
  mesh.position.set(x,y,z);mesh.scale.setScalar(scale);parent.add(mesh);
  return mesh;
}
function rig(track:Track){
  const group=new T.Group(),car=new T.Group(),top=track.stops.at(-1)!;
  group.add(car);
  const tiles=Math.ceil(track.width*22/16);
  for(let i=0;i<tiles;i++){
    const block=piece(car,decks[track.kind],((i+.5)/tiles-.5)*track.width,-.36,1.05);
    block.scale.x=track.width*22/(tiles*16);
  }
  const wheels=[];
  if(track.kind!=='ice' && track.kind!=='crumble'){
    for(const side of [-1,1]){
      const x=track.x+side*(track.width/2-.23);
      const chain=piece(group,rail,x,track.stops[0],-.16);
      const length=top-track.stops[0]+2;
      {
        const map=chain.material.map!.clone();
        map.wrapT=T.RepeatWrapping;map.repeat.y=Math.round(length*22/8);map.needsUpdate=true;
        chain.material.map=map;
      }
      chain.scale.y=length*22/8;
      const wheelPart=spritePart([wheel,15,15,7.5,7.5]);
      wheelPart.position.set(x,top+2,-.12);group.add(wheelPart);wheels.push(wheelPart);
    }
  }
  return {group,car,wheels};
}

export function depthArt(parent:T.Group){
  const machines:ReturnType<typeof rig>[]=[];
  const vendors=stalls.map(({x,y},i)=>{
    const g=new T.Group();g.position.set(x,y,0);parent.add(g);
    piece(g,mora,0,0,.32,1.3);
    const pot=piece(g,kettle,.91,0,.5,1.4);
    piece(g,shelf,-.92,.75,-.12,1.28);
    if(!i)piece(g,cat,-1,0,.45,1.45);
    piece(g,['..yg..','..kk..','.kQQk.','kuUUuk','.kkkk.'],-.9,1.03,-.08);
    const steam=piece(g,['L...a','..a..','...L.'],.86,.8,.46,1.6);
    return {g,pot,steam};
  });
  const gold=caches.map(([,x,y])=>piece(parent,chest,x,y,.5,1.32));
  const bundles=supplies.map(({kind,x,y})=>piece(parent,kind==='bow' ? arrowBundle : bombPixels,x,y,.65));
  const pack=piece(parent,backpack,0,0,.62);
  const glint=piece(parent,['..y..','..w..','ywwwy','..w..','..y..'],0,0,.64);
  let last:Game|undefined;
  return (g:Game,x:number,y:number,time:number)=>{
    if(g!==last){
      for(const m of machines){
        parent.remove(m.group);
        m.group.traverse(o=>{if(o instanceof T.Mesh){
          if(o.material.map?.wrapT===T.RepeatWrapping)o.material.map.dispose();
          o.geometry.dispose();o.material.dispose();
        }});
      }
      machines.length=0;last=g;
      for(const c of g.cars){const m=rig(c.track);machines.push(m);parent.add(m.group);}
    }
    for(const [i,c] of g.cars.entries()){
      const {group,car,wheels}=machines[i];
      group.visible=Math.abs(x-c.x)<35 && y>c.track.stops[0]-22 && y<c.track.stops.at(-1)!+22;
      if(!group.visible)continue;
      car.position.set(c.x+(c.shaking ? .055*Math.sin(time*80) : 0),c.y,0);
      for(const wheel of wheels)wheel.rotation.z=c.y*2;
    }
    vendors.forEach(({g:stall,pot,steam},i)=>{
      stall.visible=Math.abs(x-stall.position.x)<32 && Math.abs(y-stall.position.y)<22 && stallStanding(g,stalls[i]);
      if(!stall.visible)return;
      steam.position.y=.78+(time*.5% .6);
      steam.position.x=.93+.1*Math.sin(time*5);
      pot.material.color.setScalar(.9+.1*Math.sin(time*6));
    });
    const {lost,taken}=g.expedition!.purse;
    bundles.forEach((mesh,i)=>{
      const s=supplies[i];
      mesh.visible=g.owned.has(s.kind) && !taken.has(s.id) && Math.abs(s.x-x)<32 && Math.abs(s.y-y)<22;
    });
    gold.forEach((m,i)=>m.visible=!taken.has(caches[i][0]) && Math.abs(m.position.x-x)<32 && Math.abs(m.position.y-y)<22);
    pack.visible=!!lost;
    glint.visible=!!lost && time%1.2<.45;
    if(lost){
      pack.position.set(lost.x,lost.y,.62);
      glint.position.set(lost.x+.22,lost.y+.54+Math.floor(time%1.2*10)/22,.64);
    }
  };
}
