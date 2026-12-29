// Images des sports qui n'ont pas leur propre photo : un grand symbole sur un fond de couleur.
// L'image est fabriquée dans l'application, il n'y a aucun fichier à ajouter.
const SPORTS: [string, string, string][] = [
  // L'ordre compte : les noms les plus précis d'abord (« jet-ski » avant « ski »).
  ['jet[- ]?ski|ski nautique|wakeboard|kite[- ]?surf|planche [àa] voile|windsurf|bodyboard', '🌊', '#0369A1'],
  ['water[- ]?polo', '🤽', '#0C7BB3'],
  ['raquettes? [àa] neige|curling', '🥌', '#5B7C99'],
  ['luge|bobsleigh', '🛷', '#4A6FA5'],
  ['baby[- ]?foot', '⚽', '#2F7D4A'],
  ['course d.orientation|sp[ée]l[ée]o|sp[ée]l[ée]ologie|g[ée]ocaching', '🧭', '#6B5B3E'],
  ['karting|kart', '🏎️', '#C81E1E'],
  ['moto|motocross|quad', '🏍️', '#3F3F4A'],
  ['parachute|parapente|saut en parachute|montgolfi[èe]re|deltaplane', '🪂', '#3A8FD0'],
  ['trottinette', '🛴', '#0F9D8A'],
  ['bmx', '🚲', '#7A4E9E'],
  ['cricket', '🏏', '#557A2B'],
  ['softball', '⚾', '#2F5D9F'],
  ['frisbee|ultimate|disc[- ]?golf', '🥏', '#1E9E8A'],
  ['lutte|sumo', '🤼', '#8E3B8E'],
  ['halt[ée]rophilie|powerlifting|cross[- ]?training', '🏋️', '#374151'],
  ['kung[- ]?fu|krav[- ]?maga|capoeira|sambo|self[- ]?d[ée]fense|full[- ]contact', '🥋', '#7C3AED'],
  ['paintball|airsoft|laser[- ]?game', '🎯', '#4D5B2A'],
  ['molkky|m[öo]lkky|quilles', '🎳', '#8A5A2B'],
  ['squash|pelote basque|pelote', '🎾', '#3B6E3B'],
  ['tyrolienne', '🌳', '#3C7A45'],
  ['polo', '🐎', '#6B4423'],
  ['trampoline', '🤸', '#DB2777'],
  ['athl[ée]tisme|triathlon|d[ée]cathlon|olympiades?', '🏅', '#B7791F'],
  ['badminton', '🏸', '#2E8B57'],
  ['volley|volleyball|volley-ball|beach-volley', '🏐', '#D99A1E'],
  ['handball|hand-ball', '🤾', '#C2410C'],
  ['rugby', '🏉', '#3F7D3A'],
  ['golf|minigolf', '⛳', '#4D9A4A'],
  ['boxe|boxing|kickboxing', '🥊', '#B91C1C'],
  ['judo|karat[ée]|taekwondo|aïkido|jujitsu|jiu-jitsu|mma|arts? martiaux', '🥋', '#7C3AED'],
  ['escrime', '🤺', '#475569'],
  ['escalade|grimpe', '🧗', '#9A5B2E'],
  ['ski|skier', '🎿', '#3B82C4'],
  ['snowboard', '🏂', '#2563A8'],
  ['patinoire|patinage|patin [àa] glace', '⛸️', '#4C9BC9'],
  ['roller', '🛼', '#C0398A'],
  ['skate|skateboard', '🛹', '#5B5F97'],
  ['surf', '🏄', '#0E8FA8'],
  ['kayak|cano[eë]|aviron|paddle', '🛶', '#0F766E'],
  ['voile|catamaran', '⛵', '#2B6CB0'],
  ['plong[ée]e', '🤿', '#155E75'],
  ['[ée]quitation|cheval|poney', '🏇', '#8B5A2B'],
  ['yoga|pilates|m[ée]ditation|stretching', '🧘', '#6D5BD0'],
  ['gym|gymnastique|zumba|aquagym|a[ée]robic', '🤸', '#DB2777'],
  ['billard', '🎱', '#14633C'],
  ['bowling', '🎳', '#7A1F5C'],
  ['fl[ée]chettes?', '🎯', '#9F1239'],
  ['tir [àa] l.arc', '🏹', '#5F6F2A'],
  ['p[êe]che', '🎣', '#1D6F8A'],
  ['baseball|base-ball', '⚾', '#2F5D9F'],
  ['hockey', '🏒', '#334E68'],
  ['accrobranche', '🌳', '#3C7A45'],
  ['[ée]checs', '♟️', '#4B4B57'],
  ['footing|jogging|running|marathon|trail|course(?!s)', '🏃', '#E8702A'],
];

// Mot entier uniquement, pour que « ski » ne soit pas trouvé dans un autre mot.
const RULES = SPORTS.map(([words, emoji, color]) => ({
  match: new RegExp(`(^|[^a-zà-ÿ])(${words})s?($|[^a-zà-ÿ])`),
  emoji,
  color,
}));

export function sportImage(text: string): string | null {
  const sport = RULES.find((rule) => rule.match.test(text));
  if (!sport) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600">`
    + `<rect width="1000" height="600" fill="${sport.color}"/>`
    + `<circle cx="120" cy="90" r="190" fill="#fff" opacity=".08"/><circle cx="890" cy="520" r="240" fill="#fff" opacity=".08"/>`
    + `<circle cx="500" cy="300" r="140" fill="#fff"/>`
    + `<text x="500" y="368" font-size="190" text-anchor="middle">${sport.emoji}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
