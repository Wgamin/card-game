// Hiệu ứng + âm thanh chiến đấu. Nạp SAU script chính của trang gameplay.
(() => {
    const $ = id => document.getElementById(id);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SETTINGS_KEY = 'game_settings';
    const SPEED_PRESETS = {
        slow:   { factor: 1.85, icon: '🐢', label: 'Chậm',  desc: 'Nhịp chậm rõ ràng — dễ đọc từng hiệu ứng và từng đòn đối kháng.' },
        normal: { factor: 1.35, icon: '⚖️', label: 'Trung', desc: 'Nhịp cân bằng — vừa đủ quan sát hiệu ứng vừa không bị lâu.' },
        fast:   { factor: 1.0,  icon: '⚡', label: 'Nhanh', desc: 'Nhịp nhanh mặc định — gọn lẹ cho người đã quen trận đấu.' }
    };

    function loadSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
            return {
                muted: Boolean(raw.muted),
                volume: Number.isFinite(Number(raw.volume))
                    ? Math.max(0, Math.min(1, Number(raw.volume)))
                    : 0.8,
                speed: SPEED_PRESETS[raw.speed] ? raw.speed : 'fast'
            };
        } catch {
            return { muted: false, volume: 0.8, speed: 'fast' };
        }
    }

    const settings = loadSettings();
    function saveSettings() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
    }

    const speedMs = ms => Math.max(60, Math.round(ms * (SPEED_PRESETS[settings.speed]?.factor || 1)));
    const wait = ms => new Promise(r => setTimeout(r, speedMs(ms)));
    const slot = (side, i) => $(side + '-slots').children[i];
    let run = 0; // tăng khi Chơi Lại để huỷ trận đang diễn ra

    // ---------- ÂM THANH (tự tổng hợp, không cần file mp3) ----------
    let ctx;
    function tone(from, to, dur, type = 'square', vol = 0.15, delay = 0) {
        if (settings.muted || settings.volume <= 0) return;
        try {
            ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
            ctx.resume();
            const scaledVol = Math.max(0.001, vol * settings.volume);
            const t = ctx.currentTime + delay;
            const osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(from, t);
            osc.frequency.exponentialRampToValueAtTime(to, t + dur);
            gain.gain.setValueAtTime(scaledVol, t);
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
        cast:  () => { tone(520, 880, 0.16, 'triangle', 0.16); tone(780, 1180, 0.22, 'sine', 0.12, 0.1); },
        win:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.2, i * 0.12)),
        lose:  () => [392, 330, 262, 165].forEach((f, i) => tone(f, f * 0.95, 0.35, 'sawtooth', 0.15, i * 0.25))
    };

    // ---------- HIỆU ỨNG ----------
    function anim(el, frames, options) {
        if (!el || calm) return Promise.resolve();
        const scaled = typeof options === 'number'
            ? speedMs(options)
            : { ...options, duration: speedMs(options?.duration || 300) };
        return el.animate(frames, scaled).finished.catch(() => {});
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
        ], speedMs(900)).onfinish = () => n.remove();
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
            ], { duration: speedMs(600), easing: 'ease-out' }).onfinish = () => p.remove();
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
        ], { duration: speedMs(450), easing: 'ease-in', fill: 'forwards' });
        await go.finished;
        return async () => {
            await el.animate([{ transform: hit }, { transform: 'none' }],
                { duration: speedMs(250), easing: 'ease-out', fill: 'forwards' }).finished;
            el.getAnimations().forEach(x => x.cancel());
            el.style.zIndex = '';
        };
    }

    function lock(on) {
        $('fight-btn').disabled = on;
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

    // Làm chậm vừa đủ để người chơi nhìn rõ lá bài đang thi triển hiệu ứng và các mục tiêu bị ảnh hưởng
    async function castEffectFX(el, card, effectResult, id) {
        if (!effectResult || !el) return;
        sfx.cast();
        el.classList.add('casting-effect');
        setLog(`✨ [${card.name}]: ${effectResult.label} → ${effectResult.text}!`);
        pop(el, `✨ ${effectResult.text}`, effectResult.color || '#d8b4fe', 24);
        burst(el, effectResult.color || '#c084fc');

        // Nháy sáng các mục tiêu bị ảnh hưởng (nếu khác lá thi triển)
        const targetEls = [];
        (effectResult.targets || []).forEach(t => {
            const targetEl = slot(t.side, t.slotIndex);
            if (targetEl && targetEl !== el) {
                targetEl.classList.add('casting-effect');
                burst(targetEl, effectResult.color || '#facc15');
                targetEls.push(targetEl);
            }
        });

        await wait(calm ? 280 : 780);
        el.classList.remove('casting-effect');
        targetEls.forEach(tEl => tEl.classList.remove('casting-effect'));
        if (id !== run) return;
    }

    async function runTimedCardEffect(card, timing, owner, laneIndex, phase, id) {
        const result = applyCardEffect(card, timing, owner, laneIndex, { phase });
        if (!result) return false;
        updateUI();
        await castEffectFX(slot(owner, laneIndex), card, result, id);
        if (id !== run) return false;
        await cleanupDeadUnits(phase, laneIndex + 1, id, card);
        return id === run;
    }

    // Dọn dẹp các quân đã hết điểm do hiệu ứng (ví dụ: gây sát thương toàn bộ / đánh cắp điểm)
    async function cleanupDeadUnits(phase, lane, id, killerCard = null) {
        const processed = new Set();
        let deadItems = [];

        while (true) {
            const newlyDead = [];
            for (let idx = 0; idx < 5; idx++) {
                const p = playerSlots[idx];
                if (p && Number(p.score) <= 0 && !processed.has(`player:${idx}`)) {
                    newlyDead.push({ side: 'player', idx, card: p });
                }
                const e = enemySlots[idx];
                if (e && Number(e.currentHp) <= 0 && !processed.has(`enemy:${idx}`)) {
                    newlyDead.push({ side: 'enemy', idx, card: e });
                }
            }
            if (!newlyDead.length) break;

            for (const item of newlyDead) {
                processed.add(`${item.side}:${item.idx}`);
                const deathResult = applyCardEffect(item.card, 'on_death', item.side, item.idx, { phase });
                if (deathResult) {
                    updateUI();
                    await castEffectFX(slot(item.side, item.idx), item.card, deathResult, id);
                    if (id !== run) return true;
                }
            }
            updateUI();
        }

        deadItems = [];
        for (let idx = 0; idx < 5; idx++) {
            const p = playerSlots[idx];
            if (p && Number(p.score) <= 0) deadItems.push({ side: 'player', idx, card: p });
            const e = enemySlots[idx];
            if (e && Number(e.currentHp) <= 0) deadItems.push({ side: 'enemy', idx, card: e });
        }
        if (!deadItems.length) return false;

        sfx.kill();
        await Promise.all(deadItems.map(item => {
            const el = slot(item.side, item.idx);
            burst(el, '#c084fc');
            return anim(el, [{}, { transform: 'scale(0) rotate(25deg)', opacity: 0 }], 350);
        }));
        if (id !== run) return true;

        deadItems.forEach(item => {
            sendToGraveyard(item.side, item.card, {
                phase,
                lane,
                killerKey: killerCard ? cardKey(killerCard) : '',
                killerName: killerCard?.name || ''
            });
            if (item.side === 'player') playerSlots[item.idx] = null;
            else enemySlots[item.idx] = null;
        });
        updateUI();
        return true;
    }

    async function triggerTurnStartEffects(id) {
        for (let i = 0; i < 5; i++) {
            const card = playerSlots[i];
            if (card) {
                await runTimedCardEffect(card, 'on_turn_start', 'player', i, 'setup', id);
                if (id !== run) return;
            }
            const enemy = enemySlots[i];
            if (enemy) {
                await runTimedCardEffect(enemy, 'on_turn_start', 'enemy', i, 'setup', id);
                if (id !== run) return;
            }
        }
    }

    // ---------- GIAO TRANH LUÂN PHIÊN: LƯỢT TẤN CÔNG ↔ LƯỢT PHÒNG THỦ ----------
    // Luật đối kháng công bằng (Điểm vừa là ATK vừa là HP):
    //   - Khi A (10) đối đầu B (5): cả hai trừ đồng thời => A còn 5, B còn 0 (vào mộ).
    // Lượt TẤN CÔNG ('attack'): bạn tấn công, quái phòng thủ. Chỉ đối kháng ô có cả 2 quân.
    // Lượt PHÒNG THỦ ('defend'): quái tấn công, bạn phòng thủ. Ô trống bị đánh thẳng HP bằng Điểm hiện tại của quái.
    async function runClashLane(laneIndex, attackerSide, id) {
        const card = playerSlots[laneIndex];
        const enemy = enemySlots[laneIndex];
        if (!card || !enemy) return;

        const phase = attackerSide === 'player' ? 'player_attack' : 'enemy_counter';
        const attackerCard = attackerSide === 'player' ? card : enemy;

        // 1) Hiệu ứng trước khi tấn công (before_attack / same_suit_on_board) — chậm lại để thấy rõ
        const beforeResult = applyCardEffect(attackerCard, 'before_attack', attackerSide, laneIndex, { phase });
        if (beforeResult) {
            updateUI();
            await castEffectFX(slot(attackerSide, laneIndex), attackerCard, beforeResult, id);
            if (id !== run) return;
            await cleanupDeadUnits(phase, laneIndex + 1, id, attackerCard);
            if (id !== run) return;
            // Nếu hiệu ứng trước đòn đã hạ gục mục tiêu đối diện thì dừng va chạm ở ô này
            if (!playerSlots[laneIndex] || !enemySlots[laneIndex]) return;
        }

        const defenderSide = attackerSide === 'player' ? 'enemy' : 'player';
        const defenderCard = defenderSide === 'player' ? card : enemy;
        const defendResult = applyCardEffect(defenderCard, 'on_defend', defenderSide, laneIndex, { phase });
        if (defendResult) {
            updateUI();
            await castEffectFX(slot(defenderSide, laneIndex), defenderCard, defendResult, id);
            if (id !== run) return;
            await cleanupDeadUnits(phase, laneIndex + 1, id, defenderCard);
            if (id !== run) return;
            if (!playerSlots[laneIndex] || !enemySlots[laneIndex]) return;
        }

        // 2) Lao vào nhau & đối kháng trừ Điểm đồng thời
        const curPlayerEl = slot('player', laneIndex);
        const curEnemyEl = slot('enemy', laneIndex);
        const back = await lunge(
            attackerSide === 'player' ? curPlayerEl : curEnemyEl,
            attackerSide === 'player' ? curEnemyEl : curPlayerEl
        );
        if (id !== run) return;

        const clash = resolveCardClash(card, enemy);

        BattleHistory.record('attack', {
            phase,
            lane: laneIndex + 1,
            side: 'player',
            actor: { ...card, score: clash.playerBefore },
            target: { ...enemy, currentHp: clash.enemyBefore },
            value: clash.damageToEnemy,
            meta: { killed: clash.enemyDied, direct: false, turnRole, initiator: attackerSide === 'player' },
            text: `Ô ${laneIndex + 1}: [${card.name}] (${clash.playerBefore}Đ) đụng [${enemy.name}] (${clash.enemyBefore}Đ) → gây ${clash.damageToEnemy} ST (Quái còn ${clash.enemyAfter}Đ).`
        });
        BattleHistory.record('attack', {
            phase,
            lane: laneIndex + 1,
            side: 'enemy',
            actor: { ...enemy, score: clash.enemyBefore, currentHp: clash.enemyBefore },
            target: { ...card, score: clash.playerBefore },
            value: clash.damageToPlayer,
            meta: { killed: clash.playerDied, direct: false, turnRole, initiator: attackerSide === 'enemy' },
            text: `Ô ${laneIndex + 1}: [${enemy.name}] (${clash.enemyBefore}Đ) trừ [${card.name}] ${clash.damageToPlayer}Đ (Bạn còn ${clash.playerAfter}Đ).`
        });

        sfx.hit();
        pop(curEnemyEl, `-${clash.damageToEnemy}`, '#facc15');
        pop(curPlayerEl, `-${clash.damageToPlayer}`, '#f87171');
        burst(curEnemyEl, '#facc15');
        burst(curPlayerEl, '#f87171');
        const label = attackerSide === 'player' ? '⚔️ Tấn công' : '🛡️ Chặn đòn';
        setLog(`${label} — Ô ${laneIndex + 1}: [${card.name}] ${clash.playerBefore}→${clash.playerAfter}Đ | [${enemy.name}] ${clash.enemyBefore}→${clash.enemyAfter}Đ.`);
        await shake(attackerSide === 'player' ? curEnemyEl : curPlayerEl);
        await wait(200);
        await back();
        if (id !== run) return;

        // 3) Dọn các lá đã hết điểm trong va chạm
        await cleanupDeadUnits(phase, laneIndex + 1, id, attackerCard);
        if (id !== run) return;

        // 4) Hiệu ứng sau khi tấn công (after_attack) nếu phe tấn công còn sống
        const survivingAttacker = attackerSide === 'player' ? playerSlots[laneIndex] : enemySlots[laneIndex];
        if (survivingAttacker) {
            const afterResult = applyCardEffect(survivingAttacker, 'after_attack', attackerSide, laneIndex, { phase });
            if (afterResult) {
                updateUI();
                await castEffectFX(slot(attackerSide, laneIndex), survivingAttacker, afterResult, id);
                if (id !== run) return;
                await cleanupDeadUnits(phase, laneIndex + 1, id, survivingAttacker);
                if (id !== run) return;
            }
        }
    }

    startBattle = async function () {
        if (isGameOver || $('fight-btn').disabled) return;

        const isAttackTurn = turnRole === 'attack';
        const hasPlayerCard = playerSlots.some(Boolean);
        if (isAttackTurn && !hasPlayerCard && playerHand.length > 0) {
            alert('Lượt TẤN CÔNG: cần đặt ít nhất một quân lên sân (hoặc kéo vào ô có quái).');
            return;
        }

        const id = run;
        lock(true);
        let clashes = 0;
        let directHits = 0;

        if (isAttackTurn) {
            setLog('⚔️ Lượt TẤN CÔNG: Quân bạn xuất kích, hai bên đối kháng trừ Điểm đồng thời!');
            for (let i = 0; i < 5; i++) {
                if (!playerSlots[i] || !enemySlots[i]) continue;
                clashes++;
                await runClashLane(i, 'player', id);
                if (id !== run) return;
            }

            // Khi kết thúc lượt bạn tấn công: các lá quái đã phòng thủ kích hoạt after_defend.
            for (let i = 0; i < 5; i++) {
                const defender = enemySlots[i];
                if (!defender) continue;
                const defEndResult = applyCardEffect(defender, 'after_defend', 'enemy', i, { phase: 'player_attack' });
                if (defEndResult) {
                    updateUI();
                    await castEffectFX(slot('enemy', i), defender, defEndResult, id);
                    if (id !== run) return;
                    await cleanupDeadUnits('player_attack', i + 1, id, defender);
                    if (id !== run) return;
                }
            }
        } else {
            setLog('🛡️ Lượt PHÒNG THỦ: Hàng quái tấn công! Quân cùng ô chặn lại, ô trống sẽ nhận sát thương trực tiếp.');
            for (let i = 0; i < 5; i++) {
                const enemy = enemySlots[i];
                if (!enemy) continue;

                const card = playerSlots[i];
                if (!card) {
                    const enemyAttackEffect = applyCardEffect(enemy, 'before_attack', 'enemy', i, { phase: 'enemy_counter' });
                    if (enemyAttackEffect) {
                        updateUI();
                        await castEffectFX(slot('enemy', i), enemy, enemyAttackEffect, id);
                        if (id !== run) return;
                        await cleanupDeadUnits('enemy_counter', i + 1, id, enemy);
                        if (id !== run) return;
                        if (!enemySlots[i]) continue;
                    }
                    const enemyEl = slot('enemy', i);
                    // Điểm hiện tại vừa là ATK vừa là HP (không dùng điểm cũ trước khi bị trừ)
                    const damage = Math.max(0, Number(enemy.currentHp) || 0);
                    const back = await lunge(enemyEl, $('player-hp'));
                    if (id !== run) return;

                    const hpBefore = playerHp;
                    playerHp = Math.max(0, playerHp - damage);
                    BattleHistory.record('direct_hit', {
                        phase: 'enemy_counter',
                        lane: i + 1,
                        side: 'enemy',
                        actor: enemy,
                        value: damage,
                        meta: { hpBefore, hpAfter: playerHp, direct: true, turnRole: 'defend' },
                        text: `Ô ${i + 1}: [${enemy.name}] (${damage}Đ) đánh thẳng vào HP người chơi (${hpBefore} → ${playerHp}).`
                    });
                    $('player-hp').innerText = playerHp;
                    $('hp-fill').style.width = `${playerHp * 5}%`;
                    sfx.hurt();
                    pop($('player-hp'), `-${damage}`, '#f87171');
                    shake(document.body, 7);
                    burst($('player-hp'), '#f87171');
                    setLog(`⚠ Ô ${i + 1}: [${enemy.name}] đánh thẳng vào HP, gây ${damage} ST!`);
                    await wait(180);
                    await back();
                    if (id !== run) return;
                    directHits++;

                    const afterDirect = applyCardEffect(enemy, 'after_attack', 'enemy', i, { phase: 'enemy_counter' });
                    if (afterDirect) {
                        updateUI();
                        await castEffectFX(slot('enemy', i), enemy, afterDirect, id);
                        if (id !== run) return;
                        await cleanupDeadUnits('enemy_counter', i + 1, id, enemy);
                        if (id !== run) return;
                    }
                    continue;
                }

                clashes++;
                await runClashLane(i, 'enemy', id);
                if (id !== run) return;
            }

            // Khi hết lượt phòng thủ: kích hoạt hiệu ứng 'after_defend' cho các lá còn sống trên sân bạn
            for (let i = 0; i < 5; i++) {
                const defender = playerSlots[i];
                if (!defender) continue;
                const defEndResult = applyCardEffect(defender, 'after_defend', 'player', i, { phase: 'enemy_counter' });
                if (defEndResult) {
                    updateUI();
                    await castEffectFX(slot('player', i), defender, defEndResult, id);
                    if (id !== run) return;
                    await cleanupDeadUnits('enemy_counter', i + 1, id, defender);
                    if (id !== run) return;
                }
            }
        }

        if (playerHp <= 0) {
            isGameOver = true;
            const kept = resolveLoss();
            BattleHistory.record('match_lose', {
                phase: 'match_end',
                side: 'player',
                meta: { reason: 'hp_zero', kept, turnRole },
                text: `Thất bại (HP về 0). ${kept > 0 ? `Giữ lại ${kept} meme.` : 'Mất cược.'}`
            });
            sfx.lose();
            pop($('battle-log'), '💀 BẠN ĐÃ THUA', '#f87171', 48);
            setLog(`💀 MÁU VỀ 0 - BẠN ĐÃ THUA. ${kept > 0 ? `Giữ lại ${kept} meme theo bậc rủi ro.` : 'Cược đã mất.'}`);
            return;
        }

        // Kiểm tra kết thúc vòng quái sau khi lượt hoàn tất.
        if (enemySlots.every(s => !s)) {
            if (wave === wavesForMatch) {
                isGameOver = true;
                BattleHistory.record('match_win', {
                    phase: 'match_end',
                    side: 'player',
                    meta: { wavesForMatch, hpLeft: playerHp },
                    text: `Chiến thắng toàn bộ ${wavesForMatch} vòng quái (còn ${playerHp}/20 HP)!`
                });
                sfx.win();
                pop($('enemy-slots'), '👑 CHIẾN THẮNG!', '#facc15', 48);
                setLog('👑 Bạn đã vượt qua tất cả các vòng quái!');
                await wait(1000);
                if (id !== run) return;
                window.location.href = 'risk.html';
                return;
            }
            const clearedWave = wave;
            wave++;
            const hpBefore = playerHp;
            playerHp = Math.min(20, playerHp + 3);
            const healed = playerHp - hpBefore;
            BattleHistory.record('wave_clear', {
                phase: 'wave_end',
                side: 'player',
                wave: clearedWave,
                meta: { nextWave: wave, healed },
                text: `Quét sạch vòng quái ${clearedWave}. Chuyển sang vòng ${wave}.`
            });
            if (healed > 0) {
                BattleHistory.record('player_heal', {
                    phase: 'wave_end',
                    side: 'player',
                    wave: clearedWave,
                    value: healed,
                    meta: { source: 'wave_clear' },
                    text: `Hồi +${healed} HP sau khi quét sạch vòng ${clearedWave}.`
                });
            }
            sfx.win();
            pop($('enemy-slots'), '🏆 QUÉT SẠCH!', '#facc15', 44);
            setLog(`🏆 Quét sạch vòng quái! Chuyển sang Vòng ${wave}...`);
            await wait(1500);
            if (id !== run) return;
            turnRole = 'attack'; // Vòng quái mới luôn mở đầu bằng lượt bạn tấn công
            spawnEnemies();
            await nextTurn(`⚔️ Vòng quái ${wave} xuất hiện! Lượt TẤN CÔNG của bạn.`);
            return;
        }

        // Chuyển đổi luân phiên: TẤN CÔNG ↔ PHÒNG THỦ
        turnRole = isAttackTurn ? 'defend' : 'attack';
        if (turnRole === 'defend') {
            await nextTurn(clashes
                ? `🛡️ Chuyển sang LƯỢT PHÒNG THỦ! Kẻ địch sắp tấn công — hãy che ô trống kẻo mất HP.`
                : `🛡️ Không có cặp đối kháng. Chuyển sang LƯỢT PHÒNG THỦ — hãy che các ô có quái!`);
        } else {
            await nextTurn(directHits
                ? `⚔️ Bạn đã chịu ${directHits} đòn đánh thẳng. Chuyển sang LƯỢT TẤN CÔNG của bạn!`
                : `⚔️ Phòng thủ xong! Chuyển sang LƯỢT TẤN CÔNG của bạn (quái đang phòng thủ).`);
        }
    };

    function loseFromEmptyDeck() {
        if (playerHand.length || drawPile.length || discardPile.length || playerSlots.some(Boolean)) return false;
        isGameOver = true;
        const kept = resolveLoss();
        BattleHistory.record('match_lose', {
            phase: 'match_end',
            side: 'player',
            meta: { reason: 'empty_deck', kept },
            text: `Thất bại (hết bài). ${kept > 0 ? `Giữ lại ${kept} meme.` : 'Mất cược.'}`
        });
        lock(true);
        sfx.lose();
        pop($('battle-log'), '💀 HẾT BÀI', '#f87171', 48);
        setLog(`💀 Không còn bài. ${kept > 0 ? `Giữ lại ${kept} meme theo bậc rủi ro.` : 'Cược đã mất.'}`);
        return true;
    }

    async function nextTurn(message) {
        const id = run;
        turn++;
        lock(true);
        drawHand();
        BattleHistory.record('turn_start', {
            phase: 'setup',
            side: 'system',
            value: playerHand.length,
            meta: { turnRole },
            text: `Bắt đầu lượt ${turn} — ${turnRole === 'attack' ? 'LƯỢT TẤN CÔNG (bạn công · quái thủ)' : 'LƯỢT PHÒNG THỦ (quái công · bạn thủ)'} (rút ${playerHand.length} lá).`
        });
        updateUI();
        await triggerTurnStartEffects(id);
        if (id !== run) return;
        lock(false);
        if (loseFromEmptyDeck()) return;
        setLog(message);
    }

    // ---------- GẮN THÊM VÀO CÁC HÀM CŨ ----------
    const oldStart = startGame, oldDrop = handleDrop;
    startGame = async function () {
        const id = ++run;
        lock(true);
        oldStart();
        await triggerTurnStartEffects(id);
        if (id === run) lock(false);
    };
    handleDrop = async function (i) {
        const dragging = draggedCardIndex !== null;
        oldDrop(i);
        if (dragging) {
            sfx.drop();
            anim(slot('player', i), [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 220);
        }
        if (!dragging) return;

        const placed = playerSlots[i];
        if (!placed) return;
        const id = run;
        lock(true);
        await runTimedCardEffect(placed, 'on_play', 'player', i, 'setup', id);
        if (id !== run) return;

        for (let allyIndex = 0; allyIndex < 5; allyIndex++) {
            if (allyIndex === i) continue;
            const ally = playerSlots[allyIndex];
            if (!ally) continue;
            await runTimedCardEffect(ally, 'on_ally_play', 'player', allyIndex, 'setup', id);
            if (id !== run) return;
        }
        lock(false);
    };

    // ---------- API & UI CÀI ĐẶT (ÂM THANH + TỐC ĐỘ) ----------
    function renderSettingsUI() {
        const preset = SPEED_PRESETS[settings.speed] || SPEED_PRESETS.fast;
        const summary = $('settings-summary');
        if (summary) summary.textContent = `${settings.muted ? '🔇' : '🔊'} ${preset.icon}`;

        const muteBtn = $('setting-mute-btn');
        if (muteBtn) {
            muteBtn.textContent = settings.muted ? '🔇 Đang tắt' : '🔊 Đang bật';
            muteBtn.classList.toggle('is-muted', settings.muted);
        }

        const volPct = Math.round(settings.volume * 100);
        const volInput = $('setting-volume');
        const volLabel = $('setting-volume-label');
        if (volInput) volInput.value = String(volPct);
        if (volLabel) volLabel.textContent = `${volPct}%`;

        document.querySelectorAll('[data-speed]').forEach(btn => {
            btn.classList.toggle('is-active', btn.dataset.speed === settings.speed);
        });
        const desc = $('setting-speed-desc');
        if (desc) desc.textContent = `Hiện tại: ${preset.label} — ${preset.desc}`;
    }

    window.GameSettings = {
        get: () => ({ ...settings }),
        openModal() {
            const modal = $('settings-modal');
            if (!modal) return;
            renderSettingsUI();
            modal.hidden = false;
        },
        closeModal() {
            const modal = $('settings-modal');
            if (modal) modal.hidden = true;
        },
        toggleMute() {
            settings.muted = !settings.muted;
            saveSettings();
            renderSettingsUI();
        },
        setVolume(percent) {
            settings.volume = Math.max(0, Math.min(1, (Number(percent) || 0) / 100));
            if (settings.volume > 0 && settings.muted) settings.muted = false;
            saveSettings();
            renderSettingsUI();
        },
        setSpeed(speed) {
            if (!SPEED_PRESETS[speed]) return;
            settings.speed = speed;
            saveSettings();
            renderSettingsUI();
        },
        testSound() {
            if (settings.muted) return;
            sfx.cast();
        }
    };

    renderSettingsUI();
})();
document.addEventListener('keydown', e => {
  if (e.code === 'Space') {
    const modalOpen = ['graveyard-modal', 'history-modal', 'settings-modal']
      .some(id => { const el = document.getElementById(id); return el && !el.hidden; });
    if (modalOpen) return;
    e.preventDefault();
    if (!e.repeat) startBattle();
  }
});
const savedBattle = BattleSave.read();
startGame().then(() => BattleSave.restore(savedBattle));
