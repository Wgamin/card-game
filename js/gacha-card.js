// =========================================
// CARD MANAGER PAGE (CRUD lá bài, preview trực tiếp & lọc nâng cao)
// =========================================

let currentSuitFilter = '';
let previewImageData = '';

function getDeckCards(deckId) {
    return cards.filter(card => card && String(card.deckId) === String(deckId));
}

function renderHeaderMeme() {
    const memeEl = document.getElementById('header-meme');
    if (memeEl && typeof MemeStorage !== 'undefined') {
        memeEl.textContent = MemeStorage.getBalance();
    }
}

function renderSelects() {
    const options = decks.map(deck =>
        `<option value="${escapeHTML(deck.id)}">${escapeHTML(deck.name)}</option>`
    ).join('');

    const cardSelect = document.getElementById('card-deck');
    const filterSelect = document.getElementById('filter-deck');
    const prevCardDeck = cardSelect.value;
    const prevFilter = filterSelect.value;

    cardSelect.innerHTML = '<option value="">📦 Kho chung (chưa gán bộ bài)</option>' + options;
    filterSelect.innerHTML =
        '<option value="">Tất cả bộ bài &amp; kho</option>' +
        '<option value="__unassigned__">📦 Kho chung (chưa gán bộ)</option>' +
        options;

    if (prevCardDeck === '' || decks.some(d => String(d.id) === String(prevCardDeck))) {
        cardSelect.value = prevCardDeck;
    } else {
        cardSelect.value = '';
    }

    if (prevFilter === '__unassigned__' || (prevFilter && decks.some(d => String(d.id) === String(prevFilter)))) {
        filterSelect.value = prevFilter;
    }
}

function applyStandardScore() {
    const rank = document.getElementById('card-rank').value;
    const score = westernScore(rank);
    if (score) {
        document.getElementById('card-score').value = score;
        updateLivePreview();
    }
}

function renderEffectOptions() {
    const select = document.getElementById('card-effect');
    const current = select.value;
    const allEffects = getAllCardEffects();
    const options = allEffects.map(def =>
        `<option value="${escapeHTML(def.id)}">${escapeHTML(describeEffect(def))}</option>`
    ).join('');
    select.innerHTML = '<option value="">Không có hiệu ứng</option>' + options;
    select.value = current && allEffects.some(e => e.id === current) ? current : '';
}

function getFormEffect() {
    const id = document.getElementById('card-effect').value;
    return id && getAllCardEffects().some(e => e.id === id) ? id : null;
}

function updateSlotAvailability() {
    const badge = document.getElementById('slot-availability');
    const id = document.getElementById('card-id').value;
    const deckId = document.getElementById('card-deck').value;
    const suit = document.getElementById('card-suit').value;
    const rank = document.getElementById('card-rank').value;

    if (!deckId) {
        badge.className = 'pixel-badge badge-info';
        badge.textContent = '📦 LƯU VÀO KHO CHUNG';
        return;
    }

    const deckCards = getDeckCards(deckId);
    const key = westernCardKey({ suit, rank });
    const duplicate = deckCards.some(card =>
        String(card.id) !== String(id) && westernCardKey(card) === key
    );
    const label = `${rank} ${westernSuitLabel(suit)}`;

    if (duplicate) {
        badge.className = 'pixel-badge badge-err';
        badge.textContent = `! BỘ NÀY ĐÃ CÓ ${label}`;
    } else if (!id && deckCards.length >= 52) {
        badge.className = 'pixel-badge badge-warn';
        badge.textContent = '! BỘ BÀI ĐÃ ĐỦ 52 LÁ';
    } else {
        badge.className = 'pixel-badge badge-ok';
        badge.textContent = `✓ Ô ${label} HỢP LỆ`;
    }
}

function updateLivePreview() {
    const suit = document.getElementById('card-suit').value;
    const rank = document.getElementById('card-rank').value;
    const name = document.getElementById('card-name').value.trim() || `${rank} ${westernSuitLabel(suit)}`;
    const score = Number(document.getElementById('card-score').value) || 1;
    const effect = getFormEffect();
    const deckId = document.getElementById('card-deck').value;
    const deck = decks.find(item => String(item.id) === String(deckId));

    const previewCard = {
        id: 'live-preview',
        name,
        suit,
        rank,
        score,
        image: previewImageData || document.getElementById('card-image').value || '',
        effect
    };

    document.getElementById('live-card-preview').innerHTML = cardMarkup(previewCard, {
        clickable: false,
        deckName: deck?.name || ''
    });

    const caption = document.getElementById('live-effect-caption');
    const effectDef = getCardEffect(effect);
    const effectText = effectDef ? describeEffect(effectDef) : 'Không có hiệu ứng';
    caption.textContent = effectText;
    caption.className = `text-lg text-center ${effectDef ? 'text-purple-300' : 'text-slate-400'}`;

    const descEl = document.getElementById('card-effect-desc');
    if (descEl) {
        descEl.textContent = effectDef ? effectText : 'Lá bài này không có hiệu ứng đặc biệt.';
    }

    updateSlotAvailability();
}

function renderFilterDeckSummary() {
    const summaryEl = document.getElementById('filter-deck-summary');
    const filterDeckId = document.getElementById('filter-deck').value;

    if (!filterDeckId) {
        const ready = decks.filter(d => westernDeckStatus(getDeckCards(d.id)).isStandard).length;
        const poolCount = cards.filter(c => c && !c.deckId).length;
        summaryEl.innerHTML = `Đang xem <strong class="text-cyan-300">tất cả (${cards.length} lá)</strong> · <strong class="text-yellow-300">${poolCount} lá</strong> đang chờ trong kho chung · <strong class="${ready > 0 ? 'text-emerald-400' : 'text-amber-300'}">${ready}/${decks.length} bộ</strong> đủ 52 lá chuẩn.`;
        return;
    }

    if (filterDeckId === '__unassigned__') {
        const poolCount = cards.filter(c => c && !c.deckId).length;
        summaryEl.innerHTML = `<strong class="text-yellow-300">📦 Kho lá bài chung</strong>: <strong class="text-cyan-300">${poolCount} lá</strong> quay từ Gacha hoặc chưa gán bộ bài. Dùng menu chọn bộ ở từng thẻ để đưa vào bộ bài.`;
        return;
    }

    const deck = decks.find(d => String(d.id) === String(filterDeckId));
    if (!deck) return;
    const status = westernDeckStatus(getDeckCards(deck.id));
    summaryEl.innerHTML = `<strong class="text-yellow-300">${escapeHTML(deck.name)}</strong>: <strong class="${status.isStandard ? 'text-emerald-400' : 'text-cyan-300'}">${status.uniqueCount}/52 lá</strong> · ${escapeHTML(status.reason)}`;
}

function setSuitFilter(suit) {
    currentSuitFilter = suit;
    document.querySelectorAll('[data-suit-filter]').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.suitFilter === suit);
    });
    renderCardList();
}

function renderCardList() {
    const container = document.getElementById('card-list');
    const search = document.getElementById('card-search').value.trim().toLowerCase();
    const filterDeck = document.getElementById('filter-deck').value;
    const filterEffect = document.getElementById('filter-effect').value;
    const sortBy = document.getElementById('sort-cards').value;

    // Tạo map kiểm tra trùng theo từng bộ bài
    const deckStatusMap = new Map();
    decks.forEach(deck => {
        deckStatusMap.set(String(deck.id), westernDeckStatus(getDeckCards(deck.id)));
    });

    const filtered = cards.filter(card => {
        const label = `${card.rank || ''} ${westernSuitLabel(card.suit)}`.toLowerCase();
        const matchesSearch = !search ||
            String(card.name || '').toLowerCase().includes(search) ||
            label.includes(search);
        const matchesDeck = !filterDeck
            ? true
            : filterDeck === '__unassigned__'
                ? !card.deckId
                : String(card.deckId) === String(filterDeck);
        const matchesSuit = !currentSuitFilter || card.suit === currentSuitFilter;
        const matchesEffect = !filterEffect ||
            (filterEffect === 'yes' ? Boolean(card.effect) : !card.effect);
        return matchesSearch && matchesDeck && matchesSuit && matchesEffect;
    });

    const suitOrder = { hearts: 0, diamonds: 1, clubs: 2, spades: 3 };
    const rankOrder = Object.fromEntries(WESTERN_RANKS.map((r, i) => [r.id, i]));

    filtered.sort((a, b) => {
        if (sortBy === 'standard') {
            const sa = suitOrder[a.suit] ?? 99;
            const sb = suitOrder[b.suit] ?? 99;
            if (sa !== sb) return sa - sb;
            return (rankOrder[a.rank] ?? 99) - (rankOrder[b.rank] ?? 99);
        }
        if (sortBy === 'score_desc') {
            return (Number(b.score) || 0) - (Number(a.score) || 0);
        }
        if (sortBy === 'score_asc') {
            return (Number(a.score) || 0) - (Number(b.score) || 0);
        }
        // newest
        return Number(b.id) - Number(a.id);
    });

    document.getElementById('card-count').textContent = `${filtered.length} / ${cards.length} LÁ`;
    renderFilterDeckSummary();

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="col-span-full pixel-inset p-8 text-center space-y-2">
                <p class="pixel-font text-xs text-slate-400">KHÔNG TÌM THẤY LÁ BÀI</p>
                <p class="text-xl text-slate-500">Hãy đổi bộ lọc hoặc thêm lá bài mới ở khung phía trên.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(card => {
        const deck = card.deckId
            ? decks.find(item => String(item.id) === String(card.deckId))
            : null;
        const st = deck ? deckStatusMap.get(String(deck.id)) : null;
        const isUnassigned = !deck;
        const isInvalid = !isWesternCard(card);
        const isDup = !isUnassigned && !isInvalid && st && st.duplicateKeys.includes(westernCardKey(card));
        const badge = isInvalid
            ? '<span class="pixel-badge badge-warn">⚠ CHƯA CHUẨN</span>'
            : isUnassigned
                ? '<span class="pixel-badge badge-preset">KHO</span>'
                : isDup
                    ? '<span class="pixel-badge badge-err">! TRÙNG QUÂN</span>'
                    : `<span class="pixel-badge badge-info">${escapeHTML(card.rank || '?')}${escapeHTML(westernSuitLabel(card.suit))}</span>`;

        const quickAssignOptions = [
            `<option value="" ${isUnassigned ? 'selected' : ''}>📦 Kho chung</option>`,
            ...decks.map(d =>
                `<option value="${escapeHTML(d.id)}" ${String(d.id) === String(card.deckId) ? 'selected' : ''}>${escapeHTML(d.name)}</option>`
            )
        ].join('');

        return `
            <article class="card-tile ${isInvalid ? 'is-invalid' : isDup ? 'is-dup' : ''}">
                <div class="w-full flex items-center justify-between gap-2">
                    <span class="text-base ${isUnassigned ? 'text-yellow-300' : 'text-slate-400'} truncate">${escapeHTML(deck?.name || 'Kho chung (chưa gán)')}</span>
                    ${badge}
                </div>

                ${cardMarkup(card, {
                    clickable: true,
                    deckName: deck?.name || 'Kho Lá Bài chung'
                })}

                <select aria-label="Chuyển lá bài vào bộ"
                    onchange="assignCardToDeck('${card.id}', this.value)"
                    class="pixel-input w-full px-2 py-1 text-base">
                    ${quickAssignOptions}
                </select>

                <div class="flex gap-2 w-full mt-auto">
                    <button type="button" onclick="editCard('${card.id}')"
                        class="pixel-btn btn-blue flex-1 py-2 pixel-font text-[9px]">
                        ✎ SỬA
                    </button>
                    <button type="button" onclick="deleteCard('${card.id}')"
                        class="pixel-btn btn-red flex-1 py-2 pixel-font text-[9px]">
                        ✕ XÓA
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function readImage(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 500;
                canvas.height = 700;

                const context = canvas.getContext('2d');
                const scale = Math.min(
                    canvas.width / image.naturalWidth,
                    canvas.height / image.naturalHeight
                );
                const width = image.naturalWidth * scale;
                const height = image.naturalHeight * scale;
                context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);

                resolve(canvas.toDataURL('image/webp', 0.9));
            } catch (error) {
                reject(error);
            } finally {
                URL.revokeObjectURL(objectUrl);
            }
        };

        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Trình duyệt không thể đọc ảnh này.'));
        };
        image.src = objectUrl;
    });
}

document.getElementById('card-form').addEventListener('submit', async function(event) {
    event.preventDefault();

    const id = document.getElementById('card-id').value;
    const name = document.getElementById('card-name').value.trim();
    const deckId = document.getElementById('card-deck').value;
    const suit = document.getElementById('card-suit').value;
    const rank = document.getElementById('card-rank').value;
    const score = Number(document.getElementById('card-score').value);
    const file = document.getElementById('card-image-file').files[0];
    const effect = getFormEffect();

    if (!name || !isWesternCard({ suit, rank })) {
        showPixelToast('Vui lòng nhập tên và chọn quân bài Tây hợp lệ.', 'err');
        return;
    }
    if (!Number.isInteger(score) || score < 1 || score > 11) {
        showPixelToast('Điểm card phải là số nguyên từ 1 đến 11.', 'err');
        return;
    }
    if (deckId) {
        if (!decks.some(deck => String(deck.id) === String(deckId))) {
            showPixelToast('Bộ bài không tồn tại.', 'err');
            return;
        }

        const deckCards = getDeckCards(deckId);
        const key = westernCardKey({ suit, rank });
        const duplicate = deckCards.some(card =>
            String(card.id) !== String(id) && westernCardKey(card) === key
        );
        if (duplicate) {
            showPixelToast(`Bộ bài này đã có lá ${rank} ${westernSuitLabel(suit)}. Không thể trùng!`, 'err');
            return;
        }
        if (!id && deckCards.length >= 52) {
            showPixelToast('Một bộ bài chỉ được chứa tối đa 52 lá.', 'err');
            return;
        }
    }

    const existingCard = id
        ? cards.find(card => String(card.id) === String(id))
        : null;

    if (id && !existingCard) {
        showPixelToast('Không tìm thấy lá bài cần sửa.', 'err');
        return;
    }

    let image = previewImageData || document.getElementById('card-image').value || existingCard?.image || '';
    if (file) {
        if (file.type && !file.type.startsWith('image/')) {
            showPixelToast('File tải lên phải là hình ảnh.', 'err');
            return;
        }
        try {
            image = await readImage(file);
        } catch {
            showPixelToast('Không thể đọc hình ảnh.', 'err');
            return;
        }
    }

    if (!image) image = getRandomCardImage();

    if (existingCard?.image && image !== existingCard.image) {
        const oldImage = existingCard.image;
        cards.forEach(c => { if (c.image === oldImage) c.image = image; });
    }

    if (existingCard) {
        Object.assign(existingCard, { name, deckId, suit, rank, score, image, effect });
        showPixelToast(`Đã cập nhật lá "${name}".`, 'ok');
    } else {
        cards.push({ id: createId(), name, deckId, suit, rank, score, image, effect });
        showPixelToast(
            deckId
                ? `Đã thêm lá "${name}" (${rank} ${westernSuitLabel(suit)}).`
                : `Đã thêm lá "${name}" vào Kho Lá Bài chung.`,
            'ok'
        );
    }

    if (deckId) selectedDeckId = deckId;
    saveData();
    resetCardForm();
    renderCardPage();
});

function assignCardToDeck(cardId, targetDeckId) {
    const card = cards.find(item => String(item.id) === String(cardId));
    if (!card) return;

    if (!targetDeckId) {
        card.deckId = '';
        saveData();
        showPixelToast(`Đã rút "${card.name}" về Kho Lá Bài chung.`, 'info');
        renderCardPage();
        return;
    }

    const deck = decks.find(item => String(item.id) === String(targetDeckId));
    if (!deck) {
        showPixelToast('Bộ bài đích không tồn tại.', 'err');
        renderCardList();
        return;
    }

    const targetCards = getDeckCards(deck.id).filter(item => String(item.id) !== String(card.id));
    if (targetCards.length >= 52) {
        showPixelToast(`Bộ "${deck.name}" đã đủ 52 lá.`, 'err');
        renderCardList();
        return;
    }
    if (isWesternCard(card) && targetCards.some(item => westernCardKey(item) === westernCardKey(card))) {
        showPixelToast(`Bộ "${deck.name}" đã có quân ${card.rank} ${westernSuitLabel(card.suit)}!`, 'err');
        renderCardList();
        return;
    }

    card.deckId = deck.id;
    selectedDeckId = deck.id;
    saveData();
    showPixelToast(`Đã chuyển "${card.name}" vào "${deck.name}".`, 'ok');
    renderCardPage();
}

function editCard(id) {
    const card = cards.find(item => String(item.id) === String(id));
    if (!card) return;

    document.getElementById('card-id').value = card.id;
    document.getElementById('card-name').value = card.name || '';
    document.getElementById('card-deck').value = card.deckId ? String(card.deckId) : '';
    document.getElementById('card-suit').value = card.suit || 'hearts';
    document.getElementById('card-rank').value = card.rank || 'A';
    document.getElementById('card-score').value = Number(card.score) || 1;
    document.getElementById('card-image').value = card.image || '';
    previewImageData = card.image || '';
    document.getElementById('card-image-file').value = '';
    const normalizedFx = normalizeEffect(card.effect);
    document.getElementById('card-effect').value = normalizedFx?.id || '';
    document.getElementById('card-form-title').innerText = '> CẬP NHẬT LÁ BÀI';
    const submitBtn = document.getElementById('card-submit');
    submitBtn.innerText = '✓ LƯU THAY ĐỔI';
    submitBtn.className = 'pixel-btn btn-blue px-5 py-3 pixel-font text-[10px] flex-1';

    updateLivePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteCard(id) {
    const card = cards.find(item => String(item.id) === String(id));
    if (!card) return;

    if (!confirm(`Xóa lá bài "${card.name}" (${card.rank || '?'} ${westernSuitLabel(card.suit)})?`)) return;

    cards = cards.filter(item => String(item.id) !== String(id));
    saveData();
    if (String(document.getElementById('card-id').value) === String(id)) {
        resetCardForm();
    }
    showPixelToast(`Đã xóa lá "${card.name}".`, 'info');
    renderCardPage();
}

function resetCardForm() {
    document.getElementById('card-form').reset();
    document.getElementById('card-id').value = '';
    document.getElementById('card-image').value = '';
    previewImageData = '';
    document.getElementById('card-deck').value = decks.some(d => String(d.id) === String(selectedDeckId))
        ? String(selectedDeckId)
        : String(decks[0]?.id || '');
    document.getElementById('card-suit').value = 'hearts';
    document.getElementById('card-rank').value = 'A';
    document.getElementById('card-score').value = 1;
    document.getElementById('card-effect').value = '';
    document.getElementById('card-form-title').innerText = '> THÊM LÁ BÀI MỚI';
    const submitBtn = document.getElementById('card-submit');
    submitBtn.innerText = '＋ THÊM LÁ BÀI';
    submitBtn.className = 'pixel-btn btn-green px-5 py-3 pixel-font text-[10px] flex-1';

    updateLivePreview();
}

function applyQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const qDeck = params.get('deck');
    const qSuit = params.get('suit');
    const qRank = params.get('rank');
    const qEdit = params.get('edit');

    if (qDeck === '__unassigned__') {
        document.getElementById('card-deck').value = '';
        document.getElementById('filter-deck').value = '__unassigned__';
    } else if (qDeck && decks.some(d => String(d.id) === String(qDeck))) {
        selectedDeckId = qDeck;
        document.getElementById('card-deck').value = qDeck;
        document.getElementById('filter-deck').value = qDeck;
    }

    if (qEdit) {
        const target = cards.find(c => String(c.id) === String(qEdit));
        if (target) {
            editCard(target.id);
            return;
        }
    }

    if (qSuit && WESTERN_SUITS.some(s => s.id === qSuit)) {
        document.getElementById('card-suit').value = qSuit;
        setSuitFilter(qSuit);
    }
    if (qRank && WESTERN_RANKS.some(r => r.id === qRank)) {
        document.getElementById('card-rank').value = qRank;
        const stdScore = westernScore(qRank);
        if (stdScore) document.getElementById('card-score').value = stdScore;
    }
    if (qSuit && qRank && WESTERN_SUITS.some(s => s.id === qSuit) && WESTERN_RANKS.some(r => r.id === qRank)) {
        document.getElementById('card-name').value = `${qRank} ${westernSuitLabel(qSuit)}`;
        const deckCards = getDeckCards(document.getElementById('card-deck').value);
        const isDup = deckCards.filter(c => westernCardKey(c) === `${qSuit}:${qRank}`).length > 1;
        if (isDup) {
            document.getElementById('card-search').value = `${qRank} ${westernSuitLabel(qSuit)}`;
            showPixelToast(`Đang lọc các lá trùng ${qRank} ${westernSuitLabel(qSuit)} để bạn xử lý.`, 'info');
        } else {
            showPixelToast(`Đã điền sẵn ô trống ${qRank} ${westernSuitLabel(qSuit)}! Hãy chọn ảnh để lưu.`, 'info');
        }
    }
}

function bindEvents() {
    document.getElementById('card-image-file').addEventListener('change', function() {
        const file = this.files[0];
        if (!file) return;

        if (file.type && !file.type.startsWith('image/')) {
            showPixelToast('Vui lòng chọn file hình ảnh.', 'err');
            this.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = event => {
            previewImageData = event.target.result;
            document.getElementById('card-image').value = '';
            updateLivePreview();
        };
        reader.readAsDataURL(file);
    });

    ['card-name', 'card-deck', 'card-suit', 'card-rank', 'card-score', 'card-effect'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateLivePreview);
        document.getElementById(id).addEventListener('change', updateLivePreview);
    });

    document.getElementById('card-search').addEventListener('input', renderCardList);
    document.getElementById('filter-deck').addEventListener('change', renderCardList);
    document.getElementById('filter-effect').addEventListener('change', renderCardList);
    document.getElementById('sort-cards').addEventListener('change', renderCardList);
    window.addEventListener('card-effects-loaded', () => {
        renderEffectOptions();
        updateLivePreview();
        renderCardList();
    });
}

function renderCardPage() {
    renderHeaderMeme();
    renderSelects();
    renderCardList();
    updateLivePreview();
}

initializeData();
if (typeof MemeStorage !== 'undefined') {
    MemeStorage.setBalance(MemeStorage.getBalance());
}
bindEvents();
renderEffectOptions();
renderSelects();
applyQueryParams();
renderHeaderMeme();
renderCardList();
updateLivePreview();
