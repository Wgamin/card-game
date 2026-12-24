// Nhiều ô save kiểu shapez.
// Ô đang chơi nằm ở các key localStorage quen thuộc (code cũ không phải đổi).
// Các ô còn lại được cất trong IndexedDB để không đầy localStorage.
(function (global) {
    const KEYS = ['gacha_cards', 'gacha_decks', 'selected_deck_id', 'preset_deck_id',
        'meme_balance', 'pending_bet', 'run_stake_state', 'battle_state'];
    const INDEX = 'save_index';

    const readIndex = () => {
        try { return JSON.parse(localStorage.getItem(INDEX)) || { activeId: null, saves: [] }; }
        catch { return { activeId: null, saves: [] }; }
    };
    const writeIndex = idx => localStorage.setItem(INDEX, JSON.stringify(idx));
    const newId = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

    function db(mode, run) {
        return new Promise((resolve, reject) => {
            const open = indexedDB.open('gacha_saves', 1);
            open.onupgradeneeded = () => open.result.createObjectStore('slots');
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
                const tx = open.result.transaction('slots', mode);
                const req = run(tx.objectStore('slots'));
                tx.oncomplete = () => { open.result.close(); resolve(req.result); };
                tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
            };
        });
    }
    const putSlot = (id, data) => db('readwrite', s => s.put(data, id));
    const getSlot = id => db('readonly', s => s.get(id));
    const delSlot = id => db('readwrite', s => s.delete(id));

    const snapshot = () => Object.fromEntries(KEYS
        .map(k => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null));
    function apply(data) {
        KEYS.forEach(k => localStorage.removeItem(k));
        Object.entries(data).forEach(([k, v]) => { if (KEYS.includes(k)) localStorage.setItem(k, v); });
    }

    function summary(data) {
        const parse = k => { try { return JSON.parse(data[k]); } catch { return null; } };
        return {
            cards: parse('gacha_cards')?.length || 0,
            meme: Number(data.meme_balance) || 0,
            playing: Boolean(parse('pending_bet'))
        };
    }

    function addEntry(idx, name) {
        const entry = { id: newId(), name: name || `Save ${idx.saves.length + 1}`, updatedAt: Date.now() };
        idx.saves.push(entry);
        return entry;
    }

    function list() {
        const idx = readIndex();
        return idx.saves.map(s => s.id === idx.activeId
            ? { ...s, ...summary(snapshot()), active: true }
            : { ...s, active: false })
            .sort((a, b) => b.updatedAt - a.updatedAt);
    }

    // Cất ô đang chơi vào IndexedDB
    async function stash() {
        const idx = readIndex();
        const current = idx.saves.find(s => s.id === idx.activeId);
        if (!current) return null;
        const data = snapshot();
        await putSlot(current.id, data);
        Object.assign(current, summary(data));
        current.updatedAt = Date.now();
        writeIndex(idx);
        return data;
    }

    async function activate(id) {
        await ready;
        if (id === readIndex().activeId) return;
        const target = await getSlot(id);
        if (!target) throw new Error('Không tìm thấy dữ liệu của ô save này.');
        const before = await stash();
        try { apply(target); }
        catch (error) { if (before) apply(before); throw error; }
        const idx = readIndex();
        idx.activeId = id;
        const entry = idx.saves.find(s => s.id === id);
        if (entry) entry.updatedAt = Date.now();
        writeIndex(idx);
    }

    async function addSlot(name, data) {
        const idx = readIndex();
        const entry = addEntry(idx, name);
        Object.assign(entry, summary(data));
        await putSlot(entry.id, data);
        writeIndex(idx);
        return entry.id;
    }

    // Ván mới: giữ card và bộ bài, đặt lại meme và tiến trình
    function create(name) {
        const current = snapshot();
        const data = { meme_balance: '0' };
        ['gacha_cards', 'gacha_decks', 'selected_deck_id', 'preset_deck_id']
            .forEach(k => { if (current[k] !== undefined) data[k] = current[k]; });
        return addSlot(name, data).then(activate);
    }

    function rename(id, name) {
        const idx = readIndex();
        const entry = idx.saves.find(s => s.id === id);
        if (!entry || !name.trim()) return;
        entry.name = name.trim().slice(0, 40);
        writeIndex(idx);
    }

    async function remove(id) {
        const idx = readIndex();
        const wasActive = idx.activeId === id;
        idx.saves = idx.saves.filter(s => s.id !== id);
        if (wasActive) { idx.activeId = null; apply({}); }
        writeIndex(idx);
        await delSlot(id);
        if (wasActive && idx.saves.length) {
            await activate([...idx.saves].sort((a, b) => b.updatedAt - a.updatedAt)[0].id);
        }
    }

    async function download(id) {
        const idx = readIndex();
        const entry = idx.saves.find(s => s.id === id);
        const data = id === idx.activeId ? snapshot() : await getSlot(id);
        if (!entry || !data) throw new Error('Không tìm thấy dữ liệu của ô save này.');
        const url = URL.createObjectURL(new Blob(
            [JSON.stringify({ format: 'gacha-save', name: entry.name, data })],
            { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${entry.name.replace(/[\\/:*?"<>|]/g, '_')}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // Import luôn tạo ô mới, không ghi đè; nhận cả file gacha_backup.json cũ
    async function importFile(file) {
        const json = JSON.parse(await file.text());
        let data, name = file.name.replace(/\.json$/i, '');
        if (json.format === 'gacha-save') {
            data = Object.fromEntries(Object.entries(json.data || {})
                .filter(([k, v]) => KEYS.includes(k) && typeof v === 'string'));
            name = String(json.name || name);
        } else {
            const cards = Array.isArray(json) ? json : json.cards;
            if (!Array.isArray(cards)) throw new Error('File không đúng định dạng.');
            const decks = Array.isArray(json.decks) && json.decks.length
                ? json.decks
                : [{ id: cards[0]?.deckId || Date.now(), name: 'Bộ bài mặc định' }];
            cards.forEach(c => { if (!decks.some(d => String(d.id) === String(c.deckId))) c.deckId = decks[0].id; });
            data = {
                gacha_cards: JSON.stringify(cards),
                gacha_decks: JSON.stringify(decks),
                meme_balance: String(Number(json.meme_balance) || 0)
            };
            if (json.pending_bet) data.pending_bet = JSON.stringify(json.pending_bet);
            if (json.run_stake_state) data.run_stake_state = JSON.stringify(json.run_stake_state);
        }
        if (!Array.isArray(JSON.parse(data.gacha_cards || '[]'))) throw new Error('Danh sách card không hợp lệ.');
        return addSlot(name.slice(0, 40), data);
    }

    async function initialize() {
        const idx = readIndex();
        const active = idx.saves.find(s => s.id === idx.activeId);
        if (active) {
            await putSlot(active.id, snapshot());
            return;
        }

        const data = snapshot();
        const info = summary(data);
        if (!info.cards && !info.meme && !info.playing) return;
        const entry = addEntry(idx);
        Object.assign(entry, info);
        idx.activeId = entry.id;
        writeIndex(idx);
        await putSlot(entry.id, data);
    }

    function touch() {
        return ready.then(stash);
    }

    const ready = initialize();
    ready.catch(error => console.error('Không đồng bộ dữ liệu save hiện tại.', error));
    // Rời trang phải ghi lại toàn bộ dữ liệu hiện tại vào đúng slot.
    addEventListener('pagehide', () => {
        touch().catch(error => console.error('Không lưu dữ liệu save khi rời trang.', error));
    });
    // Tab khác đổi ô save -> tải lại trang chủ để không ghi nhầm ô
    const openedWith = readIndex().activeId;
    addEventListener('storage', e => {
        if (e.key === INDEX && openedWith && readIndex().activeId !== openedWith) location.replace('index.html');
    });

    global.SaveManager = { list, create, activate, rename, remove, download, importFile };
})(window);
