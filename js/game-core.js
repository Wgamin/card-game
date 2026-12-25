let cards = [], playerHp = 20, wave = 1, playerHand = [];
let enemySlots = Array(5).fill(null), playerSlots = Array(5).fill(null);
let isGameOver = false, draggedCardIndex = null, selectedSlotIndex = null;
let playerGraveyard = [], enemyGraveyard = [], turn = 1;
let turnRole = 'attack'; // 'attack': bạn tấn công / quái phòng thủ | 'defend': quái tấn công / bạn phòng thủ
const $id = id => document.getElementById(id);
const cardKey = c => String(c?.id ?? `${c?.name}-${c?.base ?? c?.score}`);
const graveyardKeys = new Set();
const alive = () => cards.filter(c => !graveyardKeys.has(cardKey(c)));
const randomCard = () => { const p = alive(); return p[Math.floor(Math.random() * p.length)]; };
const ENEMY_IMAGE = './asset/enemy/image.png';
function getRiskModifier() {
  const pending = MemeStorage.getPendingBet();
  const state = MemeStorage.getRunState();
  if (!pending || !state || state.runId !== pending.runId) {
    return { finalWaveBonusScore: 0, enemyEffectChance: 1 };
  }
  return {
    finalWaveBonusScore: Number(state.selectedOption?.finalWaveBonusScore) || 0,
    enemyEffectChance: Number(state.selectedOption?.enemyEffectChance) || 1
  };
}

function ensurePendingBet() {
  let pending = MemeStorage.getPendingBet();
  if (pending) return pending;

  const presetDeckId = localStorage.getItem('preset_deck_id') || '';
  const deck = (JSON.parse(localStorage.getItem('gacha_decks')) || [])
    .find(item => String(item.id) === String(presetDeckId));
  if (!deck) return null;

  pending = {
    runId: MemeStorage.createRunId(),
    deckId: String(deck.id),
    stake: 0,
    baseReward: 30,
    createdAt: Date.now()
  };
  MemeStorage.setPendingBet(pending);
  MemeStorage.clearRunState();
  return pending;
}

function startGame() {
  const pending = ensurePendingBet();
  if (!pending) {
    alert('Không tìm thấy dữ liệu cược hoặc bộ bài sẵn.');
    window.location.href = 'index.html';
    return;
  }
  const deck = (JSON.parse(localStorage.getItem('gacha_decks')) || [])
    .find(item => String(item.id) === String(pending.deckId));
  cards = (JSON.parse(localStorage.getItem('gacha_cards')) || [])
    .filter(c => c && deck && String(c.deckId) === String(pending.deckId));
  const deckError = getBattleDeckError(cards);
  if (deckError) {
    alert(deckError);
    window.location.href = 'index.html';
    return;
  }
  playerHp = 20; wave = 1; isGameOver = false;
  selectedSlotIndex = null;
  playerSlots = Array(5).fill(null);
  playerGraveyard = []; enemyGraveyard = []; graveyardKeys.clear(); turn = 1;
  turnRole = 'attack';
  drawPile = shuffle(cards.map(fresh)); discardPile = []; playerHand = [];
  const runState = MemeStorage.getRunState();
  const isRiskMatch = Boolean(
    runState &&
    runState.runId === pending.runId &&
    runState.step > 0
  );
  wavesForMatch = isRiskMatch ? 5 : 1;
  $id('match-count').textContent =
    isRiskMatch
      ? String(runState.step + 1)
      : '1';
  $id('wave-total').textContent = wavesForMatch;
  BattleHistory.reset();
  BattleHistory.record('match_start', {
    phase: 'setup',
    side: 'system',
    value: wavesForMatch,
    meta: { deckId: String(pending.deckId), deckName: deck?.name || '', wavesForMatch, isRiskMatch },
    text: `Bắt đầu ván ${$id('match-count').textContent} với bộ "${deck?.name || 'Không rõ'}" (${wavesForMatch} vòng quái).`
  });
  spawnEnemies(); drawHand(); updateUI();
  setLog('⚔️ Lượt 1 (TẤN CÔNG): Kéo bài vào ô đối diện quái để đối kháng (Điểm trừ đồng thời), rồi bấm TẤN CÔNG!');
}
function spawnEnemies() {
  enemySlots = Array(5).fill(null);
  const enemyPool = alive();
  const fallbackEnemy = {
    id: 'fallback-enemy',
    name: 'Quái Bóng Đêm',
    score: 2,
    base: 2,
    image: ENEMY_IMAGE
  };
  const modifier = getRiskModifier();
  const count = Math.max(1, Math.floor(Math.random() * 4) + 2);
  [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, count).forEach(i => {
    const c = enemyPool.length
      ? enemyPool[Math.floor(Math.random() * enemyPool.length)]
      : fallbackEnemy;
    const finalBonus = wave === wavesForMatch
      ? 3 + modifier.finalWaveBonusScore
      : 0;
    const hp = Number(c.score) + finalBonus;
    enemySlots[i] = {
      ...c,
      score: hp,
      base: hp,
      currentHp: hp,
      maxHp: hp,
      effectEnabled: !c.effect || Math.random() < modifier.enemyEffectChance
    };
  });
  const spawnedNames = enemySlots.filter(Boolean).map(e => `${e.name} (${e.currentHp}Đ)`).join(', ');
  BattleHistory.record('wave_spawn', {
    phase: 'setup',
    side: 'enemy',
    value: enemySlots.filter(Boolean).length,
    meta: { lanes: enemySlots.map((e, idx) => e ? idx + 1 : null).filter(Boolean) },
    text: `Vòng ${wave}/${wavesForMatch} xuất hiện ${enemySlots.filter(Boolean).length} quái: ${spawnedNames}.`
  });
}
let wavesForMatch = 1;
let drawPile = [], discardPile = [];
const fresh = c => ({ ...c, base: Number(c.base ?? c.score), score: Number(c.base ?? c.score) });
const shuffle = a => a.sort(() => Math.random() - 0.5);
function sendToGraveyard(side, card, meta = {}) {
  const entry = fresh(card), key = cardKey(entry);
  graveyardKeys.add(key);
  (side === 'player' ? playerGraveyard : enemyGraveyard).push(entry);
  BattleHistory.record('card_death', {
    phase: meta.phase || 'enemy_counter',
    lane: meta.lane ?? null,
    side,
    actor: entry,
    value: Number(entry.base ?? entry.score) || 0,
    meta: { killerKey: meta.killerKey || '', killerName: meta.killerName || '' },
    text: `${side === 'player' ? 'Quân bạn' : 'Quái'} [${entry.name}] tử trận và vào mộ.`
  });
  const keep = c => cardKey(c) !== key;
  drawPile = drawPile.filter(keep); discardPile = discardPile.filter(keep); playerHand = playerHand.filter(keep);
  renderHand(); updatePanels();
}
function syncEnemyPoints(enemy) {
  if (!enemy) return;
  enemy.currentHp = Math.max(0, Number(enemy.currentHp) || 0);
  enemy.score = enemy.currentHp;
}

// Đối kháng đồng thời công bằng: Điểm vừa là ATK vừa là HP.
// A (10) gặp B (5) => A còn 5, B còn 0 (vào mộ).
function resolveCardClash(playerCard, enemyCard) {
  const playerBefore = Math.max(0, Number(playerCard.score) || 0);
  const enemyBefore = Math.max(0, Number(enemyCard.currentHp) || 0);
  const playerAfter = Math.max(0, playerBefore - enemyBefore);
  const enemyAfter = Math.max(0, enemyBefore - playerBefore);

  playerCard.score = playerAfter;
  enemyCard.currentHp = enemyAfter;
  syncEnemyPoints(enemyCard);

  return {
    playerBefore,
    enemyBefore,
    playerAfter,
    enemyAfter,
    damageToEnemy: playerBefore,
    damageToPlayer: enemyBefore,
    playerDied: playerAfter <= 0,
    enemyDied: enemyAfter <= 0
  };
}

function updateTurnRoleUI() {
  const isAttack = turnRole === 'attack';
  const roleBadge = $id('turn-role');
  const roleSub = $id('turn-role-sub');
  const fightBtn = $id('fight-btn');
  const banner = document.querySelector('.banner');

  if (roleBadge) {
    roleBadge.textContent = isAttack ? '⚔️ TẤN CÔNG' : '🛡️ PHÒNG THỦ';
    roleBadge.className = `turn-role-badge ${isAttack ? 'is-attack' : 'is-defend'}`;
  }
  if (roleSub) {
    roleSub.textContent = isAttack ? 'Bạn công · Quái thủ' : 'Quái công · Bạn thủ';
  }
  if (fightBtn) {
    fightBtn.innerHTML = isAttack ? '⚔️<br>TẤN CÔNG' : '🛡️<br>PHÒNG THỦ';
    fightBtn.classList.toggle('mode-attack', isAttack);
    fightBtn.classList.toggle('mode-defend', !isAttack);
  }
  if (banner) {
    banner.classList.toggle('is-attack', isAttack);
    banner.classList.toggle('is-defend', !isAttack);
  }
}

function updatePanels() {
  const deckCountEl = $id('deck-count');
  if (deckCountEl) deckCountEl.textContent = drawPile.length;
  $id('turn-count').textContent = turn;
  updateTurnRoleUI();
  $id('hp-fill').style.width = `${playerHp / 20 * 100}%`;
  for (const [id, pile] of [['player-graveyard', playerGraveyard], ['enemy-graveyard', enemyGraveyard]])
    $id(id).textContent = `${pile.length} lá`;
  $id('order-list').innerHTML = enemySlots.map((e, i) => e ? `<li><b>${i + 1}</b><img alt="Enemy" src="${ENEMY_IMAGE}"><span>${escapeHTML(e.name)} (${e.currentHp}Đ)</span></li>` : '').join('');
}
function openGraveyard(side) {
  const isPlayer = side === 'player';
  const pile = isPlayer ? playerGraveyard : enemyGraveyard;
  $id('graveyard-title').textContent = isPlayer ? 'Mộ bạn' : 'Mộ quái';
  $id('graveyard-details').innerHTML = pile.length
    ? pile.map(card =>
        `<div class="graveyard-card"><span>${escapeHTML(card.name)}</span><span>${Number(card.base ?? card.score)} Điểm</span></div>`
      ).join('')
    : '<p>Chưa có lá bài nào trong mộ.</p>';
  $id('graveyard-modal').hidden = false;
}
function closeGraveyard() {
  $id('graveyard-modal').hidden = true;
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeGraveyard();
    BattleHistory.closeModal();
    if (typeof GameSettings !== 'undefined') GameSettings.closeModal();
  }
});
$id('graveyard-modal').addEventListener('click', event => {
  if (event.target.id === 'graveyard-modal') closeGraveyard();
});
function drawHand() {
  if (isGameOver) return;
  discardPile.push(...playerHand.map(fresh));
  playerHand = [];
  while (playerHand.length < 5) {
    if (!drawPile.length) { drawPile = shuffle(discardPile); discardPile = []; }
    if (!drawPile.length) break;
    playerHand.push(drawPile.pop());
  }
  renderHand();
  updatePanels();
}
// Điện thoại: chạm lá bài rồi chạm ô muốn đặt
function pick(i) {
  const isAlreadySelected = draggedCardIndex === i;
  draggedCardIndex = isAlreadySelected ? null : i;
  selectedSlotIndex = null;
  [...$id('player-hand').children].forEach((el, n) => {
    el.style.outline = !isAlreadySelected && n === i
      ? '3px solid #fff'
      : '';
  });
}
function slotClick(i) { draggedCardIndex === null ? returnToHand(i) : handleDrop(i); }
function selectPlayerSlot(i, cardElement) {
  toggleCardDetailButton(cardElement);

  if (draggedCardIndex !== null) {
    setLog('Không thể đổi vị trí card trên tay với card trên sân. Hãy chọn ô trống.');
    selectedSlotIndex = null;
    return;
  }

  if (selectedSlotIndex === null) {
    selectedSlotIndex = i;
    setLog(`Đã chọn quân ô ${i + 1}. Bấm ô khác để đổi vị trí.`);
    return;
  }

  if (selectedSlotIndex === i) {
    selectedSlotIndex = null;
    setLog('Đã hủy chọn quân.');
    return;
  }

  const source = selectedSlotIndex;
  const targetCard = playerSlots[i];
  const sourceCard = playerSlots[source];
  playerSlots[i] = sourceCard;
  playerSlots[source] = targetCard;
  selectedSlotIndex = null;
  BattleHistory.record('card_swap', {
    phase: 'setup',
    lane: i + 1,
    side: 'player',
    actor: sourceCard,
    target: targetCard,
    meta: { fromLane: source + 1, toLane: i + 1 },
    text: `Đổi vị trí quân ô ${source + 1} [${sourceCard?.name}] ↔ ô ${i + 1} [${targetCard?.name}].`
  });
  renderHand();
  updateUI();
  setLog(`Đã đổi vị trí quân giữa ô ${source + 1} và ô ${i + 1}.`);
}
function selectEmptySlot(i) {
  if (draggedCardIndex !== null) {
    handleDrop(i);
    return;
  }

  if (selectedSlotIndex === null) return;
  const source = selectedSlotIndex;
  const movedCard = playerSlots[source];
  playerSlots[i] = movedCard;
  playerSlots[source] = null;
  selectedSlotIndex = null;
  BattleHistory.record('card_swap', {
    phase: 'setup',
    lane: i + 1,
    side: 'player',
    actor: movedCard,
    meta: { fromLane: source + 1, toLane: i + 1 },
    text: `Di chuyển [${movedCard?.name}] từ ô ${source + 1} sang ô ${i + 1}.`
  });
  renderHand();
  updateUI();
  setLog(`Đã di chuyển quân từ ô ${source + 1} sang ô ${i + 1}.`);
}
function handleDragStart(i) { draggedCardIndex = i; }
function handleDragOver(e) { e.preventDefault(); }
function handleDrop(slotIndex, event) {
  if (event) event.preventDefault();
  if (draggedCardIndex === null) return;
  const old = playerSlots[slotIndex];
  const placed = playerHand[draggedCardIndex];
  playerSlots[slotIndex] = placed;
  playerHand.splice(draggedCardIndex, 1);
  if (old) playerHand.push(old); // lá cũ quay về tay
  draggedCardIndex = null;
  BattleHistory.record('card_play', {
    phase: 'setup',
    lane: slotIndex + 1,
    side: 'player',
    actor: placed,
    target: old || null,
    value: Number(placed?.score) || 0,
    meta: { replaced: Boolean(old) },
    text: `Đặt [${placed?.name}] (${placed?.score}Đ) vào ô ${slotIndex + 1}${old ? ` (trả [${old.name}] về tay)` : ''}.`
  });
  renderHand(); updateUI();
}
function returnToHand(i) {
  if (!playerSlots[i]) return;
  const returned = playerSlots[i];
  playerHand.push(returned);
  playerSlots[i] = null;
  BattleHistory.record('card_return', {
    phase: 'setup',
    lane: i + 1,
    side: 'player',
    actor: returned,
    text: `Thu [${returned.name}] từ ô ${i + 1} về tay.`
  });
  renderHand(); updateUI();
}
// Thực thi hiệu ứng kiểu toán tử từ data/card-effects.json:
// conditions (1..2 điều kiện nối OR) -> action (steal_points | buff_ally | buff_self | aoe_damage) + scope + value
// Trả về { id, label, text, color, targets } nếu kích hoạt thành công, hoặc null nếu không thỏa điều kiện.
function applyCardEffect(card, timing, owner, laneIndex, context = {}) {
  const def = typeof getCardEffect === 'function' ? getCardEffect(card?.effect) : null;
  if (!def || card.effectEnabled === false) return null;

  const allySlots = owner === 'player' ? playerSlots : enemySlots;
  const foeSlots = owner === 'player' ? enemySlots : playerSlots;
  const sameSuitCount = card.suit
    ? allySlots.filter((c, idx) => c && idx !== laneIndex && c.suit === card.suit).length
    : 0;
  const allyCount = allySlots.filter(Boolean).length;
  const enemyCount = foeSlots.filter(Boolean).length;
  const selfScore = owner === 'player'
    ? Number(card.score) || 0
    : Number(card.currentHp) || 0;
  const suitPlayedCounts = {};
  if (typeof BattleHistory !== 'undefined' && BattleHistory.suitCountThisTurn) {
    ['hearts', 'diamonds', 'clubs', 'spades'].forEach(suit => {
      suitPlayedCounts[suit] = BattleHistory.suitCountThisTurn(suit, owner);
    });
  }

  const matched = typeof matchesEffectCondition === 'function'
    ? matchesEffectCondition(def, timing, {
        ...context,
        sameSuitCount,
        allyCount,
        enemyCount,
        selfScore,
        playerHp,
        turnRole,
        selfSuit: card.suit,
        suitPlayedCounts,
        allyDiedThisTurn: typeof BattleHistory !== 'undefined' &&
          BattleHistory.didDieThisTurn
          ? BattleHistory.didDieThisTurn(owner)
          : false
      })
    : false;
  if (!matched) return null;

  if (typeof BattleHistory !== 'undefined') {
    const limitReached =
      (def.limit === 'once_per_turn' && BattleHistory.didTriggerThisTurn(card, def.id)) ||
      (def.limit === 'once_per_wave' && BattleHistory.didTriggerThisWave(card, def.id)) ||
      (def.limit === 'once_per_match' && BattleHistory.didTriggerThisMatch(card, def.id));
    if (limitReached) return null;
  }

  const phase = context.phase || (turnRole === 'attack' ? 'player_attack' : 'enemy_counter');
  const lane = laneIndex + 1;
  const value = Math.max(1, Number(def.value) || 1);
  const label = describeEffect(def);

  const addPoints = (side, unit, amount) => {
    if (!unit || amount <= 0) return;
    if (side === 'player') {
      unit.score = Math.max(0, Number(unit.score) || 0) + amount;
      unit.base = Math.max(Number(unit.base) || 0, unit.score);
    } else {
      unit.currentHp = Math.max(0, Number(unit.currentHp) || 0) + amount;
      unit.maxHp = Math.max(Number(unit.maxHp) || 0, unit.currentHp);
      syncEnemyPoints(unit);
    }
  };

  const dealPoints = (side, unit, amount) => {
    if (!unit || amount <= 0) return 0;
    if (side === 'player') {
      const before = Math.max(0, Number(unit.score) || 0);
      const taken = Math.min(before, amount);
      unit.score = before - taken;
      return taken;
    }
    const before = Math.max(0, Number(unit.currentHp) || 0);
    const taken = Math.min(before, amount);
    unit.currentHp = before - taken;
    syncEnemyPoints(unit);
    return taken;
  };

  let targets = [];
  let summary = '';
  let color = '#d8b4fe';
  let recordValue = value;

  if (def.action === 'buff_self') {
    addPoints(owner, card, value);
    targets = [{ slotIndex: laneIndex, side: owner, card }];
    summary = `+${value} Điểm bản thân`;
    color = '#facc15';
  } else if (def.action === 'buff_ally') {
    targets = resolveEffectTargets(def.scope, owner, laneIndex, allySlots, foeSlots);
    if (!targets.length) return null;
    targets.forEach(t => addPoints(t.side, t.card, value));
    summary = `+${value} Điểm (${targets.length} đồng minh)`;
    color = '#4ade80';
  } else if (def.action === 'steal_points') {
    targets = resolveEffectTargets(def.scope, owner, laneIndex, allySlots, foeSlots);
    if (!targets.length) return null;
    let stolen = 0;
    targets.forEach(t => {
      stolen += dealPoints(t.side, t.card, value);
    });
    if (stolen <= 0) return null;
    addPoints(owner, card, stolen);
    recordValue = stolen;
    summary = `Cướp ${stolen} Điểm`;
    color = '#c084fc';
  } else if (def.action === 'aoe_damage') {
    targets = resolveEffectTargets('enemy_all', owner, laneIndex, allySlots, foeSlots);
    if (!targets.length) return null;
    let total = 0;
    targets.forEach(t => {
      total += dealPoints(t.side, t.card, value);
    });
    if (total <= 0) return null;
    recordValue = total;
    summary = `-${value}Đ toàn bộ kẻ địch`;
    color = '#fb7185';
  } else if (def.action === 'damage') {
    targets = resolveEffectTargets(def.scope, owner, laneIndex, allySlots, foeSlots);
    if (!targets.length) return null;
    let total = 0;
    targets.forEach(t => {
      total += dealPoints(t.side, t.card, value);
    });
    if (total <= 0) return null;
    recordValue = total;
    summary = `-${value}Đ (${targets.length} mục tiêu)`;
    color = '#fb7185';
  } else if (def.action === 'heal_player') {
    if (owner !== 'player') return null;
    const before = playerHp;
    playerHp = Math.min(20, playerHp + value);
    const healed = playerHp - before;
    if (healed <= 0) return null;
    targets = [{ slotIndex: laneIndex, side: owner, card }];
    recordValue = healed;
    summary = `+${healed} HP chủ bài`;
    color = '#4ade80';
  } else {
    return null;
  }

  BattleHistory.record('effect_trigger', {
    phase, lane, side: owner, actor: card, value: recordValue,
    meta: { trigger: def.id, effectId: def.id, timing, action: def.action, scope: def.scope, turnRole },
    text: `[${card.name}] kích hoạt: ${label} → ${summary}.`
  });

  return { id: def.id, label, text: summary, color, targets };
}
function cardHTML(c, stat, cls = '', attrs = '', extra = '', detailAction = '') {
  const effectText = typeof shortEffectLabel === 'function' ? shortEffectLabel(c.effect) : '';
  const effect = effectText
    ? `<small class="effect-tag" title="${escapeHTML(effectText)}">${escapeHTML(effectText)}</small>`
    : '';
  const image = cls === 'foe'
    ? ENEMY_IMAGE
    : (c.image || '');
  const suitLabels = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  };
  const suit = suitLabels[c.suit] || '';
  const standardName = c.rank && suit ? `${c.rank} ${suit}` : '';
  const legacySuit = {
    hearts: 'Cơ',
    diamonds: 'Rô',
    clubs: 'Chuồn',
    spades: 'Bích'
  }[c.suit] || '';
  const standardNames = standardName
    ? [standardName, legacySuit ? `${c.rank} ${legacySuit}` : '']
    : [];
  const hasCustomName = Boolean(c.name) && !standardNames.includes(c.name);
  const art = image
    ? `<img class="art" draggable="false" alt="${escapeHTML(c.name)}" src="${image}">`
    : '<div class="art" style="display:grid;place-items:center;font-size:28px">⚔</div>';
  const detailButton = detailAction
    ? `<button type="button" class="card-detail-button" onclick="event.stopPropagation(); ${detailAction}" aria-label="Xem chi tiết card">CHI TIẾT</button>`
    : '';
  return `<div class="card ${cls}" ${attrs}><span class="gem">${stat}</span>${suit ? `<span class="suit-badge suit-${c.suit}">${suit}</span>` : ''}${detailButton}${art}${hasCustomName ? `<div class="name">${c.name}</div>` : ''}${effect}${extra}</div>`;
}
function openGameCardDetail(source, index) {
  let card;
  let deckName = '';

  if (source === 'enemy') {
    card = enemySlots[index];
    if (card) {
      card = {
        ...card,
        score: Number(card.currentHp) || 0,
        image: ENEMY_IMAGE
      };
    }
  } else if (source === 'player') {
    card = playerSlots[index];
  } else if (source === 'hand') {
    card = playerHand[index];
  }

  if (!card) return;
  const deck = (JSON.parse(localStorage.getItem('gacha_decks')) || [])
    .find(item => String(item.id) === String(card.deckId));
  deckName = deck?.name || '';
  openCardDetail(card, deckName);
}
function toggleCardDetailButton(cardElement) {
  document.querySelectorAll('.card.detail-active').forEach(card => {
    if (card !== cardElement) card.classList.remove('detail-active');
  });
  cardElement.classList.toggle('detail-active');
}
function selectHandCard(i, cardElement) {
  toggleCardDetailButton(cardElement);
  pick(i);
}
function updateUI() {
  $id('player-hp').innerText = playerHp;
  $id('wave-count').innerText = wave;
  $id('wave-total').innerText = wavesForMatch;
  updatePanels();
  $id('enemy-slots').innerHTML = enemySlots.map((e, i) => e
    ? cardHTML(e, e.currentHp, `foe${turnRole === 'defend' ? ' enemy-attacking' : ''}`, `data-lane="${i + 1}" title="Ô ${i + 1} · Điểm ${e.currentHp}/${e.maxHp}${turnRole === 'defend' ? ' (Đang chuẩn bị tấn công!)' : ' (Đang phòng thủ)'}" onclick="toggleCardDetailButton(this)"`, `<div class="bar"><i style="width:${e.currentHp / e.maxHp * 100}%"></i></div>`, `openGameCardDetail('enemy', ${i})`)
    : '<div class="empty"></div>').join('');
  $id('player-slots').innerHTML = playerSlots.map((c, i) => {
    const drop = `ondragover="handleDragOver(event)" ondrop="handleDrop(${i})"`;
    const isDangerLane = turnRole === 'defend' && !c && Boolean(enemySlots[i]);
    return c ? cardHTML(c, c.score, turnRole === 'defend' ? 'player-defending' : '', `data-lane="${i + 1}" ${drop} onclick="selectPlayerSlot(${i}, this)" title="Ô ${i + 1} · Điểm ${c.score}/${c.base} · Bấm để chọn/đổi vị trí"`, `<div class="bar"><i style="width:${c.score / c.base * 100}%"></i></div>`, `openGameCardDetail('player', ${i})`)
      : `<div class="empty${isDangerLane ? ' danger-lane' : ''}" data-lane="${i + 1}" ${drop} onclick="selectEmptySlot(${i})">${isDangerLane ? `⚠ Ô ${i + 1}<br>HỞ HP!` : `Ô ${i + 1}<br>Thả bài vào đây`}</div>`;
  }).join('');
}
function renderHand() {
  draggedCardIndex = null;
  const mid = (playerHand.length - 1) / 2;
  $id('player-hand').innerHTML = playerHand.map((c, i) =>
    cardHTML(c, c.score, '', `draggable="true" ondragstart="handleDragStart(${i})" onclick="selectHandCard(${i}, this)" style="--r:${(i - mid) * 5}deg;--y:${Math.abs(i - mid) * 7}px"`, '', `openGameCardDetail('hand', ${i})`)
  ).join('') || '<p>Hết bài trên tay!</p>';
}
function setLog(msg) { $id('battle-log').innerText = msg; }
