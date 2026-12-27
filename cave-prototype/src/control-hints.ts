import { upgrades, type Upgrade } from './upgrades.ts';

export type HintInput='keyboard'|'mouse'|'pad'|'touch';
type HintPart=string | {key:string; arrow?:string} | {mouse:'left'|'right'};

const pickupControls:Record<Exclude<HintInput,'keyboard'>,Partial<Record<Upgrade,string>>>={
  mouse:{
    bow:'Left-click to shoot',bombs:'Left-click to throw · Blasts rock',
    pickaxe:'Left-click Dig',shovel:'Left-click Dig soft ground',
    drill:'Hold the left mouse button to bore',grapple:'Left-click Fire / release'
  },
  pad:{
    bow:'RT Shoot',bombs:'RT Throw · Blasts rock',
    roll:'Press X to roll, even in the air. Press X again to stand.',
    spin:'Move and press A to spin jump.',
    pickaxe:'RT Dig',shovel:'RT Dig soft ground',
    drill:'Hold RT to bore',grapple:'RT Fire / release'
  },
  touch:{
    bow:'Tap Shoot',bombs:'Tap Throw · Blasts rock',
    roll:'Double-tap Down to roll, even in the air. Tap Up to stand.',
    spin:'Move as you tap Jump to spin.',
    pickaxe:'Tap Dig',shovel:'Tap Dig on soft ground',
    drill:'Hold Drill to bore',grapple:'Tap Hook to fire'
  }
};

export function pickupHint(kind:Upgrade,input:HintInput) {
  const override=input==='keyboard' ? undefined : pickupControls[input][kind];
  return override ?? upgrades[kind].hint;
}

const directions:Record<string,[string,string]>={Up:['W','↑'],Down:['S','↓'],Left:['A','←'],Right:['D','→']};

// Match named controls in instructions, leaving verbs ("Jump over…", "Fly up…")
// and ordinary articles ("A spider…") alone.
const controls=new RegExp([
  /\b(?:the )?([Ll]eft|[Rr]ight)(?:[ -]click| mouse button)\b/,
  /\b(?:[Ll]eft|[Rr]ight) stick\b/,
  /\b(?:Ctrl|Alt|Space|Esc|[EF]|LT|RT|LB|RB|Up|Down|Left|Right)\b/,
  /(?<=[Pp]ress |[Hh]old |[Tt]ap |or |release )(?:Jump|Fly|Drop|Hook|Dig|Drill|Unlock|Buy|Lift|Talk|[ABXYL])\b/,
  /(?<=\()(?:[1-7HY]|Fly)(?=\))|(?<=Ctrl\+)R\b|[↑↓←→]/
].map(pattern=>pattern.source).join('|'),'g');

export function hintParts(message:string,input:HintInput):HintPart[] {
  const pad=input==='pad',touch=input==='touch';
  const fly=pad?'LT':touch?'Fly':input==='mouse'?'right-click':'F';
  let text=message.replaceAll('F or Fly',fly).replaceAll('release Fly','release '+fly);
  if(pad) text=text.replaceAll('Double-tap Down','Press X')
    .replace(/Hold Down(?= to duck| and walk| under)/g,'Hold B');
  const parts:HintPart[]=[];
  let start=0;
  for(const match of text.matchAll(controls)) {
    const [token,button]=match;
    if(match.index>start) parts.push(text.slice(start,match.index));
    if(token.endsWith(' stick')) parts.push(pad ? {key:token.toLowerCase()} : token);
    else if(button) parts.push({mouse:button.toLowerCase()==='left'?'left':'right'});
    else if(directions[token]) {
      const [letter,arrow]=directions[token];
      parts.push(pad || touch ? {key:arrow} : {key:letter,arrow});
    } else if(token==='Jump') parts.push({key:pad?'A':touch?'Jump':'Space'});
    else parts.push({key:token});
    start=match.index+token.length;
  }
  if(start<text.length) parts.push(text.slice(start));
  return parts;
}

// Steam Input's standard gamepad layout uses the same face and shoulder
// labels as the Gamepad API bindings in controller.ts.
const padLabels:Record<string,string>={
  'left stick':'Left stick','right stick':'Right stick',R3:'Press right stick',
  '↑':'D-pad up','↓':'D-pad down','←':'D-pad left','→':'D-pad right',
  '✚':'D-pad','☰':'Menu',LB:'Left bumper',RB:'Right bumper',LT:'Left trigger',RT:'Right trigger'
};
function stylePadKey(key:HTMLElement) {
  const label=key.textContent!;
  const control=label.endsWith(' stick') ? label.toLowerCase() : label;
  key.dataset.pad=control;
  if(/^[↑↓←→✚]$/.test(control)) key.classList.add('pad-direction');
  key.setAttribute('aria-label',padLabels[control] ?? control+' button');
  if(control==='left stick' || control==='right stick') key.textContent=control==='left stick'?'L':'R';
}

export function renderHint(element:HTMLElement,text:string,input:HintInput) {
  element.replaceChildren(...hintParts(text,input).map(part=>{
    if(typeof part==='string') return part;
    if('mouse' in part) {
      const icon=document.createElement('span');
      icon.dataset.mouseButton=part.mouse;
      icon.title=part.mouse==='left'?'Left mouse button':'Right mouse button';
      icon.setAttribute('role','img');
      icon.setAttribute('aria-label',icon.title);
      return icon;
    }
    const key=document.createElement('kbd');
    key.textContent=part.key;
    if(input==='pad') stylePadKey(key);
    if(part.arrow) {
      key.dataset.arrow=part.arrow;
      key.setAttribute('aria-label',part.key+' or '+part.arrow);
    }
    return key;
  }));
}

// Native title tooltips cannot display keycaps or mouse buttons.
export function bindControlTips(stage:HTMLElement,input:()=>HintInput) {
  stage.querySelectorAll<HTMLElement>('.pad-only kbd,kbd.pad-only').forEach(stylePadKey);
  const tip=document.createElement('div');
  tip.className='control-tooltip';
  tip.id='control-tooltip';
  tip.setAttribute('role','tooltip');
  tip.hidden=true;
  stage.append(tip);
  let timer=0,owner:HTMLElement|undefined;
  function hide() {
    clearTimeout(timer);
    owner?.removeAttribute('aria-describedby');
    owner=undefined;
    tip.hidden=true;
  }
  function show(button:HTMLElement) {
    const text=button.dataset.tip;
    if(!text || input()==='pad' || !button.getClientRects().length || stage.querySelector('dialog[open]')) return;
    renderHint(tip,text,input());
    owner=button;
    button.setAttribute('aria-describedby',tip.id);
    tip.hidden=false;
    position();
  }
  function position() {
    if(!owner) return;
    const box=owner.getBoundingClientRect();
    const left=Math.max(8,Math.min(box.left+(box.width-tip.offsetWidth)/2,innerWidth-tip.offsetWidth-8));
    tip.style.left=left+'px';
    tip.style.top=(box.bottom+tip.offsetHeight+16<innerHeight ? box.bottom+8 : box.top-tip.offsetHeight-8)+'px';
  }
  for(const button of stage.querySelectorAll<HTMLElement>('[data-tip]')) {
    button.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='mouse') return;
      hide();
      timer=window.setTimeout(()=>show(button),400);
    });
    button.addEventListener('focus',()=>{
      if(button.matches(':focus-visible')) {hide();show(button);}
    });
    button.addEventListener('pointerleave',hide);
    button.addEventListener('blur',hide);
    button.addEventListener('pointerdown',hide);
  }
  window.addEventListener('resize',position);
  window.addEventListener('blur',hide);
  window.addEventListener('keydown',hide);
  return hide;
}
