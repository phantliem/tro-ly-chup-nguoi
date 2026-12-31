# Học hằng ngày từ các trang Facebook

Việc của phiên chạy theo lịch mỗi ngày (người dùng yêu cầu 27/12/2026). Mỗi lần làm đúng các bước sau, không làm gì khác.

0. `nguon.json` có mảng `cho_hoc` (reel người dùng gửi mà Facebook đòi đăng nhập): mỗi ngày thử `fb.py tai <mã>` MỘT lần cho mỗi reel.
   Tải được thì học như reel mới, xóa khỏi `cho_hoc` và chuyển dòng của nó trong `DA_HOC.md` sang bảng phù hợp. Vẫn đòi đăng nhập thì để nguyên, không tìm cách vượt.
1. Đọc `nguon.json`. Với mỗi trang có `"hoc": true`: `python3 cong-cu/fb.py reels "<reels>"` để lấy mã các reel đang hiện.
   Reel chưa có trong `da_hoc` / `bo_qua` là reel mới. Mỗi ngày học tối đa 4 reel mới (ưu tiên reel mới nhất, chia đều các trang).
2. Mỗi reel mới: `python3 cong-cu/fb.py tai <mã> <thư mục tạm ngoài kho mã>`, đọc mô tả, xem `<mã>_a.jpg` và `<mã>_b*.jpg`
   (phụ đề nằm trên hình). Chỉ có hình và phụ đề, không có tiếng: chỗ nào đọc không rõ thì không đoán.
   - Clip dạy chụp NGƯỜI (tạo dáng, góc máy, bố cục, ánh sáng): tóm lại bằng lời của mình thành một kiểu mới trong mảng `KIEU`
     của `dao_dien.js` (xem các kiểu sẵn có: `ai` = "mau" | "tho", `noi` ngắn để đọc to, `them` = lý do, `kiem` chỉ dùng các
     hàm `K.*` đã có, kết thúc bằng `{ cuoi: true }`, có `sau`), hoặc bổ sung vào kiểu sẵn có nếu trùng tình huống.
     Thêm kiểu mới ở CUỐI mảng. Ghi mã reel vào `da_hoc`.
   - KHÔNG THÊM DÁNG TRÙNG (người dùng chốt 31/12/2026): nhiều trang dạy cùng một dáng, nhất là dáng ngồi. Trước khi thêm, so TỪNG DÁNG
     (chân, hai tay, hướng người, hướng mặt, chỗ ngồi hay tựa) với mọi dáng đã có trong `dao_dien.js` và hình trong `hinh/`. Chỉ thêm dáng
     thật sự mới, ưu tiên bổ sung vào kiểu cùng bối cảnh; chỉ mở kiểu mới khi có từ 3 dáng mới trở lên hoặc bối cảnh chưa có.
     Dáng trùng thì không thêm, ghi trong `DA_HOC.md`: "đã có ở kiểu ..., dáng ...". Báo cáo nêu rõ dáng nào trùng.
   - Người dùng chủ yếu chụp cho NỮ (chốt 27/12/2026): soạn dáng cho nữ. Clip do thợ chụp nam làm mẫu dáng cho khách vẫn là
     dáng nữ, trừ khi clip nói rõ là dáng nam.
   - CHỈ học cách chụp bằng ĐIỆN THOẠI (người dùng chốt 27/12/2026). Clip dạy bằng máy ảnh rời (ống kính, khẩu độ, tốc độ màn trập,
     đèn flash rời, phông studio, chỉnh màu trên máy tính) thì ghi vào `bo_qua`. Clip của thợ chụp dùng máy ảnh nhưng chỉ làm mẫu
     DÁNG thì vẫn học phần dáng; lời nhắc cho thợ chụp phải viết theo điện thoại (nút zoom 1x/2x/3x, lưới 3x3, giơ cao/hạ thấp máy).
   - Lấy ẢNH THÀNH PHẨM CUỐI CÙNG của mỗi dáng làm mẫu (người dùng chốt 28/12/2026): mô tả dáng theo khung hình ảnh hoàn chỉnh
     ở cuối đoạn (không còn chữ hướng dẫn, mũi tên), không theo khung hình chưa thành phẩm (đoạn "thay vì…", đoạn đang chỉnh dáng).
     Ghi rõ máy đứng phía nào, người mẫu quay về đâu, tay chân đặt ở đâu.
   - Clip không phải chụp người (đồ ăn, quay video, quảng cáo...): ghi mã vào `bo_qua`, không sửa app.
   - Không chép hình, video, nguyên văn dài của kênh vào kho mã. Không đẩy file tải về lên GitHub.
3. Kiểm tra: `node -e "require('./dao_dien.js')"`, rồi `(python3 -m http.server 8766 &)` và `node cong-cu/thu.js` phải in `DAT`.
   Không đạt thì sửa; vẫn không đạt thì bỏ thay đổi của ngày đó (`git checkout -- .`), không đẩy.
4. `DA_HOC.md` được app hiện ở thẻ "Đã học": giữ đúng dạng tiêu đề `## ` và bảng HAI cột, không thêm cột, không dùng định dạng khác.
   Thêm một dòng cho mỗi reel vào bảng của trang đó trong `DA_HOC.md` (clip gì, đưa vào kiểu nào hoặc vì sao chưa đưa).
   Đạt thì commit (`dao_dien.js`, `nguon.json`, `DA_HOC.md`) và đẩy lên `main` của `phantliem/tro-ly-chup-nguoi` (trang GitHub Pages tự cập nhật).
5. Báo cáo ngắn bằng tiếng Việt: học reel nào, thêm/sửa kiểu gì, bỏ qua reel nào, lỗi gì. Không có reel mới thì nói không có.

Giới hạn: Facebook đòi đăng nhập hoặc mạng chặn máy chủ video thì dừng, ghi rõ trong báo cáo (tên máy chủ bị chặn), không tìm
cách vượt. Chỉ sửa `dao_dien.js`, `nguon.json` và `DA_HOC.md`; không sửa giao diện, quy tắc khung hình, không đổi cài đặt kho mã.
