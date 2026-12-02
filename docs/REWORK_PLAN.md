# Tideline Vietnam Rework

## Mục tiêu

Chuyển Tideline thành game câu cá 3D lấy cảm hứng từ bối cảnh và loài cá Việt Nam, giữ lại nền tảng Three.js, cảnh quan, camera, mặt nước, hiệu ứng và âm thanh hiện có.

## Nguyên tắc triển khai

- Không chỉnh sửa trực tiếp nhánh `main`; mọi thay đổi thực hiện trên nhánh `development`.
- Thay đổi theo từng lát nhỏ, có thể kiểm tra và hoàn tác.
- Giữ tương thích save cũ trong giai đoạn chuyển đổi; không xóa dữ liệu người chơi khi chưa có phương án migration.
- Không thay thế hệ thống 3D đang hoạt động nếu chưa có lý do kỹ thuật rõ ràng.

## Thiết kế gameplay mục tiêu

### Vòng chơi

Bờ/giỏ → quăng cần → chờ cá cắn → cá cắn → giật cần → kéo cá → vớt → giỏ → bán.

### Trang bị

Năm ô trang bị: cần, dây, lưỡi, phao, mồi. Mồi tiêu hao sau khi quăng thành công. Chỉ thay trang bị khi ở bờ.

### Cơ chế chờ cá

Thời gian chờ dựa trên mồi, thời tiết, khung giờ hoạt động của cá, độ sâu phao, mật độ hồ và hệ số ngẫu nhiên. Thời gian được giới hạn trong khoảng 12–240 giây.

### Cơ chế giật cần

Cửa sổ giật phụ thuộc chỉ số nhạy của cần; thao tác trong cửa sổ mới móc cá thành công.

### Cơ chế kéo cá

- Thể lực cá (stamina) bắt đầu ở 100.
- Độ căng dây (tension) nằm trong khoảng 0–120.
- Cá giãy theo chu kỳ; người chơi điều tiết kéo/nhả để giữ tension an toàn.
- Dây có thể đứt khi tension quá cao; cá có thể tuột khi dây quá chùng trong lúc cá giãy.
- Khi stamina về 0, người chơi có thời gian ngắn để vớt cá.

## Nội dung ban đầu

- 8 loài cá: rô đồng, chép vàng, mè trắng, trắm cỏ, lóc đồng, trê vàng, tra dầu, chấm đỏ.
- 3 hồ: Ao Sen, Hồ Lau, Đầm Sương.
- 4 cấp cần, dây, lưỡi và phao.
- 6 loại mồi: giun, cám, khoai, cỏ, bo, cá nhỏ.
- Chu kỳ ngày/đêm: 24 phút trong game cho một ngày.

## Lộ trình

1. Khảo sát và lập kế hoạch chuyển đổi.
2. Xây dựng lớp dữ liệu và quản lý trang bị 5 ô.
3. Thay cơ chế chờ, giật và kéo cá.
4. Chuyển dữ liệu cá, hồ, thời tiết, kinh tế và tiến trình.
5. Làm lại HUD, cửa hàng, giỏ cá và nội dung tiếng Việt.
6. Kiểm thử toàn bộ vòng chơi, save/load và cân bằng.

## Rủi ro cần kiểm soát

- Cơ chế reel cũ dùng catch progress; không thể chỉ đổi tên thành stamina. Cần thay đổi logic kết thúc trận câu.
- Dữ liệu save hiện tại dùng cấu trúc gear cũ; cần migration có mặc định an toàn.
- Tài nguyên cá/địa điểm và UI hiện tại có thể phụ thuộc ID cũ; chỉ xóa sau khi đã thay toàn bộ tham chiếu.
- Mọi thay đổi gameplay cần được kiểm tra trong trình duyệt cùng vòng lặp render hiện có.

## Trạng thái

- [x] Khảo sát cấu trúc repository và các module chính.
- [x] Tạo nhánh phát triển `development`.
- [ ] Hoàn thiện kiểm kê phụ thuộc và kế hoạch migration save.
- [ ] Triển khai hệ thống trang bị mới.
