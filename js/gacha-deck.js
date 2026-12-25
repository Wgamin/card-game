// =========================================
// DECK MANAGER PAGE (Quản lý bộ bài & kiểm tra chuẩn 52 lá)
// =========================================

let matrixFilter = 'all';

function getPresetDeckId() {
    return localStorage.getItem('preset_deck_id') || '';
}

function setPresetDeckId(id) {
    localStorage.setItem('preset_deck_id', String(id));
}

function getDeckCards(deckId) {
    return cards.filter(card => card && String(card.deckId) === String(deckId));
}

function renderHeaderStats() {
    const readyCount = decks.filter(deck => westernDeckStatus(getDeckCards(deck.id)).isStandard).length;
    document.getElementById('stat-total-decks').textContent = decks.length;
    document.getElementById('stat-ready-decks').textContent = readyCount;
    const unassignedCount = cards.filter(card => card && !card.deckId).length;
    document.getElementById('stat-total-cards').textContent = unassignedCount;
    document.getElementById('deck-list-count').textContent = `${decks.length} BỘ`;
    const memeEl = document.getElementById('header-meme');
    if (memeEl && typeof MemeStorage !== 'undefined') {
        memeEl.textContent = MemeStorage.getBalance();
    }
}

document.getElementById('deck-form').addEventListener('submit', function(event) {
    event.preventDefault();

    const id = document.getElementById('deck-id').value;
    const name = document.getElementById('deck-name').value.trim();

    if (!name) return;

    if (id) {
        const deck = decks.find(item => String(item.id) === String(id));
        if (deck) {
            deck.name = name;
            showPixelToast(`Đã đổi tên bộ bài thành "${name}".`, 'ok');
        }
    } else {
        const newDeck = { id: createId(), name };
        decks.push(newDeck);
        selectedDeckId = newDeck.id;
        showPixelToast(`Đã tạo bộ bài mới "${name}".`, 'ok');
    }

    saveData();
    resetDeckForm();
    renderDeckPage();
});

function renderDeckList() {
    const container = document.getElementById('deck-list');
    const presetId = getPresetDeckId();

    if (decks.length === 0) {
        container.innerHTML = '<p class="text-slate-500 text-xl">Chưa có bộ bài nào.</p>';
        return;
    }

    container.innerHTML = decks.map(deck => {
        const status = westernDeckStatus(getDeckCards(deck.id));
        const active = String(deck.id) === String(selectedDeckId);
        const isPreset = String(deck.id) === String(presetId);
        const percent = Math.min(100, Math.round((status.uniqueCount / 52) * 100));

        const statusBadge = status.isStandard
            ? '<span class="pixel-badge badge-ok">✓ ĐỦ 52</span>'
            : status.hasDuplicate || status.count > 52
                ? '<span class="pixel-badge badge-err">! TRÙNG/DƯ</span>'
                : status.invalidCards.length > 0
                    ? '<span class="pixel-badge badge-warn">⚠ LỖI</span>'
                    : `<span class="pixel-badge badge-info">THIẾU ${status.missingCount}</span>`;

        const fillColor = status.isStandard
            ? 'text-emerald-400'
            : status.hasDuplicate || status.count > 52
                ? 'text-rose-400'
                : 'text-cyan-400';

        const suitMini = status.suitStats.map(suit => {
            const color = suit.color === 'red' ? 'text-rose-400' : 'text-slate-200';
            return `<span class="${color}">${suit.label}${suit.presentCount}</span>`;
        }).join(' ');

        return `
            <article class="deck-item ${active ? 'is-selected' : ''} ${isPreset ? 'is-preset' : ''}" onclick="selectDeck('${deck.id}')">
                <div class="flex flex-wrap items-start justify-between gap-2">
                    <h3 class="pixel-font text-[11px] leading-relaxed ${isPreset ? 'text-yellow-300' : 'text-slate-100'} break-words">
                        ${escapeHTML(deck.name)}
                    </h3>
                    <div class="flex flex-wrap gap-1.5">
                        ${isPreset ? '<span class="pixel-badge badge-preset">ĐẤU</span>' : ''}
                        ${statusBadge}
                    </div>
                </div>

                <div class="mt-3 space-y-1.5">
                    <div class="flex items-center justify-between text-lg">
                        <span class="text-slate-300">${status.uniqueCount}/52 lá chuẩn</span>
                        <span class="flex gap-2 text-lg">${suitMini}</span>
                    </div>
                    <div class="pixel-progress" style="height: 12px;">
                        <div class="pixel-progress-fill ${fillColor}" style="width: ${percent}%"></div>
                    </div>
                </div>

                <div class="flex flex-wrap gap-2 mt-3.5" onclick="event.stopPropagation()">
                    <button type="button" onclick="selectDeck('${deck.id}')"
                        class="pixel-btn ${active ? 'btn-cyan' : 'btn-slate'} px-3 py-1.5 pixel-font text-[9px] flex-1">
                        ${active ? '● ĐANG XEM' : 'XEM'}
                    </button>
                    <button type="button" onclick="editDeck('${deck.id}')"
                        class="pixel-btn btn-blue px-3 py-1.5 pixel-font text-[9px]">
                        SỬA
                    </button>
                    <button type="button" onclick="deleteDeck('${deck.id}')"
                        class="pixel-btn btn-red px-3 py-1.5 pixel-font text-[9px]">
                        XÓA
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function renderSelectedDeckInspector() {
    const deck = decks.find(item => String(item.id) === String(selectedDeckId)) || decks[0];
    if (!deck) return;

    const deckCards = getDeckCards(deck.id);
    const status = westernDeckStatus(deckCards);
    const isPreset = String(deck.id) === String(getPresetDeckId());
    const percent = Math.min(100, Math.round((status.uniqueCount / 52) * 100));

    document.getElementById('selected-deck-name').textContent = deck.name;
    document.getElementById('selected-deck-score').textContent = `${status.uniqueCount}/52`;
    document.getElementById('selected-deck-score').className =
        `pixel-font text-lg sm:text-2xl ${status.isStandard ? 'text-emerald-400' : 'text-cyan-300'}`;

    const reasonEl = document.getElementById('selected-deck-reason');
    reasonEl.textContent = status.reason;
    reasonEl.className = `text-xl ${
        status.isStandard
            ? 'text-emerald-300'
            : status.hasDuplicate || status.count > 52
                ? 'text-rose-300'
                : 'text-amber-200'
    }`;

    const badgesEl = document.getElementById('selected-deck-badges');
    badgesEl.innerHTML = [
        isPreset ? '<span class="pixel-badge badge-preset">⚔ BỘ ĐẤU HIỆN TẠI</span>' : '',
        status.isStandard
            ? '<span class="pixel-badge badge-ok">✓ SẴN SÀNG VÀO TRẬN</span>'
            : '<span class="pixel-badge badge-err">✗ CHƯA ĐỦ ĐIỀU KIỆN ĐẤU</span>'
    ].join('');

    const progressEl = document.getElementById('selected-deck-progress');
    progressEl.style.width = `${percent}%`;
    progressEl.className = `pixel-progress-fill ${
        status.isStandard
            ? 'text-emerald-400'
            : status.hasDuplicate || status.count > 52
                ? 'text-rose-400'
                : 'text-yellow-400'
    }`;

    // Suit progress cards
    document.getElementById('suit-stats-grid').innerHTML = status.suitStats.map(suit => {
        const done = suit.presentCount === suit.total && suit.duplicateCount === 0;
        const pct = Math.round((suit.presentCount / suit.total) * 100);
        const suitColor = suit.color === 'red' ? 'text-rose-400' : 'text-slate-100';
        const borderCls = done
            ? 'border-emerald-500'
            : suit.duplicateCount > 0
                ? 'border-rose-500'
                : 'border-slate-700';

        return `
            <div class="pixel-inset p-3 border-2 ${borderCls} space-y-1.5">
                <div class="flex items-center justify-between">
                    <span class="pixel-font text-[10px] ${suitColor}">${suit.label} ${suit.name}</span>
                    <span class="pixel-font text-[10px] ${done ? 'text-emerald-400' : 'text-slate-300'}">${suit.presentCount}/${suit.total}</span>
                </div>
                <div class="pixel-progress" style="height: 10px;">
                    <div class="pixel-progress-fill ${done ? 'text-emerald-400' : suit.color === 'red' ? 'text-rose-400' : 'text-slate-300'}" style="width: ${pct}%"></div>
                </div>
                <p class="text-base ${suit.duplicateCount > 0 ? 'text-rose-300' : done ? 'text-emerald-300' : 'text-slate-400'}">
                    ${suit.duplicateCount > 0
                        ? `Trùng ${suit.duplicateCount} lá`
                        : done
                            ? 'Hoàn tất!'
                            : `Thiếu ${suit.missingCount} lá`}
                </p>
            </div>
        `;
    }).join('');

    // Action links
    document.getElementById('manage-cards-link').href = `card-manager.html?deck=${encodeURIComponent(deck.id)}`;

    const setPresetBtn = document.getElementById('set-preset-btn');
    if (isPreset && status.isStandard) {
        setPresetBtn.textContent = '✓ ĐANG LÀ BỘ ĐẤU';
        setPresetBtn.className = 'pixel-btn btn-green px-4 py-3 pixel-font text-[10px]';
    } else if (status.isStandard) {
        setPresetBtn.textContent = '⚔️ ĐẶT LÀM BỘ ĐẤU';
        setPresetBtn.className = 'pixel-btn btn-gold px-4 py-3 pixel-font text-[10px]';
    } else {
        setPresetBtn.textContent = '🔒 CẦN ĐỦ 52 LÁ ĐỂ ĐẤU';
        setPresetBtn.className = 'pixel-btn btn-slate px-4 py-3 pixel-font text-[10px]';
    }

    const goBattle = document.getElementById('go-battle-link');
    goBattle.className = `pixel-btn ${status.isStandard ? 'btn-battle' : 'btn-slate'} px-4 py-3 pixel-font text-[10px]`;

    // Invalid cards panel
    const invalidPanel = document.getElementById('invalid-cards-panel');
    if (status.invalidCards.length > 0) {
        invalidPanel.hidden = false;
        document.getElementById('invalid-cards-count').textContent = `${status.invalidCards.length} LÁ`;
        document.getElementById('invalid-cards-list').innerHTML = status.invalidCards.map(card => `
            <div class="pixel-inset p-3 flex items-center justify-between gap-2">
                <div class="min-w-0">
                    <strong class="block text-xl text-amber-200 truncate">${escapeHTML(card.name || 'Không tên')}</strong>
                    <span class="text-base text-slate-400">Điểm: ${Number(card.score) || 0} · Tộc/Quân: ${escapeHTML(card.suit || '?')}/${escapeHTML(card.rank || '?')}</span>
                </div>
                <a href="card-manager.html?deck=${encodeURIComponent(deck.id)}&edit=${encodeURIComponent(card.id)}"
                    class="pixel-btn btn-blue px-3 py-1.5 pixel-font text-[9px] shrink-0">
                    SỬA
                </a>
            </div>
        `).join('');
    } else {
        invalidPanel.hidden = true;
    }

    // Matrix filter counts
    document.getElementById('mf-missing').textContent = status.missingCount;
    document.getElementById('mf-present').textContent = status.uniqueCount;
    document.getElementById('mf-dup').textContent = status.duplicateKeys.length;

    renderMatrix(deck, status);
}

function renderMatrix(deck, status) {
    const container = document.getElementById('deck-matrix');

    container.innerHTML = WESTERN_SUITS.map(suit => {
        const suitStat = status.suitStats.find(item => item.id === suit.id);
        const suitDone = suitStat.presentCount === suitStat.total && suitStat.duplicateCount === 0;

        const cells = WESTERN_RANKS.map(rank => {
            const key = `${suit.id}:${rank.id}`;
            const matches = status.cardMap[key] || [];
            const state = matches.length === 0
                ? 'missing'
                : matches.length === 1
                    ? 'present'
                    : 'duplicate';

            const dimmed = matrixFilter !== 'all' && matrixFilter !== state;
            const dimStyle = dimmed ? 'style="opacity:0.2"' : '';

            if (state === 'missing') {
                const addUrl = `card-manager.html?deck=${encodeURIComponent(deck.id)}&suit=${encodeURIComponent(suit.id)}&rank=${encodeURIComponent(rank.id)}`;
                return `
                    <a href="${addUrl}" ${dimStyle}
                        class="slot-cell is-missing"
                        title="Thiếu ${rank.label} ${suit.name} — Bấm để thêm lá này">
                        <span class="slot-rank-suit">${rank.label}${suit.label}</span>
                        <span class="slot-plus">+</span>
                    </a>
                `;
            }

            const primary = matches[0];
            const hasFx = matches.some(c => Boolean(c.effect));
            const title = state === 'duplicate'
                ? `Trùng ${matches.length} lá ${rank.label} ${suit.name}! Bấm để xử lý.`
                : `${primary.name} · Điểm ${primary.score}${primary.effect ? ' · ' + describeEffect(primary.effect) : ''} — Bấm để xem chi tiết`;

            if (state === 'duplicate') {
                const dupUrl = `card-manager.html?deck=${encodeURIComponent(deck.id)}&suit=${encodeURIComponent(suit.id)}&rank=${encodeURIComponent(rank.id)}`;
                return `
                    <a href="${dupUrl}" ${dimStyle}
                        class="slot-cell is-duplicate"
                        title="${escapeHTML(title)}">
                        <span class="slot-dup-badge">×${matches.length}</span>
                        <span class="slot-rank-suit">${rank.label}${suit.label}</span>
                        <span class="slot-sub">TRÙNG</span>
                    </a>
                `;
            }

            return `
                <button type="button" ${dimStyle}
                    onclick="previewMatrixCard('${primary.id}')"
                    class="slot-cell is-present ${suit.color === 'red' ? 'suit-red' : 'suit-dark'}"
                    title="${escapeHTML(title)}">
                    ${hasFx ? '<span class="slot-fx-dot" title="Có hiệu ứng"></span>' : ''}
                    <span class="slot-rank-suit">${rank.label}${suit.label}</span>
                    <span class="slot-sub">${Number(primary.score) || 0}Đ</span>
                </button>
            `;
        }).join('');

        return `
            <div class="suit-row">
                <div class="suit-header ${suit.color === 'red' ? 'suit-red' : 'suit-dark'} ${suitDone ? 'suit-complete' : ''}">
                    <span class="text-2xl leading-none">${suit.label}</span>
                    <span class="pixel-font text-[9px]">${suit.name.toUpperCase()}</span>
                    <span class="text-base text-slate-300">${suitStat.presentCount}/13</span>
                </div>
                ${cells}
            </div>
        `;
    }).join('');
}

function previewMatrixCard(cardId) {
    const card = cards.find(item => String(item.id) === String(cardId));
    if (!card) return;
    const deck = decks.find(item => String(item.id) === String(card.deckId));
    openCardDetail(card, deck?.name || '');

    // Bổ sung nút Sửa nhanh vào modal chi tiết
    const info = document.getElementById('card-detail-content');
    if (info && !info.querySelector('.quick-edit-link')) {
        const actions = document.createElement('div');
        actions.className = 'quick-edit-link flex flex-wrap gap-2 pt-2';
        actions.innerHTML = `
            <a href="card-manager.html?deck=${encodeURIComponent(card.deckId)}&edit=${encodeURIComponent(card.id)}"
                class="pixel-btn btn-blue px-4 py-2 pixel-font text-[10px]">
                ✎ SỬA LÁ NÀY
            </a>
        `;
        info.appendChild(actions);
    }
}

function setMatrixFilter(filter) {
    matrixFilter = filter;
    document.querySelectorAll('[data-matrix-filter]').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.matrixFilter === filter);
    });
    renderSelectedDeckInspector();
}

function selectDeck(id) {
    selectedDeckId = id;
    saveData();
    renderDeckPage();
}

function setAsBattleDeck() {
    const deck = decks.find(item => String(item.id) === String(selectedDeckId));
    if (!deck) return;
    const err = getBattleDeckError(getDeckCards(deck.id));
    if (err) {
        alert(err);
        return;
    }
    setPresetDeckId(deck.id);
    showPixelToast(`Đã đặt "${deck.name}" làm bộ bài chiến đấu!`, 'ok');
    renderDeckPage();
}

function editDeck(id) {
    const deck = decks.find(item => String(item.id) === String(id));
    if (!deck) return;

    document.getElementById('deck-id').value = deck.id;
    document.getElementById('deck-name').value = deck.name;
    document.getElementById('deck-form-title').innerText = '> ĐỔI TÊN BỘ BÀI';
    document.getElementById('deck-submit-btn').innerText = '✓ CẬP NHẬT';
    document.getElementById('deck-submit-btn').className = 'pixel-btn btn-blue px-4 py-2.5 pixel-font text-[10px] flex-1';

    document.getElementById('deck-name').focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteDeck(id) {
    const deck = decks.find(item => String(item.id) === String(id));
    if (!deck) return;

    if (decks.length <= 1) {
        showPixelToast('Phải giữ lại ít nhất 1 bộ bài.', 'err');
        return;
    }

    const count = getDeckCards(id).length;
    const message = count > 0
        ? `Xóa bộ bài "${deck.name}" và toàn bộ ${count} lá bài bên trong?`
        : `Xóa bộ bài "${deck.name}"?`;
    if (!confirm(message)) return;

    cards = cards.filter(card => String(card.deckId) !== String(id));
    decks = decks.filter(item => String(item.id) !== String(id));

    if (String(selectedDeckId) === String(id)) {
        selectedDeckId = decks[0].id;
    }
    if (String(getPresetDeckId()) === String(id)) {
        setPresetDeckId(decks[0].id);
    }

    saveData();
    showPixelToast(`Đã xóa bộ bài "${deck.name}".`, 'info');
    renderDeckPage();
}

function resetDeckForm() {
    document.getElementById('deck-form').reset();
    document.getElementById('deck-id').value = '';
    document.getElementById('deck-form-title').innerText = '> TẠO BỘ BÀI MỚI';
    document.getElementById('deck-submit-btn').innerText = '＋ LƯU BỘ BÀI';
    document.getElementById('deck-submit-btn').className = 'pixel-btn btn-green px-4 py-2.5 pixel-font text-[10px] flex-1';
}

function renderDeckPage() {
    renderHeaderStats();
    renderDeckList();
    renderSelectedDeckInspector();
}

initializeData();
if (!decks.some(deck => String(deck.id) === String(getPresetDeckId()))) {
    setPresetDeckId(decks[0].id);
}
if (typeof MemeStorage !== 'undefined') {
    MemeStorage.setBalance(MemeStorage.getBalance());
}
renderDeckPage();
