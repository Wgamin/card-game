// Nạp thư viện hiệu ứng v2.0 (chuẩn Thời điểm + Điều kiện logic + Hành động + Phạm vi + Giới hạn)
// từ ./data/card-effects.json khi chạy HTTP/HTTPS, fallback nhúng sẵn khi mở file://.
window.CARD_EFFECTS_REGISTRY = {
  "version": "2.0",
  "operators": {
    "timings": {
      "on_play": "Khi đặt lên sân",
      "on_ally_play": "Khi đặt đồng minh khác lên sân",
      "on_turn_start": "Đầu mỗi lượt",
      "before_attack": "Trước khi tấn công",
      "after_attack": "Sau khi tấn công",
      "on_defend": "Khi chặn đòn",
      "after_defend": "Khi hết lượt phòng thủ",
      "on_death": "Khi tử trận"
    },
    "logicOps": {
      "AND": "và",
      "OR": "hoặc",
      "XOR": "chỉ 1 trong 2",
      "NOT": "không"
    },
    "comparators": {
      "==": "bằng",
      "!=": "khác",
      ">": "lớn hơn",
      ">=": "≥",
      "<": "nhỏ hơn",
      "<=": "≤"
    },
    "conditions": {
      "same_suit_on_board": "trên sân có {cmp} {value} lá đồng chất",
      "ally_count": "số đồng minh {cmp} {value}",
      "enemy_count": "số kẻ địch {cmp} {value}",
      "self_score": "điểm bản thân {cmp} {value}",
      "player_hp": "HP chủ bài {cmp} {value}",
      "turn_role": "đang ở lượt {value}",
      "ally_died_this_turn": "lượt này đã có đồng minh tử trận",
      "suit_played_this_turn": "lượt này đã ra {cmp} {value} lá tộc {suit}"
    },
    "actions": {
      "steal_points": "Đánh cắp {value} Điểm",
      "buff_ally": "Tăng {value} Điểm",
      "buff_self": "Tăng {value} Điểm bản thân",
      "damage": "Gây {value} sát thương",
      "aoe_damage": "Gây {value} sát thương lên toàn bộ kẻ địch",
      "heal_player": "Hồi {value} HP chủ bài"
    },
    "scopes": {
      "self": "bản thân",
      "ally_left": "đồng minh bên trái",
      "ally_same_suit": "đồng minh cùng tộc",
      "ally_all": "toàn bộ đồng minh",
      "enemy_front": "kẻ địch đối diện",
      "enemy_all": "toàn bộ kẻ địch",
      "same_suit": "các lá cùng tộc"
    },
    "limits": {
      "once_per_turn": "1 lần/lượt",
      "once_per_wave": "1 lần/vòng",
      "once_per_match": "1 lần/trận",
      "unlimited": "không giới hạn"
    }
  },
  "effects": [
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
    },
    {
      "id": "fx_play_or_def_buff_left",
      "when": ["on_play", "after_defend"],
      "logicOp": "AND",
      "conditions": [],
      "action": "buff_ally",
      "scope": "ally_left",
      "value": 1,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_ally_play_buff_self",
      "when": ["on_ally_play"],
      "logicOp": "AND",
      "conditions": [
        { "type": "same_suit_on_board", "cmp": ">=", "value": 1 }
      ],
      "action": "buff_self",
      "scope": "self",
      "value": 1,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_turn_start_heal_low_hp",
      "when": ["on_turn_start"],
      "logicOp": "AND",
      "conditions": [
        { "type": "player_hp", "cmp": "<=", "value": 12 }
      ],
      "action": "heal_player",
      "scope": "self",
      "value": 1,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_before_atk_steal_front",
      "when": ["before_attack"],
      "logicOp": "AND",
      "conditions": [],
      "action": "steal_points",
      "scope": "enemy_front",
      "value": 1,
      "limit": "unlimited"
    },
    {
      "id": "fx_before_atk_buff_revenge_or_suit",
      "when": ["before_attack"],
      "logicOp": "OR",
      "conditions": [
        { "type": "ally_died_this_turn" },
        { "type": "same_suit_on_board", "cmp": ">=", "value": 1 }
      ],
      "action": "buff_self",
      "scope": "self",
      "value": 2,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_after_atk_aoe_2",
      "when": ["after_attack"],
      "logicOp": "AND",
      "conditions": [],
      "action": "aoe_damage",
      "scope": "enemy_all",
      "value": 2,
      "limit": "unlimited"
    },
    {
      "id": "fx_after_atk_or_def_steal_2",
      "when": ["after_attack", "after_defend"],
      "logicOp": "AND",
      "conditions": [
        { "type": "self_score", "cmp": ">=", "value": 3 }
      ],
      "action": "steal_points",
      "scope": "enemy_front",
      "value": 2,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_defend_buff_self_no_ally",
      "when": ["on_defend"],
      "logicOp": "AND",
      "conditions": [
        { "type": "ally_count", "cmp": "==", "value": 1 }
      ],
      "action": "buff_self",
      "scope": "self",
      "value": 2,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_after_def_buff_same_suit",
      "when": ["after_defend"],
      "logicOp": "AND",
      "conditions": [
        { "type": "same_suit_on_board", "cmp": ">=", "value": 1 },
        { "type": "turn_role", "value": "defend", "negate": false }
      ],
      "action": "buff_ally",
      "scope": "ally_same_suit",
      "value": 1,
      "limit": "once_per_turn"
    },
    {
      "id": "fx_death_aoe_1",
      "when": ["on_death"],
      "logicOp": "AND",
      "conditions": [],
      "action": "aoe_damage",
      "scope": "enemy_all",
      "value": 1,
      "limit": "unlimited"
    },
    {
      "id": "fx_death_heal_2",
      "when": ["on_death"],
      "logicOp": "AND",
      "conditions": [
        { "type": "player_hp", "cmp": "<", "value": 20 }
      ],
      "action": "heal_player",
      "scope": "self",
      "value": 2,
      "limit": "unlimited"
    }
  ]
};

if (typeof fetch === 'function' && /^https?:$/i.test(window.location?.protocol || '')) {
  fetch('./data/card-effects.json', { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(json => {
      if (json && json.operators && Array.isArray(json.effects)) {
        window.CARD_EFFECTS_REGISTRY = json;
        window.dispatchEvent(new CustomEvent('card-effects-loaded', { detail: json }));
      }
    })
    .catch(() => { /* giữ nguyên dữ liệu fallback */ });
}
