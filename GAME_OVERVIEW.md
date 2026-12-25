# Gacha Deck Builder - Tổng quan trò chơi

## 1. Giới thiệu

Đây là một game thẻ bài trên trình duyệt, kết hợp:

- Gacha để tạo card ngẫu nhiên.
- CRUD để thêm, sửa, xóa card và bộ bài.
- Deck builder với bộ bài sẵn dùng để đấu.
- Gameplay theo phong cách deck builder truyền thống.
- Hiệu ứng card theo cấu trúc điều kiện kích hoạt và giá trị trả về.

Game chạy hoàn toàn phía client, không cần server hoặc cơ sở dữ liệu. Dữ liệu được lưu trong `localStorage` của trình duyệt.

## 2. Các trang chính

### Cấu trúc module

- `css/`: CSS riêng cho từng trang.
- `css/game.css`: CSS nền chung của game, được Gacha dùng cùng với `gacha.css`.
- `js/`: JavaScript riêng cho từng trang.
- `js/meme-storage.js`: module lưu trữ meme dùng chung.
- `js/gacha-data.js`: dữ liệu và khởi tạo gacha.
- `js/gacha-utils.js`: tiện ích escape HTML và mô tả hiệu ứng.
- `js/gacha-deck.js`: CRUD bộ bài.
- `js/gacha-card.js`: CRUD card và xử lý ảnh.
- `js/gacha-gacha.js`: quay gacha và render bộ bài gacha.
- `js/gacha-render.js`: render và khởi động trang quản lý.
- `css/card-ui.css`: giao diện card hand dùng chung.
- `js/card-ui.js`: render card và bảng chi tiết card dùng chung.
- Các trang HTML giữ cấu trúc giao diện và liên kết CSS/JS tách riêng.

### `index.html` - Trang chủ

- Cho phép chọn bộ bài chiến đấu từ danh sách.
- Hiển thị số lá còn trong bộ bài sẵn.
- Có nút riêng để **chơi trận mới**.
- Có nút riêng để **chơi trận đang bỏ dở** khi có `pending_bet`.
- Khi có ván dở, người chơi vẫn có thể bắt đầu trận mới.
- Bộ bài được chọn trên trang chủ được lưu vào `preset_deck_id` trước khi tạo ván.
- Bắt đầu trận mới sẽ hỏi xác nhận và bỏ ván dở hiện tại.
- Cược của ván dở không được hoàn lại khi người chơi chủ động bỏ ván.
- Hỗ trợ xuất dữ liệu ra file JSON.
- Hỗ trợ nhập dữ liệu JSON để khôi phục.

### `gacha.html` - Quay gacha

- Quay card ngẫu nhiên bằng meme.
- Chọn bộ bài nhận card.
- Hiển thị số dư meme và chi phí.

### `deck-manager.html` - Quản lý bộ bài và card

- Tạo, sửa, xóa card.
- Tạo, sửa, xóa bộ bài.
- Chọn bộ bài cho card.
- Tải ảnh card.
- Thiết lập hiệu ứng cho card.

### `game.html` - Gameplay

- Chơi trận đấu bằng bộ bài sẵn được trang chủ xác định.
- Kéo hoặc chạm card từ tay vào sân.
- Kết thúc lượt để card đối đầu.
- Theo dõi máu, lượt, vòng quái, bộ rút, mộ bài và thứ tự quái.

### `risk.html` - Chọn rủi ro sau khi thắng

- Chỉ mở sau khi hoàn thành đủ số vòng quái của một ván.
- Cho phép rút lui hoặc chọn một trong 3 ô nâng vốn.
- Đọc dữ liệu pot và chuỗi rủi ro từ `localStorage`.
- Khi chọn ô, tạo ván kế tiếp và chuyển về `game.html`.

## 3. Cấu trúc trận đấu

- Người chơi bắt đầu với **20 HP**.
- Có tối đa **5 ô** trên sân người chơi.
- Có tối đa **5 ô** trên sân quái.
- Người chơi rút tối đa **5 lá** mỗi lượt.
- Ván đầu có **1 vòng quái**.
- Ván nâng vốn sau đó có tối đa **5 vòng quái**.
- Mỗi vòng có từ **2 đến 5** quái ngẫu nhiên.
- Vòng cuối có quái mạnh hơn 3 Điểm.
- Vượt qua đủ số vòng của ván để thắng ván.
- Cấu trúc hiển thị: **Lượt → Vòng quái → Ván**.
- Ván đầu tiên chỉ gồm 1 vòng quái.
- Ván nâng vốn sau đó có 5 vòng quái.
- Sau khi thắng ván đầu, người chơi được chuyển sang `risk.html` để rút lui hoặc nâng vốn.

## 4. Luật card

### Điểm là ATK và máu

Mỗi card chỉ có một giá trị **Điểm**.

Giá trị này đồng thời là:

- Sức tấn công của card.
- Máu của card.

Ví dụ:

- Card có Điểm 7 có ATK 7 và máu 7.
- Khi card bị trừ 3 Điểm, card còn 4 Điểm.
- Điểm còn lại vừa là ATK mới vừa là máu mới.

### Đối đầu

Khi card người chơi và quái cùng một ô:

- Card người chơi mất Điểm bằng Điểm của quái.
- Quái mất Điểm bằng Điểm của card người chơi.
- Cả hai card đều bị trừ Điểm cùng lúc.

Công thức:

- Card người chơi còn: `A - B`
- Quái còn: `B - A`

Trong đó:

- `A` là Điểm card người chơi.
- `B` là Điểm quái.

Kết quả:

- `A > B`: quái bị đánh bại, card người chơi còn `A - B`.
- `B > A`: card người chơi bị đánh bại, quái còn `B - A`.
- `A = B`: cả hai card cùng bị đánh bại.

## 5. Luật sân đấu

- Card người chơi được kéo hoặc chạm để đặt vào ô sân.
- Bấm card trên sân để thu nó về tay.
- Bấm **Kết thúc lượt** để bắt đầu đối đầu.
- Card ở cùng ô đối đầu theo thứ tự từ ô 1 đến ô 5.
- Khi quái tấn công card đồng minh cùng ô, tính `Điểm quái - Điểm card đồng minh`.
- Nếu kết quả bằng 0 hoặc âm, card đồng minh về 0 Điểm và xuống mộ.
- Card đồng minh vẫn phản kích quái theo Điểm tấn công của chính nó.
- Card còn Điểm được giữ lại trên sân.
- Card hết Điểm được đưa vào mộ của phe đó.
- Card trong mộ không được rút lại hoặc tạo lại trong các vòng sau.

## 6. Cơ chế deck builder

### Bộ rút

- Mỗi bộ bài chỉ được chứa tối đa **52 lá**.
- Bộ bài Tây dùng đúng 4 tộc: Cơ, Rô, Chuồn, Bích; mỗi tộc có 13 quân.
- Điểm quân bài: Át = 1, 2–10 theo số, J/Q/K = 11.
- Không được có hai lá trùng cùng tộc và cùng quân trong một bộ bài.
- Mặt card tiêu chuẩn chỉ hiển thị điểm và logo tộc; tên quân trùng lặp được bỏ.
- Khi bắt đầu trận, card trong bộ bài sẵn được xáo và đưa vào bộ rút.
- Mỗi lượt rút tối đa 5 lá.
- Số lá còn trong bộ rút được hiển thị trên giao diện.

### Bài bỏ

- Khi kết thúc lượt, các lá còn trong tay được đưa vào bài bỏ.
- Khi bộ rút hết, bài bỏ được xáo lại để tạo bộ rút mới.
- Card đã vào mộ vì hết Điểm không được đưa lại vào bộ rút.

### Điều kiện thua vì hết bài

Nếu đến đầu lượt mới mà người chơi không còn:

- Lá trên tay.
- Lá trong bộ rút.
- Lá trong bài bỏ.
- Lá trên sân.

Thì người chơi thua trận.

Nếu vẫn còn lá trên sân, người chơi chưa thua dù tay bài và bộ rút đang trống.

## 7. Mộ bài

Game có hai mộ riêng:

- **Mộ bạn**: card người chơi đã hết Điểm.
- **Mộ quái**: quái đã hết Điểm.

Mộ bài chỉ hiển thị số lá trên giao diện chính. Bấm vào mộ để mở bảng chi tiết với tên và Điểm ban đầu của từng lá đã chết.

Card trong mộ:

- Không được rút lại.
- Không được tạo lại ở vòng sau.
- Không được đưa về bộ rút.

## 8. Hiệu ứng card

Mỗi card có thể có một hiệu ứng theo cấu trúc 5 thành phần:

```text
[Thời điểm] + [Điều kiện boolean] → [Hành động + Giá trị] + [Phạm vi] + [Giới hạn]
```

### Thời điểm

- `on_play`: ngay khi đặt lá lên sân.
- `on_ally_play`: khi đồng minh khác được đặt lên sân.
- `on_turn_start`: đầu lượt.
- `before_attack`: trước khi tấn công.
- `after_attack`: sau khi tấn công.
- `on_defend`: khi chặn đòn.
- `after_defend`: khi hết lượt phòng thủ.
- `on_death`: khi lá về 0 Điểm trước khi vào mộ.

### Toán tử logic

- `AND`: tất cả điều kiện đúng.
- `OR`: ít nhất một điều kiện đúng.
- `XOR`: đúng một điều kiện.
- `NOT`: phủ định đúng một điều kiện.
- `negate`: phủ định riêng một điều kiện.
- So sánh: `==`, `!=`, `>`, `>=`, `<`, `<=`.

### Hành động

- `buff_self`: tăng Điểm bản thân.
- `buff_ally`: tăng Điểm đồng minh theo phạm vi.
- `steal_points`: đánh cắp Điểm từ mục tiêu.
- `damage`: gây sát thương theo phạm vi.
- `aoe_damage`: gây sát thương toàn bộ kẻ địch.
- `heal_player`: hồi HP chủ bài.

### Ví dụ chặt chẽ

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

Card này sẽ:

1. Chỉ kích hoạt ngay khi đặt lên sân.
2. Kiểm tra trên sân có ít nhất một lá đồng chất.
3. Tăng 1 Điểm cho đồng minh cùng tộc.
4. Chỉ kích hoạt tối đa một lần mỗi lượt.

Hiệu ứng được áp dụng cho cả card người chơi và quái.

## 9. Gacha

- Gacha tạo card ngẫu nhiên với tên, Điểm và ảnh.
- Card gacha có 50% cơ hội có hiệu ứng.
- Hiệu ứng gacha được chọn ngẫu nhiên từ:
  - 2 điều kiện kích hoạt.
  - 2 giá trị trả về.
- Giá trị hiệu ứng gacha từ 1 đến 3.

## 10. Ảnh card

- Khuyến nghị ảnh kích thước `500 × 700 px`.
- Tỷ lệ khuyến nghị là `5:7`.
- Hệ thống tự cắt giữa và đổi kích thước ảnh về `500 × 700 px`.
- Trình duyệt hỗ trợ nhiều định dạng ảnh.
- GIF chỉ lấy khung đầu tiên.

## 11. Dữ liệu và lưu trữ

Game sử dụng các khóa `localStorage` chính:

- `gacha_cards`: danh sách card.
- `gacha_decks`: danh sách bộ bài.
- `selected_deck_id`: bộ bài đang được chọn trong trang quản lý.
- `preset_deck_id`: bộ bài sẵn dùng để đấu.

Card được lưu theo cấu trúc:

```json
{
  "id": 123456,
  "name": "Tên card",
  "deckId": 123456,
  "score": 7,
  "image": "data:image/webp;base64,...",
  "effect": {
    "when": ["before_attack"],
    "logicOp": "AND",
    "conditions": [],
    "action": "buff_self",
    "scope": "self",
    "value": 2,
    "limit": "once_per_turn"
  }
}
```

`effect` có thể là `null` nếu card không có hiệu ứng.

## 12. Giao diện và trải nghiệm

- Giao diện tương thích desktop và mobile.
- Có thể kéo thả card trên desktop.
- Có thể chạm card rồi chạm ô trên mobile.
- Có hiệu ứng bay card, rung, nổ, âm thanh và thông báo nổi.
- Có nút chơi lại và quay về trang chủ.
- Có hỗ trợ phím cách để kết thúc lượt.
- Có chế độ giảm chuyển động theo cấu hình trình duyệt.

## 13. Hạn chế hiện tại

- Dữ liệu chỉ lưu trong trình duyệt hiện tại.
- Xóa dữ liệu trình duyệt có thể làm mất tiến trình và card.
- Hiệu ứng hiện chỉ hỗ trợ:
  - Tăng Điểm.
  - Hồi HP.
- Chưa có hệ thống tài khoản hoặc lưu dữ liệu online.
- Chưa có nhiều người chơi hoặc đấu trực tuyến.

## 14. Hướng phát triển

- Thêm nhiều loại điều kiện kích hoạt.
- Thêm nhiều loại giá trị trả về.
- Thêm hiệu ứng theo số lá trong tay hoặc trên sân.
- Thêm card có nhiều hiệu ứng.
- Thêm hệ thống rarity và cấp độ card.
- Lưu dữ liệu trên server hoặc cloud.
- Thêm chế độ chơi khác ngoài 5 vòng quái.

## 15. Tài nguyên meme và thang rủi ro

### Meme

- `meme_balance` là số dư meme của người chơi.
- Số dư mặc định là 0.
- Quay gacha tốn cố định 50 meme.
- Không đủ meme thì không trừ số dư và không tạo card.

### Cược trước trận

- Người chơi có thể cược từ 0 đến toàn bộ số dư.
- Cược được trừ ngay khi bắt đầu trận.
- Nếu thua, số meme đã cược bị mất.
- Meme không cược trong ví vẫn được giữ lại.
- Nếu có `pending_bet` dở, trang chủ cho phép tiếp tục ván đó thay vì tự hoàn tiền.

### Pot và rút lui

- Ván đầu thắng: `potMeme = stake + baseReward`.
- Nếu cược bằng 0, thưởng cơ bản là 30 meme.
- Sau khi thắng 5 vòng, người chơi có thể:
  - Rút lui để nhận toàn bộ pot.
  - Đánh tiếp để nhân pot và tăng độ khó.
- Màn rút lui/đánh tiếp nằm riêng trong `risk.html`, không nhúng trong `game.html`.

### 3 ô nâng vốn

- Ô 1: nhân 1.5, vòng cuối +1 Điểm, hiệu ứng quái 35%.
- Ô 2: nhân 2, vòng cuối +2 Điểm, hiệu ứng quái 55%.
- Ô 3: nhân 3, vòng cuối +3 Điểm, hiệu ứng quái 75%.
- Chuỗi nâng vốn giới hạn tối đa 4 bậc.
- Nếu thua trong chuỗi, pot được xử lý theo `lossKeepRatio`; mặc định là 0 nên mất sạch pot.

### Trạng thái lưu trữ

- `pending_bet`: cược đang khóa cho ván hiện tại.
- `run_stake_state`: trạng thái chuỗi nâng vốn.
- `meme_balance`: số dư meme.

Export/Import JSON có thể bao gồm cả ba khóa trên.
