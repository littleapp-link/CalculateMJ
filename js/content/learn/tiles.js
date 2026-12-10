// SVG mahjong tiles drawn in code (no images): 'm1'..'m9' 萬, 'p1'..'p9' 筒, 's1'..'s9' 索, 'E S W N' 風, 'C F B' 中發白.
const NS = 'http://www.w3.org/2000/svg';
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const SUIT = { m: '萬', p: '筒', s: '索' }         ;
const HONOUR                         = { E: '東', S: '南', W: '西', N: '北', C: '中', F: '發', B: '白' };
/** Dot and stick positions (column 0-2, row 0-2) for 1 to 9. */
const SPOTS                       = [
  [[1, 1]], [[1, 0], [1, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
];

/** Spoken name, also the accessible label of the drawing. */
export function tileName(code        )         {
  const suit = SUIT[code[0]                     ];
  if (suit && code.length === 2) return NUM[Number(code[1]) - 1] + suit;
  const honour = HONOUR[code];
  if (!honour) throw new RangeError(`unknown tile ${code}`);
  return code === 'B' ? '白板' : honour;
}

function shape(tag        , attrs                                 , text         )             {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

function face(code        )               {
  const n = Number(code[1]);
  const label = (text        , y        , size        , cls        )             => shape('text', { x: 15, y, 'font-size': size, 'text-anchor': 'middle', class: cls }, text);
  if (code[0] === 'm') return [label(NUM[n - 1] , 19, 16, 'tile-ink'), label('萬', 36, 14, 'tile-red')];
  if (code[0] === 'p' || code[0] === 's') {
    return SPOTS[n - 1] .map(([c, r]) => {
      const x = 7 + c * 8, y = 9 + r * 11;
      return code[0] === 'p' ? shape('circle', { cx: x, cy: y, r: n === 1 ? 9 : 3.6, class: 'tile-blue' }) : shape('rect', { x: x - 2, y: y - 4.5, width: 4, height: 9, rx: 2, class: 'tile-green' });
    });
  }
  if (code === 'B') return [shape('rect', { x: 7, y: 9, width: 16, height: 24, rx: 2, class: 'tile-frame' })];
  return [label(HONOUR[code] , 28, 20, code === 'C' ? 'tile-red' : code === 'F' ? 'tile-green' : 'tile-ink')];
}

export function tile(code        )             {
  const svg = shape('svg', { viewBox: '0 0 30 42', class: 'tile', role: 'img', 'aria-label': tileName(code) });
  svg.append(shape('rect', { x: 0.75, y: 0.75, width: 28.5, height: 40.5, rx: 4, class: 'tile-body' }), ...face(code));
  return svg;
}

/** Expands 'm123 p55 EEE' into tile codes; a space separates sets. */
export function parseHand(hand        )             {
  return hand.split(' ').filter(Boolean).map((set) => (/^[mps][1-9]+$/.test(set) ? [...set.slice(1)].map((d) => set[0] + d) : [...set]));
}
