const MAX_RISK_STEPS = 4;
const RISK_OPTIONS = [
  { label: 'Ô 1 - Nhân 1.5', multiplier: 1.5, finalWaveBonusScore: 1, enemyEffectChance: 0.35, lossKeepRatio: 0 },
  { label: 'Ô 2 - Nhân 2', multiplier: 2, finalWaveBonusScore: 2, enemyEffectChance: 0.55, lossKeepRatio: 0 },
  { label: 'Ô 3 - Nhân 3', multiplier: 3, finalWaveBonusScore: 3, enemyEffectChance: 0.75, lossKeepRatio: 0 }
];

function currentPot() {
  const pending = MemeStorage.getPendingBet();
  return pending ? pending.stake + pending.baseReward : 0;
}

function showError(message) {
  const error = document.getElementById('risk-error');
  error.textContent = message;
  error.classList.remove('hidden');
}

function cashOut() {
  const pot = currentPot();
  if (!MemeStorage.getPendingBet()) {
    showError('Không tìm thấy dữ liệu ván thắng.');
    return;
  }
  MemeStorage.add(pot);
  MemeStorage.clearPendingBet();
  MemeStorage.clearRunState();
  window.location.href = 'index.html';
}

function continueRisk(optionIndex) {
  const option = RISK_OPTIONS[optionIndex];
  const pending = MemeStorage.getPendingBet();
  const state = MemeStorage.getRunState();
  if (!option || !pending) {
    showError('Không tìm thấy dữ liệu ván thắng.');
    return;
  }

  const step = state && state.runId === pending.runId
    ? Number(state.step) || 0
    : 0;
  if (step >= MAX_RISK_STEPS) return;

  const pot = Math.floor(currentPot() * option.multiplier);
  const nextRunId = MemeStorage.createRunId();
  const stateCreated = MemeStorage.setRunState({
    runId: nextRunId,
    step: step + 1,
    potMeme: pot,
    selectedOption: option
  });
  const pendingCreated = MemeStorage.setPendingBet({
    runId: nextRunId,
    deckId: pending.deckId,
    stake: 0,
    baseReward: pot,
    createdAt: Date.now()
  });

  if (!stateCreated || !pendingCreated) {
    MemeStorage.clearRunState();
    MemeStorage.clearPendingBet();
    showError('Không thể tạo ván nâng vốn. Chuỗi rủi ro đã được hủy.');
    return;
  }

  window.location.href = 'game.html';
}

function renderRiskOptions() {
  const pending = MemeStorage.getPendingBet();
  if (!pending) {
    showError('Không có ván thắng đang chờ lựa chọn.');
    document.getElementById('risk-options').classList.add('hidden');
    return;
  }

  const pot = currentPot();
  const state = MemeStorage.getRunState();
  const step = state && state.runId === pending.runId
    ? Number(state.step) || 0
    : 0;

  document.getElementById('risk-pot').textContent = `${pot} meme`;
  const container = document.getElementById('risk-options');
  container.innerHTML = '';
  document.getElementById('risk-max-note').classList.toggle('hidden', step < MAX_RISK_STEPS);

  if (step >= MAX_RISK_STEPS) return;

  RISK_OPTIONS.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'risk-option';
    button.innerHTML =
      `<strong>${option.label}</strong><br>` +
      `Pot mới: ${Math.floor(pot * option.multiplier)} meme<br>` +
      `Đợt cuối +${option.finalWaveBonusScore} Điểm<br>` +
      `Hiệu ứng quái: ${Math.round(option.enemyEffectChance * 100)}%`;
    button.onclick = () => continueRisk(index);
    container.appendChild(button);
  });
}

renderRiskOptions();
