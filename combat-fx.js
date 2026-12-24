// Hiệu ứng + âm thanh chiến đấu. Nạp SAU script chính của trang gameplay.
(() => {
    const $ = id => document.getElementById(id);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const slot = (side, i) => $(side + '-slots').children[i];
    let run = 0; // tăng khi Chơi Lại để huỷ trận đang diễn ra

    // ---------- ÂM THANH (tự tổng hợp, không cần file mp3) ----------
    let ctx, muted = false;
    function tone(from, to, dur, type = 'square', vol = 0.15, delay = 0) {
        if (muted) return;
        try {
            ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
            ctx.resume();
            const t = ctx.currentTime + delay;
            const osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(from, t);
            osc.frequency.exponentialRampToValueAtTime(to, t + dur);
            gain.gain.setValueAtTime(vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
            osc.connect(gain).connect(ctx.destination);
            osc.start(t);
            osc.stop(t + dur);
        } catch (e) { /* trình duyệt không hỗ trợ âm thanh */ }
    }
    const sfx = {
        drop:  () => tone(300, 600, 0.08, 'triangle'),
        swing: () => tone(200, 800, 0.15, 'sine', 0.1),
        hit:   () => { tone(180, 40, 0.18, 'sawtooth', 0.25); tone(900, 100, 0.07); },
        kill:  () => { tone(500, 30, 0.4, 'sawtooth', 0.2); tone(120, 30, 0.4, 'square', 0.2); },
        hurt:  () => tone(110, 35, 0.35, 'square', 0.3),
        win:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.2, i * 0.12)),
        lose:  () => [392, 330, 262, 165].forEach((f, i) => tone(f, f * 0.95, 0.35, 'sawtooth', 0.15, i * 0.25))
    };

    // ---------- HIỆU ỨNG ----------
    function anim(el, frames, options) {
        if (!el || calm) return Promise.resolve();
        return el.animate(frames, options).finished.catch(() => {});
    }
    function pop(el, text, color, size = 32) {
        const r = el.getBoundingClientRect();
        const n = document.createElement('div');
        n.textContent = text;
        n.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;
            color:${color};font-size:${size}px;font-weight:900;text-shadow:0 2px 6px #000;
            pointer-events:none;z-index:50;transform:translate(-50%,-50%);white-space:nowrap`;
        document.body.appendChild(n);
        n.animate([
            { transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 },
            { transform: 'translate(-50%,-110%) scale(1.3)', opacity: 1, offset: 0.4 },
            { transform: 'translate(-50%,-160%) scale(1)', opacity: 0 }
        ], 900).onfinish = () => n.remove();
    }
    function burst(el, color) {
        if (calm) return;
        const r = el.getBoundingClientRect();
        for (let i = 0; i < 14; i++) {
            const p = document.createElement('div');
            p.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;
                width:8px;height:8px;border-radius:2px;background:${color};pointer-events:none;z-index:40`;
            document.body.appendChild(p);
            const a = Math.PI * 2 * i / 14, d = 40 + Math.random() * 60;
            p.animate([
                { transform: 'none', opacity: 1 },
                { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(220deg)`, opacity: 0 }
            ], { duration: 600, easing: 'ease-out' }).onfinish = () => p.remove();
        }
    }
    const shake = (el, x = 10) => anim(el,
        [0, -x, x, -x / 2, x / 2, 0].map(v => ({ transform: `translateX(${v}px)` })), 300);

    // Lá bài lùi lấy đà rồi lao vào mục tiêu
    async function lunge(el, dir) {
        sfx.swing();
        await anim(el, [
            { transform: 'none' },
            { transform: `translateY(${-dir * 12}px) scale(1.05)`, offset: 0.4 },
            { transform: `translateY(${dir * 55}px) scale(1.15)` }
        ], { duration: 280, easing: 'ease-in' });
        anim(el, [{ transform: `translateY(${dir * 55}px) scale(1.15)` }, { transform: 'none' }], 200);
    }

    function lock(on) {
        $('fight-btn').disabled = $('draw-btn').disabled = on;
        $('fight-btn').style.opacity = on ? 0.5 : 1;
        $('player-hand').style.pointerEvents = $('player-slots').style.pointerEvents = on ? 'none' : '';
    }

    // ---------- CHIẾN ĐẤU (giữ nguyên luật cũ) ----------
    startBattle = async function () {
        if (isGameOver || $('fight-btn').disabled) return;
        if (playerSlots.every(s => !s)) {
            alert('Vui lòng kéo ít nhất một thẻ bài lên sân trước khi bấm Bắt Đầu!');
            return;
        }
        const id = run;
        lock(true);
        setLog('⚔️ Trận chiến bắt đầu!');

        // 1. Phe mình đánh lần lượt từng ô
        for (let i = 0; i < 5; i++) {
            const card = playerSlots[i], enemy = enemySlots[i];
            if (!card || !enemy) continue;
            await lunge(slot('player', i), -1);
            if (id !== run) return;

            const damage = Number(card.score);
            enemy.currentHp = Math.max(0, enemy.currentHp - damage);
            updateUI();
            const target = slot('enemy', i);
            sfx.hit();
            pop(target, `-${damage}`, '#facc15');
            burst(target, '#facc15');
            setLog(`Ô ${i + 1}: [${card.name}] đánh [${enemy.name}] mất ${damage} HP.`);
            anim(target, [{ filter: 'brightness(3)' }, { filter: 'none' }], 300);
            await shake(target);
            await wait(200);
            if (id !== run) return;

            if (enemy.currentHp <= 0) {
                sfx.kill();
                burst(target, '#c084fc');
                pop(target, '💀', '#fff', 44);
                await anim(target, [{}, { transform: 'scale(0) rotate(25deg)', opacity: 0 }], 350);
                if (id !== run) return;
                enemySlots[i] = null;
                updateUI();
            }
        }

        // 2. Thắng đợt
        if (enemySlots.every(s => !s)) {
            wave++;
            sfx.win();
            pop($('enemy-slots'), '🏆 QUÉT SẠCH!', '#facc15', 44);
            setLog(`🏆 Quét sạch đợt quái! Chuyển sang Đợt ${wave}...`);
            await wait(1500);
            if (id !== run) return;
            spawnEnemies();
            nextTurn(`👾 Đợt quái thứ ${wave} xuất hiện. Hãy xếp bài!`);
            return;
        }

        // 3. Quái phản công lần lượt
        let total = 0;
        for (let i = 0; i < 5; i++) {
            if (!enemySlots[i] || playerHp <= 0) continue;
            await lunge(slot('enemy', i), 1);
            if (id !== run) return;
            const damage = Math.floor(Math.random() * 2) + 2;
            total += damage;
            playerHp = Math.max(0, playerHp - damage);
            $('player-hp').innerText = playerHp;
            sfx.hurt();
            pop($('player-hp'), `-${damage}`, '#f87171');
            shake(document.body, 7);
            anim(document.body, [{ boxShadow: 'inset 0 0 120px #dc2626' }, { boxShadow: 'inset 0 0 0 #dc2626' }], 350);
            await wait(350);
            if (id !== run) return;
        }

        if (playerHp <= 0) {
            isGameOver = true;
            sfx.lose();
            pop($('battle-log'), '💀 BẠN ĐÃ THUA', '#f87171', 48);
            setLog('💀 MÁU VỀ 0 - BẠN ĐÃ THUA TRẬN! Bấm Chơi Lại để thử lần nữa.');
            return;
        }
        nextTurn(`⚠️ Quái phản công gây ${total} sát thương! Kéo bài mới ra sân.`);
    };

    function nextTurn(message) {
        playerSlots = [null, null, null, null, null];
        lock(false);
        drawHand();
        updateUI();
        setLog(message);
    }

    // ---------- GẮN THÊM VÀO CÁC HÀM CŨ ----------
    const oldStart = startGame, oldDrop = handleDrop;
    startGame = function () { run++; lock(false); oldStart(); };
    handleDrop = function (i) {
        const dragging = draggedCardIndex !== null;
        oldDrop(i);
        if (dragging) {
            sfx.drop();
            anim(slot('player', i), [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 220);
        }
    };

    // Nút bật/tắt tiếng
    const btn = document.createElement('button');
    btn.textContent = '🔊';
    btn.title = 'Bật/tắt âm thanh';
    btn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:60;font-size:22px;background:#1e293b;border-radius:999px;width:44px;height:44px';
    btn.onclick = () => { muted = !muted; btn.textContent = muted ? '🔇' : '🔊'; };
    document.body.appendChild(btn);
})();