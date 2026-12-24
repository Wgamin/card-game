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

    // Lá bài lấy đà, bay thẳng vào mục tiêu; trả về hàm để bay về chỗ cũ
    async function lunge(el, target) {
        const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
        const dx = b.left - a.left, dy = (b.top - a.top) * 0.8;
        const tilt = dy < 0 ? -10 : 10;
        const hit = `translate(${dx}px,${dy}px) scale(1.15) rotate(${tilt}deg)`;
        el.style.position = 'relative';
        el.style.zIndex = 30;
        sfx.swing();
        const go = el.animate([
            { transform: 'none' },
            { transform: `translateY(${-dy * 0.2}px) scale(1.1) rotate(${-tilt}deg)`, offset: 0.45 },
            { transform: hit }
        ], { duration: 450, easing: 'ease-in', fill: 'forwards' });
        await go.finished;
        return async () => {
            await el.animate([{ transform: hit }, { transform: 'none' }],
                { duration: 250, easing: 'ease-out', fill: 'forwards' }).finished;
            el.getAnimations().forEach(x => x.cancel());
            el.style.zIndex = '';
        };
    }

    function lock(on) {
        $('fight-btn').disabled = $('draw-btn').disabled = on;
        $('fight-btn').style.opacity = on ? 0.5 : 1;
        $('player-hand').style.pointerEvents = $('player-slots').style.pointerEvents = on ? 'none' : '';
    }

    function resolveLoss() {
        const pending = MemeStorage.getPendingBet();
        const state = MemeStorage.getRunState();
        let kept = 0;
        if (pending && state && state.runId === pending.runId) {
            const ratio = Number(state.selectedOption?.lossKeepRatio ?? 0);
            kept = Math.floor(state.potMeme * Math.max(0, Math.min(1, ratio)));
            if (kept > 0) MemeStorage.add(kept);
        }
        MemeStorage.clearPendingBet();
        MemeStorage.clearRunState();
        return kept;
    }

    // ---------- GIAO TRANH THEO 2 PHA, GHÉP CẶP THEO CÙNG Ô ----------
    // Mỗi lane chỉ giao tranh khi cả hai bên đều có quân.
    // Pha 1: quân người chơi tấn công quân quái cùng vị trí.
    // Pha 2: quái còn sống tấn công ngược; quân người chơi cùng vị trí chặn
    // và hai quân gây sát thương cho nhau trong cùng một lần va chạm.
    // Không có sát thương trực tiếp vào HP căn cứ khi lane đối diện trống.
    startBattle = async function () {
        if (isGameOver || $('fight-btn').disabled) return;

        const hasPlayerCard = playerSlots.some(Boolean);
        if (!hasPlayerCard) {
            alert('Cần có ít nhất một quân trên sân để bắt đầu giao tranh.');
            return;
        }

        const id = run;
        lock(true);
        setLog('⚔️ Pha 1: Hàng quân của bạn bắt đầu tấn công!');

        // PHA 1 — HÀNG QUÂN NGƯỜI CHƠI TẤN CÔNG
        for (let i = 0; i < 5; i++) {
            const card = playerSlots[i];
            const enemy = enemySlots[i];
            if (!card || !enemy) continue; // Lane trống thì bỏ qua.

            const playerEl = slot('player', i);
            const enemyEl = slot('enemy', i);
            const back = await lunge(playerEl, enemyEl);
            if (id !== run) return;

            const attackEffect = applyCardEffect(card, 'on_attack', 'player');
            const damage = Math.max(0, Number(card.score) || 0);
            enemy.currentHp = Math.max(0, Number(enemy.currentHp) - damage);
            sfx.hit();
            pop(enemyEl, `-${damage}`, '#facc15');
            burst(enemyEl, '#facc15');
            setLog(`Pha tấn công — Ô ${i + 1}: [${card.name}] gây ${damage} sát thương lên [${enemy.name}].${attackEffect ? ` Hiệu ứng: ${attackEffect}.` : ''}`);
            await shake(enemyEl);
            await wait(180);
            await back();
            if (id !== run) return;

            if (enemy.currentHp <= 0) {
                sfx.kill();
                burst(enemyEl, '#c084fc');
                await anim(enemyEl, [{}, { transform: 'scale(0) rotate(25deg)', opacity: 0 }], 350);
                if (id !== run) return;
                sendToGraveyard('enemy', enemy);
                enemySlots[i] = null;
            } else {
                const effectMessage = applyCardEffect(enemy, 'on_survive', 'enemy');
                if (effectMessage) setLog(`[${enemy.name}] sống sót và kích hoạt hiệu ứng: ${effectMessage}.`);
            }
            updateUI();
        }

        // PHA 2 — HÀNG QUÂN QUÁI TẤN CÔNG, QUÂN CÙNG Ô CHẶN LẠI
        setLog('🛡️ Pha 2: Hàng quái phản công! Quân cùng ô sẽ chặn đòn.');
        let enemyAttacks = 0;
        let directHits = 0;
        for (let i = 0; i < 5; i++) {
            const enemy = enemySlots[i];
            const card = playerSlots[i];
            if (!enemy) continue;

            if (!card) {
                const enemyEl = slot('enemy', i);
                const enemyAttackEffect = applyCardEffect(enemy, 'on_attack', 'enemy');
                const damage = Math.max(0, Number(enemy.score ?? enemy.currentHp) || 0);
                const back = await lunge(enemyEl, $('player-hp'));
                if (id !== run) return;

                playerHp = Math.max(0, playerHp - damage);
                $('player-hp').innerText = playerHp;
                $('hp-fill').style.width = `${playerHp * 5}%`;
                sfx.hurt();
                pop($('player-hp'), `-${damage}`, '#f87171');
                shake(document.body, 7);
                burst($('player-hp'), '#f87171');
                setLog(`Ô ${i + 1}: [${enemy.name}] đánh trực tiếp vào máu người chơi, gây ${damage} sát thương.${enemyAttackEffect ? ` Hiệu ứng: ${enemyAttackEffect}.` : ''}`);
                await wait(180);
                await back();
                if (id !== run) return;
                enemyAttacks++;
                directHits++;
                continue;
            }

            enemyAttacks++;

            const enemyEl = slot('enemy', i);
            const playerEl = slot('player', i);
            const back = await lunge(enemyEl, playerEl);
            if (id !== run) return;

            const enemyAttackEffect = applyCardEffect(enemy, 'on_attack', 'enemy');
            const enemyDamage = Math.max(0, Number(enemy.score ?? enemy.currentHp) || 0);
            const playerDamage = Math.max(0, Number(card.score) || 0);

            // Hai bên cùng gây sát thương khi quân người chơi chặn quái.
            card.score = Math.max(0, Number(card.score) - enemyDamage);
            enemy.currentHp = Math.max(0, Number(enemy.currentHp) - playerDamage);
            sfx.hit();
            pop(playerEl, `-${enemyDamage}`, '#f87171');
            pop(enemyEl, `-${playerDamage}`, '#facc15');
            burst(playerEl, '#f87171');
            burst(enemyEl, '#facc15');
            setLog(`Pha phản công — Ô ${i + 1}: [${enemy.name}] gây ${enemyDamage}; [${card.name}] phản kích gây ${playerDamage}.${enemyAttackEffect ? ` Hiệu ứng: ${enemyAttackEffect}.` : ''}`);
            await shake(playerEl);
            await wait(180);
            await back();
            if (id !== run) return;

            const surviveMessages = [];
            if (card.score > 0) {
                const message = applyCardEffect(card, 'on_survive', 'player');
                if (message) surviveMessages.push(`[${card.name}] ${message}`);
            }
            if (enemy.currentHp > 0) {
                const message = applyCardEffect(enemy, 'on_survive', 'enemy');
                if (message) surviveMessages.push(`[${enemy.name}] ${message}`);
            }
            if (surviveMessages.length) setLog(`Hiệu ứng sống sót: ${surviveMessages.join('; ')}.`);

            const playerDied = card.score <= 0;
            const enemyDied = enemy.currentHp <= 0;
            if (playerDied || enemyDied) sfx.kill();
            const deathAnimations = [];
            if (playerDied) {
                burst(playerEl, '#c084fc');
                deathAnimations.push(anim(playerEl, [{}, { transform: 'scale(0) rotate(25deg)', opacity: 0 }], 350));
            }
            if (enemyDied) {
                burst(enemyEl, '#c084fc');
                deathAnimations.push(anim(enemyEl, [{}, { transform: 'scale(0) rotate(25deg)', opacity: 0 }], 350));
            }
            await Promise.all(deathAnimations);
            if (id !== run) return;
            if (playerDied) {
                sendToGraveyard('player', card);
                playerSlots[i] = null;
            }
            if (enemyDied) {
                sendToGraveyard('enemy', enemy);
                enemySlots[i] = null;
            }
            updateUI();
        }

        if (playerHp <= 0) {
            isGameOver = true;
            const kept = resolveLoss();
            sfx.lose();
            pop($('battle-log'), '💀 BẠN ĐÃ THUA', '#f87171', 48);
            setLog(`💀 MÁU VỀ 0 - BẠN ĐÃ THUA. ${kept > 0 ? `Giữ lại ${kept} meme theo bậc rủi ro.` : 'Cược đã mất.'}`);
            return;
        }

        // Kiểm tra kết thúc đợt sau khi cả hai pha giao tranh hoàn tất.
        if (enemySlots.every(s => !s)) {
            if (wave === wavesForMatch) {
                isGameOver = true;
                sfx.win();
                pop($('enemy-slots'), '👑 CHIẾN THẮNG!', '#facc15', 48);
                setLog('👑 Bạn đã vượt qua tất cả các vòng quái!');
                await wait(1000);
                if (id !== run) return;
                window.location.href = 'risk.html';
                return;
            }
            wave++;
            playerHp = Math.min(20, playerHp + 3);
            sfx.win();
            pop($('enemy-slots'), '🏆 QUÉT SẠCH!', '#facc15', 44);
            setLog(`🏆 Quét sạch vòng quái! Chuyển sang Vòng ${wave}...`);
            await wait(1500);
            if (id !== run) return;
            spawnEnemies();
            nextTurn(`👾 Vòng quái thứ ${wave} xuất hiện. Hãy xếp bài!`);
            return;
        }

        nextTurn(directHits
            ? '⚔️ Quái không có quân bảo vệ đã đánh trực tiếp vào máu. Đến lượt tiếp theo.'
            : enemyAttacks
                ? '⚔️ Giao tranh kết thúc. Đến lượt tiếp theo, hãy bố trí quân ở các ô tương ứng.'
                : '⚔️ Không có cặp quân đối diện để giao tranh. Đến lượt tiếp theo.');
    };

    function loseFromEmptyDeck() {
        if (playerHand.length || drawPile.length || discardPile.length || playerSlots.some(Boolean)) return false;
        isGameOver = true;
        const kept = resolveLoss();
        lock(true);
        sfx.lose();
        pop($('battle-log'), '💀 HẾT BÀI', '#f87171', 48);
        setLog(`💀 Không còn bài. ${kept > 0 ? `Giữ lại ${kept} meme theo bậc rủi ro.` : 'Cược đã mất.'}`);
        return true;
    }

    function nextTurn(message) {
        turn++;
        redrawUsed = false;
        lock(false);
        drawHand();
        updateUI();
        if (loseFromEmptyDeck()) return;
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
document.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startBattle(); }
});
const savedBattle = BattleSave.read();
startGame();
BattleSave.restore(savedBattle);
