let cards = [], playerHp = 20, wave = 1, playerHand = [];
let enemySlots = Array(5).fill(null), playerSlots = Array(5).fill(null);
let isGameOver = false, draggedCardIndex = null, selectedSlotIndex = null;
let playerGraveyard = [], enemyGraveyard = [], turn = 1;
const STARTING_DECK_SIZE = 52;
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
  if (cards.length !== STARTING_DECK_SIZE) {
    alert(`Bộ bài sẵn ở trang chủ phải có đúng ${STARTING_DECK_SIZE} lá.`);
    window.location.href = 'index.html';
    return;
  }
  playerHp = 20; wave = 1; isGameOver = false;
  selectedSlotIndex = null;
  playerSlots = Array(5).fill(null);
  playerGraveyard = []; enemyGraveyard = []; graveyardKeys.clear(); turn = 1;
  drawPile = shuffle(cards.map(fresh)); discardPile = []; playerHand = []; redrawUsed = false;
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
  spawnEnemies(); drawHand(); updateUI();
  setLog('Hãy kéo bài từ tay thả vào sân, rồi bấm BẮT ĐẦU CHIẾN ĐẤU!');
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
      currentHp: hp,
      maxHp: hp,
      effectEnabled: !c.effect || Math.random() < modifier.enemyEffectChance
    };
  });
}
let wavesForMatch = 1;
let drawPile = [], discardPile = [], redrawUsed = false;
const fresh = c => ({ ...c, base: Number(c.base ?? c.score), score: Number(c.base ?? c.score) });
const shuffle = a => a.sort(() => Math.random() - 0.5);
function sendToGraveyard(side, card) {
  const entry = fresh(card), key = cardKey(entry);
  graveyardKeys.add(key);
  (side === 'player' ? playerGraveyard : enemyGraveyard).push(entry);
  const keep = c => cardKey(c) !== key;
  drawPile = drawPile.filter(keep); discardPile = discardPile.filter(keep); playerHand = playerHand.filter(keep);
  renderHand(); updatePanels();
}
function updatePanels() {
  $id('deck-count').textContent = drawPile.length;
  $id('discard-count').textContent = discardPile.length;
  $id('turn-count').textContent = turn;
  $id('hp-fill').style.width = `${playerHp / 20 * 100}%`;
  for (const [id, pile] of [['player-graveyard', playerGraveyard], ['enemy-graveyard', enemyGraveyard]])
    $id(id).textContent = `${pile.length} lá`;
  $id('order-list').innerHTML = enemySlots.map((e, i) => e ? `<li><b>${i + 1}</b><img alt="Enemy" src="${ENEMY_IMAGE}"><span>${e.name}</span></li>` : '').join('');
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
  if (event.key === 'Escape') closeGraveyard();
});
$id('graveyard-modal').addEventListener('click', event => {
  if (event.target.id === 'graveyard-modal') closeGraveyard();
});
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}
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
function redraw() {
  if (redrawUsed) return setLog('Mỗi lượt chỉ được đổi bài một lần.');
  redrawUsed = true;
  drawHand();
  setLog('Đã đổi tay bài.');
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
  playerSlots[i] = playerSlots[source];
  playerSlots[source] = targetCard;
  selectedSlotIndex = null;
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
  playerSlots[i] = playerSlots[source];
  playerSlots[source] = null;
  selectedSlotIndex = null;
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
  playerSlots[slotIndex] = playerHand[draggedCardIndex];
  playerHand.splice(draggedCardIndex, 1);
  if (old) playerHand.push(old); // lá cũ quay về tay
  draggedCardIndex = null;
  renderHand(); updateUI();
}
function returnToHand(i) {
  if (!playerSlots[i]) return;
  playerHand.push(playerSlots[i]);
  playerSlots[i] = null;
  renderHand(); updateUI();
}
function describeEffect(effect) {
  if (!effect) return '';
  const triggers = { on_attack: 'Khi tấn công', on_survive: 'Khi sống sót' };
  const results = { gain_points: 'Tăng Điểm', heal_hp: 'Hồi HP' };
  return `${triggers[effect.trigger] || 'Điều kiện'} → ${
    results[effect.result] || 'Kết quả'
  } +${Number(effect.value) || 0}`;
}
function applyCardEffect(card, trigger, owner) {
  const effect = card?.effect;
  if (!effect || effect.trigger !== trigger || card.effectEnabled === false) return '';

  const value = Number(effect.value);
  if (!Number.isFinite(value) || value <= 0) return '';

  if (effect.result === 'gain_points') {
    if (owner === 'player') {
      card.score += value;
      card.base = Math.max(card.base, card.score);
      return `+${value} Điểm`;
    }
    card.currentHp += value;
    card.maxHp = Math.max(card.maxHp, card.currentHp);
    return `+${value} Điểm`;
  }

  if (effect.result === 'heal_hp') {
    if (owner === 'player') {
      const before = playerHp;
      playerHp = Math.min(20, playerHp + value);
      return `+${playerHp - before} HP`;
    }
    const before = card.currentHp;
    card.currentHp = Math.min(card.maxHp, card.currentHp + value);
    return `+${card.currentHp - before} HP`;
  }

  return '';
}
function cardHTML(c, stat, cls = '', attrs = '', extra = '', detailAction = '') {
  const effect = c.effect
    ? `<small class="effect-tag" title="${describeEffect(c.effect)}">${describeEffect(c.effect)}</small>`
    : '';
  const image = cls === 'foe'
    ? ENEMY_IMAGE
    : (c.image || '');
  const art = image
    ? `<img class="art" draggable="false" alt="${escapeHTML(c.name)}" src="${image}">`
    : '<div class="art" style="display:grid;place-items:center;font-size:28px">⚔</div>';
  const detailButton = detailAction
    ? `<button type="button" class="card-detail-button" onclick="event.stopPropagation(); ${detailAction}" aria-label="Xem chi tiết card">CHI TIẾT</button>`
    : '';
  return `<div class="card ${cls}" ${attrs}><span class="gem">${stat}</span>${detailButton}${art}<div class="name">${c.name}${effect}</div>${extra}</div>`;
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
    ? cardHTML(e, e.currentHp, 'foe', `data-lane="${i + 1}" title="Ô ${i + 1} · Máu ${e.currentHp}/${e.maxHp}" onclick="toggleCardDetailButton(this)"`, `<div class="bar"><i style="width:${e.currentHp / e.maxHp * 100}%"></i></div>`, `openGameCardDetail('enemy', ${i})`)
    : '<div class="empty"></div>').join('');
  $id('player-slots').innerHTML = playerSlots.map((c, i) => {
    const drop = `ondragover="handleDragOver(event)" ondrop="handleDrop(${i})"`;
    return c ? cardHTML(c, c.score, '', `data-lane="${i + 1}" ${drop} onclick="selectPlayerSlot(${i}, this)" title="Ô ${i + 1} · Bấm để chọn/đổi vị trí"`, `<div class="bar"><i style="width:${c.score / c.base * 100}%"></i></div>`, `openGameCardDetail('player', ${i})`)
      : `<div class="empty" data-lane="${i + 1}" ${drop} onclick="selectEmptySlot(${i})">Ô ${i + 1}<br>Thả bài vào đây</div>`;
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
