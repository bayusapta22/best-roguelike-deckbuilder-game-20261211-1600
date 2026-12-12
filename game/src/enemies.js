// enemies.js — the drowned things that guard the reliquary, and what they intend to do.
// Each enemy cycles a move pattern; the NEXT move is always telegraphed above its head
// (attack / defend / buff / debuff) so the player can plan around it. Original creatures.
export const ENEMIES = {
  mirePup: {
    name: 'Mire Pup', hp: 30, hue: '#7fae5a', glyph: '🐸', scale: 0.82,
    flavor: 'It fetches things from the deep. Mostly bones.',
    moves: [
      { kind: 'attack', dmg: 6, label: 'Snap' },
      { kind: 'attack', dmg: 8, label: 'Lunge' },
      { kind: 'buff', strength: 2, label: 'Swell' },
    ],
  },
  hollowCantor: {
    name: 'Hollow Cantor', hp: 38, hue: '#a78bfa', glyph: '🎭', scale: 0.95,
    flavor: 'It still sings the service. The congregation is silt.',
    moves: [
      { kind: 'debuff', weak: 1, label: 'Dirge' },
      { kind: 'attack', dmg: 9, label: 'Shriek' },
      { kind: 'attack', dmg: 7, hits: 2, label: 'Echo' },
    ],
  },
  inkEel: {
    name: 'Ink Eel', hp: 34, hue: '#38b6c9', glyph: '🐍', scale: 0.9,
    flavor: 'Every scripture it touches goes blank.',
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, label: 'Flurry' },
      { kind: 'defend', block: 9, label: 'Coil' },
      { kind: 'attack', dmg: 11, label: 'Strike' },
    ],
  },
  rustGolem: {
    name: 'Rust Golem', hp: 56, hue: '#c97b4a', glyph: '🗿', scale: 1.12,
    flavor: 'A door-warden that outlived its door by a century.',
    moves: [
      { kind: 'defend', block: 12, label: 'Brace' },
      { kind: 'attack', dmg: 13, label: 'Slam' },
      { kind: 'attack', dmg: 9, label: 'Swipe' },
      { kind: 'buff', strength: 2, label: 'Grind' },
    ],
  },
  bellWraith: {
    name: 'Bell Wraith', hp: 44, hue: '#e8b34b', glyph: '👻', scale: 1.0,
    flavor: 'It rings for the drowned. Tonight it rings for you.',
    moves: [
      { kind: 'debuff', vuln: 1, label: 'Toll' },
      { kind: 'attack', dmg: 12, label: 'Peal' },
      { kind: 'attack', dmg: 6, hits: 2, label: 'Chime' },
    ],
  },
  // ---- elite ----
  sunkenAbbot: {
    name: 'The Sunken Abbot', hp: 92, hue: '#e5484d', glyph: '🦑', scale: 1.28, elite: true,
    flavor: 'He chose the flood. The flood, politely, chose him back.',
    moves: [
      { kind: 'attack', dmg: 11, label: 'Censure' },
      { kind: 'buff', strength: 3, label: 'Sermon' },
      { kind: 'attack', dmg: 7, hits: 3, label: 'Tentacles' },
      { kind: 'defend', block: 16, label: 'Aegis' },
    ],
  },
  // ---- boss ----
  motherOfBells: {
    name: 'Mother of Bells', hp: 150, hue: '#ff7a3c', glyph: '🔱', scale: 1.45, boss: true,
    flavor: 'Every bell in the reliquary is her child. Silence her, or join the choir.',
    moves: [
      { kind: 'debuff', vuln: 1, weak: 1, label: 'First Toll' },
      { kind: 'attack', dmg: 14, label: 'Grand Peal' },
      { kind: 'attack', dmg: 8, hits: 3, label: 'Carillon' },
      { kind: 'buff', strength: 3, label: 'Resonance' },
      { kind: 'attack', dmg: 19, label: 'Death Knell' },
      { kind: 'defend', block: 20, label: 'Bronze Veil' },
    ],
  },
};

// Encounter tables by depth: early rooms are gentle, deep rooms bite.
export const ENCOUNTERS = {
  combat: [
    ['mirePup'], ['mirePup', 'mirePup'], ['hollowCantor'], ['inkEel'],
    ['mirePup', 'hollowCantor'], ['rustGolem'], ['bellWraith'],
    ['inkEel', 'mirePup'], ['hollowCantor', 'bellWraith'], ['rustGolem', 'mirePup'],
  ],
  elite: [['sunkenAbbot'], ['sunkenAbbot', 'mirePup']],
  boss: [['motherOfBells']],
};

export function intentOf(enemy) {
  const move = ENEMIES[enemy.id].moves[enemy.moveIndex % ENEMIES[enemy.id].moves.length];
  const strength = enemy.strength || 0;
  if (move.kind === 'attack') {
    const per = Math.max(0, move.dmg + strength);
    const hits = move.hits || 1;
    return { ...move, icon: '⚔️', text: hits > 1 ? `${per}×${hits}` : `${per}`,
             desc: `Intends to attack for ${per}${hits > 1 ? ` damage ${hits} times` : ' damage'} (${move.label}).` };
  }
  if (move.kind === 'defend') return { ...move, icon: '🛡️', text: `${move.block}`,
    desc: `Intends to gain ${move.block} Block (${move.label}).` };
  if (move.kind === 'buff') return { ...move, icon: '⬆️', text: `+${move.strength} STR`,
    desc: `Intends to gain ${move.strength} Strength (${move.label}).` };
  const bits = [];
  if (move.weak) bits.push(`${move.weak} Weak`);
  if (move.vuln) bits.push(`${move.vuln} Vulnerable`);
  return { ...move, icon: '🌀', text: bits.join(' · '),
    desc: `Intends to apply ${bits.join(' and ')} to you (${move.label}).` };
}
