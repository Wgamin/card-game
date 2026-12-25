const BASE_REWARD = 30;

        function updateMemeUI() {
            const balance = MemeStorage.getBalance();
            const pending = MemeStorage.getPendingBet();
            const newMatchBtn = document.getElementById('new-match-btn');
            const resumeMatchBtn = document.getElementById('resume-match-btn');
            const stakeInput = document.getElementById('stake-input');
            const betPanel = document.getElementById('bet-panel');

            const decks = JSON.parse(localStorage.getItem('gacha_decks')) || [];
            const cards = JSON.parse(localStorage.getItem('gacha_cards')) || [];
            const savedDeckId = localStorage.getItem('preset_deck_id') || '';
            const activeDeck = decks.find(deck => String(deck.id) === String(savedDeckId)) || decks[0];
            const deckCards = activeDeck
                ? cards.filter(card => card && String(card.deckId) === String(activeDeck.id))
                : [];
            const deckStatus = westernDeckStatus(deckCards);

            document.getElementById('meme-balance').innerText = balance;
            stakeInput.max = balance;
            stakeInput.disabled = false;
            betPanel.querySelectorAll('button').forEach(button => {
                button.disabled = false;
            });

            const canStart = Boolean(activeDeck && deckStatus.isStandard);
            newMatchBtn.disabled = !canStart;
            newMatchBtn.classList.toggle('opacity-50', !canStart);
            newMatchBtn.classList.toggle('cursor-not-allowed', !canStart);
            document.getElementById('new-match-help').innerText = !canStart
                ? `Cần đủ 52 lá bài Tây tiêu chuẩn (${deckStatus.uniqueCount}/52) mới được vào trận.`
                : pending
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
            const readinessEl = document.getElementById('deck-readiness');

            if (!presetDeck) {
                document.getElementById('deck-count').innerText = '0';
                deckSelect.innerHTML = '<option value="">Chưa có bộ bài</option>';
                deckSelect.disabled = true;
                if (readinessEl) {
                    readinessEl.className = 'border-2 border-rose-700 bg-[#1c0d16] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-lg';
                    readinessEl.innerHTML = '<span class="text-rose-300">✗ Chưa có bộ bài nào. Hãy tạo bộ đủ 52 lá.</span><a href="deck-manager.html" class="pixel-font text-[9px] text-yellow-300 underline">MỞ BỘ BÀI →</a>';
                }
                return null;
            }

            deckSelect.disabled = false;
            deckSelect.replaceChildren();
            decks.forEach(deck => {
                const option = document.createElement('option');
                option.value = String(deck.id);
                const dc = cards.filter(card => card && String(card.deckId) === String(deck.id));
                const st = westernDeckStatus(dc);
                option.textContent = `${String(deck.name)} (${st.isStandard ? '✓52/52' : `${st.uniqueCount}/52`})`;
                deckSelect.appendChild(option);
            });
            deckSelect.value = String(presetDeck.id);

            const presetCards = cards.filter(card =>
                card && String(card.deckId) === String(presetDeck.id)
            );
            const status = westernDeckStatus(presetCards);

            document.getElementById('deck-count').innerText = status.uniqueCount;
            localStorage.setItem('preset_deck_id', String(presetDeck.id));

            if (readinessEl) {
                if (status.isStandard) {
                    readinessEl.className = 'border-2 border-emerald-500 bg-emerald-950/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-lg';
                    readinessEl.innerHTML = `<span class="text-emerald-300">✓ ${escapeHTML(status.reason)}</span><a href="deck-manager.html" class="pixel-font text-[9px] text-cyan-300 underline">XEM BỘ BÀI →</a>`;
                } else {
                    readinessEl.className = 'border-2 border-amber-500 bg-amber-950/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-lg';
                    readinessEl.innerHTML = `<span class="text-amber-200">! ${escapeHTML(status.reason)}</span><a href="deck-manager.html" class="pixel-font text-[9px] text-yellow-300 underline">KIỂM TRA 52 LÁ →</a>`;
                }
            }
            return presetDeck;
        }

        function changeSelectedDeck() {
            const deckId = document.getElementById('deck-select').value;
            if (!deckId) return;

            localStorage.setItem('preset_deck_id', deckId);
            loadPresetDeck();
            updateMemeUI();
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

            const deckError = getBattleDeckError(deckCards);
            if (deckError) {
                alert(deckError);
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

