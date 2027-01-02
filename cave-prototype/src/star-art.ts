import { pixels } from './pixel-sheet.ts';

const star=[
  '......k......',
  '.....kyk.....',
  '.....kwk.....',
  '....kwyyk....',
  'kkkkwwyygkkkk',
  'kywwyyyyggggk',
  '.kgyyyyyggck.',
  '..kgyyyggck..',
  '...kyyggck...',
  '..kyyggggck..',
  '..kyggkcgck..',
  '..kgck.kcck..',
  '..kkk...kkk..'
];

export function starStrip(count:number){
  const strip=document.createElement('span');
  strip.className='level-stars';
  strip.setAttribute('role','img');
  strip.setAttribute('aria-label',count+' of 3 stars');
  for(let i=0;i<3;i++){
    const icon=pixels(star);
    if(i>=count)icon.className='empty';
    strip.append(icon);
  }
  return strip;
}
