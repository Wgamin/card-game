const cardRegistry = new Map();

function escapeCardHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function getWesternSuitLabel(suit) {
    if (typeof westernSuitLabel === 'function') return westernSuitLabel(suit);
    return {
        hearts: '♥',
        diamonds: '♦',
        clubs: '♣',
        spades: '♠'
    }[suit] || '';
}

function standardCardName(card) {
    const rank = card?.rank || '';
    const suit = getWesternSuitLabel(card?.suit);
    const legacySuit = {
        hearts: 'Cơ',
        diamonds: 'Rô',
        clubs: 'Chuồn',
        spades: 'Bích'
    }[card?.suit] || '';
    return rank && suit
        ? [`${rank} ${suit}`, legacySuit ? `${rank} ${legacySuit}` : '']
        : [];
}

function registerCard(card, deckName = '') {
    if (!card) return;
    cardRegistry.set(String(card.id), {
        card,
        deckName
    });
}

function cardMarkup(card, options = {}) {
    if (!card) return '';

    registerCard(card, options.deckName || '');
    const id = escapeCardHTML(card.id);
    const score = Number(card.score) || 0;
    const suit = getWesternSuitLabel(card.suit);
    const hasCustomName = Boolean(card.name) &&
        !standardCardName(card).includes(card.name);
    const effectText = typeof shortEffectLabel === 'function' ? shortEffectLabel(card.effect) : '';
    const effect = effectText
        ? `<small class="effect-tag" title="${escapeCardHTML(effectText)}">${escapeCardHTML(effectText)}</small>`
        : '';
    const image = card.image
        ? `<img class="art" draggable="false" alt="${escapeCardHTML(card.name)}" src="${escapeCardHTML(card.image)}">`
        : '<div class="art" style="display:grid;place-items:center;font-size:28px">⚔</div>';
    const tag = options.clickable ? 'button' : 'div';
    const attributes = options.clickable
        ? `type="button" data-card-id="${id}" onclick="openCardDetailById(this.dataset.cardId)"`
        : '';
    const extraClass = options.extraClass ? ` ${options.extraClass}` : '';

    return `<${tag} class="game-card game-card-card${extraClass}" ${attributes}>
        <span class="gem">${score}</span>
        ${suit ? `<span class="suit-badge suit-${escapeCardHTML(card.suit)}">${escapeCardHTML(suit)}</span>` : ''}
        ${image}
        ${hasCustomName ? `<div class="name">${escapeCardHTML(card.name)}</div>` : ''}
        ${effect}
    </${tag}>`;
}

function ensureCardDetailModal() {
    let modal = document.getElementById('card-detail-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'card-detail-modal';
    modal.className = 'card-detail-modal';
    modal.hidden = true;
    modal.innerHTML = `
        <section class="card-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="card-detail-title">
            <button type="button" class="card-detail-close" onclick="closeCardDetail()" aria-label="Đóng">X</button>
            <div id="card-detail-preview" class="card-detail-preview"></div>
            <div class="card-detail-info">
                <h2 id="card-detail-title">Chi tiết card</h2>
                <div id="card-detail-content"></div>
            </div>
        </section>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', event => {
        if (event.target === modal) closeCardDetail();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeCardDetail();
    });
    return modal;
}

function openCardDetailById(id) {
    const entry = cardRegistry.get(String(id));
    if (!entry) return;
    openCardDetail(entry.card, entry.deckName);
}

function openCardDetail(card, deckName = '') {
    const modal = ensureCardDetailModal();
    const preview = document.getElementById('card-detail-preview');
    const content = document.getElementById('card-detail-content');
    const title = document.getElementById('card-detail-title');

    preview.innerHTML = cardMarkup(card);
    title.textContent = card.name;
    content.innerHTML = '';

    const rows = [
        ['Điểm', String(Number(card.score) || 0)],
        ['Bộ bài', deckName || 'Không xác định'],
        ['Hiệu ứng', describeEffect(card.effect)]
    ];

    rows.forEach(([label, value]) => {
        const row = document.createElement('div');
        row.className = 'card-detail-row';
        const labelNode = document.createElement('span');
        const valueNode = document.createElement('strong');
        labelNode.textContent = label;
        valueNode.textContent = value;
        row.append(labelNode, valueNode);
        content.appendChild(row);
    });

    modal.hidden = false;
}

function closeCardDetail() {
    const modal = document.getElementById('card-detail-modal');
    if (modal) modal.hidden = true;
}
