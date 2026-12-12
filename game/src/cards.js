// cards.js — every card and relic in Ashen Tide. Original names, art glyphs and numbers.
// Effect fields the combat engine understands:
//   dmg/hits (per-hit damage, hit count), block, draw, energy, strength, weak, vuln,
//   heal, aoe (hits every enemy), exhaust (removed for the fight), selfDmg, blockPerEnemy.
export const CARDS = {
  // ---- starter deck ----
  emberJab:    { name: 'Ember Jab',    cost: 1, type: 'attack', rarity: 'starter', icon: '🔥', dmg: 6,
                 text: 'Deal <b>6</b> damage.', up: { dmg: 9, text: 'Deal <b>9</b> damage.' } },
  lanternGuard:{ name: 'Lantern Guard',cost: 1, type: 'skill',  rarity: 'starter', icon: '🏮', block: 6,
                 text: 'Gain <b>6</b> Block.', up: { block: 9, text: 'Gain <b>9</b> Block.' } },
  heavyOar:    { name: 'Heavy Oar',    cost: 2, type: 'attack', rarity: 'starter', icon: '🛶', dmg: 12,
                 text: 'Deal <b>12</b> damage.', up: { dmg: 16, text: 'Deal <b>16</b> damage.' } },
  sparkToss:   { name: 'Spark Toss',   cost: 0, type: 'attack', rarity: 'starter', icon: '✨', dmg: 3, draw: 1,
                 text: 'Deal <b>3</b> damage. Draw <b>1</b> card.', up: { dmg: 5, text: 'Deal <b>5</b> damage. Draw <b>1</b> card.' } },
  // ---- common rewards ----
  tideSurge:   { name: 'Tide Surge',   cost: 1, type: 'attack', rarity: 'common', icon: '🌊', dmg: 5, hits: 2,
                 text: 'Deal <b>5</b> damage <b>twice</b>.', up: { dmg: 7, text: 'Deal <b>7</b> damage <b>twice</b>.' } },
  glassShard:  { name: 'Glass Shard',  cost: 0, type: 'attack', rarity: 'common', icon: '🗡️', dmg: 4, vuln: 1,
                 text: 'Deal <b>4</b> damage. Apply <b>1 Vulnerable</b>.', up: { dmg: 6, vuln: 2, text: 'Deal <b>6</b> damage. Apply <b>2 Vulnerable</b>.' } },
  bellToll:    { name: 'Bell Toll',    cost: 1, type: 'skill',  rarity: 'common', icon: '🔔', weak: 2, aoe: true,
                 text: 'Apply <b>2 Weak</b> to <b>ALL</b> enemies.', up: { weak: 3, text: 'Apply <b>3 Weak</b> to <b>ALL</b> enemies.' } },
  mothSwarm:   { name: 'Moth Swarm',   cost: 1, type: 'attack', rarity: 'common', icon: '🦋', dmg: 3, hits: 3,
                 text: 'Deal <b>3</b> damage <b>3 times</b>.', up: { dmg: 4, text: 'Deal <b>4</b> damage <b>3 times</b>.' } },
  secondWind:  { name: 'Second Wind',  cost: 1, type: 'skill',  rarity: 'common', icon: '🌬️', block: 4, draw: 2,
                 text: 'Gain <b>4</b> Block. Draw <b>2</b> cards.', up: { block: 7, text: 'Gain <b>7</b> Block. Draw <b>2</b> cards.' } },
  kindling:    { name: 'Kindling',     cost: 0, type: 'skill',  rarity: 'common', icon: '🪵', energy: 1, exhaust: true,
                 text: 'Gain <b>1 Energy</b>. Exhaust.', up: { energy: 2, text: 'Gain <b>2 Energy</b>. Exhaust.' } },
  mirrorVeil:  { name: 'Mirror Veil',  cost: 1, type: 'skill',  rarity: 'common', icon: '🪞', blockPerEnemy: 5,
                 text: 'Gain <b>5</b> Block for each enemy.', up: { blockPerEnemy: 8, text: 'Gain <b>8</b> Block for each enemy.' } },
  graveSalt:   { name: 'Grave Salt',   cost: 1, type: 'skill',  rarity: 'common', icon: '🧂', vuln: 2, draw: 1,
                 text: 'Apply <b>2 Vulnerable</b>. Draw <b>1</b> card.', up: { vuln: 3, draw: 2, text: 'Apply <b>3 Vulnerable</b>. Draw <b>2</b> cards.' } },
  // ---- uncommon rewards ----
  anchorDrop:  { name: 'Anchor Drop',  cost: 2, type: 'attack', rarity: 'uncommon', icon: '⚓', dmg: 15, weak: 1,
                 text: 'Deal <b>15</b> damage. Apply <b>1 Weak</b>.', up: { dmg: 20, weak: 2, text: 'Deal <b>20</b> damage. Apply <b>2 Weak</b>.' } },
  cinderBloom: { name: 'Cinder Bloom', cost: 1, type: 'power',  rarity: 'uncommon', icon: '🌺', strength: 2, exhaust: true,
                 text: 'Gain <b>2 Strength</b>. Exhaust.', up: { strength: 3, text: 'Gain <b>3 Strength</b>. Exhaust.' } },
  ripCurrent:  { name: 'Rip Current',  cost: 2, type: 'attack', rarity: 'uncommon', icon: '🌀', dmg: 8, aoe: true,
                 text: 'Deal <b>8</b> damage to <b>ALL</b> enemies.', up: { dmg: 11, text: 'Deal <b>11</b> damage to <b>ALL</b> enemies.' } },
  ironPsalter: { name: 'Iron Psalter', cost: 2, type: 'skill',  rarity: 'uncommon', icon: '📖', block: 14,
                 text: 'Gain <b>14</b> Block.', up: { block: 19, text: 'Gain <b>19</b> Block.' } },
  wickTrim:    { name: 'Wick Trim',    cost: 0, type: 'skill',  rarity: 'uncommon', icon: '🕯️', draw: 3, exhaust: true,
                 text: 'Draw <b>3</b> cards. Exhaust.', up: { draw: 3, energy: 1, text: 'Draw <b>3</b> cards. Gain <b>1 Energy</b>. Exhaust.' } },
  drownedHymn: { name: 'Drowned Hymn', cost: 1, type: 'skill',  rarity: 'uncommon', icon: '🎶', heal: 6, exhaust: true,
                 text: 'Heal <b>6</b> HP. Exhaust.', up: { heal: 10, text: 'Heal <b>10</b> HP. Exhaust.' } },
  // ---- rare rewards ----
  stormLantern:{ name: 'Storm Lantern',cost: 2, type: 'attack', rarity: 'rare', icon: '⛈️', dmg: 7, hits: 3,
                 text: 'Deal <b>7</b> damage <b>3 times</b>.', up: { dmg: 9, text: 'Deal <b>9</b> damage <b>3 times</b>.' } },
  lastLight:   { name: 'The Last Light',cost: 3, type: 'attack', rarity: 'rare', icon: '☀️', dmg: 26, exhaust: true,
                 text: 'Deal <b>26</b> damage. Exhaust.', up: { dmg: 34, text: 'Deal <b>34</b> damage. Exhaust.' } },
  undertow:    { name: 'Undertow',     cost: 2, type: 'power',  rarity: 'rare', icon: '🌑', strength: 1, block: 10, exhaust: true,
                 text: 'Gain <b>1 Strength</b> and <b>10</b> Block. Exhaust.', up: { strength: 2, block: 14, text: 'Gain <b>2 Strength</b> and <b>14</b> Block. Exhaust.' } },
};

export const STARTER_DECK = [
  'emberJab', 'emberJab', 'emberJab', 'emberJab',
  'lanternGuard', 'lanternGuard', 'lanternGuard', 'lanternGuard',
  'heavyOar', 'sparkToss',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Relics: passive treasures found in reward rooms and after elites.
export const RELICS = {
  brassCompass: { name: 'Brass Compass', icon: '🧭', text: 'Start each fight with 6 Block.', startBlock: 6 },
  oilFlask:     { name: 'Oil Flask',     icon: '🫙', text: 'Gain 1 extra Energy on your first turn of each fight.', firstTurnEnergy: 1 },
  pilgrimShell: { name: 'Pilgrim Shell', icon: '🐚', text: 'Heal 4 HP after every fight you win.', healAfterFight: 4 },
  emberHeart:   { name: 'Ember Heart',   icon: '❤️‍🔥', text: 'Start each fight with 1 Strength.', startStrength: 1 },
  tidePearl:    { name: 'Tide Pearl',    icon: '🦪', text: 'Draw 1 extra card on your first turn of each fight.', firstTurnDraw: 1 },
  gildedKey:    { name: 'Gilded Key',    icon: '🗝️', text: 'Earn 15 extra gold after every fight.', bonusGold: 15 },
};

// A card instance in a deck: { id, upgraded }. defOf resolves the live numbers.
export function defOf(card) {
  const base = CARDS[card.id];
  if (!card.upgraded || !base.up) return base;
  return { ...base, ...base.up };
}
export function cardName(card) {
  const base = CARDS[card.id];
  return card.upgraded ? `${base.name}+` : base.name;
}
export function needsTarget(card) {
  const d = defOf(card);
  return (d.dmg || d.vuln || d.weak) && !d.aoe;
}
