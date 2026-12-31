// Photos Pexels validées, sport par sport.
const PHOTOS: [RegExp, number][] = (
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
  ] as [string, number][]
).map(([words, id]) => [new RegExp(`(^|[^a-zà-ÿ])(${words})s?($|[^a-zà-ÿ])`), id]);

export function sportPhoto(text: string): string | null {
  // Le jet-ski et le kitesurf gardent leur propre image.
  if (/(jet|kite)[- ]?(ski|surf)/i.test(text)) return null;
  const found = PHOTOS.find(([match]) => match.test(text.toLowerCase()));
  return found
    ? `https://images.pexels.com/photos/${found[1]}/pexels-photo-${found[1]}.jpeg?auto=compress&cs=tinysrgb&w=1000`
    : null;
}
