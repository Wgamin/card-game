// GACHA — Mặc định lá bài quay được sẽ về Kho Lá Bài chung (deckId = '')
// Ảnh lấy trực tiếp từ thư viện asset/card/, hiệu ứng chọn từ danh mục riêng CARD_EFFECTS
// =========================================

function updateGachaBalance() {
    document.getElementById('gacha-meme-balance').innerText =
        MemeStorage.getBalance();
}

function updatePoolCount() {
    const poolEl = document.getElementById('gacha-pool-count');
    if (!poolEl) return;
    const unassignedCount = cards.filter(card => card && !card.deckId).length;
    poolEl.innerText = unassignedCount;
}

function rollGacha() {
    if (!MemeStorage.spend(GACHA_COST)) {
        alert(`Không đủ meme. Cần ${GACHA_COST} meme để quay gacha.`);
        return;
    }

    updateGachaBalance();

    const result = document.getElementById('gacha-result');
    result.innerHTML = `
        <div class="text-yellow-400 font-bold animate-bounce text-xl">
            Đang triệu hồi card... 🌟
        </div>
    `;

    setTimeout(() => {
        const suit = WESTERN_SUITS[Math.floor(Math.random() * WESTERN_SUITS.length)];
        const rank = WESTERN_RANKS[Math.floor(Math.random() * WESTERN_RANKS.length)];
        const randomName = `${rank.label} ${suit.label}`;
        const randomScore = rank.score;

        const randomImage = getRandomCardImage();

        // 50% cơ hội nhận 1 hiệu ứng kiểu toán tử từ data/card-effects.json
        const allEffects = getAllCardEffects();
        const effect = allEffects.length && Math.random() < 0.5
            ? allEffects[Math.floor(Math.random() * allEffects.length)].id
            : null;

        // Mặc định chưa gán vào bộ bài nào — đưa về Kho Lá Bài chung
        const newCard = {
            id: createId(),
            name: randomName,
            score: randomScore,
            suit: suit.id,
            rank: rank.id,
            image: randomImage,
            deckId: '',
            effect
        };

        cards.push(newCard);
        saveData();
        updatePoolCount();

        result.innerHTML = `
            <div class="flex flex-col items-center gap-3">
                ${cardMarkup(newCard, {
                    clickable: true,
                    deckName: 'Kho Lá Bài chung',
                    extraClass: 'gacha-card-anim'
                })}
                <p class="text-lg text-emerald-300">✓ Đã cất vào Kho Lá Bài (chưa gán bộ)</p>
                <a href="card-manager.html?edit=${encodeURIComponent(newCard.id)}"
                    class="pixel-btn bg-cyan-600 text-white px-4 py-2 pixel-font text-[10px]">
                    🃏 GÁN VÀO BỘ BÀI
                </a>
            </div>
        `;
    }, 600);
}

initializeData();
updateGachaBalance();
updatePoolCount();
