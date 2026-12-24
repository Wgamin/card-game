const BASE_REWARD = 30;
const STARTING_DECK_SIZE = 52;

        function updateMemeUI() {
            const balance = MemeStorage.getBalance();
            const pending = MemeStorage.getPendingBet();
            const newMatchBtn = document.getElementById('new-match-btn');
            const resumeMatchBtn = document.getElementById('resume-match-btn');
            const stakeInput = document.getElementById('stake-input');
            const betPanel = document.getElementById('bet-panel');

            document.getElementById('meme-balance').innerText = balance;
            stakeInput.max = balance;
            stakeInput.disabled = false;
            betPanel.querySelectorAll('button').forEach(button => {
                button.disabled = false;
            });

            newMatchBtn.disabled = false;
            newMatchBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            document.getElementById('new-match-help').innerText = pending
                ? 'Có ván dở đang khóa cược. Bắt đầu trận mới sẽ bỏ ván cũ.'
                : 'Cược meme rồi bắt đầu ván mới.';

            resumeMatchBtn.disabled = !pending;
            document.getElementById('resume-match-help').innerText = pending
                ? `Cược đang khóa: ${pending.stake} meme · Pot: ${pending.stake + pending.baseReward} meme.`
                : 'Không có ván dở để tiếp tục.';
        }

        function setStakePercent(percent) {
            const balance = MemeStorage.getBalance();
            document.getElementById('stake-input').value =
                percent === 0 ? 0 : Math.floor(balance * percent);
        }
        // Cập nhật số lượng card hiển thị
        function loadPresetDeck() {
            const decks = JSON.parse(localStorage.getItem('gacha_decks')) || [];
            const cards = JSON.parse(localStorage.getItem('gacha_cards')) || [];
            const deckSelect = document.getElementById('deck-select');
            const savedDeckId = localStorage.getItem('preset_deck_id') || '';
            const presetDeck = decks.find(deck =>
                String(deck.id) === String(savedDeckId)
            ) || decks[0];

            if (!presetDeck) {
                document.getElementById('deck-count').innerText = '0';
                deckSelect.innerHTML = '<option value="">Chưa có bộ bài</option>';
                deckSelect.disabled = true;
                return null;
            }

            deckSelect.disabled = false;
            deckSelect.replaceChildren();
            decks.forEach(deck => {
                const option = document.createElement('option');
                option.value = String(deck.id);
                option.textContent = String(deck.name);
                deckSelect.appendChild(option);
            });
            deckSelect.value = String(presetDeck.id);

            const presetCards = cards.filter(card =>
                card && String(card.deckId) === String(presetDeck.id)
            );

            document.getElementById('deck-count').innerText = presetCards.length;
            localStorage.setItem('preset_deck_id', String(presetDeck.id));
            return presetDeck;
        }

        function changeSelectedDeck() {
            const deckId = document.getElementById('deck-select').value;
            if (!deckId) return;

            localStorage.setItem('preset_deck_id', deckId);
            loadPresetDeck();
        }

        function resumeMatch() {
            const pending = MemeStorage.getPendingBet();
            if (!pending) {
                alert('Không có ván dở để tiếp tục.');
                return;
            }
            window.location.href = 'game.html';
        }

        function startNewMatch() {
            const pending = MemeStorage.getPendingBet();
            if (pending &&
                !confirm('Trận đang bỏ dở sẽ bị bỏ và cược cũ không được hoàn lại. Bạn có muốn bắt đầu trận mới?')) {
                return;
            }

            const presetDeck = loadPresetDeck();
            const cards = JSON.parse(localStorage.getItem('gacha_cards')) || [];

            if (!presetDeck) {
                alert('Chưa có bộ bài sẵn để chiến đấu.');
                return;
            }

            const deckCards = cards.filter(card =>
                card && String(card.deckId) === String(presetDeck.id)
            );

            if (deckCards.length !== STARTING_DECK_SIZE) {
                alert(`Bộ bài sẵn phải có đúng ${STARTING_DECK_SIZE} lá.`);
                return;
            }

            const stake = Number(document.getElementById('stake-input').value);
            const balance = MemeStorage.getBalance();
            if (!Number.isInteger(stake) || stake < 0 || stake > balance) {
                alert(`Mức cược phải là số nguyên từ 0 đến ${balance}.`);
                return;
            }

            if (!MemeStorage.spend(stake)) {
                alert('Không thể khóa mức cược. Vui lòng thử lại.');
                return;
            }

            const betCreated = MemeStorage.setPendingBet({
                runId: MemeStorage.createRunId(),
                deckId: String(presetDeck.id),
                stake,
                baseReward: BASE_REWARD,
                createdAt: Date.now()
            });

            if (!betCreated) {
                MemeStorage.add(stake);
                alert('Không thể tạo dữ liệu cược. Vui lòng thử lại.');
                return;
            }

            MemeStorage.clearRunState();
            updateMemeUI();
            window.location.href = 'game.html';
        }

        loadPresetDeck();
        document.getElementById('deck-select').addEventListener('change', changeSelectedDeck);
        MemeStorage.setBalance(MemeStorage.getBalance());
        updateMemeUI();

