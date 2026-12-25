// =========================================
// BATTLE HISTORY & EFFECT QUERY ENGINE
// Lưu lịch sử sự kiện có cấu trúc trong trận đấu và cung cấp
// các hàm truy vấn / lắng nghe sẵn để dễ mở rộng hiệu ứng lá bài.
// =========================================

window.BattleHistory = (() => {
    let events = [];
    let seq = 0;
    const listeners = new Set();

    function getMatchContext() {
        const matchEl = document.getElementById?.('match-count');
        return {
            match: Number(matchEl?.textContent) || 1,
            wave: typeof wave === 'number' ? wave : 1,
            turn: typeof turn === 'number' ? turn : 1
        };
    }

    function snapshotCard(card) {
        if (!card) return null;
        return {
            key: typeof cardKey === 'function' ? cardKey(card) : String(card.id ?? card.name ?? ''),
            id: card.id ?? null,
            name: String(card.name || ''),
            suit: card.suit || '',
            rank: card.rank || '',
            score: Number(card.score ?? card.base ?? 0),
            currentHp: card.currentHp !== undefined ? Number(card.currentHp) : undefined,
            base: card.base !== undefined ? Number(card.base) : undefined
        };
    }

    function normalizeKey(cardOrKey) {
        if (!cardOrKey) return '';
        if (typeof cardOrKey === 'string' || typeof cardOrKey === 'number') return String(cardOrKey);
        return typeof cardKey === 'function' ? cardKey(cardOrKey) : String(cardOrKey.id ?? cardOrKey.name ?? '');
    }

    function emit(event) {
        listeners.forEach(fn => {
            try {
                fn(event);
            } catch (error) {
                console.warn('BattleHistory listener error:', error);
            }
        });
    }

    function updateCounterBadge() {
        const badge = document.getElementById?.('history-count');
        if (badge) badge.textContent = String(events.length);
    }

    function reset() {
        events = [];
        seq = 0;
        updateCounterBadge();
        emit({ type: 'history_reset', seq: 0 });
    }

    /**
     * Ghi 1 sự kiện vào lịch sử trận đấu.
     * payload: { phase, lane, side, actor, target, value, meta, text, match, wave, turn }
     */
    function record(type, payload = {}) {
        const ctx = getMatchContext();
        const event = {
            seq: ++seq,
            at: Date.now(),
            match: payload.match ?? ctx.match,
            wave: payload.wave ?? ctx.wave,
            turn: payload.turn ?? ctx.turn,
            phase: payload.phase || 'setup',
            type,
            lane: payload.lane ?? null,
            side: payload.side || 'system',
            actor: payload.actor ? snapshotCard(payload.actor) : null,
            target: payload.target ? snapshotCard(payload.target) : null,
            value: Number(payload.value) || 0,
            meta: payload.meta ? { ...payload.meta } : {},
            text: String(payload.text || '')
        };

        events.push(event);
        updateCounterBadge();
        emit(event);
        return event;
    }

    function all() {
        return events.slice();
    }

    /**
     * Truy vấn sự kiện linh hoạt — nền tảng cho mọi hiệu ứng lá bài mới.
     * filter: { type, types, side, lane, turn, wave, match, phase,
     *           actorKey, targetKey, suit, rank, sinceSeq, predicate }
     */
    function query(filter = {}) {
        return events.filter(ev => {
            if (filter.type && ev.type !== filter.type) return false;
            if (Array.isArray(filter.types) && !filter.types.includes(ev.type)) return false;
            if (filter.side && ev.side !== filter.side) return false;
            if (filter.lane !== undefined && filter.lane !== null && ev.lane !== filter.lane) return false;
            if (filter.turn !== undefined && filter.turn !== null && ev.turn !== filter.turn) return false;
            if (filter.wave !== undefined && filter.wave !== null && ev.wave !== filter.wave) return false;
            if (filter.match !== undefined && filter.match !== null && ev.match !== filter.match) return false;
            if (filter.phase && ev.phase !== filter.phase) return false;
            if (filter.actorKey && ev.actor?.key !== String(filter.actorKey)) return false;
            if (filter.targetKey && ev.target?.key !== String(filter.targetKey)) return false;
            if (filter.suit && ev.actor?.suit !== filter.suit && ev.target?.suit !== filter.suit) return false;
            if (filter.rank && ev.actor?.rank !== filter.rank && ev.target?.rank !== filter.rank) return false;
            if (filter.sinceSeq !== undefined && ev.seq <= filter.sinceSeq) return false;
            if (typeof filter.predicate === 'function' && !filter.predicate(ev)) return false;
            return true;
        });
    }

    function latest(filter = {}) {
        const list = query(filter);
        return list.length ? list[list.length - 1] : null;
    }

    function count(filter = {}) {
        return query(filter).length;
    }

    function sumValue(filter = {}) {
        return query(filter).reduce((total, ev) => total + (Number(ev.value) || 0), 0);
    }

    function scopeFilter(scope = 'match') {
        const ctx = getMatchContext();
        if (scope === 'turn') return { match: ctx.match, wave: ctx.wave, turn: ctx.turn };
        if (scope === 'wave') return { match: ctx.match, wave: ctx.wave };
        return { match: ctx.match };
    }

    /**
     * Thống kê chi tiết cho 1 lá bài trong lượt / vòng / cả trận.
     * Rất tiện cho hiệu ứng dạng: "Tăng điểm bằng số lần đã tấn công", "Hồi HP khi hạ quái", v.v.
     */
    function getCardStats(cardOrKey, scope = 'match') {
        const key = normalizeKey(cardOrKey);
        const base = scopeFilter(scope);
        const scoped = query(base);

        let attacks = 0;
        let damageDealt = 0;
        let damageTaken = 0;
        let kills = 0;
        let deaths = 0;
        let effectsTriggered = 0;
        let timesPlayed = 0;

        scoped.forEach(ev => {
            const isActor = ev.actor?.key === key;
            const isTarget = ev.target?.key === key;

            if (ev.type === 'attack' || ev.type === 'direct_hit') {
                if (isActor) {
                    attacks += 1;
                    damageDealt += ev.value;
                    if (ev.meta?.killed) kills += 1;
                }
                if (isTarget) {
                    damageTaken += ev.value;
                }
            } else if (ev.type === 'card_death' && isActor) {
                deaths += 1;
            } else if (ev.type === 'effect_trigger' && isActor) {
                effectsTriggered += 1;
            } else if (ev.type === 'card_play' && isActor) {
                timesPlayed += 1;
            }
        });

        return { attacks, damageDealt, damageTaken, kills, deaths, effectsTriggered, timesPlayed };
    }

    function didTriggerThisTurn(cardOrKey, triggerName = '') {
        const key = normalizeKey(cardOrKey);
        return query({
            ...scopeFilter('turn'),
            type: 'effect_trigger',
            actorKey: key,
            predicate: ev => !triggerName || ev.meta?.trigger === triggerName
        }).length > 0;
    }

    function didTriggerThisWave(cardOrKey, triggerName = '') {
        const key = normalizeKey(cardOrKey);
        return query({
            ...scopeFilter('wave'),
            type: 'effect_trigger',
            actorKey: key,
            predicate: ev => !triggerName || ev.meta?.trigger === triggerName
        }).length > 0;
    }

    function didTriggerThisMatch(cardOrKey, triggerName = '') {
        const key = normalizeKey(cardOrKey);
        return query({
            ...scopeFilter('match'),
            type: 'effect_trigger',
            actorKey: key,
            predicate: ev => !triggerName || ev.meta?.trigger === triggerName
        }).length > 0;
    }

    function didDieThisTurn(side = '') {
        return count({
            ...scopeFilter('turn'),
            type: 'card_death',
            side: side || undefined
        }) > 0;
    }

    function killedCount(victimSide = 'enemy', scope = 'match') {
        return count({
            ...scopeFilter(scope),
            type: 'card_death',
            side: victimSide
        });
    }

    function tookDamageThisTurn(side = 'player', targetCardOrKey = null) {
        const base = { ...scopeFilter('turn'), types: ['attack', 'direct_hit'] };
        if (targetCardOrKey) {
            base.targetKey = normalizeKey(targetCardOrKey);
            return sumValue(base);
        }
        if (side === 'player') {
            return sumValue({
                ...base,
                predicate: ev => ev.type === 'direct_hit' || ev.side === 'enemy'
            });
        }
        return sumValue({
            ...base,
            predicate: ev => ev.type === 'attack' && ev.side === 'player'
        });
    }

    function dealtDamageThisTurn(cardOrKey) {
        const key = normalizeKey(cardOrKey);
        return sumValue({
            ...scopeFilter('turn'),
            types: ['attack', 'direct_hit'],
            actorKey: key
        });
    }

    function suitCountThisTurn(suit, side = 'player') {
        return count({
            ...scopeFilter('turn'),
            type: 'card_play',
            side,
            predicate: ev => ev.actor?.suit === suit
        });
    }

    function hasPlayedSuitThisTurn(suit, minCount = 1, side = 'player') {
        return suitCountThisTurn(suit, side) >= minCount;
    }

    function getTurnSummary(targetTurn, targetWave) {
        const ctx = getMatchContext();
        const t = targetTurn ?? ctx.turn;
        const w = targetWave ?? ctx.wave;
        const list = query({ turn: t, wave: w });

        return {
            turn: t,
            wave: w,
            plays: list.filter(ev => ev.type === 'card_play').length,
            attacks: list.filter(ev => ev.type === 'attack').length,
            directHits: list.filter(ev => ev.type === 'direct_hit').length,
            damageDealt: list
                .filter(ev => ev.type === 'attack' && ev.side === 'player')
                .reduce((s, ev) => s + ev.value, 0),
            damageTaken: list
                .filter(ev => (ev.type === 'attack' && ev.side === 'enemy') || ev.type === 'direct_hit')
                .reduce((s, ev) => s + ev.value, 0),
            playerDeaths: list.filter(ev => ev.type === 'card_death' && ev.side === 'player').length,
            enemyDeaths: list.filter(ev => ev.type === 'card_death' && ev.side === 'enemy').length,
            effects: list.filter(ev => ev.type === 'effect_trigger').length
        };
    }

    function getMatchTotals() {
        return {
            totalEvents: events.length,
            attacks: count({ types: ['attack', 'direct_hit'] }),
            damageDealt: sumValue({ type: 'attack', side: 'player' }),
            damageTaken: sumValue({
                types: ['attack', 'direct_hit'],
                predicate: ev => ev.type === 'direct_hit' || ev.side === 'enemy'
            }),
            enemyDeaths: count({ type: 'card_death', side: 'enemy' }),
            playerDeaths: count({ type: 'card_death', side: 'player' }),
            effects: count({ type: 'effect_trigger' }),
            heals: sumValue({ type: 'player_heal' })
        };
    }

    function subscribe(listener) {
        if (typeof listener === 'function') listeners.add(listener);
        return () => listeners.delete(listener);
    }

    function unsubscribe(listener) {
        listeners.delete(listener);
    }

    function exportState() {
        return events.map(ev => ({ ...ev, meta: { ...ev.meta } }));
    }

    function importState(savedEvents) {
        events = Array.isArray(savedEvents) ? savedEvents.map(ev => ({ ...ev })) : [];
        seq = events.reduce((max, ev) => Math.max(max, Number(ev.seq) || 0), 0);
        updateCounterBadge();
        emit({ type: 'history_restored', seq });
    }

    // ---------- UI MODAL XEM LỊCH SỬ TRẬN ĐẤU ----------
    let activeFilter = 'all';

    const TYPE_LABELS = {
        match_start: { label: 'BẮT ĐẦU', cls: 'ev-sys' },
        wave_spawn: { label: 'VÒNG QUÁI', cls: 'ev-wave' },
        card_play: { label: 'RA QUÂN', cls: 'ev-play' },
        card_return: { label: 'THU VỀ', cls: 'ev-sys' },
        card_swap: { label: 'ĐỔI Ô', cls: 'ev-sys' },
        redraw: { label: 'ĐỔI BÀI', cls: 'ev-sys' },
        attack: { label: 'TẤN CÔNG', cls: 'ev-atk' },
        direct_hit: { label: 'ĐÁNH THẲNG', cls: 'ev-hit' },
        effect_trigger: { label: 'HIỆU ỨNG', cls: 'ev-fx' },
        card_death: { label: 'TỬ TRẬN', cls: 'ev-die' },
        player_heal: { label: 'HỒI HP', cls: 'ev-heal' },
        turn_start: { label: 'LƯỢT MỚI', cls: 'ev-sys' },
        wave_clear: { label: 'QUA VÒNG', cls: 'ev-wave' },
        match_win: { label: 'CHIẾN THẮNG', cls: 'ev-win' },
        match_lose: { label: 'THẤT BẠI', cls: 'ev-die' }
    };

    function matchesUIFilter(ev) {
        if (activeFilter === 'all') return true;
        if (activeFilter === 'combat') return ev.type === 'attack' || ev.type === 'direct_hit';
        if (activeFilter === 'effect') return ev.type === 'effect_trigger' || ev.type === 'player_heal';
        if (activeFilter === 'death') return ev.type === 'card_death';
        if (activeFilter === 'board') return ['card_play', 'card_return', 'card_swap', 'redraw'].includes(ev.type);
        if (activeFilter === 'progress') return ['match_start', 'wave_spawn', 'wave_clear', 'turn_start', 'match_win', 'match_lose'].includes(ev.type);
        return true;
    }

    function escapeText(value) {
        return typeof escapeHTML === 'function'
            ? escapeHTML(value)
            : String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function renderModal() {
        const statsEl = document.getElementById('history-stats');
        const listEl = document.getElementById('history-list');
        if (!statsEl || !listEl) return;

        const totals = getMatchTotals();
        statsEl.innerHTML = [
            ['Sự kiện', totals.totalEvents, ''],
            ['ST gây ra', totals.damageDealt, 'gold'],
            ['ST nhận', totals.damageTaken, 'red'],
            ['Quái hạ', totals.enemyDeaths, 'green'],
            ['Quân mất', totals.playerDeaths, 'red'],
            ['Hiệu ứng', totals.effects, 'purple']
        ].map(([label, val, color]) =>
            `<div class="history-stat ${color}"><span>${label}</span><strong>${val}</strong></div>`
        ).join('');

        document.querySelectorAll('[data-history-filter]').forEach(btn => {
            btn.classList.toggle('is-active', btn.dataset.historyFilter === activeFilter);
        });

        const visible = events.filter(matchesUIFilter).slice().reverse();
        if (!visible.length) {
            listEl.innerHTML = '<p class="history-empty">Chưa có sự kiện nào khớp bộ lọc.</p>';
            return;
        }

        listEl.innerHTML = visible.map(ev => {
            const info = TYPE_LABELS[ev.type] || { label: ev.type.toUpperCase(), cls: 'ev-sys' };
            const laneTxt = ev.lane ? ` · Ô ${ev.lane}` : '';
            return `
                <div class="history-row">
                    <span class="history-tag ${info.cls}">${info.label}</span>
                    <div class="history-body">
                        <div class="history-meta">#${ev.seq} · Vòng ${ev.wave} · Lượt ${ev.turn}${laneTxt}</div>
                        <div class="history-text">${escapeText(ev.text)}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function setFilter(filter) {
        activeFilter = filter;
        renderModal();
    }

    function openModal() {
        const modal = document.getElementById('history-modal');
        if (!modal) return;
        renderModal();
        modal.hidden = false;
    }

    function closeModal() {
        const modal = document.getElementById('history-modal');
        if (modal) modal.hidden = true;
    }

    return {
        reset,
        record,
        all,
        query,
        latest,
        count,
        sumValue,
        getCardStats,
        didTriggerThisTurn,
        didTriggerThisWave,
        didTriggerThisMatch,
        didDieThisTurn,
        killedCount,
        tookDamageThisTurn,
        dealtDamageThisTurn,
        suitCountThisTurn,
        hasPlayedSuitThisTurn,
        getTurnSummary,
        getMatchTotals,
        subscribe,
        unsubscribe,
        exportState,
        importState,
        setFilter,
        openModal,
        closeModal,
        renderModal
    };
})();
