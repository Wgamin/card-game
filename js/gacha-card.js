// CARD CRUD
    // =========================================

function renderSelects() {
    const options = decks.map(deck =>
        `<option value="${deck.id}">${escapeHTML(deck.name)}</option>`
    ).join('');

    const cardSelect = document.getElementById('card-deck');
    const filterSelect = document.getElementById('filter-deck');
    cardSelect.innerHTML = options;
    filterSelect.innerHTML = '<option value="">Tất cả bộ bài</option>' + options;
    cardSelect.value = selectedDeckId;
}

function showPreview(image) {
    if (!image) return;
    document.getElementById('preview-img').src = image;
    document.getElementById('image-preview').classList.remove('hidden');
}

document.getElementById('card-image-file').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;

    if (file.type && !file.type.startsWith('image/')) {
        alert('Vui lòng chọn file hình ảnh.');
        this.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = event => showPreview(event.target.result);
    reader.readAsDataURL(file);
});

document.getElementById('card-search').addEventListener('input', renderCardList);
document.getElementById('filter-deck').addEventListener('change', renderCardList);

    document.getElementById('card-form').addEventListener('submit', async function(event) {
        event.preventDefault();

        const id = document.getElementById('card-id').value;
        const name = document.getElementById('card-name').value.trim();
        const deckId = document.getElementById('card-deck').value;
        const score = Number(document.getElementById('card-score').value);
        const file = document.getElementById('card-image-file').files[0];
        const effectTrigger = document.getElementById('card-effect-trigger').value;
        const effectResult = document.getElementById('card-effect-result').value;
        const effectValue = Number(document.getElementById('card-effect-value').value);

        if (!name || !deckId || score < 2 || score > 11 || !Number.isInteger(score)) {
            alert('Vui lòng kiểm tra tên, bộ bài và điểm từ 2 đến 11.');
            return;
        }

        if (!decks.some(deck => String(deck.id) === String(deckId))) {
            alert('Bộ bài không tồn tại.');
            return;
        }

        if ((effectTrigger && !effectResult) || (!effectTrigger && effectResult)) {
            alert('Vui lòng chọn cả điều kiện kích hoạt và giá trị trả về.');
            return;
        }

        if (effectTrigger && (
            !Number.isInteger(effectValue) ||
            effectValue < 1 ||
            effectValue > 5
        )) {
            alert('Giá trị hiệu ứng phải là số nguyên từ 1 đến 5.');
            return;
        }

        const effect = effectTrigger && effectResult
            ? { trigger: effectTrigger, result: effectResult, value: effectValue }
            : null;

        const existingCard = id
            ? cards.find(card => String(card.id) === String(id))
            : null;

        if (id && !existingCard) {
            alert('Không tìm thấy card cần sửa.');
            return;
        }

        let image = existingCard?.image || '';

        if (file) {
            if (file.type && !file.type.startsWith('image/')) {
                alert('File tải lên phải là hình ảnh.');
                return;
            }

            try {
                image = await readImage(file);
            } catch {
                alert('Không thể đọc hình ảnh.');
                return;
            }
        }

        if (!image) {
            alert('Vui lòng chọn ảnh cho card.');
            return;
        }

        // Card gacha chép ảnh của card khác: thay ảnh một lần cho mọi bản chép
        if (existingCard?.image && image !== existingCard.image) {
            const oldImage = existingCard.image;
            cards.forEach(c => { if (c.image === oldImage) c.image = image; });
        }

        if (existingCard) {
            Object.assign(existingCard, {
                name,
                deckId,
                score,
                image,
                effect
            });
        } else {
            cards.push({
                id: createId(),
                name,
                deckId,
                score,
                image,
                effect
            });
        }

        selectedDeckId = deckId;
        saveData();
        resetCardForm();
        renderAll();
    });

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
                    // Thu nhỏ cho vừa khung, giữ nguyên toàn bộ ảnh (không cắt)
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

    function renderCardList() {
        const container = document.getElementById('card-list');
        const search = document.getElementById('card-search').value.trim().toLowerCase();
        const filterDeck = document.getElementById('filter-deck').value;

        const filtered = cards.filter(card => {
            const matchesName = card.name.toLowerCase().includes(search);
            const matchesDeck = !filterDeck || String(card.deckId) === String(filterDeck);
            return matchesName && matchesDeck;
        });

        document.getElementById('card-count').innerText =
            `${filtered.length} / ${cards.length} card`;

        if (filtered.length === 0) {
            container.innerHTML = '<p class="text-slate-500 col-span-full text-center py-8">Không tìm thấy card.</p>';
            return;
        }

        container.innerHTML = filtered.map(card => {
            const deck = decks.find(item => String(item.id) === String(card.deckId));

            return `
                <div class="card-list-item flex flex-col items-center gap-3">
                    ${cardMarkup(card, {
                        clickable: true,
                        deckName: deck?.name || ''
                    })}
                    <div class="flex gap-2 w-full">
                        <button onclick="editCard('${card.id}')"
                            class="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-sm font-bold rounded">
                            Sửa
                        </button>
                        <button onclick="deleteCard('${card.id}')"
                            class="flex-1 py-2 bg-red-600 hover:bg-red-500 text-sm font-bold rounded">
                            Xóa
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function editCard(id) {
        const card = cards.find(item => String(item.id) === String(id));
        if (!card) return;

        document.getElementById('card-id').value = card.id;
        document.getElementById('card-name').value = card.name;
        document.getElementById('card-deck').value = card.deckId;
        document.getElementById('card-score').value = card.score;
        document.getElementById('card-image').value = card.image;
        document.getElementById('card-effect-trigger').value = card.effect?.trigger || '';
        document.getElementById('card-effect-result').value = card.effect?.result || '';
        document.getElementById('card-effect-value').value = card.effect?.value || 1;

        document.getElementById('card-form-title').innerText = 'Cập nhật Card';
        document.getElementById('card-submit').innerText = 'Lưu thay đổi';
        document.getElementById('card-submit').className =
            'px-6 py-3 bg-blue-600 rounded-lg font-bold';

        showPreview(card.image);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function deleteCard(id) {
        const card = cards.find(item => String(item.id) === String(id));
        if (!card) return;

        if (!confirm(`Bạn có chắc muốn xóa card "${card.name}"?`)) return;

        cards = cards.filter(item => String(item.id) !== String(id));
        saveData();
        renderAll();
    }

    function resetCardForm() {
        document.getElementById('card-form').reset();
        document.getElementById('card-id').value = '';
        document.getElementById('card-image').value = '';
        document.getElementById('card-effect-trigger').value = '';
        document.getElementById('card-effect-result').value = '';
        document.getElementById('card-effect-value').value = 1;

        document.getElementById('card-form-title').innerText = 'Thêm Card mới';
        document.getElementById('card-submit').innerText = 'Thêm Card';
        document.getElementById('card-submit').className =
            'px-6 py-3 bg-green-600 rounded-lg font-bold';

        document.getElementById('image-preview').classList.add('hidden');
    }

    // =========================================