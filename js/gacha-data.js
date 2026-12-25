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

// Khởi tạo dữ liệu: lá chưa gán bộ bài (deckId = '') sẽ nằm ở Kho Lá Bài chung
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

    cards.forEach(card => {
        if (card.id === undefined || card.id === null || card.id === '') {
            card.id = createId();
        }

        if (card.deckId === undefined || card.deckId === null) {
            card.deckId = '';
        } else if (card.deckId !== '' && !decks.some(deck => String(deck.id) === String(card.deckId))) {
            card.deckId = '';
        }
    });

    if (!decks.some(deck => String(deck.id) === String(selectedDeckId))) {
        selectedDeckId = decks[0].id;
    }

    saveData();
}
