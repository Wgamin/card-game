(() => {
    const $ = id => document.getElementById(id);
    const ago = t => {
        const m = Math.floor((Date.now() - t) / 60000);
        if (m < 1) return 'vừa xong';
        if (m < 60) return `${m} phút trước`;
        if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
        return `${Math.floor(m / 1440)} ngày trước`;
    };
    const guard = task => Promise.resolve().then(task)
        .catch(error => alert(`Lỗi save: ${error?.message || error}`));

    async function play(id) {
        await SaveManager.activate(id);
        location.href = MemeStorage.getPendingBet() ? 'game.html' : 'index.html';
    }

    function button(text, title, cls, onclick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.title = title;
        b.className = `pixel-pill px-3 py-2 text-[10px] ${cls}`;
        b.onclick = () => guard(onclick);
        return b;
    }

    function render() {
        const saves = SaveManager.list();
        const current = saves.find(s => s.active);
        $('save-continue').disabled = !current?.playing;
        $('save-list').replaceChildren(...saves.map(s => {
            const row = document.createElement('li');
            row.className = `flex items-center gap-2 p-2 border-2 ${s.active ? 'border-emerald-500' : 'border-slate-700'}`;
            const info = document.createElement('div');
            info.className = 'flex-1 min-w-0';
            const name = document.createElement('p');
            name.className = 'text-xl truncate';
            name.textContent = s.name;
            const detail = document.createElement('p');
            detail.className = 'text-base text-slate-400';
            detail.textContent = `${s.cards} lá · ${s.meme} meme · ${s.playing ? 'đang có ván' : 'chưa vào ván'} · ${ago(s.updatedAt)}`;
            info.append(name, detail);
            row.append(info,
                button('✎', 'Đổi tên', '', () => {
                    const next = prompt('Tên mới:', s.name);
                    if (next !== null) { SaveManager.rename(s.id, next); render(); }
                }),
                button('⬇', 'Tải về', '', () => SaveManager.download(s.id)),
                button('🗑', 'Xoá', 'text-rose-300', async () => {
                    if (!confirm(`Xoá "${s.name}"? Không thể khôi phục.`)) return;
                    await SaveManager.remove(s.id);
                    location.reload();
                }),
                button('▶', 'Chơi save này', 'text-emerald-300', () => play(s.id)));
            return row;
        }));
        if (!saves.length) $('save-list').textContent = 'Chưa có save nào.';
    }

    $('save-continue').onclick = () => { location.href = 'game.html'; };
    $('save-new').onclick = () => guard(async () => {
        const name = prompt('Tên save mới (52 card có hiệu ứng trong một bộ bài khởi đầu):', '');
        if (name === null) return;
        await SaveManager.create(name.trim());
        location.reload();
    });
    $('save-import').onclick = () => $('save-file').click();
    $('save-file').onchange = () => guard(async () => {
        const file = $('save-file').files[0];
        if (!file) return;
        await SaveManager.importFile(file);
        $('save-file').value = '';
        render();
    });
    render();
})();
