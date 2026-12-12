// combat.js — turn-based card combat. The player draws 5, spends 3 Energy, then every
// living enemy performs the intent it telegraphed. Statuses: Strength (+damage per hit),
// Weak (deal 25% less), Vulnerable (take 50% more), Block (absorbs damage, resets each
// of your turns). Every action returns events so the renderer can animate and log it.
import { defOf, cardName, RELICS } from './cards.js';
import { ENEMIES, ENCOUNTERS, intentOf } from './enemies.js';

export const PLAYER_MAX_HP = 72;
export const ENERGY_PER_TURN = 3;
export const DRAW_PER_TURN = 5;

export function startCombat(run, nodeType, rng) {
  const table = ENCOUNTERS[nodeType] || ENCOUNTERS.combat;
  // Deeper plain fights draw from the nastier half of the table.
  const pool = nodeType === 'combat' && run.depth >= 4 ? table.slice(4) : table;
  const ids = pool[rng.int(pool.length)];
  const enemies = ids.map((id, i) => ({
    uid: `${id}-${i}`, id, hp: ENEMIES[id].hp + rng.range(-3, 3), maxHp: 0,
    block: 0, strength: 0, weak: 0, vuln: 0, moveIndex: rng.int(ENEMIES[id].moves.length),
  }));
  for (const e of enemies) e.maxHp = e.hp;

  const relicSum = (key) => run.relics.reduce((s, r) => s + (RELICS[r][key] || 0), 0);
  const combat = {
    nodeType, enemies, turn: 0, over: false, won: false,
    player: { block: relicSum('startBlock'), strength: relicSum('startStrength'), weak: 0, vuln: 0 },
    energy: 0, maxEnergy: ENERGY_PER_TURN,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    firstTurnEnergy: relicSum('firstTurnEnergy'), firstTurnDraw: relicSum('firstTurnDraw'),
  };
  const events = [{ kind: 'log', text: enemies.map((e) => ENEMIES[e.id].name).join(' and ') +
    (enemies.length > 1 ? ' rise from the water.' : ' rises from the water.') }];
  events.push(...beginPlayerTurn(run, combat, rng));
  return { combat, events };
}

export function beginPlayerTurn(run, combat, rng) {
  combat.turn += 1;
  combat.player.block = combat.turn === 1 ? combat.player.block : 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 ? combat.firstTurnEnergy : 0);
  const events = [{ kind: 'banner', text: combat.turn === 1 ? '⚔️ FIGHT!' : `Turn ${combat.turn}` }];
  events.push(...drawCards(combat, DRAW_PER_TURN + (combat.turn === 1 ? combat.firstTurnDraw : 0), rng));
  return events;
}

export function drawCards(combat, n, rng) {
  const events = [];
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'log', text: 'Discard pile shuffled back into the deck.' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
  return events;
}

// Damage after Strength / Weak / Vulnerable, before Block.
function modifiedDamage(base, attacker, defender) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function dealToEnemy(combat, enemy, base, events) {
  const dmg = modifiedDamage(base, combat.player, enemy);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  events.push({ kind: 'hit', target: enemy.uid, amount: through, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    events.push({ kind: 'log', text: `${ENEMIES[enemy.id].name} sinks beneath the tide.` });
  }
}

function dealToPlayer(run, combat, enemy, base, events) {
  const dmg = modifiedDamage(base, enemy, combat.player);
  const blocked = Math.min(combat.player.block, dmg);
  combat.player.block -= blocked;
  const through = dmg - blocked;
  run.hp -= through;
  events.push({ kind: 'hit', target: 'player', amount: through, blocked });
}

export function livingEnemies(combat) { return combat.enemies.filter((e) => !e.dead); }

export function canPlay(combat, card) {
  return !combat.over && defOf(card).cost <= combat.energy;
}

// Play hand[index] at targetUid (ignored for AoE / self cards). Returns events.
export function playCard(run, combat, index, targetUid, rng) {
  const card = combat.hand[index];
  if (!card || !canPlay(combat, card)) return [];
  const d = defOf(card);
  combat.energy -= d.cost;
  combat.hand.splice(index, 1);
  const events = [{ kind: 'log', text: `You play ${cardName(card)}.` }, { kind: 'sound', name: d.type }];
  const targets = d.aoe ? livingEnemies(combat)
    : livingEnemies(combat).filter((e) => e.uid === targetUid);
  const fallback = livingEnemies(combat)[0];
  const hits = d.hits || 1;
  if (d.dmg) for (let h = 0; h < hits; h++)
    for (const t of (targets.length ? targets : [fallback]).filter(Boolean)) dealToEnemy(combat, t, d.dmg, events);
  if (d.vuln) for (const t of (targets.length ? targets : [fallback]).filter(Boolean)) {
    t.vuln += d.vuln; events.push({ kind: 'log', text: `${ENEMIES[t.id].name} is Vulnerable (${t.vuln}).` });
  }
  if (d.weak) for (const t of (targets.length ? targets : [fallback]).filter(Boolean)) {
    t.weak += d.weak; events.push({ kind: 'log', text: `${ENEMIES[t.id].name} is Weak (${t.weak}).` });
  }
  if (d.block) { combat.player.block += d.block; events.push({ kind: 'float', target: 'player', text: `🛡️ +${d.block}`, cls: 'blocked' }); }
  if (d.blockPerEnemy) {
    const gain = d.blockPerEnemy * livingEnemies(combat).length;
    combat.player.block += gain;
    events.push({ kind: 'float', target: 'player', text: `🛡️ +${gain}`, cls: 'blocked' });
  }
  if (d.strength) { combat.player.strength += d.strength; events.push({ kind: 'float', target: 'player', text: `💪 +${d.strength}`, cls: 'heal' }); }
  if (d.energy) { combat.energy += d.energy; events.push({ kind: 'float', target: 'player', text: `⚡ +${d.energy}`, cls: 'heal' }); }
  if (d.heal) {
    const healed = Math.min(run.maxHp - run.hp, d.heal);
    run.hp += healed;
    events.push({ kind: 'float', target: 'player', text: `+${healed} HP`, cls: 'heal' });
  }
  if (d.draw) events.push(...drawCards(combat, d.draw, rng));
  (d.exhaust ? combat.exhaustPile : combat.discardPile).push(card);
  events.push(...checkEnd(run, combat));
  return events;
}

// End the player's turn: hand is discarded, enemies act on their telegraphed intents,
// statuses tick down, and a fresh turn begins (unless the run just ended).
export function endTurn(run, combat, rng) {
  if (combat.over) return [];
  const events = [{ kind: 'banner', text: 'Enemy turn' }];
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of livingEnemies(combat)) {
    const intent = intentOf(enemy);
    enemy.block = 0;
    events.push({ kind: 'log', text: `${ENEMIES[enemy.id].name}: ${intent.label}.` });
    if (intent.kind === 'attack') {
      for (let h = 0; h < (intent.hits || 1); h++) dealToPlayer(run, combat, enemy, intent.dmg, events);
      events.push({ kind: 'sound', name: 'hurt' });
    } else if (intent.kind === 'defend') {
      enemy.block += intent.block;
      events.push({ kind: 'float', target: enemy.uid, text: `🛡️ +${intent.block}`, cls: 'blocked' });
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.strength;
      events.push({ kind: 'float', target: enemy.uid, text: `💪 +${intent.strength}`, cls: 'heal' });
    } else if (intent.kind === 'debuff') {
      if (intent.weak) combat.player.weak += intent.weak;
      if (intent.vuln) combat.player.vuln += intent.vuln;
      events.push({ kind: 'float', target: 'player', text: intent.text, cls: 'hurt' });
    }
    enemy.moveIndex += 1;
    if (run.hp <= 0) break;
  }
  // Statuses decay at the end of the round they were suffered through.
  for (const e of combat.enemies) { e.weak = Math.max(0, e.weak - 1); e.vuln = Math.max(0, e.vuln - 1); }
  combat.player.weak = Math.max(0, combat.player.weak - 1);
  combat.player.vuln = Math.max(0, combat.player.vuln - 1);
  events.push(...checkEnd(run, combat));
  if (!combat.over) events.push(...beginPlayerTurn(run, combat, rng));
  return events;
}

function checkEnd(run, combat) {
  if (combat.over) return [];
  if (run.hp <= 0) {
    run.hp = 0; combat.over = true; combat.won = false;
    return [{ kind: 'banner', text: '💀 THE TIDE TAKES YOU' }, { kind: 'sound', name: 'lose' }];
  }
  if (livingEnemies(combat).length === 0) {
    combat.over = true; combat.won = true;
    return [{ kind: 'banner', text: '🏆 VICTORY!' }, { kind: 'sound', name: 'win' }];
  }
  return [];
}

// Post-fight spoils: gold always, card choices weighted by rarity (elites/boss pay better).
export function fightSpoils(run, combat, rng, rewardPool, cards) {
  const bonusGold = run.relics.reduce((s, r) => s + (RELICS[r].bonusGold || 0), 0);
  const gold = (combat.nodeType === 'elite' ? rng.range(38, 55)
    : combat.nodeType === 'boss' ? rng.range(90, 120) : rng.range(14, 26)) + bonusGold;
  const rollRarity = () => {
    const r = rng.next();
    if (combat.nodeType === 'elite' || combat.nodeType === 'boss') return r < 0.45 ? 'rare' : r < 0.85 ? 'uncommon' : 'common';
    return r < 0.08 ? 'rare' : r < 0.42 ? 'uncommon' : 'common';
  };
  const choices = [];
  let guard = 0;
  while (choices.length < 3 && guard++ < 60) {
    const rarity = rollRarity();
    const candidates = rewardPool.filter((id) => cards[id].rarity === rarity && !choices.includes(id));
    if (candidates.length) choices.push(rng.pick(candidates));
  }
  return { gold, choices };
}
