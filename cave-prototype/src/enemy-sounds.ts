import type {EnemySound} from './enemy-ambience.ts';

export const enemySampleRate=24000;
const tau=Math.PI*2;

// Short, dry mono samples. The game positions and filters each one at playback.
export type EnemySample=EnemySound|'bearRoar';
export function enemySample(sound:EnemySample){
  const rate=enemySampleRate,wave=new Float32Array(rate*1.6);
  let seed=1273,end=0;
  const noise=()=>{
    seed=(1664525*seed+1013904223)>>>0;
    return seed/2147483648-1;
  };
  function layer(start:number,length:number,attack:number,draw:(time:number,u:number)=>number){
    const first=Math.round(start*rate),count=Math.round(length*rate);
    end=Math.max(end,first+count);
    for(let i=0;i<count;i++){
      const t=i/rate,u=i/count;
      wave[first+i]+=draw(t,u)*Math.min(1,t/attack,(length-t)/.018);
    }
  }
  // Resonance of an air cavity or a rustling surface.
  function resonator(hz:number,width:number){
    const r=Math.exp(-Math.PI*width/rate),a=2*r*Math.cos(tau*hz/rate);
    let prev=0,last=0;
    return (input:number)=>{
      const next=input+a*last-r*r*prev;
      const value=next-prev;
      prev=last;last=next;
      return value*(1-r);
    };
  }
  function air(at:number,len:number,hz:number,width:number,gain:number){
    const filter=resonator(hz,width);
    layer(at,len,.006,(_,u)=>gain*filter(noise())*Math.sin(Math.PI*u)**.7);
  }
  function ring(at:number,len:number,hz:number,gain:number,decay=5){
    layer(at,len,.001,(t,u)=>gain*Math.sin(tau*t*hz)*Math.exp(-u*decay));
  }
  function slide(at:number,len:number,from:number,to:number,gain:number){
    layer(at,len,.003,(t,u)=>gain*Math.sin(tau*t*(from+(to-from)*u/2))*Math.sin(Math.PI*u));
  }
  function voice(at:number,len:number,pitch:number,fall:number,f1:number,f2:number,rough:number){
    const throat=resonator(f1,90),mouth=resonator(f2,150),chest=resonator(pitch*1.6,130);
    let phase=0;
    layer(at,len,len*.12,(t,u)=>{
      const hz=pitch*(1-fall*u+.12*Math.sin(u*Math.PI)+.027*Math.sin(29*t)+rough*.08*noise());
      phase+=hz/rate;
      const cycle=phase%1;
      const pulse=cycle<.42 ? Math.sin(cycle*Math.PI/.42)**2 : 0;
      const signal=pulse*(1+rough*Math.sin(phase*Math.PI))+.09*noise();
      const vowel=chest(signal)*.65+throat(signal)*1.25+mouth(signal)*.54;
      return vowel*Math.sin(Math.PI*u)**.6*(1+rough*.25*Math.sin(t*126));
    });
  }
  function clink(at:number,hz:number,gain:number,len:number){
    ring(at,len,hz,gain);
    ring(at,len*.62,hz*1.47,gain*.62);
    ring(at,len*.38,hz*2.83,gain*.4);
    air(at,.024,3600,2400,gain*2);
  }
  switch(sound){
    case 'bearRoar': {
      // Breath breaking into a throaty bellow, then a low, ragged exhale.
      const rasp=resonator(940,720),growl=resonator(360,270);
      air(0,.14,560,380,.45);
      voice(.035,.72,130,.5,525,1100,.95);
      voice(.06,.77,84,.34,305,740,.88);
      let phase=0;
      layer(.04,.78,.08,(t,u)=>{
        phase+=tau*(76+47*Math.sin(Math.PI*u**.55)-26*u+3*Math.sin(53*t))/rate;
        const grit=noise(),pulse=1+.38*Math.sin(tau*t*(34-13*u));
        const chest=.16*Math.sin(phase)+.08*Math.sin(phase*2)+.12*Math.sin(phase*.5);
        return (chest+growl(grit)*.78+rasp(grit)*.36)*pulse*Math.sin(Math.PI*u)**.65;
      });
      break;
    }
    case 'grunt':
      voice(0,.44,109,.42,465,1010,.86);
      air(.16,.39,665,610,.24);
      break;
    case 'moan':
      voice(0,1.42,163,.25,400,825,.24);
      air(.23,1.3,910,610,.13);
      break;
    case 'growl':case 'rumble':
      voice(0,.78,sound==='growl' ? 85 : 65,.18,350,1320,.94);
      air(.04,.77,560,550,.36);
      break;
    case 'breath':case 'snort':
      air(0,.28,840,675,1);air(.16,.28,1260,640,.7);
      if(sound==='snort')voice(.03,.24,134,.37,540,1260,.8);
      break;
    case 'hiss':
      air(0,.61,3800,2400,.84);air(.11,.64,5700,1300,.51);air(0,.35,1720,540,.36);
      break;
    case 'scuttle':
      for(const at of [0,.038,.115,.162,.29,.341,.414,.48]){
        air(at,.041,2600+noise()*800,2200,1);
        ring(at,.048,630+noise()*170,.3);
      }
      air(.06,.48,4600,1500,.13);
      break;
    case 'steel':
      air(0,.14,2200,900,.34);
      clink(.09,1325,.53,.52);clink(.104,1950,.31,.64);clink(.166,2800,.13,.35);
      break;
    case 'mail':
      for(const at of [0,.39]){
        ring(at,.21,185,.46);ring(at,.21,328,.28);
        air(at,.13,680,550,.84);
        for(let i=0;i<6;i++)clink(at+.025*i,1950+noise()*1050,.13,.117);
      }
      break;
    case 'bones':case 'claws':case 'rattle':{
      const count=sound==='bones' ? 4 : sound==='claws' ? 2 : 9;
      for(let i=0;i<count;i++){
        const at=i*(count===9 ? .047 : .107)+.012*(1+noise());
        const hz=(count===4 ? 580 : 1250)+noise()*210;
        ring(at,.074,hz,.7);ring(at,.06,hz*2.32,.42);air(at,.03,2400,2200,1);
      }
      break;
    }
    case 'drag':case 'boots':case 'rustle':
      for(const at of [0,.36]){
        air(at,.26,720,610,.72);air(at+.07,.18,2800,1400,.42);
        if(sound==='boots')ring(at,.13,139,.65);
        if(sound==='drag')air(at,.44,1270,530,1);
      }
      break;
    case 'flutter':
      for(const at of [0,.123,.28,.414]){
        air(at,.087,530,420,1);air(at+.02,.076,1330,840,.42);
      }
      break;
    case 'squeak':case 'chatter':{
      const pitch=sound==='squeak' ? 2380 : 695;
      for(const at of [0,.17]){
        slide(at,.054,pitch,pitch*1.42,.5);
        slide(at+.044,.081,pitch*1.42,pitch*.88,.46);
        air(at,.13,pitch*1.43,510,.5);
      }
      break;
    }
    case 'swish':air(0,.63,410,340,1);air(.12,.28,990,780,.48);break;
    case 'bubbles':case 'squelch':
      for(let i=0;i<6;i++){
        const hz=(1+noise()*.42)*(sound==='bubbles' ? 480 : 186);
        slide(i*.073,.066,hz,hz*1.76,.42);
      }
      air(0,.49,545,430,1);
      break;
    case 'current':case 'buzz':
      layer(0,.57,.07,(t,u)=>{
        const phase=tau*t*(sound==='buzz' ? 211 : 120)+3*Math.sin(t*23);
        return (Math.sin(phase)+.57*Math.sin(phase*3)+.21*noise())*Math.sin(Math.PI*u);
      });
      if(sound==='current')for(const at of [.09,.11,.29,.37])air(at,.024,3200,2100,3);
      break;
    case 'chime':ring(0,.78,622,.62);ring(.12,.9,932,.48);ring(.16,.87,1251,.34);break;
    default:throw new Error('Missing enemy sound '+(sound satisfies never));
  }
  // Match loudness over a short window without boosting isolated transients.
  let energy=0,loudest=0,peak=0;
  const window=rate*.08;
  for(let i=0;i<end;i++){
    peak=Math.max(peak,Math.abs(wave[i]));
    energy+=wave[i]**2-(i>=window ? wave[i-window]**2 : 0);
    loudest=Math.max(loudest,energy);
  }
  const gain=Math.min(.85/peak,.19/Math.sqrt(loudest/window));
  for(let i=0;i<end;i++)wave[i]*=gain;
  return wave.slice(0,end);
}
