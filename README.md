# Trợ lý chụp người

Trang web tĩnh hướng dẫn chụp ảnh người bằng điện thoại (lưới 3x3, lời nhắc lùi / tiến / sang trái / sang phải, chấm ảnh đã chụp).
Mọi xử lý nằm trên máy người dùng; không gửi ảnh đi đâu.

- Cần chạy qua HTTPS (camera không hoạt động với file mở trực tiếp).
- Thử trên máy tính: `python3 -m http.server` trong thư mục này rồi mở http://localhost:8000
- Nhận diện dáng người: MediaPipe Tasks Vision 1.5.0 và mô hình Pose Landmarker lite (Google, Apache-2.0), nằm trong `vendor/`.

## Nguồn lời chỉ đạo

Một phần lời chỉ đạo ở chế độ Đạo diễn (bắt chéo chân, tựa tường, ngồi bậc thang, ngồi dưới đất, tìm ánh sáng bằng bàn tay,
các tấm gợi ý tiếp theo) được tóm lại bằng lời của mình từ các clip hướng dẫn công khai của hai trang Facebook "Chụp Ảnh Dễ Quá Đi" và "Chụp Lúc Được Lúc Không".
App không chứa hình hay video của kênh.
