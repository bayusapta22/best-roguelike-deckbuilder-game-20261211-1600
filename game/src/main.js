// main.js — Ashen Tide's state machine: title → branching map → card combat →
// rewards / rest / treasure → the Mother of Bells. One run, nine floors, permadeath.
// Keyboard: 1–9 play a card, E or Space ends the turn, D views the deck, Esc cancels.
import { CARDS, RELICS, REWARD_POOL, STARTER_DECK, defOf, cardName, needsTarget } from './cards.js';
import { ENEMIES } from './enemies.js';
import { buildMap, openNodes } from './map.js';
import { PLAYER_MAX_HP, startCombat, playCard, endTurn, canPlay, livingEnemies, fightSpoils } from './combat.js';
import { backdrop, hud, cardEl, playerEl, enemyEl, mapScreen, deckOverlay, el } from './render.js';
import { makeRng, seedFromUrl } from './rng.js';
import { playSound, setMuted, isMuted } from './sound.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const seed = seedFromUrl();
let rng = makeRng(seed);
let run = null;          // persistent run state (hp, deck, relics, map…)
let combat = null;       // active fight, if any
let screen = 'title';    // title | map | combat | reward | rest | treasure | victory | defeat
let selected = -1;       // hand index awaiting a target
let busy = false;        // enemy-turn animation lock
let logLines = [];
let pendingReward = null;
let overlay = null;      // 'deck' | 'map' | 'upgrade' | null

function newRun() {
  rng = makeRng(seed);
  run = {
    hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, gold: 35,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [], map: buildMap(rng), currentNode: null, depth: 0,
    floorLabel: 'The entrance', nodeType: null,
    stats: { fightsWon: 0, cardsTaken: 0, turns: 0, goldEarned: 0 },
  };
  combat = null; selected = -1; logLines = []; pendingReward = null; overlay = null;
}

function announce(text) { status.textContent = text; }

function frame(content) {
  app.innerHTML = '';
  app.append(backdrop());
  const scr = el('div', 'screen');
  if (run && screen !== 'title') {
    scr.append(hud(run, {
      muted: isMuted(),
      onDeck: () => { overlay = overlay === 'deck' ? null : 'deck'; render(); },
      onMap: () => { overlay = overlay === 'map' ? null : 'map'; render(); },
      onMute: () => { setMuted(!isMuted()); render(); },
    }));
  }
  scr.append(content);
  app.append(scr);
  if (overlay === 'deck') {
    app.append(deckOverlay(run, '🃏 YOUR DECK',
      `${run.deck.length} cards — every fight you win can grow it.`,
      () => { overlay = null; render(); }));
  } else if (overlay === 'map') {
    const ov = el('div', 'overlay');
    ov.append(mapScreen(run, run.map, [], () => {}));
    const row = el('div', 'close-row');
    const close = el('button', 'btn big', 'Close');
    close.onclick = () => { overlay = null; render(); };
    row.append(close); ov.append(row);
    app.append(ov);
  } else if (overlay === 'upgrade') {
    app.append(deckOverlay(run, '🔨 UPGRADE A CARD', 'Choose a card to strengthen for the rest of the run.',
      () => { overlay = null; render(); },
      (card) => {
        if (card.upgraded) return;
        card.upgraded = true;
        playSound('power');
        overlay = null;
        finishNode();
      }));
  }
}

/* ---------------- title ---------------- */
function renderTitle() {
  const wrap = el('div', 'title-wrap');
  wrap.append(el('div', 'title-lantern', '🏮'));
  wrap.append(el('h1', 'game-title', 'ASHEN TIDE'));
  wrap.append(el('p', 'tagline',
    'The reliquary drowned a century ago, but its bells still ring under the water. ' +
    'Carry the last lantern down nine floors, build your deck from what the deep gives up, ' +
    'and silence the Mother of Bells — or join her choir.'));
  const begin = el('button', 'btn big', '⚔️ Begin the Descent');
  begin.onclick = () => { playSound('click'); newRun(); screen = 'map'; render(); };
  wrap.append(begin);
  const howto = el('div', 'howto');
  howto.innerHTML = `
    <div class="tile"><h3>🃏 BUILD YOUR DECK</h3><p>Draw <b>5 cards</b> a turn, spend <b>3 Energy</b> ⚡.
      Win fights to draft new cards, rest to upgrade them, and claim relics that bend the rules.</p></div>
    <div class="tile"><h3>👁️ READ THE INTENT</h3><p>Every enemy telegraphs its next move — ⚔️ attack,
      🛡️ block, ⬆️ buff, 🌀 curse. Block the big hits, punish the buffs, race the rest.</p></div>
    <div class="tile"><h3>🗺️ CHOOSE YOUR ROUTE</h3><p>Nine floors of branching rooms: fights, elites,
      rests and treasure. Every path ends at the 🔔 Mother of Bells. Death is permanent.</p></div>`;
  wrap.append(howto);
  wrap.append(el('div', 'keys-hint',
    `Mouse or keys <kbd>1</kbd>–<kbd>9</kbd> play cards · <kbd>E</kbd> end turn · <kbd>D</kbd> deck · seed ${seed}`));
  frame(wrap);
  announce('Ashen Tide. Press Begin the Descent to start a run.');
}

/* ---------------- map ---------------- */
function renderMap() {
  frame(mapScreen(run, run.map, openNodes(run.map, run.currentNode), enterNode));
  announce('Map of the drowned reliquary. Choose a glowing room.');
}

function enterNode(node) {
  playSound('click');
  run.currentNode = node.id;
  run.depth = node.depth;
  run.nodeType = node.type;
  run.floorLabel = `Floor ${node.depth + 1} of 9`;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const started = startCombat(run, node.type, rng);
    combat = started.combat;
    logLines = [];
    selected = -1;
    screen = 'combat';
    render();
    applyEvents(started.events);
  } else if (node.type === 'rest') { screen = 'rest'; render(); }
  else if (node.type === 'reward') { screen = 'treasure'; render(); }
}

function finishNode() {
  if (run.currentNode) run.map.nodes[run.currentNode].done = true;
  combat = null; pendingReward = null; selected = -1;
  screen = 'map';
  render();
}

/* ---------------- combat ---------------- */
function renderCombat() {
  const wrap = el('div', 'screen');
  wrap.style.flex = '1'; wrap.style.minHeight = '0';
  const arena = el('div', 'arena');
  const playerSide = el('div', 'player-side');
  playerSide.append(playerEl(run, combat));
  const enemySide = el('div', 'enemy-side');
  const targeting = selected >= 0;
  for (const enemy of combat.enemies) {
    enemySide.append(enemyEl(enemy, {
      targetable: targeting && !enemy.dead,
      onClick: () => { if (targeting && !enemy.dead) doPlayCard(selected, enemy.uid); },
    }));
  }
  arena.append(playerSide, enemySide);
  wrap.append(arena);

  const zone = el('div', 'hand-zone');
  if (targeting) zone.append(el('div', 'target-hint',
    `🎯 Choose a target for ${cardName(combat.hand[selected])} — or press Esc to cancel`));
  const orb = el('div', 'energy-orb');
  const pips = Array.from({ length: combat.maxEnergy }, (_, i) =>
    `<i class="${i < combat.energy ? '' : 'spent'}"></i>`).join('');
  orb.innerHTML = `<div class="enum">${combat.energy}/${combat.maxEnergy}</div>` +
    `<div class="elabel">ENERGY</div><div class="energy-pips">${pips}</div>`;
  orb.title = 'Energy: spent to play cards, refilled each turn.';
  zone.append(orb);

  const deckPile = el('button', 'pile deck',
    `<span class="picon">🃏</span><span class="pcount">${combat.drawPile.length}</span><span class="plabel">DRAW PILE</span>`);
  deckPile.title = 'Cards left to draw. Click to view your whole deck.';
  deckPile.onclick = () => { overlay = 'deck'; render(); };
  const discardPile = el('button', 'pile discard',
    `<span class="picon">🗑️</span><span class="pcount">${combat.discardPile.length}</span><span class="plabel">DISCARD</span>`);
  discardPile.title = 'Played and discarded cards. Shuffled back when the draw pile empties.';
  discardPile.onclick = () => { overlay = 'deck'; render(); };
  zone.append(deckPile, discardPile);

  const endBtn = el('button', 'end-turn', 'End Turn ▶');
  endBtn.disabled = busy || combat.over;
  endBtn.title = 'Discard your hand; enemies act on their telegraphed intents. (E)';
  endBtn.onclick = doEndTurn;
  zone.append(endBtn);

  const log = el('div', 'log-feed');
  for (const line of logLines.slice(-4)) log.append(el('div', '', line));
  zone.append(log);

  const hand = el('div', 'hand');
  const n = combat.hand.length;
  combat.hand.forEach((card, i) => {
    const playable = canPlay(combat, card) && !busy;
    const node = cardEl(card, {
      cls: `${playable ? '' : 'unplayable'} ${i === selected ? 'selected' : ''}`,
      onClick: () => clickCard(i),
    });
    const tilt = n > 1 ? (i - (n - 1) / 2) * 4.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    node.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    node.style.zIndex = String(i + 1);
    hand.append(node);
  });
  zone.append(hand);
  wrap.append(zone);
  frame(wrap);
  const foes = livingEnemies(combat).map((e) => `${ENEMIES[e.id].name} ${e.hp} HP`).join(', ');
  announce(`Combat turn ${combat.turn}. You: ${run.hp} HP, ${combat.energy} energy, ${combat.hand.length} cards. Enemies: ${foes}.`);
}

function clickCard(index) {
  if (busy || combat.over) return;
  const card = combat.hand[index];
  if (!canPlay(combat, card)) { playSound('hurt'); return; }
  if (selected === index) { selected = -1; render(); return; }
  const foes = livingEnemies(combat);
  if (needsTarget(card) && foes.length > 1) {
    selected = index;
    playSound('click');
    render();
  } else {
    doPlayCard(index, foes[0] && foes[0].uid);
  }
}

function doPlayCard(index, targetUid) {
  selected = -1;
  const events = playCard(run, combat, index, targetUid, rng);
  render();
  applyEvents(events);
  afterCombatAction();
}

function doEndTurn() {
  if (busy || combat.over) return;
  selected = -1;
  busy = true;
  run.stats.turns += 1;
  render();
  showBanner('🌊 Enemy turn');
  setTimeout(() => {
    const events = endTurn(run, combat, rng);
    busy = false;
    render();
    applyEvents(events);
    afterCombatAction();
  }, 620);
}

function afterCombatAction() {
  if (!combat.over) return;
  busy = true;
  setTimeout(() => {
    busy = false;
    if (!combat.won) { screen = 'defeat'; render(); return; }
    run.stats.fightsWon += 1;
    if (combat.nodeType === 'boss') { screen = 'victory'; playSound('win'); render(); return; }
    // Relic first after an elite, then the card draft.
    pendingReward = fightSpoils(run, combat, rng, REWARD_POOL, CARDS);
    run.gold += pendingReward.gold;
    run.stats.goldEarned += pendingReward.gold;
    const heal = run.relics.reduce((s, r) => s + (RELICS[r].healAfterFight || 0), 0);
    if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
    playSound('coin');
    screen = combat.nodeType === 'elite' ? 'treasure' : 'reward';
    if (screen === 'treasure') pendingReward.fromElite = true;
    render();
  }, 1050);
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'log') logLines.push(ev.text);
    else if (ev.kind === 'sound') playSound(ev.name);
    else if (ev.kind === 'banner') showBanner(ev.text);
    else if (ev.kind === 'hit') {
      shakeFighter(ev.target);
      floatText(ev.target, ev.amount > 0 ? `-${ev.amount}` : 'Blocked!', ev.amount > 0 ? 'hurt' : 'blocked');
    } else if (ev.kind === 'float') floatText(ev.target, ev.text, ev.cls || '');
  }
  const log = app.querySelector('.log-feed');
  if (log) {
    log.innerHTML = '';
    for (const line of logLines.slice(-4)) log.append(el('div', '', line));
  }
}

function fighterNode(uid) { return app.querySelector(`[data-fighter="${uid}"]`); }
function shakeFighter(uid) {
  const node = fighterNode(uid);
  if (!node) return;
  node.classList.remove('hit');
  void node.offsetWidth;
  node.classList.add('hit');
  setTimeout(() => node.classList.remove('hit'), 420);
}
function floatText(uid, text, cls) {
  const node = fighterNode(uid);
  if (!node) return;
  const rect = node.getBoundingClientRect();
  const num = el('div', `float-num ${cls}`, text);
  num.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
  num.style.top = `${rect.top + 30}px`;
  num.style.position = 'fixed';
  app.append(num);
  setTimeout(() => num.remove(), 1100);
}
function showBanner(text) {
  const banner = el('div', 'turn-banner', text);
  app.append(banner);
  setTimeout(() => banner.remove(), 1180);
}

/* ---------------- reward / rest / treasure ---------------- */
function unownedRelics() { return Object.keys(RELICS).filter((id) => !run.relics.includes(id)); }

function renderReward() {
  const wrap = el('div', 'center-panel');
  wrap.append(el('h2', '', '🏆 VICTORY'));
  wrap.append(el('div', 'gold-line', `🪙 +${pendingReward.gold} gold &nbsp;·&nbsp; ❤️ ${run.hp}/${run.maxHp} HP`));
  wrap.append(el('p', 'flavor', 'The water gives up something it was keeping. Add one card to your deck — or travel light and skip.'));
  const row = el('div', 'reward-row');
  for (const id of pendingReward.choices) {
    row.append(cardEl({ id, upgraded: false }, {
      cls: 'static',
      onClick: () => {
        run.deck.push({ id, upgraded: false });
        run.stats.cardsTaken += 1;
        playSound('power');
        finishNode();
      },
    }));
  }
  wrap.append(row);
  const skip = el('button', 'btn', 'Skip — keep the deck lean');
  skip.onclick = () => { playSound('click'); finishNode(); };
  wrap.append(skip);
  frame(wrap);
  announce(`Victory. Choose one of ${pendingReward.choices.length} cards, or skip.`);
}

function renderTreasure() {
  const fromElite = pendingReward && pendingReward.fromElite;
  const wrap = el('div', 'center-panel');
  wrap.append(el('h2', '', fromElite ? '💀 ELITE SLAIN' : '🎁 RELIQUARY NICHE'));
  wrap.append(el('p', 'flavor', fromElite
    ? 'The Abbot’s hoard spills across the wet stone. Claim a relic, then draft your card.'
    : 'Something glints in the niche, untouched by the flood. Choose one relic.'));
  const choices = rng.shuffle(unownedRelics()).slice(0, 3);
  const row = el('div', 'choice-row');
  if (choices.length === 0) {
    row.append(choiceCard('🪙', 'Sunken Gold', 'Every relic is already yours. Take 50 gold instead.',
      () => { run.gold += 50; afterTreasure(); }));
  }
  for (const id of choices) {
    row.append(choiceCard(RELICS[id].icon, RELICS[id].name, RELICS[id].text, () => {
      run.relics.push(id);
      playSound('power');
      afterTreasure();
    }));
  }
  if (!fromElite) {
    row.append(choiceCard('🪙', 'Sunken Gold', 'Leave the relics. Take 45 gold instead.',
      () => { run.gold += 45; playSound('coin'); afterTreasure(); }));
  }
  wrap.append(row);
  frame(wrap);
  announce('Choose a relic.');
}
function afterTreasure() {
  if (pendingReward && pendingReward.fromElite) { screen = 'reward'; render(); }
  else finishNode();
}

function choiceCard(icon, title, text, onClick) {
  const btn = el('button', 'choice',
    `<div class="cicon">${icon}</div><h3>${title}</h3><p>${text}</p>`);
  btn.onclick = onClick;
  return btn;
}

function renderRest() {
  const healAmount = Math.round(run.maxHp * 0.3);
  const canUpgrade = run.deck.some((c) => !c.upgraded);
  const wrap = el('div', 'center-panel');
  wrap.append(el('h2', '', '🔥 A DRY ALCOVE'));
  wrap.append(el('p', 'flavor',
    'For once, the water stops at the threshold. Your lantern steadies. ' +
    'Rest and mend, or spend the quiet sharpening a card — the bells are getting louder.'));
  const row = el('div', 'choice-row');
  row.append(choiceCard('🛌', 'Rest', `Heal <b>${healAmount} HP</b> (now ${run.hp}/${run.maxHp}).`, () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmount);
    playSound('skill');
    finishNode();
  }));
  if (canUpgrade) {
    row.append(choiceCard('🔨', 'Upgrade', 'Strengthen one card in your deck for the rest of the run.', () => {
      overlay = 'upgrade';
      render();
    }));
  }
  wrap.append(row);
  frame(wrap);
  announce('Rest site. Heal or upgrade a card.');
}

/* ---------------- run end ---------------- */
function renderEnd(won) {
  const wrap = el('div', 'center-panel');
  wrap.append(el('div', 'title-lantern', won ? '🔔' : '💀'));
  wrap.append(el('h2', '', won ? 'THE BELLS FALL SILENT' : 'THE TIDE TAKES YOU'));
  wrap.append(el('p', 'flavor', won
    ? 'The Mother of Bells sinks without a sound, and for the first time in a century the water is only water. ' +
      'You climb toward a grey dawn, lantern still burning. The reliquary keeps its dead — but not you.'
    : `Your lantern gutters out on floor ${run.depth + 1}. Somewhere below, a new bell begins to ring — ` +
      'small, bright, and unmistakably yours.'));
  const stats = el('div', 'end-stats');
  const tile = (num, lbl) => `<div class="tile"><div class="num">${num}</div><div class="lbl">${lbl}</div></div>`;
  stats.innerHTML =
    tile(run.depth + 1, 'Floors descended') + tile(run.stats.fightsWon, 'Fights won') +
    tile(run.deck.length, 'Cards in deck') + tile(run.relics.length, 'Relics claimed') +
    tile(run.gold, 'Gold carried');
  wrap.append(stats);
  const again = el('button', 'btn big', '🏮 Descend Again');
  again.onclick = () => { newRun(); screen = 'map'; render(); };
  wrap.append(again);
  frame(wrap);
  announce(won ? 'Victory. The bells fall silent.' : 'Defeat. The tide takes you.');
}

/* ---------------- dispatch / input ---------------- */
function render() {
  if (screen === 'title') renderTitle();
  else if (screen === 'map') renderMap();
  else if (screen === 'combat') renderCombat();
  else if (screen === 'reward') renderReward();
  else if (screen === 'treasure') renderTreasure();
  else if (screen === 'rest') renderRest();
  else if (screen === 'victory') renderEnd(true);
  else if (screen === 'defeat') renderEnd(false);
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (overlay) { overlay = null; render(); }
    else if (selected >= 0) { selected = -1; render(); }
    return;
  }
  if (!run || screen === 'title') return;
  if (ev.key === 'd' || ev.key === 'D') { overlay = overlay === 'deck' ? null : 'deck'; render(); return; }
  if (screen !== 'combat' || overlay) return;
  if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); doEndTurn(); }
  const idx = Number(ev.key) - 1;
  if (idx >= 0 && idx < combat.hand.length) clickCard(idx);
});

// Screenshot/demo hooks (same idea as the kit starter's ?shot= states): jump straight
// to a representative mid-run moment. Normal play never touches these.
function applyShotHook() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return false;
  newRun();
  if (shot === 'map') {
    // A run in progress: two floors cleared, deck and relics grown.
    run.deck.push({ id: 'tideSurge', upgraded: true }, { id: 'cinderBloom', upgraded: false },
      { id: 'ironPsalter', upgraded: false }, { id: 'mothSwarm', upgraded: false });
    run.relics.push('brassCompass', 'emberHeart');
    run.gold = 128; run.hp = 54;
    const first = run.map.rows[0][0];
    first.done = true; run.currentNode = first.id; run.depth = 0;
    run.floorLabel = 'Floor 1 of 9';
    screen = 'map';
  } else if (shot === 'combat' || shot === 'boss') {
    run.deck.push({ id: 'tideSurge', upgraded: true }, { id: 'cinderBloom', upgraded: false },
      { id: 'anchorDrop', upgraded: false }, { id: 'secondWind', upgraded: false },
      { id: 'stormLantern', upgraded: false });
    run.relics.push('brassCompass', 'oilFlask');
    run.gold = 164; run.hp = shot === 'boss' ? 47 : 61;
    const node = shot === 'boss' ? run.map.rows[8][0] : { id: 'shot', type: 'combat', depth: 3 };
    run.currentNode = node.id; run.depth = node.depth; run.nodeType = node.type;
    run.floorLabel = `Floor ${node.depth + 1} of 9`;
    const started = startCombat(run, node.type, rng);
    combat = started.combat;
    screen = 'combat';
    render();
    applyEvents(started.events);
    return true;
  } else if (shot === 'reward') {
    run.deck.push({ id: 'tideSurge', upgraded: false });
    run.relics.push('pilgrimShell');
    run.gold = 96; run.hp = 58; run.depth = 2; run.floorLabel = 'Floor 3 of 9';
    pendingReward = { gold: 21, choices: ['stormLantern', 'cinderBloom', 'ripCurrent'] };
    screen = 'reward';
  } else return false;
  render();
  return true;
}

if (!applyShotHook()) render();
window.__ashen = { get run() { return run; }, get combat() { return combat; }, get screen() { return screen; } };
