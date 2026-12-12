// render.js — all DOM building for Ashen Tide: backdrop, HUD, cards, fighters,
// the branching map, reward/rest/treasure panels and the deck overlay.
// Art direction: drowned teal-and-gold reliquary, CSS gradients, inline SVG
// silhouettes and emoji glyphs — zero image files, zero network requests.
import { CARDS, RELICS, defOf, cardName } from './cards.js';
import { ENEMIES, intentOf } from './enemies.js';
import { NODE_TYPES } from './map.js';

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function backdrop() {
  const bg = el('div', 'backdrop');
  bg.append(el('div', 'deep'), el('div', 'arches'), el('div', 'water'));
  for (let i = 0; i < 26; i++) {
    const mote = el('div', 'mote');
    const size = 3 + Math.random() * 7;
    mote.style.cssText = `left:${Math.random() * 100}%;bottom:${Math.random() * 30}%;` +
      `width:${size}px;height:${size}px;animation-duration:${7 + Math.random() * 9}s;` +
      `animation-delay:${-Math.random() * 12}s`;
    bg.append(mote);
  }
  return bg;
}

export function hud(run, handlers) {
  const bar = el('div', 'hud');
  bar.append(el('div', 'brand', '🏮 ASHEN TIDE'));
  bar.append(el('div', 'stat', `❤️ <b>${run.hp}</b>/${run.maxHp}`));
  bar.append(el('div', 'stat', `🪙 <b>${run.gold}</b> gold`));
  bar.append(el('div', 'stat', `🃏 <b>${run.deck.length}</b> cards`));
  if (run.floorLabel) bar.append(el('div', 'stat', `🌊 ${run.floorLabel}`));
  const relics = el('div', 'relic-row');
  for (const id of run.relics) {
    const r = el('div', 'relic', RELICS[id].icon);
    r.title = `${RELICS[id].name} — ${RELICS[id].text}`;
    relics.append(r);
  }
  bar.append(relics, el('div', 'spacer'));
  const deckBtn = el('button', '', '🃏 Deck <kbd>D</kbd>');
  deckBtn.onclick = handlers.onDeck;
  const mapBtn = el('button', '', '🗺️ Map');
  mapBtn.onclick = handlers.onMap;
  const muteBtn = el('button', '', handlers.muted ? '🔇' : '🔊');
  muteBtn.title = 'Toggle sound';
  muteBtn.onclick = handlers.onMute;
  bar.append(deckBtn, mapBtn, muteBtn);
  return bar;
}

export function cardEl(card, opts = {}) {
  const d = defOf(card);
  const node = el('div', `card ${d.type} ${d.rarity === 'rare' ? 'rare' : ''} ${opts.cls || ''}`);
  node.dataset.testid = 'card';
  node.title = `${cardName(card)} — ${d.type}, costs ${d.cost} Energy`;
  node.innerHTML =
    `<div class="cost">${d.cost}</div>` +
    `<div class="cname">${cardName(card).replace('+', '<span class="upgraded">+</span>')}</div>` +
    `<div class="cart">${d.icon}</div>` +
    `<div class="ctype">${d.rarity === 'starter' ? d.type : `${d.rarity} ${d.type}`}</div>` +
    `<div class="ctext">${d.text}</div>`;
  if (opts.onClick) node.onclick = opts.onClick;
  return node;
}

function statusChips(fighter) {
  const row = el('div', 'status-row');
  const add = (cls, text, title) => { const c = el('span', `status-chip ${cls}`, text); c.title = title; row.append(c); };
  if (fighter.strength) add('good', `💪 Strength ${fighter.strength}`, 'Deals that much extra damage per hit.');
  if (fighter.weak) add('bad', `🌀 Weak ${fighter.weak}`, 'Deals 25% less damage. Ticks down each round.');
  if (fighter.vuln) add('bad', `🎯 Vulnerable ${fighter.vuln}`, 'Takes 50% more damage. Ticks down each round.');
  return row;
}

function hpBar(hp, maxHp, cls = '') {
  const bar = el('div', `hpbar ${cls}`);
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  bar.innerHTML = `<div class="fill" style="width:${pct}%"></div><div class="hptext">❤️ ${hp} / ${maxHp}</div>`;
  return bar;
}

// A hooded lantern-keeper, drawn as layered SVG shapes.
function keeperSvg(size) {
  return `<svg width="${size}" height="${size * 1.18}" viewBox="0 0 200 236" aria-hidden="true">
    <defs><radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffe9b0" stop-opacity=".95"/>
      <stop offset="45%" stop-color="#f5a623" stop-opacity=".45"/>
      <stop offset="100%" stop-color="#f5a623" stop-opacity="0"/></radialGradient>
    <linearGradient id="cloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2e5f6e"/><stop offset="100%" stop-color="#0d2733"/></linearGradient></defs>
    <circle cx="158" cy="128" r="58" fill="url(#lampGlow)"/>
    <path d="M100 26 C64 26 48 62 50 98 L38 222 L162 222 L150 98 C152 62 136 26 100 26Z" fill="url(#cloak)" stroke="#7fd4c1" stroke-opacity=".45" stroke-width="2"/>
    <ellipse cx="100" cy="76" rx="30" ry="34" fill="#08141d"/>
    <circle cx="89" cy="74" r="4.5" fill="#ffd98a"/><circle cx="111" cy="74" r="4.5" fill="#ffd98a"/>
    <path d="M52 150 Q100 128 148 150 L152 176 Q100 156 48 176Z" fill="#e8b34b" opacity=".85"/>
    <line x1="140" y1="104" x2="158" y2="104" stroke="#c9a45c" stroke-width="5" stroke-linecap="round"/>
    <rect x="144" y="104" width="28" height="38" rx="6" fill="#2a1c08" stroke="#e8b34b" stroke-width="3"/>
    <circle cx="158" cy="123" r="10" fill="#ffdf9e"/>
    <path d="M158 112 q7 11 0 22 q-7 -11 0 -22Z" fill="#ff9a3c"/>
  </svg>`;
}

// A drowned-thing silhouette tinted per species, glyph face glowing in the dark.
function creatureSvg(enemy, size) {
  const def = ENEMIES[enemy.id];
  const gid = `g-${enemy.uid.replace(/[^a-z0-9]/gi, '')}`;
  return `<svg width="${size}" height="${size * 1.08}" viewBox="0 0 200 216" aria-hidden="true">
    <defs><radialGradient id="${gid}" cx="50%" cy="34%" r="72%">
      <stop offset="0%" stop-color="${def.hue}" stop-opacity=".95"/>
      <stop offset="58%" stop-color="${def.hue}" stop-opacity=".45"/>
      <stop offset="100%" stop-color="#060d18" stop-opacity=".92"/></radialGradient></defs>
    <path d="M100 14 C150 14 178 58 174 112 C171 156 186 188 196 208 L150 196 L128 212 L104 198 L78 212 L54 196 L8 208 C20 186 30 156 27 112 C23 58 50 14 100 14Z"
      fill="url(#${gid})" stroke="${def.hue}" stroke-opacity=".65" stroke-width="2.5"/>
    <path d="M44 44 Q26 8 8 2 Q30 34 34 58Z" fill="${def.hue}" opacity=".8"/>
    <path d="M156 44 Q174 8 192 2 Q170 34 166 58Z" fill="${def.hue}" opacity=".8"/>
    <circle cx="72" cy="88" r="8" fill="#ffe9b0"/><circle cx="128" cy="88" r="8" fill="#ffe9b0"/>
    <circle cx="72" cy="88" r="3.4" fill="#1a0d02"/><circle cx="128" cy="88" r="3.4" fill="#1a0d02"/>
    <path d="M70 138 Q100 122 130 138" stroke="#ffe9b0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>
    <text x="100" y="196" text-anchor="middle" font-size="34">${def.glyph}</text>
  </svg>`;
}

export function playerEl(run, combat) {
  const wrap = el('div', 'fighter player-fighter');
  wrap.dataset.fighter = 'player';
  const sprite = el('div', 'sprite bob', keeperSvg(174));
  sprite.append(el('div', 'shadow'));
  const plate = el('div', 'nameplate');
  plate.append(el('div', 'fname', '🏮 The Lantern Keeper'), hpBar(run.hp, run.maxHp, 'player'));
  if (combat.player.block > 0) plate.append(el('div', 'block-chip', `🛡️ Block ${combat.player.block}`));
  plate.append(statusChips(combat.player));
  wrap.append(sprite, plate);
  return wrap;
}

export function enemyEl(enemy, opts = {}) {
  const def = ENEMIES[enemy.id];
  const wrap = el('div', `fighter enemy-fighter ${enemy.dead ? 'dead' : ''} ${opts.targetable ? 'targetable' : ''}`);
  wrap.dataset.fighter = enemy.uid;
  const size = Math.round(204 * def.scale);
  const sprite = el('div', 'sprite bob', creatureSvg(enemy, size));
  sprite.style.animationDelay = `${(enemy.uid.length % 5) * 0.37}s`;
  sprite.append(el('div', 'shadow'));
  if (!enemy.dead) {
    const intent = intentOf(enemy);
    const chip = el('div', `intent ${intent.kind}`, `<span class="iicon">${intent.icon}</span> ${intent.text}`);
    chip.title = intent.desc;
    wrap.append(chip);
  }
  const plate = el('div', 'nameplate');
  plate.append(el('div', 'fname', `${def.elite ? '💀 ' : def.boss ? '🔔 ' : ''}${def.name}`),
    hpBar(enemy.hp, enemy.maxHp));
  if (enemy.block > 0) plate.append(el('div', 'block-chip', `🛡️ Block ${enemy.block}`));
  plate.append(statusChips(enemy));
  wrap.append(sprite, plate);
  if (opts.onClick) wrap.onclick = opts.onClick;
  return wrap;
}

export function mapScreen(run, map, openIds, onPick) {
  const wrap = el('div', 'map-wrap');
  wrap.append(el('div', 'map-title', '🗺️ THE DROWNED RELIQUARY'));
  wrap.append(el('div', 'map-sub',
    run.currentNode ? 'The water rises behind you. Choose the next room — there is no way back up.'
                    : 'Nine floors down, the Mother of Bells is ringing. Choose your first room.'));
  const board = el('div', 'map-board');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'edges');
  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.setAttribute('preserveAspectRatio', 'none');
  for (const row of map.rows) for (const node of row) for (const nextId of node.next) {
    const target = map.nodes[nextId];
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const travelled = node.done && target.done;
    const ahead = openIds.includes(nextId) && (node.id === run.currentNode || !run.currentNode);
    line.setAttribute('x1', node.x * 1000); line.setAttribute('y1', node.y * 1000);
    line.setAttribute('x2', target.x * 1000); line.setAttribute('y2', target.y * 1000);
    line.setAttribute('stroke', travelled ? 'rgba(45,212,191,.85)' : ahead ? 'rgba(232,179,75,.95)' : 'rgba(140,170,200,.34)');
    line.setAttribute('stroke-width', travelled || ahead ? 5 : 3);
    line.setAttribute('stroke-dasharray', travelled || ahead ? '' : '7 8');
    line.setAttribute('stroke-linecap', 'round');
    svg.append(line);
  }
  board.append(svg);
  for (const row of map.rows) for (const node of row) {
    const meta = NODE_TYPES[node.type];
    const isOpen = openIds.includes(node.id);
    const btn = el('button',
      `map-node ${node.type} ${node.done ? 'done' : ''} ${node.id === run.currentNode ? 'current' : ''} ${isOpen ? 'open' : ''}`,
      `<span class="glyph">${meta.glyph}</span><span class="nlabel">${meta.label}</span>`);
    btn.style.left = `${node.x * 100}%`;
    btn.style.top = `${node.y * 100}%`;
    btn.title = `${meta.label} — ${meta.desc}`;
    btn.dataset.nodeId = node.id;
    btn.dataset.nodeType = node.type;
    if (isOpen) btn.onclick = () => onPick(node);
    board.append(btn);
  }
  wrap.append(board);
  wrap.append(el('div', 'legend',
    Object.values(NODE_TYPES).map((t) => `<span>${t.glyph} ${t.label}</span>`).join('')));
  return wrap;
}

export function deckOverlay(run, title, sub, onClose, onPickCard = null) {
  const overlay = el('div', 'overlay');
  overlay.append(el('h2', '', title), el('div', 'sub', sub));
  const grid = el('div', 'deck-grid');
  const sorted = run.deck.slice().sort((a, b) =>
    CARDS[a.id].name.localeCompare(CARDS[b.id].name) || (a.upgraded ? 1 : -1));
  for (const card of sorted) {
    const node = cardEl(card, { cls: 'static' });
    if (onPickCard) { node.style.cursor = 'pointer'; node.onclick = () => onPickCard(card); }
    grid.append(node);
  }
  overlay.append(grid);
  const row = el('div', 'close-row');
  const close = el('button', 'btn big', onPickCard ? '← Back' : 'Close');
  close.onclick = onClose;
  row.append(close);
  overlay.append(row);
  return overlay;
}
