(function (global) {
    const STORAGE_KEYS = {
        balance: 'meme_balance',
        pendingBet: 'pending_bet',
        runState: 'run_stake_state'
    };

    function readJSON(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value ?? fallback;
        } catch {
            return fallback;
        }
    }

    function writeJSON(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function validNonNegativeInteger(value) {
        return Number.isInteger(value) && value >= 0;
    }

    function validRiskOption(option) {
        return option &&
            Number.isFinite(Number(option.multiplier)) &&
            Number(option.multiplier) > 0 &&
            validNonNegativeInteger(Number(option.finalWaveBonusScore)) &&
            Number(option.enemyEffectChance) >= 0 &&
            Number(option.enemyEffectChance) <= 1 &&
            Number(option.lossKeepRatio) >= 0 &&
            Number(option.lossKeepRatio) <= 1;
    }

    function getBalance() {
        const value = Number(localStorage.getItem(STORAGE_KEYS.balance));
        return validNonNegativeInteger(value) ? value : 0;
    }

    function setBalance(value) {
        const safeValue = validNonNegativeInteger(value) ? value : 0;
        localStorage.setItem(STORAGE_KEYS.balance, String(safeValue));
        return safeValue;
    }

    function spend(amount) {
        const value = Number(amount);
        if (!validNonNegativeInteger(value)) return false;
        const balance = getBalance();
        if (value > balance) return false;
        setBalance(balance - value);
        return true;
    }

    function add(amount) {
        const value = Number(amount);
        if (!validNonNegativeInteger(value)) return false;
        setBalance(getBalance() + value);
        return true;
    }

    function getPendingBet() {
        const bet = readJSON(STORAGE_KEYS.pendingBet, null);
        if (!bet || !bet.runId || !bet.deckId) return null;
        if (!validNonNegativeInteger(Number(bet.stake))) return null;
        if (!validNonNegativeInteger(Number(bet.baseReward))) return null;
        return {
            runId: String(bet.runId),
            deckId: String(bet.deckId),
            stake: Number(bet.stake),
            baseReward: Number(bet.baseReward),
            createdAt: Number(bet.createdAt) || Date.now()
        };
    }

    function setPendingBet(bet) {
        if (!bet || !bet.runId || !bet.deckId) return false;
        const safeBet = {
            runId: String(bet.runId),
            deckId: String(bet.deckId),
            stake: Number(bet.stake),
            baseReward: Number(bet.baseReward),
            createdAt: Number(bet.createdAt) || Date.now()
        };
        if (!validNonNegativeInteger(safeBet.stake) ||
            !validNonNegativeInteger(safeBet.baseReward)) return false;
        writeJSON(STORAGE_KEYS.pendingBet, safeBet);
        return true;
    }

    function clearPendingBet() {
        localStorage.removeItem(STORAGE_KEYS.pendingBet);
    }

    function getRunState() {
        const state = readJSON(STORAGE_KEYS.runState, null);
        if (!state || !state.runId || !validRiskOption(state.selectedOption)) return null;
        if (!validNonNegativeInteger(Number(state.step))) return null;
        if (!validNonNegativeInteger(Number(state.potMeme))) return null;
        return {
            runId: String(state.runId),
            step: Number(state.step),
            potMeme: Number(state.potMeme),
            selectedOption: state.selectedOption
        };
    }

    function setRunState(state) {
        if (!state || !state.runId || !validRiskOption(state.selectedOption)) return false;
        const safeState = {
            runId: String(state.runId),
            step: Number(state.step),
            potMeme: Number(state.potMeme),
            selectedOption: state.selectedOption
        };
        if (!validNonNegativeInteger(safeState.step) ||
            !validNonNegativeInteger(safeState.potMeme)) return false;
        writeJSON(STORAGE_KEYS.runState, safeState);
        return true;
    }

    function clearRunState() {
        localStorage.removeItem(STORAGE_KEYS.runState);
    }

    function createRunId() {
        return `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    }

    global.MemeStorage = {
        getBalance,
        setBalance,
        spend,
        add,
        getPendingBet,
        setPendingBet,
        clearPendingBet,
        getRunState,
        setRunState,
        clearRunState,
        createRunId
    };
})(window);
