// map.js — the branching descent. Nine floors of rooms; each room links down to one or
// two rooms on the next floor, and every path ends at the Mother of Bells. Choosing a
// route is the run's first deckbuilding decision: elites pay relics, rests heal or
// upgrade, reward rooms hold treasure, plain fights grow the deck.
export const NODE_TYPES = {
  combat: { glyph: '⚔️', label: 'Fight',   desc: 'A drowned thing bars the way. Win a card.' },
  elite:  { glyph: '💀', label: 'Elite',   desc: 'A stronger foe. Win a relic and a rarer card.' },
  rest:   { glyph: '🔥', label: 'Rest',    desc: 'A dry alcove. Heal, or upgrade a card.' },
  reward: { glyph: '🎁', label: 'Treasure',desc: 'An unclaimed reliquary niche. Take a relic.' },
  boss:   { glyph: '🔔', label: 'BOSS',    desc: 'The Mother of Bells. End the run — one way or the other.' },
};

// Floor plan (top = entrance, bottom = boss). Types are shuffled within a floor,
// with guarantees: floor 1 is always a plain fight, a rest sits before the boss,
// and elites only appear once the deck has had a chance to grow.
const FLOORS = [
  ['combat', 'combat'],
  ['combat', 'reward', 'combat'],
  ['combat', 'elite', 'combat'],
  ['rest', 'combat', 'reward'],
  ['elite', 'combat', 'combat'],
  ['combat', 'reward', 'elite'],
  ['combat', 'combat', 'rest'],
  ['rest', 'rest'],
  ['boss'],
];

export function buildMap(rng) {
  const rows = FLOORS.map((types, depth) => {
    const shuffled = depth === 0 || depth === FLOORS.length - 1 ? types.slice() : rng.shuffle(types);
    return shuffled.map((type, i) => ({
      id: `${depth}-${i}`, type, depth, col: i,
      // x spreads the row across the board with a little seeded jitter; y is the floor.
      x: shuffled.length === 1 ? 0.5 : 0.16 + (0.68 * i) / (shuffled.length - 1) + (rng.next() - 0.5) * 0.05,
      y: 0.06 + (0.88 * depth) / (FLOORS.length - 1),
      next: [], done: false,
    }));
  });
  // Link each room to the nearest room(s) below so paths braid but never cross absurdly.
  for (let d = 0; d < rows.length - 1; d++) {
    for (const node of rows[d]) {
      const below = rows[d + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(below[0].id);
      if (below[1] && rng.next() < 0.55) node.next.push(below[1].id);
    }
    // Guarantee every room below is reachable from somewhere.
    for (const target of rows[d + 1]) {
      if (!rows[d].some((n) => n.next.includes(target.id))) {
        const nearest = rows[d].slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  const nodes = {};
  for (const row of rows) for (const n of row) nodes[n.id] = n;
  return { rows, nodes };
}

// Rooms the player may enter next: the whole first floor at the start, then whatever
// the current room links to.
export function openNodes(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  return map.nodes[currentId].next.slice();
}
