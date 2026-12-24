// GACHA
    // =========================================

    function updateGachaBalance() {
        document.getElementById('gacha-meme-balance').innerText =
            MemeStorage.getBalance();
    }

    function rollGacha() {
        const deckId = document.getElementById('gacha-deck').value;

        if (!deckId) {
            alert('Vui lòng tạo và chọn bộ bài trước.');
            return;
        }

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
            const prefixes = [
                'Hiệp Sĩ', 'Pháp Sư', 'Sứ Giả', 'Chiến Binh',
                'Rồng', 'Yêu Tinh', 'Bóng Đêm', 'Ánh Sáng',
                'Thợ Săn', 'Ma Cà Rồng'
            ];

            const suffixes = [
                'Huyền Thoại', 'Tối Thượng', 'Bóng Tối',
                'Cổ Đại', 'Tập Sự', 'Vô Cực', 'Tinh Tú', 'Hủy Diệt'
            ];

            const randomName =
                prefixes[Math.floor(Math.random() * prefixes.length)] + ' ' +
                suffixes[Math.floor(Math.random() * suffixes.length)];

            const randomScore = Math.floor(Math.random() * 10) + 2;

            // Chọn ảnh từ card có sẵn trong kho
            const imagePool = cards.filter(card => card.image);
            const randomImage = imagePool.length
                ? imagePool[Math.floor(Math.random() * imagePool.length)].image
                : '';

            const effectTriggers = ['on_attack', 'on_survive'];
            const effectResults = ['gain_points', 'heal_hp'];
            const effect = Math.random() < 0.5
                ? {
                    trigger: effectTriggers[Math.floor(Math.random() * effectTriggers.length)],
                    result: effectResults[Math.floor(Math.random() * effectResults.length)],
                    value: Math.floor(Math.random() * 3) + 1
                }
                : null;

            const newCard = {
                id: createId(),
                name: randomName,
                score: randomScore,
                image: randomImage,
                deckId: deckId,
                effect
            };

            cards.push(newCard);
            selectedDeckId = deckId;
            saveData();
            renderGachaSelect();

            const deckName = decks.find(deck =>
                String(deck.id) === String(deckId)
            )?.name || '';

            result.innerHTML = `
                <div class="flex flex-col items-center gap-3">
                    ${cardMarkup(newCard, {
                        clickable: true,
                        deckName,
                        extraClass: 'gacha-card-anim'
                    })}
                    <p class="text-xs text-slate-400">Bấm vào card để xem chi tiết</p>
                </div>
            `;
        }, 600);
    }

    // =========================================
    // SELECT / FILTER / PREVIEW
    // =========================================

    function renderGachaSelect() {
        const options = decks.map(deck =>
            `<option value="${deck.id}">${escapeHTML(deck.name)}</option>`
        ).join('');

        const gachaSelect = document.getElementById('gacha-deck');
        gachaSelect.innerHTML = options;
        gachaSelect.value = selectedDeckId;
    }

    initializeData();
    renderGachaSelect();
    updateGachaBalance();

    // =========================================
