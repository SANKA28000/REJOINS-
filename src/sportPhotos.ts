// Photos Pexels validées, sport par sport.
const PHOTOS: [RegExp, number | string][] = (
  [
    ['rugby', 3746003],
    ['handball|hand-ball', 25048006],
    ['volley|volleyball|volley-ball', 12169086],
    ['baseball|base-ball', 11950063],
    ['hockey(?!\\s*sur\\s*gazon)', 8974844],
    ['cricket', 29463867],
    ['badminton', 2202685],
    ['golf', 3414145],
    ['athl[ée]tisme', 6504861],
    ['aviron', 3648325],
    ['snowboard', 10893510],
    ['patinage|patinoire|patin [àa] glace', 6289768],
    ['hockey sur gazon', 32119192],
    ['football am[ée]ricain|foot us', 14300284],
    ['futsal', 15673778],
    ['water[- ]?polo', 3800510],
    ['bowling', '/bowling.jpg'],
    ['boxe\\s*tha[iï]|muay[- ]?tha[iï]', 11045283],
    ['halt[ée]rophilie', 9958673],
    ['pentathlon|escrime', 6832255],
    ['break[- ]?dance', 13993427],
    ['sports? automobiles?|course automobile', 26762374],
    ['e[- ]?sport', 9072293],
    ['tir [àa] l.arc|sports? de pr[ée]cision', 6540748],
    ['biathlon', 848591],
    ['voile|catamaran', 9607444],
    ['surf', 1549196],
    ['[ée]quitation|cheval|poney', 3824658],
    ['boxe(?!\\s*tha)', 14898671],
    ['judo', 6765016],
    ['karat[ée]', 7045731],
    ['taekwondo', 7045459],
    ['mma', 5485616],
    ['escalade|grimpe', 40895386],
    ['ski(?!\\s*nautique)', 848591],
  ] as [string, number | string][]
).map(([words, id]) => [new RegExp(`(^|[^a-zà-ÿ])(${words})s?($|[^a-zà-ÿ])`), id]);

export function sportPhoto(text: string): string | null {
  // Le jet-ski et le kitesurf gardent leur propre image.
  if (/(jet|kite)[- ]?(ski|surf)/i.test(text)) return null;
  const found = PHOTOS.find(([match]) => match.test(text.toLowerCase()));
  if (found && typeof found[1] === 'string') return found[1]; // photo fournie avec l'application
  return found
    ? `https://images.pexels.com/photos/${found[1]}/pexels-photo-${found[1]}.jpeg?auto=compress&cs=tinysrgb&w=1000`
    : null;
}
