const GACHA_COST = 50;
    // =========================================
    // DATA
    // =========================================

    let cards = JSON.parse(localStorage.getItem('gacha_cards')) || [];
    let decks = JSON.parse(localStorage.getItem('gacha_decks')) || [];
    let selectedDeckId = localStorage.getItem('selected_deck_id') || '';

    function createId() {
        return Date.now() + Math.floor(Math.random() * 10000);
    }

    function saveData() {
        localStorage.setItem('gacha_cards', JSON.stringify(cards));
        localStorage.setItem('gacha_decks', JSON.stringify(decks));
        localStorage.setItem('selected_deck_id', String(selectedDeckId));
    }

    // Khởi tạo dữ liệu cũ
    function initializeData() {
        if (decks.length === 0) {
            const defaultDeck = {
                id: createId(),
                name: 'Bộ bài mặc định'
            };

            decks.push(defaultDeck);
        }

        decks.forEach(deck => {
            if (deck.id === undefined || deck.id === null || deck.id === '') {
                deck.id = createId();
            }
        });

        // Card cũ chưa có deckId sẽ được đưa vào bộ bài đầu tiên
        cards.forEach(card => {
            if (card.id === undefined || card.id === null || card.id === '') {
                card.id = createId();
            }

            if (!card.deckId) {
                card.deckId = decks[0].id;
            }
        });

        if (!decks.some(deck => String(deck.id) === String(selectedDeckId))) {
            selectedDeckId = decks[0].id;
        }

        saveData();
    }

    // =========================================
