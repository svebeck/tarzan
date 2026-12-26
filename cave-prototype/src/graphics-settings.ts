const storageKey='basalt-hollow-graphics';
const levels=['Low','Medium','High'] as const;
type Level=typeof levels[number];
const density={Low:.35,Medium:.65,High:1};

export function readGraphicsSettings(raw:string|null) {
  let saved;
  try {saved=JSON.parse(raw ?? 'null');} catch { /* Use defaults for invalid saves. */ }
  const level=(value:Level):Level=>levels.includes(value) ? value : 'High';
  return {
    shake:saved?.shake!==false,
    pans:saved?.pans!==false,
    pickupFrames:saved?.pickupFrames===true,
    quality:level(saved?.quality),
    particles:level(saved?.particles),
  };
}

export function graphicsSettings(menu:HTMLDialogElement) {
  let raw=null;
  try {raw=localStorage.getItem(storageKey);} catch { /* Storage is optional. */ }
  const settings=readGraphicsSettings(raw);
  const panel=menu.querySelector<HTMLDetailsElement>('#graphics-settings')!;
  function save() {
    try {localStorage.setItem(storageKey,JSON.stringify(settings));} catch { /* Session only. */ }
  }
  for(const key of ['shake','pans','pickupFrames'] as const) {
    const box=panel.querySelector<HTMLInputElement>('input[name="'+key+'"]')!;
    box.checked=settings[key];
    box.onchange=()=>{settings[key]=box.checked;save();};
  }
  for(const key of ['quality','particles'] as const) {
    const row=panel.querySelector<HTMLElement>('[data-setting="'+key+'"]')!;
    for(const level of levels) {
      const label=document.createElement('label');
      const choice=document.createElement('input');
      choice.type='radio';choice.name=key;choice.value=level;
      choice.checked=settings[key]===level;
      choice.onchange=()=>{settings[key]=level;save();};
      label.append(choice,level);
      row.append(label);
    }
  }
  panel.ontoggle=()=>{
    if(panel.open)panel.scrollIntoView({block:'nearest'});
  };
  return {
    settings,
    togglePickupFrames(){panel.querySelector<HTMLInputElement>('input[name="pickupFrames"]')!.click();},
    // Both shaders share one live uniform. No material rebuild on menu changes.
    detail:{get value(){return levels.indexOf(settings.quality);}},
    get density(){return density[settings.particles];},
    count(n:number){return Math.ceil(n*density[settings.particles]);},
  };
}
