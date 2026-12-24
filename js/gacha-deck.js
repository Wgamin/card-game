// DECK CRUD
    // =========================================

    document.getElementById('deck-form').addEventListener('submit', function(event) {
        event.preventDefault();

        const id = document.getElementById('deck-id').value;
        const name = document.getElementById('deck-name').value.trim();

        if (!name) return;

        if (id) {
            const deck = decks.find(item => String(item.id) === String(id));
            if (deck) deck.name = name;
        } else {
            const newDeck = { id: createId(), name };
            decks.push(newDeck);
            selectedDeckId = newDeck.id;
        }

        saveData();
        resetDeckForm();
        renderAll();
    });

    function renderDeckList() {
        const container = document.getElementById('deck-list');

        if (decks.length === 0) {
            container.innerHTML = '<p class="text-slate-500">Chưa có bộ bài.</p>';
            return;
        }

        container.innerHTML = decks.map(deck => {
            const count = cards.filter(card => String(card.deckId) === String(deck.id)).length;
            const active = String(deck.id) === String(selectedDeckId);

            return `
                <div class="bg-slate-900 border ${active ? 'border-yellow-500' : 'border-slate-700'} rounded-xl p-4">
                    <div class="flex justify-between items-start gap-2">
                        <div>
                            <h3 class="font-bold text-lg">${escapeHTML(deck.name)}</h3>
                            <p class="text-sm text-slate-400 mt-1">${count} card</p>
                        </div>
                        ${active ? '<span class="text-yellow-400 text-xs">Đang chọn</span>' : ''}
                    </div>

                    <div class="flex flex-wrap gap-2 mt-4">
                        <button onclick="selectDeck('${deck.id}')"
                            class="flex-1 px-3 py-2 bg-yellow-600 rounded text-sm font-bold">
                            Chọn
                        </button>
                        <button onclick="editDeck('${deck.id}')"
                            class="px-3 py-2 bg-blue-600 rounded text-sm">
                            Sửa
                        </button>
                        <button onclick="deleteDeck('${deck.id}')"
                            class="px-3 py-2 bg-red-600 rounded text-sm">
                            Xóa
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function selectDeck(id) {
        selectedDeckId = id;
        saveData();
        renderAll();
    }

    function editDeck(id) {
        const deck = decks.find(item => String(item.id) === String(id));
        if (!deck) return;

        document.getElementById('deck-id').value = deck.id;
        document.getElementById('deck-name').value = deck.name;
        document.getElementById('deck-form-title').innerText = 'Cập nhật bộ bài';

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function deleteDeck(id) {
        const deck = decks.find(item => String(item.id) === String(id));
        if (!deck) return;

        if (decks.length <= 1) {
            alert('Phải có ít nhất một bộ bài.');
            return;
        }

        if (!confirm(`Xóa bộ bài "${deck.name}" và toàn bộ card bên trong?`)) return;

        cards = cards.filter(card => String(card.deckId) !== String(id));
        decks = decks.filter(item => String(item.id) !== String(id));

        if (String(selectedDeckId) === String(id)) {
            selectedDeckId = decks[0].id;
        }

        saveData();
        renderAll();
    }

    function resetDeckForm() {
        document.getElementById('deck-form').reset();
        document.getElementById('deck-id').value = '';
        document.getElementById('deck-form-title').innerText = 'Thêm bộ bài';
    }

    // =========================================
