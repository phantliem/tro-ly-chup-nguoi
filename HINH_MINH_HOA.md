# Hình minh họa dáng (chế độ Đạo diễn)

Hình cạnh lời nhắc là hình AI do người dùng tự tạo (ChatGPT / Gemini) từ lời mô tả soạn sẵn. Không dùng hình người thật,
không dùng hình hay khung hình của các kênh đã học.

## Cách làm một kiểu

1. Mở lại clip gốc của kiểu, lấy ẢNH THÀNH PHẨM CUỐI CÙNG của từng dáng (không lấy khung đang chỉnh dáng); sửa lời nhắc
   trong `dao_dien.js` nếu lệch ảnh thành phẩm.
2. Viết lời mô tả tiếng Anh, MỖI DÁNG MỘT KHỐI tự đủ (không tách phần chung): nhân vật, trang phục theo bảng dưới, bối cảnh,
   cỡ khung (toàn thân / nửa người / cận) đúng như ảnh thành phẩm, vị trí máy, tư thế; ghi rõ điều KHÔNG được (NOT sitting…).
3. Người dùng tạo mỗi dáng trong một cuộc trò chuyện mới, đính kèm hình nhân vật chuẩn; cả kiểu dùng một công cụ.
4. Nhận hình: đối chiếu với ảnh thành phẩm (ghép bảng so sánh trái clip / phải hình AI, chỉ gửi trong phiên, không lưu kho),
   `ffmpeg -vf scale=480:-1 -q:v 4` -> `hinh/<mã>_<n>.jpg`, thêm mã vào `CO` trong `hinh.js`, thêm `hinh: "<mã>_<n>"` vào bước.
5. `node cong-cu/thu.js` phải in `DAT`; người dùng duyệt bảng so sánh rồi mới đẩy.

## Nhân vật chuẩn (người dùng chốt 28/12/2026)

Cô gái trẻ người Việt, tóc nâu sẫm uốn sóng ngang vai, có mái thưa. Câu dùng trong mọi khối:
`keep exactly the same young woman (same face, same shoulder-length wavy dark brown hair with bangs)`.

Từ 30/12/2026 (người dùng yêu cầu): tóc, trang phục, phụ trang tả GẦN GIỐNG NGƯỜI MẪU TRONG CLIP NHẤT (xem ảnh chốt cuối cỡ lớn rồi tả); khuôn mặt vẫn là nhân vật chuẩn, không tả mặt người trong clip.

Từ 30/12/2026 (người dùng yêu cầu): mọi khối phải nhắc người mẫu CƯỜI TƯƠI TỰ NHIÊN (`a bright, natural, happy smile showing her teeth, cheeks lifted, smiling eyes`), kể cả khi nhìn xuống hay nhìn ra xa; thêm `NOT a serious or blank face`; không dùng chữ `calm`.

Câu mở đầu mọi khối từ 30/12/2026 (Gemini từng trả lời bằng chữ vì khối không nói rõ là tạo hình): `Generate an image (a photograph, not text). Use the attached photo as the reference for the woman: keep exactly the same young woman, same face shape, same eyes, same nose, same lips, clear skin with no moles or freckles. Do not create a different woman.`

Kiểu tóc và phụ trang được đổi theo từng kiểu chụp cho đỡ lặp (người dùng yêu cầu 29/12/2026); khuôn mặt giữ nguyên. Khi đổi tóc, thay câu
trên bằng `keep exactly the same young woman (same face)` rồi tả kiểu tóc mới.

## Trang phục theo bối cảnh (người dùng giao soạn 29/12/2026)

Nguyên tắc: màu trơn, không chữ, không logo; nổi trên nền của bối cảnh; cả một kiểu dùng một bộ; đạo cụ (ly nước, mũ, hoa)
lấy theo clip. Ghi nguyên câu tiếng Anh của bộ đồ vào từng khối, thêm `Change her outfit to exactly this` nếu khác hình chuẩn.

| Bối cảnh | Kiểu | Bộ đồ (ghi vào lời mô tả) |
|---|---|---|
| Hoa, quán, công viên, nông trại (bộ chuẩn) | gian_hoa, nam_lan_can, ghe_da, hang_rao, hoa_thap, bien_hoa, buoc_di | white sleeveless knee-length sundress, brown leather crossbody bag, beige flat sandals, sunglasses pushed up on her head |
| Bàn ăn, quán cà phê (nửa người) | dang_ban_an, goc_ban_an | cream fine-knit short-sleeve top, small pearl earrings, thin gold necklace, no bag, no sunglasses |
| Phố, tường, bậc thềm | tua_tuong, ngoi_bac, dung | white oversized cotton shirt half-tucked into light blue wide-leg jeans, white sneakers, beige canvas tote bag, small silver hoop earrings, thin silver necklace; tóc: sleek chin-length bob with wispy bangs |
| Công trình, địa danh | bien_ten | plain burgundy red midi dress with short sleeves, beige ballet flats, small brown leather shoulder bag |
| Núi, biển, đồng | dong_lua | pale yellow flowy maxi dress, wide-brim straw hat, brown leather sandals, woven rattan bag |
| Công viên lá vàng, cây thông, trời lạnh | cay_cao | cream knitted sweater, brown plaid wool midi skirt, brown ankle boots, beige beret |
| Kiến trúc cổ (chùa, lầu, tháp), kiểu hiện đại (người dùng chốt 29/12/2026, không áo dài) | kien_truc_co | cream oversized linen blazer over a white fitted top, light beige high-waisted wide-leg trousers, white sneakers, small gold hoop earrings, small white leather shoulder bag, a clear plastic takeaway cup of iced tea with a straw in hand; tóc: long straight hair in a sleek high ponytail with curtain bangs |
| Nhà hàng, bàn nhiều món | goc_ban_an | dusty rose fine-knit cardigan top with small pearl buttons, thin gold necklace, small pearl earrings, no bag, no sunglasses; tóc: long hair worn down in loose soft waves, side-parted without bangs, a small pearl hair clip on one side |
| Công viên mùa thu (áo đỏ nổi trên nền lá vàng) | thu_cong_vien | bright red chunky knit turtleneck sweater, cream pleated wool maxi skirt, dark brown leather ankle boots, small dark brown leather handbag, small gold stud earrings; tóc: long dark brown hair in a single loose low braid down her back, a few soft face-framing strands, no bangs |
| Lối đi dài, đường có hàng cây (tả theo người mẫu trong clip) | loi_di | mauve purple ribbed knit cardigan, a long dark navy scarf draped around her neck with both ends hanging down the front, long tiered maxi skirt in pale lilac pink with dark purple floral bands and dark trim, black leather ankle shoes, long dangling earrings, a pale pink crochet tote bag; tóc: straight dark shoulder-length bob, no bangs |
| Bãi biển, bờ hồ (tả theo người mẫu trong clip) | bai_bien | pale lavender-pink fine-knit long-sleeve sweater, a thin pale grey-blue chiffon scarf wrapped around her neck with the ends trailing down her back, long flowing black maxi skirt with a blue and white flower print, white flat shoes with white ankle socks, a large dark brown ribbed knit shoulder bag; tóc: very long straight black hair worn loose, blown by the wind, no bangs |
| Lối đi công viên xanh (tả theo người mẫu trong clip) | goc_may_dung | plain white short-sleeve crew-neck T-shirt, white knit sweater with thin red stripes draped over her shoulders and tied in one knot at the chest, dark blue high-waisted flared jeans, cream woven leather shoes with thick tan soles, small pearl drop earrings; tóc: long black hair, center part, low ponytail tied with a cream-and-black patterned ribbon, no bangs |
| Gốc cây to ở công viên (tả theo người mẫu trong clip) | goc_cay | bright hot-pink loose cropped shirt jacket with a pointed collar and gathered elastic hem over a plain white T-shirt, mid-blue high-waisted flared jeans, cream-white slip-on shoes with thick light-brown soles, small pearl drop earrings; tóc: long straight very dark brown hair worn loose, soft side part, no bangs |
| Quán cà phê sân vườn (tả theo người mẫu trong clip) | di_cafe | dark espresso-brown chiffon blouse with V neckline, ruffles and a long loose sash, high-waisted ivory-white wide-leg trousers, dark brown pointed-toe slingback shoes, thin dark bracelet, small black quilted handbag; tóc: long straight black hair, side-parted, no bangs |
| Đền chùa mùa lạnh (tả theo người mẫu trong clip, người dùng chốt 31/12/2026) | den_chua | loose thigh-length cream-white faux-fur coat with a wide fluffy collar, opaque dark charcoal tights, glossy black chunky loafers, small pearl stud earrings, small black quilted handbag with two short handles; tóc: long dark brown hair in soft waves, centre-parted, no bangs |
| Bệ ngồi trong sảnh (theo clip, thêm quần tất đen dày và váy tới giữa đùi cho kín) | ngoi_chan_dai | black military-style cap, black cropped double-breasted jacket with small silver buttons over a black knit top, black mid-thigh skirt, thick opaque black tights, black knee-high block-heel boots; tóc: very long straight dark reddish-brown hair, no bangs |
| Sinh nhật, tiệc trong nhà hàng (tả theo người mẫu trong clip) | sinh_nhat | long straight dark brown hair with soft curtain bangs, deep red fine-knit button-up cardigan with a round neckline, knee-length pink and brown plaid skirt, round pearl stud earrings, beige low-heel shoes; white strawberry cream cake with thin plain candles |
| Cận mặt | can_mat, tim_sang | bộ của bối cảnh đang chụp; không mũ, không kính |

Đã có hình (bộ chuẩn): gian_hoa 9, nam_lan_can 5, ghe_da 6, hang_rao 6, hoa_thap 4 (không túi, không kính), buoc_di 1. Bộ địa danh (váy đỏ đô + mũ lưỡi trai kem): bien_ten 8. Bộ hiện đại (blazer kem, tóc đuôi ngựa, ly nước): kien_truc_co 3. Bộ nhà hàng (áo len hồng đất, tóc xõa kẹp ngọc trai): goc_ban_an 5. Bộ phố (sơ mi trắng, jeans, tóc bob): tua_tuong 1, ngoi_bac 1, ngoi_dat 1. Bộ mùa thu (áo len đỏ, váy kem, tóc tết): thu_cong_vien 5. Bộ lối đi (áo len tím, khăn xanh đen, váy tầng): loi_di 3. Bộ biển (áo len tím hồng, khăn voan, váy đen in hoa): bai_bien 7 (hình 7 ghép hai tấm ngang). Bộ áo thun trắng, áo len sọc đỏ khoác vai, jeans: goc_may_dung 5. Bộ áo khoác hồng đậm, jeans: goc_cay 6. Bộ áo voan nâu, quần trắng (tạo bằng Gemini): di_cafe 6. Bộ áo khoác lông giả trắng kem (tạo bằng Gemini): den_chua 5. Bộ đen, mũ lưỡi ngắn, bốt cao (tạo bằng Gemini): ngoi_chan_dai 4.

## Neo vị trí người mẫu

Mỗi lần thêm hình mới phải chạy lại `cong-cu/khung_mau.js` (cách chạy ghi ở đầu file) để khung ngắm biết nhắc thợ chụp đưa máy sang trái, phải, lại gần hay lùi ra. Không vẽ đường viền người lên khung ngắm. Lời nhắc thợ chụp phải nói rõ TRÁI hay PHẢI (theo phía của thợ chụp đang cầm máy), không viết "góc chéo", "một bên".
