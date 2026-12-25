function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

const WESTERN_SUITS = [
    { id: 'hearts', label: '♥', name: 'Cơ', color: 'red' },
    { id: 'diamonds', label: '♦', name: 'Rô', color: 'red' },
    { id: 'clubs', label: '♣', name: 'Chuồn', color: 'dark' },
    { id: 'spades', label: '♠', name: 'Bích', color: 'dark' }
];
const WESTERN_RANKS = [
    { id: 'A', label: 'A', score: 1 },
    ...Array.from({ length: 9 }, (_, i) => ({
        id: String(i + 2),
        label: String(i + 2),
        score: i + 2
    })),
    { id: 'J', label: 'J', score: 11 },
    { id: 'Q', label: 'Q', score: 11 },
    { id: 'K', label: 'K', score: 11 }
];

function westernScore(rank) {
    return WESTERN_RANKS.find(item => item.id === rank)?.score;
}

function westernCardKey(card) {
    return `${card?.suit || ''}:${card?.rank || ''}`;
}

function isWesternCard(card) {
    return WESTERN_SUITS.some(suit => suit.id === card?.suit) &&
        WESTERN_RANKS.some(rank => rank.id === card?.rank);
}

function westernSuitLabel(suit) {
    return WESTERN_SUITS.find(item => item.id === suit)?.label || '';
}

function westernSuitName(suit) {
    return WESTERN_SUITS.find(item => item.id === suit)?.name || '';
}

function westernDeckStatus(deckCards) {
    const list = Array.isArray(deckCards) ? deckCards : [];
    const cardMap = {};
    const invalidCards = [];

    list.forEach(card => {
        if (!isWesternCard(card)) {
            invalidCards.push(card);
            return;
        }
        const key = westernCardKey(card);
        if (!cardMap[key]) cardMap[key] = [];
        cardMap[key].push(card);
    });

    const uniqueKeys = new Set(Object.keys(cardMap));
    const duplicateKeys = Object.keys(cardMap).filter(key => cardMap[key].length > 1);
    const expectedKeys = WESTERN_SUITS.flatMap(suit =>
        WESTERN_RANKS.map(rank => `${suit.id}:${rank.id}`)
    );
    const missingKeys = expectedKeys.filter(key => !uniqueKeys.has(key));
    const validCount = list.length - invalidCards.length;
    const isStandard = list.length === 52 &&
        validCount === 52 &&
        uniqueKeys.size === 52 &&
        duplicateKeys.length === 0 &&
        missingKeys.length === 0;

    const suitStats = WESTERN_SUITS.map(suit => {
        let presentCount = 0;
        let duplicateCount = 0;
        WESTERN_RANKS.forEach(rank => {
            const key = `${suit.id}:${rank.id}`;
            const matches = cardMap[key]?.length || 0;
            if (matches >= 1) presentCount += 1;
            if (matches > 1) duplicateCount += matches - 1;
        });
        return {
            ...suit,
            presentCount,
            duplicateCount,
            missingCount: WESTERN_RANKS.length - presentCount,
            total: WESTERN_RANKS.length
        };
    });

    let reason = 'Đủ 52 lá tiêu chuẩn · Sẵn sàng vào trận!';
    if (!isStandard) {
        if (list.length === 0) {
            reason = 'Bộ bài chưa có lá nào (0/52).';
        } else if (list.length > 52) {
            reason = `Vượt quá 52 lá (${list.length}/52). Cần bớt ${list.length - 52} lá.`;
        } else if (invalidCards.length > 0) {
            reason = `Có ${invalidCards.length} lá chưa gán tộc/quân bài Tây hợp lệ.`;
        } else if (duplicateKeys.length > 0) {
            reason = `Có ${duplicateKeys.length} quân bài bị trùng lặp (còn thiếu ${missingKeys.length} lá).`;
        } else {
            reason = `Còn thiếu ${missingKeys.length} lá để đủ 52 lá tiêu chuẩn (${uniqueKeys.size}/52).`;
        }
    }

    return {
        count: list.length,
        validCount,
        uniqueCount: uniqueKeys.size,
        isStandard,
        hasDuplicate: duplicateKeys.length > 0,
        duplicateKeys,
        missingKeys,
        invalidCards,
        missingCount: missingKeys.length,
        missingSuitCount: suitStats.filter(s => s.presentCount === 0).length,
        suitStats,
        cardMap,
        reason
    };
}

function getBattleDeckError(deckCards) {
    const status = westernDeckStatus(deckCards);
    if (status.isStandard) return '';
    return `Bộ bài chưa đủ điều kiện vào trận (yêu cầu đúng 52 lá bài Tây tiêu chuẩn: đủ 4 tộc Cơ/Rô/Chuồn/Bích, mỗi tộc đủ A–K, không trùng lặp).\n\nHiện trạng: ${status.reason}`;
}

const CARD_IMAGE_LIBRARY = [
    './asset/card/a1.png',
    './asset/card/a2.png',
    './asset/card/a3.png',
    './asset/card/a4.png',
    './asset/card/a5.png',
    './asset/card/a6.png',
    './asset/card/a7.png',
    './asset/card/a8.png',
    './asset/card/a9.png'
];

function getRandomCardImage() {
    return CARD_IMAGE_LIBRARY[Math.floor(Math.random() * CARD_IMAGE_LIBRARY.length)];
}

// Đọc thư viện hiệu ứng kiểu toán tử từ window.CARD_EFFECTS_REGISTRY
// (được nạp từ data/card-effects.json qua js/card-effects-data.js)
function getEffectsRegistry() {
    if (typeof window !== 'undefined' && window.CARD_EFFECTS_REGISTRY) {
        return window.CARD_EFFECTS_REGISTRY;
    }
    return {
        operators: { conditions: {}, conditionOps: { OR: 'hoặc' }, actions: {}, scopes: {} },
        effects: []
    };
}

function getAllCardEffects() {
    return getEffectsRegistry().effects || [];
}

function compareValue(left, cmp, right) {
    const a = Number(left);
    const b = Number(right);
    switch (cmp) {
        case '==': return a === b;
        case '!=': return a !== b;
        case '>':  return a > b;
        case '>=': return a >= b;
        case '<':  return a < b;
        case '<=': return a <= b;
        default:   return a >= b;
    }
}

function normalizeConditionItem(item) {
    if (!item) return null;
    if (typeof item === 'string') {
        if (item === 'same_suit_on_board') return { type: 'same_suit_on_board', cmp: '>=', value: 1, negate: false };
        if (item === 'ally_died_this_turn') return { type: 'ally_died_this_turn', negate: false };
        return null;
    }
    if (typeof item === 'object' && item.type) {
        return {
            type: String(item.type),
            cmp: item.cmp || '>=',
            value: item.value !== undefined ? item.value : 1,
            suit: item.suit || 'self',
            negate: Boolean(item.negate)
        };
    }
    return null;
}

function normalizeEffect(effect) {
    if (!effect) return null;
    const registry = getEffectsRegistry();
    const timingKeys = Object.keys(registry.operators?.timings || {
        on_play: 1, on_ally_play: 1, on_turn_start: 1,
        before_attack: 1, after_attack: 1, on_defend: 1, after_defend: 1, on_death: 1
    });

    // 1) Dạng mã hiệu ứng trong data/card-effects.json
    if (typeof effect === 'string') {
        const found = (registry.effects || []).find(item => item.id === effect);
        if (found) return normalizeEffect(found);

        // Tương thích mã v1.0 nếu còn lưu trong localStorage
        const legacyIdMap = {
            fx_steal_front_before_atk: 'fx_before_atk_steal_front',
            fx_steal_suit_or_def: 'fx_after_atk_or_def_steal_2',
            fx_buff_left_after_atk_or_def: 'fx_play_or_def_buff_left',
            fx_buff_same_suit_after_atk_or_def: 'fx_play_buff_same_suit',
            fx_buff_all_same_suit_or_def: 'fx_after_def_buff_same_suit',
            fx_aoe_after_atk: 'fx_after_atk_aoe_2',
            atk_plus_2: 'fx_before_atk_buff_revenge_or_suit',
            guard_plus_2: 'fx_defend_buff_self_no_ally',
            drain_1: 'fx_before_atk_steal_front',
            heal_2: 'fx_death_heal_2'
        };
        const mapped = legacyIdMap[effect]
            ? (registry.effects || []).find(item => item.id === legacyIdMap[effect])
            : null;
        return mapped ? normalizeEffect(mapped) : null;
    }

    // 2) Dạng v2.0 chuẩn { when, logicOp, conditions, action, scope, value, limit }
    if (typeof effect === 'object' && Array.isArray(effect.when) && effect.action) {
        return {
            id: effect.id || 'custom_fx',
            when: effect.when.filter(w => timingKeys.includes(w)).slice(0, 2),
            logicOp: ['AND', 'OR', 'XOR', 'NOT'].includes(effect.logicOp) ? effect.logicOp : 'AND',
            conditions: Array.isArray(effect.conditions)
                ? effect.conditions.map(normalizeConditionItem).filter(Boolean)
                : [],
            action: effect.action,
            scope: effect.scope || (effect.action === 'aoe_damage' ? 'enemy_all' : effect.action === 'buff_self' || effect.action === 'heal_player' ? 'self' : 'enemy_front'),
            value: Math.max(1, Math.min(20, Number(effect.value) || 1)),
            limit: ['once_per_turn', 'once_per_wave', 'once_per_match', 'unlimited'].includes(effect.limit)
                ? effect.limit
                : 'once_per_turn'
        };
    }

    // 3) Tương thích v1.0 { conditions: ['before_attack', ...], action, scope, value }
    if (typeof effect === 'object' && Array.isArray(effect.conditions) && effect.action) {
        const extractedWhen = effect.conditions.filter(c => timingKeys.includes(c));
        const extractedConds = effect.conditions
            .filter(c => !timingKeys.includes(c))
            .map(normalizeConditionItem)
            .filter(Boolean);
        return {
            id: effect.id || 'legacy_v1_fx',
            when: extractedWhen.length ? extractedWhen.slice(0, 2) : ['before_attack'],
            logicOp: 'AND',
            conditions: extractedConds,
            action: effect.action,
            scope: effect.scope || 'self',
            value: Math.max(1, Math.min(20, Number(effect.value) || 1)),
            limit: 'once_per_turn'
        };
    }

    return null;
}

function getCardEffect(effect) {
    return normalizeEffect(effect);
}

function describeConditionItem(cond) {
    const ops = getEffectsRegistry().operators || {};
    const template = (ops.conditions || {})[cond.type] || cond.type;
    const cmpText = (ops.comparators || {})[cond.cmp] || cond.cmp || '';
    const roleText = cond.value === 'attack' ? 'tấn công' : cond.value === 'defend' ? 'phòng thủ' : String(cond.value ?? '');
    const suitText = cond.suit === 'self' ? 'cùng tộc' : (westernSuitName(cond.suit) || cond.suit || '');

    const base = template
        .replace('{cmp}', cmpText)
        .replace('{value}', cond.type === 'turn_role' ? roleText : String(cond.value ?? ''))
        .replace('{suit}', suitText);

    return cond.negate ? `không (${base})` : base;
}

function describeEffect(effect) {
    const def = normalizeEffect(effect);
    if (!def) return 'Không có hiệu ứng';

    const ops = getEffectsRegistry().operators || {};
    const timingMap = ops.timings || {};
    const logicMap = ops.logicOps || {};
    const actionMap = ops.actions || {};
    const scopeMap = ops.scopes || {};
    const limitMap = ops.limits || {};

    const whenText = def.when.map(w => timingMap[w] || w).join(' hoặc ');
    const opWord = logicMap[def.logicOp] || 'và';
    const conditionText = def.conditions.map(describeConditionItem).join(` ${opWord} `);
    const condText = def.conditions.length
        ? def.logicOp === 'NOT'
            ? `Nếu không (${conditionText}) → `
            : `Nếu ${conditionText} → `
        : '';

    const rawAction = actionMap[def.action] || def.action;
    const actionText = rawAction.replace('{value}', String(def.value));
    let effectText = actionText;
    if (!['aoe_damage', 'buff_self', 'heal_player'].includes(def.action)) {
        const scopeText = scopeMap[def.scope] || def.scope;
        const prep = def.action === 'steal_points' ? 'từ' : def.action === 'damage' ? 'lên' : 'cho';
        effectText = `${actionText} ${prep} ${scopeText}`;
    }

    const limitText = def.limit && def.limit !== 'unlimited'
        ? ` (${limitMap[def.limit] || def.limit})`
        : '';

    return `[${whenText}] ${condText}${effectText}${limitText}.`;
}

function shortEffectLabel(effect) {
    const def = normalizeEffect(effect);
    if (!def) return '';
    return describeEffect(def).replace(/\.$/, '');
}

// Kiểm tra thời điểm (when) có khớp sự kiện đang xảy ra không
function matchesEffectTiming(def, timing) {
    return Boolean(def && Array.isArray(def.when) && def.when.includes(timing));
}

function matchesEffectCondition(def, timing, ctx = {}) {
    return matchesEffectTiming(def, timing) &&
        evaluateEffectConditions(def, ctx);
}

// Đánh giá biểu thức điều kiện boolean (AND / OR / XOR + NOT từng mục + so sánh số học)
function evaluateEffectConditions(def, ctx = {}) {
    if (!def || !Array.isArray(def.conditions) || def.conditions.length === 0) return true;

    const results = def.conditions.map(cond => {
        let passed = false;
        switch (cond.type) {
            case 'same_suit_on_board':
                passed = compareValue(ctx.sameSuitCount ?? 0, cond.cmp, cond.value);
                break;
            case 'ally_count':
                passed = compareValue(ctx.allyCount ?? 0, cond.cmp, cond.value);
                break;
            case 'enemy_count':
                passed = compareValue(ctx.enemyCount ?? 0, cond.cmp, cond.value);
                break;
            case 'self_score':
                passed = compareValue(ctx.selfScore ?? 0, cond.cmp, cond.value);
                break;
            case 'player_hp':
                passed = compareValue(ctx.playerHp ?? 20, cond.cmp, cond.value);
                break;
            case 'turn_role':
                passed = String(ctx.turnRole || 'attack') === String(cond.value);
                break;
            case 'ally_died_this_turn':
                passed = Boolean(ctx.allyDiedThisTurn);
                break;
            case 'suit_played_this_turn':
                {
                    const suit = cond.suit === 'self' ? ctx.selfSuit : cond.suit;
                    const count = suit
                        ? ctx.suitPlayedCounts?.[suit] ?? 0
                        : ctx.suitPlayedCount ?? 0;
                    passed = compareValue(count, cond.cmp, cond.value);
                }
                break;
            default:
                passed = false;
        }
        return cond.negate ? !passed : passed;
    });

    if (def.logicOp === 'OR') return results.some(Boolean);
    if (def.logicOp === 'XOR') return results.filter(Boolean).length === 1;
    if (def.logicOp === 'NOT') return results.length === 1 ? !results[0] : false;
    return results.every(Boolean); // mặc định AND
}

// Lấy danh sách mục tiêu theo scope: { slotIndex, side, card }
function resolveEffectTargets(scope, ownerSide, laneIndex, allySlots, foeSlots) {
    const source = allySlots[laneIndex];
    const targets = [];
    const foeSide = ownerSide === 'player' ? 'enemy' : 'player';

    if (scope === 'self') {
        if (source) targets.push({ slotIndex: laneIndex, side: ownerSide, card: source });
    } else if (scope === 'ally_left') {
        const idx = laneIndex - 1;
        if (idx >= 0 && allySlots[idx]) targets.push({ slotIndex: idx, side: ownerSide, card: allySlots[idx] });
    } else if (scope === 'ally_same_suit') {
        if (source?.suit) {
            allySlots.forEach((c, idx) => {
                if (c && idx !== laneIndex && c.suit === source.suit) {
                    targets.push({ slotIndex: idx, side: ownerSide, card: c });
                }
            });
        }
    } else if (scope === 'same_suit') {
        if (source?.suit) {
            allySlots.forEach((c, idx) => {
                if (c && c.suit === source.suit) {
                    targets.push({ slotIndex: idx, side: ownerSide, card: c });
                }
            });
        }
    } else if (scope === 'ally_all') {
        allySlots.forEach((c, idx) => {
            if (c) targets.push({ slotIndex: idx, side: ownerSide, card: c });
        });
    } else if (scope === 'enemy_front') {
        if (foeSlots[laneIndex]) targets.push({ slotIndex: laneIndex, side: foeSide, card: foeSlots[laneIndex] });
    } else if (scope === 'enemy_all') {
        foeSlots.forEach((c, idx) => {
            if (c) targets.push({ slotIndex: idx, side: foeSide, card: c });
        });
    }
    return targets;
}

function showPixelToast(message, type = 'info') {
    const existing = document.querySelector('.pixel-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `pixel-toast ${type === 'ok' ? 'is-ok' : type === 'err' ? 'is-err' : ''}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        if (toast.isConnected) toast.remove();
    }, 3200);
}
