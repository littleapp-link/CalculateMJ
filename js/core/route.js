// Pure hash router: '#/game/ab12/log' -> { page: 'log', params: ['ab12'] }. Hash routes work on GitHub Pages without server rewrites.
                                                                                                                        
                                                       

const SIMPLE                  = ['privacy', 'new', 'learn', 'settings', 'stats'];
const GAME_SUB                       = { log: 'log', settle: 'settle' };

export function parseRoute(hash        )        {
  const parts = hash.replace(/^#\/?/, '').split('?')[0] .split('/').filter(Boolean).map(decodeURIComponent);
  const [first, second, third, ...rest] = parts;
  if (!first) return { page: 'home', params: [] };
  if (first === 'game') {
    if (!second || rest.length) return { page: 'notFound', params: [] };
    if (third === undefined) return { page: 'game', params: [second] };
    const sub = GAME_SUB[third];
    return sub ? { page: sub, params: [second] } : { page: 'notFound', params: [] };
  }
  return SIMPLE.includes(first        ) ? { page: first        , params: [second, third, ...rest].filter((x)              => x !== undefined) } : { page: 'notFound', params: [] };
}

export function href(page      , ...params          )         {
  const e = params.map(encodeURIComponent);
  switch (page) {
    case 'home': case 'notFound': return '#/';
    case 'game': return `#/game/${e[0] ?? ''}`;
    case 'log': case 'settle': return `#/game/${e[0] ?? ''}/${page}`;
    default: return `#/${[page, ...e].join('/')}`;
  }
}
