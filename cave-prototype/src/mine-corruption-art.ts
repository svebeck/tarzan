// A seam fills one stone. The three eyelid poses share the same sockets
// and veins, so only the flesh inside the rim moves as the eye opens.
const crown=[
  '..k......kk........uk.',
  '..uk....kUk......kuk..',
  '...uk..kUk......kQk...',
  '...kukkUkk....kkUk..kk',
  '.kkkvuUvkkkkkkUukkkuu.',
  'kvuukvuuUQQQUuvkUuvk..'
];
const roots=[
  '..kvUukvuUUuuvkuuuvk..',
  'kkukkkkUuvvvuUk..kuk..',
  '..k..kUkkkkkkuk...kUuk',
  '.....kuk.....kUk....kk',
  '...kuk........kuk.....',
  '...uk..........k....k.'
];
const shut=[
  '...kvvuuvvvvvvuuvvk...',
  '..kvuuvkkuuuukkuuvvk..',
  '.kvuukkkkkkkkkkkkuuvk.',
  '.kuvkkvuuUUUUuuvkkvuk.',
  'kkvkuuuUQQQQQQUuuukvkk',
  'kUukkkkkkkkkkkkkkkkuUk',
  '.kvukkkvuuuuuvkkkkuvk.',
  '..kvuuvkkkkkkkkvuuvk..',
  '...kvuuuvvvvvuuvvvk...',
  '..kukkkvuUUUUuvkkkkuk.'
];
const opening=[
  '...kvvuuUUUUUUuuvvk...',
  '..kvuukkkkkkkkkkuuvk..',
  '.kuukkvuuuUUuuuvkkuuk.',
  '.kvkkuUQQnnnnQQUukkvk.',
  'kkvkkgggyWkkwyyggkkvkk',
  'kUuukgywwykkwwwygkuuUk',
  '.kvukkkgggkkgggkkkuvk.',
  '..kvuuvkkkkkkkkvuuvk..',
  '...kvuuvvuuuuuvvuuk...',
  '..kukkkvuUUUUuvkkkkuk.'
];
const watching=[
  '...kvukkUQQQQUkkuvk...',
  '..kvuukkkggggkkkuuvk..',
  '.kuukkgyywkkwyygkkuuk.',
  '.kvkgywWWwkkwwwwygkvk.',
  'kkvkywwWwykkwwwwyykvkk',
  'kUukgywwyykkywwwygkuUk',
  '.kvukgyyyykkyyyggkuvk.',
  '..kvukkgggkkgggkkuvk..',
  '...kvuukkkkkkkkuuvk...',
  '..kukkkvuUUUUuvkkkkuk.'
];
export const watchingSeam=[shut,opening,watching].map(pose=>[...crown,...pose,...roots]);
export const tendril=[
  '......................',
  '......................',
  '......................',
  '...............kkk....',
  '............kkkuk.....',
  '.........kkkUuuk......',
  '.......kkUQUkkk.......',
  '.....kkUuukk..........',
  'kkkkkUukk.............',
  'uUQQuukkk.............',
  'vuuukkvuuk............',
  'kkkk..kvuukkk.........',
  '.......kkkUQUkkk......',
  '..........kkkuUukkk...',
  '.............kuukvukk.',
  '..............kuk.kkku',
  '..............kUk.....',
  '...............kUk....',
  '................kk....',
  '......................',
  '......................',
  '......................'
];
