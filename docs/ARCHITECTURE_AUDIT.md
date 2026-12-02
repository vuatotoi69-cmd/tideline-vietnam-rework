# Kiểm kê kiến trúc và kế hoạch chuyển đổi

Nhánh: `development`

## 1. Những phụ thuộc đã xác nhận

### State và save

- `src/state/gameState.js` tạo state mặc định phiên bản 1.
- `S.gear.owned` hiện lưu mảng chỉ số số học theo nhóm `rods`, `reels`, `lines`, `baits`.
- `S.gear.equipped` hiện lưu chỉ số số học theo cùng bốn nhóm.
- `src/state/saveLoad.js` lưu toàn bộ `S` vào localStorage theo `CONFIG.saveKey`.
- Khi load, save cũ được deep-merge với state mặc định; chưa có migration riêng cho cấu trúc trang bị mới.

### Dữ liệu trang bị và kinh tế

- `src/data/gearData.js` có bốn nhóm: cần, máy câu, dây, mồi; mỗi nhóm có bốn cấp.
- `src/economy/economy.js` đọc trang bị theo index, tính các chỉ số cast/control/reelSpeed/lineStrength/biteSpeed.
- Mua trang bị hiện tự động trang bị món vừa mua.
- Các UI shop và HUD gọi vào economy; cần cập nhật đồng bộ khi thay schema.

### Luồng gameplay

- `src/main.js` khởi tạo CastingSystem, Bobber, BiteSystem và ReelFight.
- Khi phao chạm nước, main bắt đầu BiteSystem.
- Khi móc cá thành công, state chuyển sang REELING và ReelFight được khởi tạo bằng chỉ số trang bị từ economy.
- Sự kiện fight:update đang đưa tension và surge vào HUD/hiệu ứng cần câu.
- ReelFight hiện có catch progress và hoạt ảnh landing; không thể chỉ đổi tên progress thành stamina.

## 2. Hướng migration an toàn

1. Giữ nguyên schema save v1 và dữ liệu gear cũ trong lúc chuẩn bị migration.
2. Tạo schema equipment mới riêng: `rod`, `line`, `hook`, `float`, `bait`; lưu ID dạng chuỗi thay vì index mảng.
3. Viết hàm migration thuần: nhận save cũ, tạo equipment mới với bộ khởi đầu hợp lệ, giữ nguyên profile/world/journal/inventory/stats/settings.
4. Chỉ chuyển economy sang schema mới sau khi có test cho save mới, save cũ và save thiếu trường.
5. Thay từng consumer của economy/UI trước khi bỏ các trường gear cũ.
6. Thay ReelFight theo cơ chế stamina/tension ở một bước riêng, có test các trường hợp dây đứt, cá tuột và vớt thành công.

## 3. Thứ tự file dự kiến

- Dữ liệu mới: `src/data/equipmentData.js`.
- Quản lý trang bị và migration: `src/equipment/equipmentManager.js`, `src/state/saveLoad.js`.
- Kinh tế: `src/economy/economy.js`.
- Giao diện: `src/ui/shop.js`, `src/ui/hud.js`, các màn hình liên quan.
- Gameplay: `src/gameplay/biteSystem.js`, `src/gameplay/reelMinigame.js`, `src/main.js`.

## 4. Rủi ro / điều kiện trước khi sửa

- Không xóa hoặc ghi đè dữ liệu save của người chơi.
- Không đổi ID cá/địa điểm khi chưa rà toàn bộ nơi tham chiếu.
- Không thay đồng thời schema gear, economy và ReelFight trong một commit lớn.
- Sau mỗi lát thay đổi phải kiểm tra import/export, đường đi state machine và luồng chơi từ quăng cần đến bán cá.

## Trạng thái

- [x] Nhánh `development` đã được tạo từ `main`.
- [x] Kế hoạch tổng thể được ghi trong `docs/REWORK_PLAN.md`.
- [x] Đã kiểm kê state, save/load, gear data, economy và bootstrap gameplay.
- [ ] Viết và kiểm thử migration save.
- [ ] Tạo dữ liệu trang bị 5 ô và bộ quản lý mới.
