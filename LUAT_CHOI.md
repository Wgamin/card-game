# Luật chơi - Đấu Quái Kéo Thả

## Mục tiêu

- Người chơi bắt đầu với **20 máu**.
- Nhiệm vụ là đánh bại các quái vật trong từng đợt.
- Khi tất cả quái vật trong đợt bị đánh bại, người chơi chuyển sang đợt tiếp theo.
- Trận đấu kết thúc khi máu người chơi về **0**.

## Chuẩn bị

- Mỗi thẻ bài có một số **Điểm**.
- Người chơi rút **5 thẻ** trong tay ở mỗi lượt.
- Mỗi người chơi có tối đa **5 ô** để đặt bài.
- Quái vật xuất hiện ngẫu nhiên trong 5 ô sân đối thủ.

## Cách chơi

1. Kéo thẻ bài từ tay vào một ô trống trên sân của người chơi.
2. Có thể bấm vào thẻ đang ở sân để thu thẻ đó về tay.
3. Khi đã xếp bài, bấm **Đánh!** để bắt đầu chiến đấu.
4. Các thẻ ở cùng ô sẽ đấu với nhau theo thứ tự từ ô 1 đến ô 5.
5. Sau khi tấn công, nếu còn quái vật, quái sẽ phản công người chơi.
6. Sau mỗi lượt, thẻ người chơi còn Điểm được giữ lại trên sân và người chơi rút tay bài mới.
7. Thẻ bị mất hết Điểm sẽ vào mộ và không được rút lại hoặc tạo lại ở đợt sau.

## Cơ chế vòng và bộ bài

- Mỗi vòng bắt đầu bằng cách rút tối đa **5 lá** vào tay.
- Khi kết thúc vòng, các lá còn trong tay được bỏ vào mộ rút và bộ bài được rút lại ở vòng sau.
- Khi bộ rút hết, các lá trong mộ rút được xáo lại để tạo bộ rút mới.
- Lá đã vào mộ vì hết Điểm không được đưa lại vào bộ rút.
- Nếu đến đầu vòng mới mà người chơi không còn lá nào trên tay, trong bộ rút, mộ rút hoặc trên sân thì người chơi thua trận.
- Nếu vẫn còn lá trên sân, người chơi chưa thua dù tay bài và bộ rút hiện đang trống.

## Điểm là ATK và máu

**Điểm của một thẻ vừa là sức tấn công (ATK), vừa là máu của thẻ đó.**

- Khi thẻ bài được đưa vào trận, **Điểm** hiện tại là cả ATK và máu.
- Thẻ bài không có hai chỉ số riêng biệt: chỉ có một giá trị Điểm duy nhất.
- Khi thẻ bị mất Điểm, giá trị đó đồng thời giảm cả khả năng tấn công và máu.
- Thẻ người chơi còn Điểm sau khi đối đầu được giữ lại cho lượt tiếp theo.
- Thẻ nào còn **0 Điểm** được đưa vào mộ của phe đó.
- Card đã vào mộ không được tái sử dụng trong các đợt sau.
- Mộ rút là nơi chứa các lá đã rút nhưng chưa được dùng; nó được xáo lại khi bộ rút hết.

Ví dụ:

- Một thẻ có Điểm **7** thì có ATK **7** và máu **7**.
- Nếu thẻ đó bị trừ **3 Điểm**, thẻ còn **4 Điểm**.
- Thẻ còn lại có ATK **4** và máu **4**.

## Quy tắc đối đầu thẻ

Khi thẻ của người chơi đấu với thẻ đối thủ:

1. Hai thẻ **đọ Điểm** với nhau.
2. Điểm của thẻ này trừ Điểm của thẻ kia.
3. Cả hai thẻ đều bị tổn thất Điểm bằng mức trừ chạm nhau.
4. Thẻ nào còn Điểm **0** hoặc thấp hơn thì bị đánh bại.

### Cách tính

Giả sử:

- Thẻ người chơi có Điểm **A**.
- Thẻ đối thủ có Điểm **B**.

Khi hai thẻ đối đầu:

- Thẻ người chơi mất **B Điểm**.
- Thẻ đối thủ mất **A Điểm**.
- Điểm còn lại của thẻ người chơi: `A - B`.
- Điểm còn lại của thẻ đối thủ: `B - A`.

Kết quả:

- Nếu `A > B`: thẻ đối thủ bị đánh bại; thẻ người chơi còn `A - B` Điểm.
- Nếu `B > A`: thẻ người chơi bị đánh bại; thẻ đối thủ còn `B - A` Điểm.
- Nếu `A = B`: cả hai thẻ cùng bị đánh bại vì cả hai đều còn **0 Điểm**.

### Ví dụ

- Thẻ người chơi **8** đấu thẻ đối thủ **5**:
  - Thẻ người chơi mất 5 Điểm, còn **3**.
  - Thẻ đối thủ mất 8 Điểm, còn **0** và bị đánh bại.
- Thẻ người chơi **4** đấu thẻ đối thủ **9**:
  - Thẻ người chơi mất 9 Điểm, còn **0** và bị đánh bại.
  - Thẻ đối thủ mất 4 Điểm, còn **5**.
- Thẻ người chơi **6** đấu thẻ đối thủ **6**:
  - Cả hai thẻ cùng mất 6 Điểm và đều bị đánh bại.

## Quy tắc phản công

- Nếu một thẻ đối thủ không có thẻ người chơi ở cùng ô, quái đó có thể phản công trực tiếp vào máu người chơi.
- Sát thương phản công được tính theo luật hiện tại của trò chơi.
- Khi máu người chơi về **0**, trận đấu kết thúc.

## Mộ bài

- Mộ bạn chứa các thẻ người chơi đã hết Điểm.
- Mộ quái chứa các quái vật đã hết Điểm.
- Hai mộ được hiển thị riêng trên giao diện.
- Card trong mộ không được rút lại hoặc xuất hiện mới ở đợt sau.

## Ghi chú về luật bổ sung

Luật “Điểm vừa là ATK vừa là máu” là luật bổ sung cho trò chơi. Khi triển khai trên giao diện:

- Chỉ cần hiển thị một giá trị **Điểm** cho mỗi thẻ.
- Không dùng riêng chỉ số ATK và máu cho cùng một thẻ.
- Khi hai thẻ đối đầu, cả hai đều phải trừ Điểm đồng thời.
- Không áp dụng cơ chế chỉ thẻ có Điểm cao hơn được giảm Điểm.
