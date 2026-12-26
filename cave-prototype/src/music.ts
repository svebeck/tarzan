import {battleMusic,barSeconds,scoreBar,scores,type Instrument,type Score} from './score.ts';

function percussion(voice:Instrument){
  return voice==='kick' || voice==='rim' || voice==='sand' || voice==='snare';
}

// Generate one small sample per instrument. Sustained voices have an integral
// number of cycles in two seconds, including their detuning and vibrato.
function sample(ctx:BaseAudioContext,voice:Instrument){
  const rate=24000;
  const drum=percussion(voice);
  const buffer=ctx.createBuffer(1,drum ? rate/2 : rate*2,rate),data=buffer.getChannelData(0);
  const sin=Math.sin,tau=2*Math.PI;
  let seed=8942,last=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate,x=tau*256*t;
    seed=(1664525*seed+1013904223)>>>0;
    const noise=seed/2147483648-1;
    const v=x+.044*sin(tau*5*t);
    switch(voice){
      case 'pipe':data[i]=.56*sin(v+.09*sin(2*v))+.14*sin(2*v)+.055*sin(4*v)+.03*sin(5*v);break;
      case 'reed':data[i]=.5*Math.tanh(1.7*sin(v)+.35*sin(2*v)+.2*sin(5*v))+.07*sin(3*v);break;
      case 'organ':data[i]=.4*sin(x)+.23*sin(2*x)+.15*sin(3*x)+.09*sin(4*x)+.06*sin(6*x)+.04*sin(8*x);break;
      case 'fiddle':{
        const bow=x+.17*sin(5.5*tau*t);
        data[i]=.37*sin(bow)+.21*sin(2*bow)+.15*sin(3*bow)+.11*sin(4*bow)
          +.08*sin(5*bow)+.05*sin(7*bow)+.035*sin(9*bow)+.02*sin(11*bow);
        break;
      }
      case 'accordion':{
        // Two slightly detuned reeds give each held note a slow beating sound.
        const reed=x+tau*2*t;
        data[i]=.29*sin(x)+.24*sin(reed)+.12*sin(2*reed)+.09*sin(2*x)
          +.12*sin(3*x)+.09*sin(3*reed)+.04*sin(5*x)+.03*sin(6*reed);
        break;
      }
      case 'strings':{
        const a=v-tau*t,b=v+tau*1.5*t;
        data[i]=.26*sin(a)+.21*sin(b)+.16*sin(x)+.15*sin(2*a)+.1*sin(3*b)+.08*sin(4*x)
          +.045*sin(5*a)+.04*sin(6*b)+.025*sin(8*a);
        break;
      }
      case 'bass':data[i]=.68*sin(x)+.17*sin(2*x)+.08*sin(3*x);break;
      case 'bell':data[i]=.54*sin(x)*Math.exp(-1.85*t)+.23*sin(2.005*x)*Math.exp(-3*t)+.16*sin(4.18*x)*Math.exp(-7*t)+.07*sin(6.6*x)*Math.exp(-15*t);break;
      case 'steel':data[i]=(.58*sin(x+1.25*Math.exp(-16*t)*sin(2*x))+.25*sin(2.01*x)+.08*sin(3.005*x))*Math.exp(-3.5*t);break;
      case 'harp':data[i]=(.59*sin(x)+(.29*sin(2*x)+.16*sin(3*x)+.08*sin(5*x)+.045*sin(7*x))*Math.exp(-7*t))*Math.exp(-3*t);break;
      case 'wood':data[i]=.72*sin(x)*Math.exp(-8*t)+.22*sin(3.96*x)*Math.exp(-26*t);break;
      case 'kick':data[i]=.88*sin(tau*(60*t+2.6*(1-Math.exp(-45*t))))*Math.exp(-13*t);break;
      case 'rim':data[i]=(.43*sin(x*.85)+.23*sin(x*1.7)+.38*noise)*Math.exp(-34*t);break;
      case 'snare':data[i]=.47*sin(tau*183*t)*Math.exp(-26*t)+(.42*noise+.15*last)*Math.exp(-17*t);break;
      case 'sand':data[i]=.32*(noise-last)*Math.exp(-32*t);break;
    }
    last=noise;
  }
  return buffer;
}

// Schedule on the audio clock, including while rendering slower frames.
// The game suspends this clock when paused, preserving the beat on resume.
export class Soundtrack {
  private samples=new Map<Instrument,AudioBuffer>();
  private current?:{theme:Score;mix:GainNode;next:number;bar:number};
  private output:GainNode;
  constructor(ctx:BaseAudioContext,destination:AudioNode){
    const output=this.output=ctx.createGain();
    output.gain.value=.099;
    output.connect(destination);
    // Two differently timed reflections widen the sound without smearing hits.
    for(const [seconds,level,side] of [[.205,.21,-.7],[.337,.18,.7]]){
      const echo=ctx.createDelay(),tone=ctx.createBiquadFilter(),send=ctx.createGain(),pan=ctx.createStereoPanner();
      echo.delayTime.value=seconds;
      tone.frequency.value=2300;
      send.gain.value=level;
      pan.pan.value=side;
      output.connect(echo).connect(tone).connect(send).connect(pan).connect(destination);
      send.connect(echo);
    }
  }

  play(theme:Score|undefined){
    const ctx=this.output.context,now=ctx.currentTime;
    if(theme!==this.current?.theme){
      if(this.current){
        const {mix}=this.current;
        mix.gain.cancelScheduledValues(now);
        mix.gain.setTargetAtTime(0,now,battleMusic(theme) ? .105 : .33);
        this.current=undefined;
      }
      if(theme){
        const mix=ctx.createGain();
        mix.gain.value=0;
        const level=theme==='snow' || theme==='flooded' || theme==='swamp' ? 1.28 : 1;
        mix.gain.setTargetAtTime(level,now,battleMusic(theme) ? .065 : .42);
        mix.connect(this.output);
        this.current={theme,mix,bar:0,next:now+.055};
      }
    }
    const track=this.current;
    if(!track || track.next>now+.6)return;
    const song=scores[track.theme],beat=60/song.bpm;
    // Drop missed time after a long browser stall instead of playing a backlog.
    const start=Math.max(track.next,now+.01);
    for(const n of scoreBar(song,track.bar)){
      const {voice}=n;
      let buffer=this.samples.get(voice);
      if(!buffer){buffer=sample(ctx,voice);this.samples.set(voice,buffer);}
      const source=ctx.createBufferSource(),env=ctx.createGain(),pan=ctx.createStereoPanner();
      const drum=percussion(voice);
      source.buffer=buffer;
      source.playbackRate.value=drum ? 1 : 440*2**((n.pitch-69)/12)/256;
      source.loop=voice==='pipe' || voice==='strings' || voice==='bass' || voice==='reed'
        || voice==='organ' || voice==='accordion' || voice==='fiddle';
      pan.pan.value=n.pan;
      const time=start+n.beat*beat,release=time+n.length*beat;
      const attack=voice==='strings' ? .24 : voice==='pipe' || voice==='reed' ? .065 :
        voice==='fiddle' ? .033 : voice==='accordion' ? .022 : drum ? .002 : .009;
      const end=release+(drum ? .05 : voice==='strings' || voice==='bell' ? .56 : song.shanty ? .074 : .18);
      env.gain.setValueAtTime(0,time);
      env.gain.linearRampToValueAtTime(n.level,time+attack);
      env.gain.linearRampToValueAtTime(n.level*.75,release);
      env.gain.linearRampToValueAtTime(0,end);
      source.connect(env).connect(pan).connect(track.mix);
      source.start(time);
      source.stop(end);
    }
    track.next=start+barSeconds(song);
    track.bar=(track.bar+1)%32;
  }
}
