// The effects canvas uses half-resolution art pixels. Keep weather local to each landmark.
export function atlasWeather(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!;
  const {width:w,height:h}=canvas;
  const lights=new Map<string,HTMLCanvasElement>();
  function glow(x:number,y:number,r:number,color:string,strength:number) {
    let light=lights.get(color);
    if(!light) {
      light=document.createElement('canvas');
      light.width=light.height=96;
      const brush=light.getContext('2d')!;
      const gradient=brush.createRadialGradient(48,48,0,48,48,48);
      gradient.addColorStop(0,color);gradient.addColorStop(1,color+'00');
      brush.fillStyle=gradient;brush.fillRect(0,0,96,96);
      lights.set(color,light);
    }
    ctx.globalAlpha=strength;
    ctx.drawImage(light,x-r,y-r,2*r,2*r);
  }
  let last=-100;
  return (now:number,region:string|undefined,density=1)=>{
    const snow=region==='Mountains';
    if(now-last<40) return false;
    last=now;
    ctx.clearRect(0,0,w,h);
    const t=now/1000;
    ctx.globalCompositeOperation='lighter';
    if(snow) {
      glow(335,27,120,'#00cbde',.2+.12*Math.sin(t));
      glow(460,304,66,'#00cdff',.23+.14*Math.sin(t*2));
      glow(95,348,24,'#ff912a',.6+.1*Math.cos(t*7));
    } else if(!region) {
      glow(114,390,40,'#d94eff',.47+.22*Math.sin(t*3));
      glow(212,363,52,'#ff5300',.38+.12*Math.cos(t*5));
      glow(758,44,124,'#ddbbff',.48*Math.pow(Math.max(0,Math.sin(t*.84)),180));
      for(let i=0;i<18*density;i++) {
        const age=(i*.417+t*.54)%1;
        glow(41-age*20+3*Math.sin(t+i),211-age*49,5+age*9,'#ede2ed',.15*(1-age));
      }
    }
    ctx.globalCompositeOperation='source-over';
    if(region && !snow) {
      // Keep sparks over the lava, fireflies over the water and leaves in the canopy.
      const ember=region==='Caves' || region==='Castle';
      for(let j=0;j<44*density;j++){
        const i=Math.floor(j/density),u=(i*.618)%1,age=(i*.371+t*(.07+.013*(i%4)))%1;
        ctx.globalAlpha=.88*Math.sin(age*Math.PI);
        if(ember){
          ctx.fillStyle=i%2 ? '#ff8b38' : '#ffe27f';
          ctx.fillRect(Math.floor(u*w+6*Math.sin(i+age*7)),Math.floor((.82-age*.54)*h),2,2);
        }else if(region==='Jungle'){
          glow(u*w+6*Math.sin(t+i),h*(.57+.26*Math.cos(i))+5*Math.sin(i+t),6,'#edff60',ctx.globalAlpha);
        }else if(region==='Forest'){
          ctx.fillStyle=i%2 ? '#ff742c' : '#ffcc47';
          ctx.fillRect(Math.floor(u*w+15*Math.sin(age*7+i)),Math.floor((.14+age*.64)*h),3,2);
        }else if(region==='Island'){
          ctx.fillStyle='#edffff';
          ctx.fillRect(Math.floor(u*w),Math.floor(h*(.75+.16*Math.cos(i))+3*age),6,1);
        }else{
          ctx.fillStyle='#ffe2a1';
          ctx.fillRect(Math.floor(w*age),Math.floor((.5+.34*u)*h+4*Math.sin(t+i)),3,1);
        }
      }
      ctx.globalAlpha=1;
      return true;
    }
    // Sample across all landmarks, even at the sparsest setting.
    for(let j=0;j<(snow ? 186 : 78)*density;j++) {
      const i=Math.floor(j/density);
      const age=(i*.618+t*(.09+.025*(i%5)))%1;
      const u=(i*.3713)%1;
      ctx.globalAlpha=.9*Math.sin(age*Math.PI);
      ctx.fillStyle='#fff9ff';
      let x=u*w,y=age*h;
      if(!snow) {
        if(i<24) {x=94+u*204;y=age*166;}
        else if(i<42) {x=571+u*214;y=149+age*100;ctx.fillStyle=i%2 ? '#f8611c' : '#ffc33a';}
        else if(i<57) {x=185+u*64;y=418-age*110;ctx.fillStyle='#ffc337';}
        else {x=628+u*190;y=394+32*Math.sin(i*21);ctx.fillRect(Math.floor(x),Math.floor(y),6,1);continue;}
      }
      const size=i%4 ? 1 : 2;
      ctx.fillRect(Math.round(x+Math.sin(age*5+i)*9),Math.floor(y),size,size);
    }
    ctx.globalAlpha=1;
    return true;
  };
}
