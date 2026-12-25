// Tự lưu trận đang chơi để "Tiếp tục" vào đúng chỗ. Không lưu ảnh (lấy lại từ card gốc).
window.BattleSave = (() => {
    const KEY = 'battle_state';
    const PILES = ['playerSlots', 'enemySlots', 'playerHand', 'drawPile', 'discardPile',
        'playerGraveyard', 'enemyGraveyard'];

    function write() {
        const pending = MemeStorage.getPendingBet();
        if (!pending || isGameOver || document.getElementById('fight-btn').disabled) return;
        const state = {
            runId: pending.runId, playerHp, wave, turn, turnRole,
            playerSlots, enemySlots, playerHand, drawPile, discardPile,
            playerGraveyard, enemyGraveyard, dead: [...graveyardKeys],
            history: typeof BattleHistory !== 'undefined' ? BattleHistory.exportState() : []
        };
        try {
            localStorage.setItem(KEY, JSON.stringify(state, (k, v) => k === 'image' ? undefined : v));
        } catch (error) { console.warn('Không lưu được trận đấu', error); }
    }

    function read() {
        try {
            const state = JSON.parse(localStorage.getItem(KEY));
            const ok = state && state.runId === MemeStorage.getPendingBet()?.runId &&
                PILES.every(k => Array.isArray(state[k]));
            return ok ? state : null;
        } catch { return null; }
    }

    function restore(state) {
        if (!state) return;
        const withImage = c => c && { ...c, image: cards.find(x => cardKey(x) === cardKey(c))?.image || '' };
        ({ playerHp, wave, turn } = state);
        turnRole = state.turnRole === 'defend' ? 'defend' : 'attack';
        [playerSlots, enemySlots, playerHand, drawPile, discardPile, playerGraveyard, enemyGraveyard] =
            PILES.map(k => state[k].map(withImage));
        enemySlots.forEach(e => { if (e && typeof syncEnemyPoints === 'function') syncEnemyPoints(e); });
        graveyardKeys.clear();
        state.dead.forEach(k => graveyardKeys.add(k));
        if (typeof BattleHistory !== 'undefined' && Array.isArray(state.history)) {
            BattleHistory.importState(state.history);
        }
        renderHand();
        updateUI();
        setLog('Đã tiếp tục trận đang chơi dở.');
    }

    const oldUpdate = updateUI;
    updateUI = function () { oldUpdate(); write(); };

    return { read, restore };
})();
