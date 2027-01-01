import * as T from 'three';
import type {LightField} from './light-field.ts';
import {depth} from './world-depth.ts';
import {glow,LIQUID_FRONT} from './art.ts';
import {underworldArt} from './underworld-art.ts';
import {deepPanorama} from './deep-panorama.ts';
import {citadelArt} from './citadel-art.ts';
import {keep,regions,worldWidth,citadel} from './open-world.ts';
import {trailProp,type Brazier} from './trail-art.ts';
import {ART_PIXELS,snapPixel} from './render-scale.ts';
import {pixelMap} from './pixel-sheet.ts';
import {sunTombArt,takeoffMarkers} from './desert-art.ts';
import {launch} from './sun-tomb.ts';
import {galleon} from './world-boss-art.ts';
import {spans} from './forest-canopy.ts';
import {panel,cableArt,trailMarkers,canopyTrees,mangroveTrees,timberWalk} from './woodland-art.ts';
import type {AuthoredLevel} from './game.ts';
import type {Environment} from './environments.ts';

type Sky=Environment|'cave'|'snow';

// One static layer behind the rock. The bases extend into permanent
// bedrock so the bevels hide the roots without covering the miner.
function tidePools(root:T.Group){
  const {rect}=panel(root,30,79,LIQUID_FRONT+.012,36,13,ART_PIXELS);
  for(const [x,y,size] of [
    [13.5,85,15],[16.4,83,22],[19.1,81,18],[21.5,80,31],[22.1,80,19],
    [24.4,80,13],[27.4,81,21],[31.2,80,28],[35.8,83,26],[39.3,85,14],
    [21.7,85,13],[24.4,85,9],[31.7,85,19],[32.2,85,13],[43.9,86,17]
  ]){
    const u=Math.round((x-12)*ART_PIXELS),v=(y-79)*ART_PIXELS-4;
    for(let blade=-2;blade<=2;blade++){
      const height=Math.round(size*(1-.23*Math.abs(blade)) + 3*Math.sin(u+blade));
      for(let i=0;i<height;i++){
        const t=i/height;
        const drift=Math.round(blade*(1+3*t)+1.6*Math.sin(u+blade+i*.32));
        const w=i>=height-2 ? 1 : 3;
        rect(u+drift,v+i,w,1,t<.4?'#0c303e':'#116059');
        if(w===3)rect(u+drift,v+i,1,1,t<.5?'#14565b':'#42a786');
      }
    }
  }
  const fan=[
    '  p        p  ','  c   p    c  ','p c   c   pc p',' cc p c   c c ',
    '  cc cc p ccc ','   cc c c c   ',' p  c c cc  p ',' cc ccc c  cc ',
    '  cccc  ccc   ','    bcccc     ','      bb      ','    bbbb      '
  ];
  for(const [x,y] of [[15.8,83],[20.7,80],[23.9,80],[28.1,81],[30.5,80],[32.4,85],[35.55,83]]){
    const u=Math.round((x-12)*ART_PIXELS),v=(y-79)*ART_PIXELS;
    fan.forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        const c=row[i];
        if(c!==' ')rect(u+i-7,v+9-j,1,1,c==='p'?'#ffbf95':c==='c'?'#df6780':'#812f63');
      }
    });
  }
}

// One parallax panorama spans the viewport. The buried layer follows the
// original ground, even after the player mines a shaft straight through it.
export function worldScenery(light:T.Texture,fetchSky:(name:Sky)=>T.Texture,brazier:Brazier) {
  const scene=new T.Group(),root=new T.Group();
  scene.add(root);
  root.position.y=depth;
  const castleView=citadelArt(root);
  const underground=underworldArt(root,light);
  const rock=fetchSky('cave');
  const grotto=pixelMap(new T.TextureLoader().load(new URL('./assets/emberdeep/sea-cave.webp',import.meta.url).href));
  const heights=new T.DataTexture(new Uint8Array(worldWidth),worldWidth,1,T.RedFormat);
  // Interpolate the depth mask across slopes, never the pixel art itself.
  heights.minFilter=heights.magFilter=T.LinearFilter;
  const uniforms={
    west:{value:rock},east:{value:rock},cave:{value:rock},castle:{value:rock},grotto:{value:rock},
    depths:{value:deepPanorama()},heights:{value:heights},view:{value:new T.Vector4()},border:{value:0},
    castleBounds:{value:new T.Vector4(keep.left,-depth+8,keep.right,keep.top)}
  };
  const backdrop=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D west,east,cave,castle,heights,depths,grotto;
      uniform vec4 view,castleBounds;
      uniform float border;
      varying vec2 coord;

      // The vaults occupy the left of the painting. Mirror at the pillars
      // so the arcade spans the keep without repeating the royal throne.
      vec3 arcade(vec2 p){
        float u=abs(mod((p.x-301.)/16.,2.)-1.);
        float v=.21+(p.y-65.)/46.;
        return texture2D(castle,vec2(mix(.055,.325,u),v)).rgb;
      }

      void main(){
        vec2 p=view.xy+(coord-.5)*view.zw;
        float soil=texture2D(heights,vec2(p.x/${worldWidth}.,.5)).r*255.;
        float depth=soil-p.y;
        // Let the new landscape rise from the ground on a broken diagonal.
        // Reserve the broad dissolve for the sky, so distant landmarks
        // don't show through one another across the entire screen.
        float rise=clamp(p.y-texture2D(heights,vec2(border/${worldWidth}.,.5)).r*255.,-6.,14.);
        float ridge=.32*rise+.62*sin(p.y*1.12+border)+.24*sin(p.y*3.1);
        float span=mix(3.5,8.,smoothstep(3.,14.,rise));
        float blend=smoothstep(-span,span,p.x-border-ridge+1.);
        vec3 color=mix(texture2D(west,coord).rgb,texture2D(east,coord).rgb,blend);
        // The Silent Bell sits in a bank of cold mist beyond the pier.
        if(p.x<53.){
          float dusk=1.-smoothstep(27.,53.,p.x);
          float mist=1.-smoothstep(91.,106.,p.y);
          vec3 night=color*vec3(.09,.12,.19)+vec3(.006,.009,.038);
          color=mix(color,night+mist*vec3(.006,.024,.026),dusk);
        }
        if(depth>0.) {
          vec2 gate=min(p-castleBounds.xy,castleBounds.zw-p);
          float hall=smoothstep(-3.,3.,min(gate.x,gate.y));
          // Use the luminance of the distant rock to keep the silhouettes
          // visible through the cool reflected light under water and ice.
          vec3 rock=texture2D(cave,coord).rgb;
          float light=dot(rock,vec3(.39,.46,.15));
          vec3 teal=vec3(.008,.025,.048)+vec3(.18,1.08,1.34)*light;
          vec3 green=vec3(.006,.021,.024)+vec3(.31,1.16,.65)*light;
          vec3 ice=vec3(.014,.019,.066)+vec3(.37,1.06,2.1)*light;
          vec3 earth=rock*vec3(.82,.88,.69)+vec3(.29,.26,.06)*light;
          vec3 tint=mix(teal,earth,smoothstep(93.,123.,p.x));
          tint=mix(tint,green,smoothstep(373.,403.,p.x));
          tint=mix(tint,ice,smoothstep(482.,515.,p.x));
          float hotFloor=mix(22.,7.,smoothstep(432.,457.,p.x))+
            14.*smoothstep(520.,545.,p.x);
          float fiery=smoothstep(145.,168.,p.x)*(1.-smoothstep(315.,357.,p.x));
          vec3 deep=mix(tint,rock,fiery*(1.-smoothstep(-52.,16.,p.y)));
          deep=mix(deep,rock,(1.-smoothstep(hotFloor-7.,hotFloor+9.,p.y))*smoothstep(-16.,4.,p.y));
          // Blend at world coordinates. A player reversing at a boundary
          // sees the same transition, even when crossing it on a lift.
          float under=1.-smoothstep(3.,25.,p.y);
          float bank=p.x+2.2*sin(p.y*.24)+.7*sin(p.y*.68);
          float westVault=1.-smoothstep(155.,185.,bank);
          float eastVault=smoothstep(373.,410.,bank);
          if(under*(westVault+eastVault)>0.){
            vec2 uv=vec2(coord.x,clamp(coord.y,.002,.998)/3.);
            vec3 ruins=texture2D(depths,uv+vec2(0.,1./3.)).rgb;
            vec3 distant=ruins;
            if(bank<185.){
              float root=smoothstep(91.,115.,bank)*smoothstep(-76.,-45.,p.y);
              distant=mix(ruins,texture2D(depths,uv).rgb,root);
              under*=1.-smoothstep(110.,128.,bank)*(1.-smoothstep(-76.,-51.,p.y));
            }else{
              vec3 moss=ruins*vec3(.69,1.27,.73);
              distant=mix(moss,texture2D(depths,uv+vec2(0.,2./3.)).rgb,smoothstep(481.,515.,bank));
            }
            deep=mix(deep,distant,under*(westVault+eastVault));
          }
          if(hall>0.) {
            // End the parallax gallery in the rock below the gatehouse.
            vec3 dungeon=texture2D(castle,vec2(.02+.49*coord.x,coord.y)).rgb*.64;
            if(p.y>56.) dungeon=mix(dungeon,arcade(p)*.54,smoothstep(56.,65.,p.y));
            deep=mix(deep,dungeon,hall*(1.-fiery*(1.-smoothstep(-66.,-53.,p.y))));
          }
          color=mix(color,deep,smoothstep(0.,4.,depth));
        }
        // Anchor the arches to the rock. Leave daylight at the two
        // openings and fade through the solid walls around the vault.
        if(p.x>11. && p.x<48. && p.y>79. && p.y<94.){
          float rim=smoothstep(11.,13.,p.x)*(1.-smoothstep(47.,48.,p.x));
          float roof=91.+2.*smoothstep(35.,42.,p.x);
          float mask=rim*smoothstep(79.,80.,p.y)*(1.-smoothstep(roof-1.,roof+1.,p.y));
          vec2 uv=(p-vec2(10.,79.))/vec2(39.,15.6);
          color=mix(color,texture2D(grotto,uv).rgb,mask);
        }
        // Overlap the two castle footprints across the entire stairwell.
        // Both sample the same world coordinates in the shared gallery.
        float side=min(p.x-${citadel.left}.,${citadel.right}.-p.x);
        float tower=smoothstep(0.,3.,side)*smoothstep(castleBounds.w-8.,castleBounds.w-3.,p.y)
                    *(1.-smoothstep(114.,116.,p.y));
        if(tower>0.){
          vec3 hall=arcade(p)*.54;
          if(p.y>101.) {
            vec2 chamber=vec2((p.x-301.5)/32.+.674,(p.y-106.)/18.+.22);
            chamber.x=1.-abs(1.-chamber.x);
            vec3 throne=texture2D(castle,chamber).rgb*mix(.54,1.,smoothstep(102.,109.,p.y));
            hall=mix(hall,throne,smoothstep(101.,104.,p.y));
          }
          color=mix(color,hall,tower);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  root.add(backdrop);
  const borders=regions.slice(1);
  const props=new T.Group();
  const torches=[[322,82],[344,77],[358,74],[369,79],[380,79]];
  const braziers:T.Group[]=[];
  const flames:ReturnType<Brazier>[]=[];
  const anchors:{mesh:T.Mesh;cell:number}[]=[];
  const boards:{group:T.Object3D;cell:number}[]=[];
  let updateOak:ReturnType<typeof canopyTrees>;
  root.add(props);
  const shape=new T.PlaneGeometry(128/22,144/22).translate(0,72/22,0);
  type Prop=Parameters<typeof trailProp>[0];
  const materials=new Map<Prop,T.MeshBasicMaterial>();
  function prop(kind:Prop,x:number,scale=1,y=active!.surface![x]-depth) {
    if(!materials.has(kind)) materials.set(kind,trailProp(kind,'forest'));
    const mesh=new T.Mesh(shape,materials.get(kind));
    mesh.scale.set(scale,Math.abs(scale),1);
    mesh.position.set(x+.5,y-.18,-.56);
    if(kind==='lantern')mesh.add(glow(light,0xff8427,2.9,2.9,21/22,36/22,.08,.56));
    props.add(mesh);
    anchors.push({mesh,cell:x+(y-1)*worldWidth});
  }
  function terrainChanged(solid:Uint8Array) {
    for(const cable of cables)cable.terrainChanged(solid,worldWidth);
    underground.terrainChanged(solid,worldWidth);
    solid=solid.subarray(depth*worldWidth);
    updateOak?.(solid);
    for(const {mesh,x,y} of castleView.fixtures) mesh.visible=!!solid[x+(y-1)*worldWidth];
    for(const {group,cell} of boards)group.visible=!!solid[cell];
    for(const {mesh,cell} of anchors) mesh.visible=!!solid[cell];
  }
  let fixtures=new T.Group();
  let active:AuthoredLevel|undefined;
  let cables:ReturnType<typeof cableArt>[]=[];
  function setLevel(level:AuthoredLevel) {
    if(level===active) return;
    const profile=level.surface!.map(y=>y-depth);
    if(!active){
      sunTombArt(root);
      for(const [x,y] of torches){
        const group=new T.Group();
        const flame=brazier(light,0,x);
        group.position.set(x+.5,y-.18,-.56);
        group.scale.setScalar(.82);
        group.add(flame.fire,flame.light);
        braziers.push(group);
        root.add(group);
        boards.push({group,cell:x+(y-1)*worldWidth});
        flames.push(flame);
      }
      const lip=new T.Group();
      takeoffMarkers(lip,[launch]);
      root.add(lip);
      boards.push({group:lip,cell:Math.floor(launch.takeoff)+(launch.top-1)*worldWidth});
      galleon(root,true);
      tidePools(root);
      // Mooring piles behind the water leave room to swim under the pier.
      const {rect:pile}=panel(root,53.5,86,.48,3,7,12);
      for(const x of [3,26]){
        pile(x,0,7,84,'#241122');pile(x+1,0,4,84,'#7f3126');
        pile(x+1,0,1,84,'#d67535');
        for(const y of [15,18,63,66])pile(x-1,y,9,2,'#be793d');
      }
      // A hanging lamp puts the overhead hook target in the deck view.
      const {rect:lamp,mesh}=panel(root,17,100.25,.25,1,4,16);
      boards.push({group:mesh,cell:17+104*worldWidth});
      for(let y=17;y<64;y+=5){
        lamp(6,y,4,6,'#26112a');lamp(7,y+1,1,3,'#ec9041');
      }
      lamp(2,1,12,16,'#251225');lamp(1,13,14,3,'#271228');
      lamp(3,3,10,10,'#f87819');lamp(5,4,6,9,'#ffec6e');lamp(6,5,4,7,'#fffadb');
      for(const y of [2,14])lamp(3,y,10,1,'#ecad4e');
      const {rect:rail}=panel(root,29,94.7,-.15,2,1,16);
      rail(0,0,23,5,'#11101d');rail(0,2,23,2,'#a8b5bd');
      for(const [left,right,y] of [[62,71,96],[52,55,94],[40,42,95]]){
        timberWalk(root,{left,right,y,bridge:false},boards,worldWidth);
      }
      updateOak=canopyTrees(root,profile,boards);
      mangroveTrees(root,profile);
      for(const [left,right,y] of [[476,480,106],[466,470,107],[468,480,114],[473,478,123]]){
        timberWalk(root,{left,right,y,bridge:false},boards,worldWidth);
      }
      timberWalk(root,{left:178,right:182,y:118,bridge:false},boards,worldWidth);
      for(const span of spans)timberWalk(root,{...span,bridge:true},boards,worldWidth);
    }
    active=level;
    heights.image.data.set(profile);
    heights.needsUpdate=true;
    props.clear();
    anchors.length=0;
    for(const x of [38,44,76,88,98]) prop('palm',x,x%3 ? 1 : -.85);
    for(const x of [6,28]) prop('post',x,1,95);
    prop('lantern',62,.72,96);
    for(const x of [122,148,174,225]) prop('lantern',x);
    for(const x of [109,132,137,154,166,200,215,377,388,422,430,480,491]) prop('fern',x,x%2 ? -.9 : .65);
    for(const [x,y] of [[166,110],[148,126],[178,118],[204,118],[216,121]])prop('lantern',x,.77,y);
    for(const x of [250,365]) prop('cactus',x,.8);
    prop('obelisk',263);
    for(const x of [349,356])prop('obelisk',x,1.1);
    for(const [x,y] of torches)prop('torch',x,.82,y);
    for(const x of [297,305,314]) prop('lantern',x,1,96);
    for(const x of [291,297,303]) prop('lantern',x,.8,66+x-283);
    for(const x of [325,333]) prop('post',x,1,96);
    for(const x of [393,418,434,485])prop('reeds',x);
    for(const x of [400,404,463,477])prop('fern',x,x%2 ? -.6 : .68);
    for(const x of [437,456])prop('obelisk',x,.9,95);
    prop('lantern',478,.7,106);
    prop('lantern',468,.75,107);
    prop('lantern',477,.76,123);
    for(const [x,y] of [[549,131],[558,131],[604,130],[616,143]])prop('lantern',x,.72,y);
    for(const x of [259,286,322,368,381]) prop('lantern',x,1,66);
    for(const x of [270,302,335,375]) prop('lantern',x,1,39);
    for(const [x,y] of [[292,83],[298,66],[300,58],[292,51],[303,47],[318,39]])prop('lantern',x,.68,y);
    for(const x of [257,290,313,365]) prop('lantern',x,1,13);
    scene.remove(fixtures);
    fixtures.traverse(obj=>{
      if(obj instanceof T.Mesh) {
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    fixtures=new T.Group();
    scene.add(fixtures);
    trailMarkers(fixtures,light,level,[],[]);
    cables=(level.ziplines ?? []).map(line=>cableArt(fixtures,light,line));
    terrainChanged(level.layout.solid);
    fetchSky('castle');
  }
  function update(cx:number,cy:number,halfWidth:number,halfHeight:number,bridgeAngle:number,time:number,cityDrop:number) {
    if(cy-halfHeight<depth)underground.animateWater(time,cityDrop);
    cy-=depth;
    if(cx>300 && cx<405 && cy<104)for(const flame of flames)flame.update(time);
    castleView.update(cx,cy,bridgeAngle);
    const right=borders.reduce((a,b)=>Math.abs(cx-a.start)<Math.abs(cx-b.start) ? a : b);
    const left=regions[regions.indexOf(right)-1];
    // A portal can outrun the asynchronous image load. Keep a painted
    // background on both sides until the next panorama is available.
    const west=fetchSky(left.sky),east=fetchSky(right.sky),castle=fetchSky('castle');
    const ready=west.image ? west : east.image ? east : uniforms.west.value;
    uniforms.west.value=ready;
    uniforms.east.value=east.image ? east : ready;
    uniforms.castle.value=castle.image ? castle : rock;
    uniforms.grotto.value=grotto.image ? grotto : rock;
    // Start the foothills before the ascent, clear of the temple facade.
    uniforms.border.value=right.start-(right.sky==='snow' ? 3 : 0);
    const h=2*Math.max(halfHeight+1.35,(halfWidth+3)*9/16);
    const w=h*16/9;
    const x=cx-snapPixel((w/2-halfWidth-.1)*Math.sin(cx*.042));
    const y=cy+snapPixel(halfHeight+.8-h/2+.5*Math.sin(cy*.14));
    backdrop.position.set(x,y-12/7,-12);
    backdrop.scale.set(w,h,1);
    uniforms.view.value.set(x,y,w,h);
    active?.ziplines?.forEach((line,i)=>cables[i].update(false,line));
  }
  function lights(field:LightField){
    underground.lights(field);
    for(const group of braziers){
      if(group.visible)field.fire(group.position.x,group.position.y+depth+.86,5);
    }
  }
  return {root:scene,setLevel,update,terrainChanged,lights};
}
