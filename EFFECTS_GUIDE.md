# Hướng Dẫn Thiết Kế Hiệu Ứng Lá Bài v2.0 (Chuẩn Yu-Gi-Oh! PSCT / LoR)

Tài liệu này định nghĩa cấu trúc hiệu ứng **tách bạch tuyệt đối 5 thành phần** trong `data/card-effects.json` để tránh mọi sự mơ hồ về **thời điểm thực thi**, **điều kiện boolean**, **hành động**, **phạm vi** và **giới hạn kích hoạt**.

---

## 1. Công thức chuẩn (bắt buộc)

```text
[1. THỜI ĐIỂM (when)]  +  [2. ĐIỀU KIỆN (conditions + logicOp)]  →  [3. HÀNH ĐỘNG (action + value)]  +  [4. PHẠM VI (scope)]  +  [5. GIỚI HẠN (limit)]
```

### Ví dụ so sánh trước và sau

- **Cách viết mơ hồ cũ (không hợp lệ):**
  > *"Khi trên sân có lá đồng chất hoặc Khi hết lượt phòng thủ: Tăng 1 Điểm cho đồng minh cùng tộc."*
  > → Không rõ lá đó cộng điểm lúc **đặt lên sân**, lúc **trước khi tấn công**, hay lúc **hết lượt phòng thủ**!

- **Cách viết chặt chẽ v2.0:**
  ```json
  {
    "id": "fx_play_buff_same_suit",
    "when": ["on_play"],
    "logicOp": "AND",
    "conditions": [
      { "type": "same_suit_on_board", "cmp": ">=", "value": 1 }
    ],
    "action": "buff_ally",
    "scope": "ally_same_suit",
    "value": 1,
    "limit": "once_per_turn"
  }
  ```
  → **`[Khi đặt lên sân] Nếu trên sân có ≥ 1 lá đồng chất → Tăng 1 Điểm cho đồng minh cùng tộc (1 lần/lượt).`**

  *(Và kích hoạt **ngay khi kéo lá bài đặt lên sân**, không cần chờ bấm nút Tấn công / Phòng thủ!)*

---

## 2. File dữ liệu

- **Nguồn JSON chuẩn:** `data/card-effects.json`
- **Bản fallback khi mở trực tiếp `file://`:** `js/card-effects-data.js`
  - Khi thêm/sửa hiệu ứng trong `data/card-effects.json`, hãy đồng bộ luôn sang `js/card-effects-data.js` để game chạy đúng cả khi mở bằng `file://` lẫn HTTP server.

---

## 3. Bảng 5 thành phần chuẩn

### 3.1. Thời điểm kích hoạt (`when`: mảng 1–2 sự kiện)

Các sự kiện **thời điểm thực tế trong game**, tự động kích hoạt ngay khi sự kiện xảy ra:

| Mã `when` | Nghĩa | Tự chạy không cần bấm nút? |
|---|---|---|
| `on_play` | Khi đặt lên sân | ✅ Chạy **ngay khi kéo/thả lá bài từ tay lên sân** |
| `on_ally_play` | Khi đặt đồng minh khác lên sân | ✅ Chạy **ngay khi một đồng minh khác được đặt lên sân** |
| `on_turn_start` | Đầu mỗi lượt | ✅ Chạy **tự động khi bắt đầu lượt mới** |
| `on_death` | Khi tử trận | ✅ Chạy **ngay khi lá bài về 0 Điểm trước khi vào mộ** |
| `before_attack` | Trước khi tấn công | Chạy trước va chạm / đòn đánh thẳng |
| `after_attack` | Sau khi tấn công | Chạy ngay sau va chạm (nếu lá tấn công còn sống) |
| `on_defend` | Khi chặn đòn | Chạy khi lá bài đang phòng thủ trước đòn tấn công |
| `after_defend` | Khi hết lượt phòng thủ | Chạy cuối lượt phòng thủ cho lá còn sống |

### 3.2. Toán tử logic (`logicOp`) & So sánh (`cmp`)

- **Toán tử logic nối `conditions`:**
  - `"AND"` — **và** (tất cả điều kiện phải đúng)
  - `"OR"` — **hoặc** (chỉ cần ≥ 1 điều kiện đúng)
  - `"XOR"` — **chỉ 1 trong 2** (chính xác 1 điều kiện đúng)
  - `"NOT"` — **không** (phủ định đúng 1 điều kiện)
  - **`"negate": true`** trên từng điều kiện — phủ định riêng điều kiện đó
- **Toán tử so sánh (`cmp`):** `"=="`, `"!="`, `">"`, `">="`, `"<"`, `"<="`

### 3.3. Danh sách điều kiện kiểm tra (`conditions[].type`)

| Mã `type` | Tham số | Ý nghĩa |
|---|---|---|
| `same_suit_on_board` | `cmp`, `value`, `negate?` | Đếm số lá **khác** cùng `suit` trên sân phe mình so với `value` |
| `ally_count` | `cmp`, `value`, `negate?` | Đếm tổng số quân trên sân phe mình |
| `enemy_count` | `cmp`, `value`, `negate?` | Đếm tổng số quân trên sân phe địch |
| `self_score` | `cmp`, `value`, `negate?` | Kiểm tra Điểm hiện tại của lá thi triển |
| `player_hp` | `cmp`, `value`, `negate?` | Kiểm tra HP hiện tại của người chơi |
| `turn_role` | `value: "attack" \| "defend"`, `negate?` | Kiểm tra đang ở lượt tấn công hay phòng thủ |
| `ally_died_this_turn` | `negate?` | Dùng `BattleHistory.didDieThisTurn(side)` |
| `suit_played_this_turn` | `suit: "self" \| "hearts" \| ...`, `cmp`, `value`, `negate?` | Dùng `BattleHistory.suitCountThisTurn(suit, side)` |

> Nếu `conditions: []` (mảng rỗng) nghĩa là **luôn đúng (vô điều kiện)** — vẫn chạy đúng theo `when`!

### 3.4. Hành động (`action`) & Phạm vi (`scope`)

| `action` | Ý nghĩa |
|---|---|
| `steal_points` | Đánh cắp `{value}` Điểm từ `scope` và cộng vào bản thân |
| `buff_ally` | Tăng `{value}` Điểm cho đồng minh trong `scope` |
| `buff_self` | Tăng `{value}` Điểm cho bản thân |
| `damage` | Gây `{value}` sát thương lên các mục tiêu trong `scope` |
| `aoe_damage` | Gây `{value}` sát thương lên **toàn bộ kẻ địch** |
| `heal_player` | Hồi `{value}` HP cho chủ bài (tối đa 20) |

| `scope` | Mục tiêu |
|---|---|
| `self` | Chính lá đang thi triển |
| `ally_left` | Đồng minh ở ô ngay bên trái (`laneIndex - 1`) |
| `ally_same_suit` | Đồng minh khác cùng tộc trên sân |
| `ally_all` | Toàn bộ đồng minh trên sân |
| `enemy_front` | Kẻ địch ở cùng ô đối diện |
| `enemy_all` | Toàn bộ kẻ địch trên sân |
| `same_suit` | Tất cả lá cùng tộc trên sân phe mình (gồm cả bản thân) |

### 3.5. Giới hạn kích hoạt (`limit`) — Chống lặp kiểu Yu-Gi-Oh! (HOPT)

| Mã `limit` | Nghĩa |
|---|---|
| `"once_per_turn"` | Tối đa **1 lần / lượt** cho lá này (khuyến nghị dùng cho `on_play`, `on_ally_play`, `on_turn_start` để tránh kéo lên-thu về lặp vô hạn) |
| `"once_per_wave"` | Tối đa **1 lần / vòng quái** |
| `"once_per_match"` | Tối đa **1 lần / trận** |
| `"unlimited"` | Không giới hạn |

---

## 4. Ví dụ thực chiến nâng cao

### Ví dụ A — `NOT` + `AND` (kích hoạt ngay khi đặt bài)
```json
{
  "id": "fx_ambush_solo",
  "when": ["on_play"],
  "logicOp": "AND",
  "conditions": [
    { "type": "same_suit_on_board", "cmp": ">=", "value": 1, "negate": true },
    { "type": "enemy_count", "cmp": ">=", "value": 2 }
  ],
  "action": "buff_self",
  "scope": "self",
  "value": 3,
  "limit": "once_per_turn"
}
```
→ **`[Khi đặt lên sân] Nếu (KHÔNG trên sân có ≥ 1 lá đồng chất VÀ số kẻ địch ≥ 2) → Tăng 3 Điểm bản thân (1 lần/lượt).`**

### Ví dụ B — `XOR` (đúng 1 trong 2 điều kiện)
```json
{
  "id": "fx_balanced_strike",
  "when": ["before_attack"],
  "logicOp": "XOR",
  "conditions": [
    { "type": "player_hp", "cmp": "<=", "value": 10 },
    { "type": "ally_died_this_turn" }
  ],
  "action": "steal_points",
  "scope": "enemy_front",
  "value": 2,
  "limit": "once_per_turn"
}
```
→ **`[Trước khi tấn công] Nếu (HP chủ bài ≤ 10 CHỈ 1 TRONG 2 lượt này đã có đồng minh tử trận) → Đánh cắp 2 Điểm từ kẻ địch đối diện (1 lần/lượt).`**

---

## 5. Tài nguyên gameplay có sẵn cho việc mở rộng

- **Trạng thái sân:** `playerSlots`, `enemySlots`, `playerHp`, `turn`, `wave`, `wavesForMatch`, `turnRole` (`'attack' | 'defend'`).
- **Hàm cốt lõi:** `applyCardEffect(card, timing, owner, laneIndex, context)`, `evaluateEffectConditions(def, card, owner, laneIndex)`, `resolveEffectTargets(...)`, `syncEnemyPoints(enemy)`, `resolveCardClash(playerCard, enemyCard)`, `sendToGraveyard(side, card, meta)`.
- **Hiển thị & nhịp độ:** `castEffectFX(el, card, effectResult, id)`, `cleanupDeadUnits(phase, lane, id, killerCard)`, `GameSettings.get()`.
- **Lịch sử trận đấu (`window.BattleHistory`):** `record`, `query`, `latest`, `count`, `sumValue`, `getCardStats`, `didTriggerThisTurn`, `didDieThisTurn`, `killedCount`, `tookDamageThisTurn`, `dealtDamageThisTurn`, `suitCountThisTurn`, `hasPlayedSuitThisTurn`, `getTurnSummary`, `getMatchTotals`, `subscribe`.
