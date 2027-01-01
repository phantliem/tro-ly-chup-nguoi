// Chế độ Đạo diễn: mỗi kiểu ảnh là một chuỗi bước chỉ đạo người mẫu ("mau") và thợ chụp ("tho").
// Bước có hàm "kiem" thì app tự chuyển khi dáng người đạt (ước lượng từ 33 điểm dáng người); không có thì bấm "Xong, tiếp".
// Bước "cuoi" giao lại cho phần canh khung (rules.js) trước khi chụp.
(function (g) {
  // c: { lm, m, them, nghieng, ar } ; ar = rộng / cao của khung hình
  const P = (c, i) => ({ X: c.lm[i].x * c.ar, Y: c.lm[i].y, v: c.lm[i].visibility ?? 1 });
  const kc = (a, b) => Math.hypot(a.X - b.X, a.Y - b.Y);
  const giua = (a, b) => ({ X: (a.X + b.X) / 2, Y: (a.Y + b.Y) / 2 });
  const than = (c) => kc(giua(P(c, 11), P(c, 12)), giua(P(c, 23), P(c, 24)));       // vai -> hông
  const goc = (a, b, d) => {                                                          // góc tại b (độ)
    const u = [a.X - b.X, a.Y - b.Y], w = [d.X - b.X, d.Y - b.Y];
    const cs = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w) || 1);
    return Math.acos(Math.max(-1, Math.min(1, cs))) * 180 / Math.PI;
  };
  const K = {
    ca_nguoi: (c) => c.m.thay_chan && c.m.dau_tren > 0.02 && c.m.chan_y < 0.97 && c.m.cao > 0.4,
    nua_nguoi: (c) => c.m.k > 0.11 && c.m.k < 0.3 && c.m.dau_tren > 0.02,
    can_mat: (c) => c.m.k > 0.16 && c.m.k < 0.32 && c.m.dau_tren > 0.02,
    may_thang: (c) => (c.nghieng ? c.nghieng.beta > 78 && c.nghieng.beta < 102 && Math.abs(c.nghieng.gamma) < 7 : null),
    // vai hẹp lại so với chiều dài thân = người đang xoay chéo
    xoay_cheo: (c) => { const r = Math.abs(P(c, 11).X - P(c, 12).X) / (than(c) || 1); return r > 0.22 && r < 0.58; },
    goi_chung: (c) => {
      if (!c.m.thay_chan) return false;
      const a = goc(P(c, 23), P(c, 25), P(c, 27)), b = goc(P(c, 24), P(c, 26), P(c, 28));
      return Math.min(a, b) < 168 || Math.abs(P(c, 27).Y - P(c, 28).Y) > 0.03;
    },
    tay_len: (c) => {                                                                 // một cổ tay cao hơn hông, hoặc khuỷu tay tách khỏi thân
      const t = than(c), hong = giua(P(c, 23), P(c, 24)).Y;
      const co = [15, 16].some((i) => P(c, i).v > 0.4 && P(c, i).Y < hong - 0.15 * t);
      const khuyu = [[13, 11], [14, 12]].some(([k, v]) => P(c, k).v > 0.4 && Math.abs(P(c, k).X - P(c, v).X) > 0.4 * t);
      return co || khuyu;
    },
    mat_ve_may: (c) => { const d = Math.abs(P(c, 7).X - P(c, 8).X), o = Math.abs(P(c, 0).X - (P(c, 7).X + P(c, 8).X) / 2); return d > 0.3 * c.m.k && o < 0.3 * d; },
    nhin_xa: (c) => { const d = Math.abs(P(c, 7).X - P(c, 8).X), o = Math.abs(P(c, 0).X - (P(c, 7).X + P(c, 8).X) / 2); return o > 0.45 * d; },
    sang_mat: (c) => (c.them && c.them.anh_sang ? c.them.anh_sang.mat > 95 && c.them.anh_sang.mat >= 0.8 * c.them.anh_sang.nen : null),
    ngoi: (c) => c.m.thay_goi && Math.max(P(c, 25).Y, P(c, 26).Y) - giua(P(c, 23), P(c, 24)).Y < 0.55 * than(c),
    buoc_dai: (c) => c.m.thay_chan && (Math.abs(P(c, 27).X - P(c, 28).X) > 0.45 * than(c) || Math.abs(P(c, 27).Y - P(c, 28).Y) > 0.05),
  };
  const va = (...f) => (c) => { let kq = true; for (const x of f) { const r = x(c); if (r === null) return null; kq = kq && r; } return kq; };

  const KIEU = [
    { ma: "dung", ten: "Đứng nghiêng", mo_ta: "Toàn thân, dáng mềm, chân dài", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người, từ đầu đến chân", them: "Chừa một khoảng nhỏ trên đầu và dưới chân.", kiem: K.ca_nguoi },
        { ai: "tho", noi: "Hạ máy xuống ngang bụng, dựng thẳng máy", them: "Máy thấp và thẳng làm chân dài hơn, không méo người.", kiem: K.may_thang },
        { ai: "mau", noi: "Xoay người chéo khoảng bốn mươi lăm độ so với máy", them: "Đứng thẳng chính diện làm người to ngang.", kiem: K.xoay_cheo },
        { ai: "mau", noi: "Bắt chéo chân, mũi chân trước duỗi chéo sang một bên", them: "Đứng hai chân song song trông chân rất ngắn. Hoặc đặt chân trước sau và kiễng mũi chân.", kiem: K.goi_chung },
        { ai: "mau", noi: "Một tay vuốt tóc, tay kia đặt thấp hơn hoặc cầm túi", them: "Hai tay một cao một thấp. Khuỷu tay tách khỏi thân, bàn tay mềm.", kiem: K.tay_len },
        { ai: "mau", noi: "Quay mặt về máy, hạ cằm một chút, cười nhẹ", them: "Vai thả lỏng, thở ra rồi mới cười.", kiem: K.mat_ve_may },
        { cuoi: true },
      ], sau: "Chụp thêm một tấm nghiêng đầu nhìn về phía xa, một tấm khoanh tay trước ngực nghiêng đầu, một tấm chống tay vào hông và bắt chéo chân." },
    { ma: "lan_can", ten: "Tựa lan can", mo_ta: "Nửa người, ngắm cảnh sông, phố", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Đứng dọc theo lan can, cách người mẫu khoảng hai mét, bấm nút 2x", them: "Lan can sẽ chạy chéo từ góc khung vào người.", kiem: K.nua_nguoi },
        { ai: "mau", noi: "Tựa một khuỷu tay lên lan can, người hơi ngả về phía máy", them: "Tay còn lại đặt hờ lên tay kia hoặc chạm tóc.", kiem: K.tay_len },
        { ai: "mau", noi: "Quay mặt nhìn ra xa về phía cảnh, cằm hơi nâng", them: "Mắt nhìn vào một điểm thật, đừng nhìn vô định.", kiem: K.nhin_xa },
        { ai: "tho", noi: "Hạ máy một chút, để cảnh chiếm nửa khung còn lại", them: "Xem sau đầu người mẫu có cột, tháp nào không; có thì bước ngang." },
        { cuoi: true },
      ], sau: "Tấm nữa: người mẫu dang hai tay vịn lan can, hai chân đặt trước sau, kiễng gót lên, mặt quay nghiêng." },
    { ma: "can_mat", ten: "Chân dung cận", mo_ta: "Từ ngực trở lên, rõ khuôn mặt", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Bấm nút 2x, đứng cách người mẫu chừng một mét rưỡi", them: "Đứng sát ở 1x làm mặt bị méo.", kiem: K.can_mat },
        { ai: "mau", noi: "Quay mặt về phía cửa sổ hoặc khoảng trời sáng", them: "Thợ chụp đứng quay lưng về nguồn sáng. Nắng gắt thì vào bóng râm.", kiem: K.sang_mat },
        { ai: "mau", noi: "Xoay vai chéo đi một chút, mặt vẫn hướng về máy", them: "Vai chéo làm khuôn mặt thon hơn.", kiem: va(K.xoay_cheo, K.mat_ve_may) },
        { ai: "mau", noi: "Đưa cằm ra trước rồi hạ nhẹ, vai thả lỏng", them: "Động tác này làm rõ đường viền hàm." },
        { ai: "mau", noi: "Nghĩ đến một chuyện vui rồi cười bằng mắt", them: "Thợ chụp nói chuyện với người mẫu và bấm liên tục." },
        { cuoi: true },
      ], sau: "Chụp thêm: mắt nhìn ra ngoài khung, rồi một tấm cười lớn." },
    { ma: "buoc_di", ten: "Bước đi", mo_ta: "Toàn thân, đang chuyển động", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi xa, thấy cả người và còn chỗ trống phía trước mặt người mẫu", them: "Người đi về hướng nào thì chừa trống phía đó.", kiem: K.ca_nguoi },
        { ai: "tho", noi: "Hạ máy ngang hông, dựng thẳng máy", them: "", kiem: K.may_thang },
        { ai: "mau", hinh: "buoc_di_1", noi: "Đi chậm chéo về phía máy, bước dài, tay vung tự nhiên", them: "Đi lại vài lượt, thợ chụp bấm mỗi lượt.", kiem: K.buoc_dai },
        { ai: "mau", noi: "Mắt nhìn ra xa hoặc nhìn xuống vai, đừng nhìn máy", them: "Trông như đang đi thật chứ không tạo dáng." },
        { cuoi: true },
      ], sau: "Trong ứng dụng Camera của máy, giữ nút chụp để chụp liên tiếp rồi chọn tấm chân bước dài nhất." },
    // Các kiểu dưới đây soạn theo clip của kênh Facebook "Chụp Ảnh Dễ Quá Đi" (xem README)
    { ma: "tua_tuong", ten: "Tựa tường", mo_ta: "Toàn thân, có bức tường phía sau", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người, từ đầu đến chân", them: "Đứng chếch với bức tường, lệch trái hay phải đều được, miễn thấy tường chạy xiên vào khung.", kiem: K.ca_nguoi },
        { ai: "mau", noi: "Đừng tựa sát cả người vào tường. Bước chân ra ngoài một bước, chỉ tựa vai và lưng", them: "Tựa sát tường làm dáng cứng và người ngắn lại." },
        { ai: "mau", noi: "Co một chân lên, gót chạm tường", them: "Chân co tạo đường gấp, chân còn lại duỗi thẳng cho dài.", kiem: K.goi_chung },
        { ai: "mau", hinh: "tua_tuong_1", noi: "Một tay vuốt tóc, tay kia cầm túi thả xuống, hơi nghiêng đầu", them: "", kiem: K.tay_len },
        { cuoi: true },
      ], sau: "Tấm nữa: giữ dáng, quay mặt nhìn ra xa." },
    { ma: "ngoi_bac", ten: "Ngồi bậc thang", mo_ta: "Ngồi trên bậc thềm, cầu thang", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "mau", noi: "Ngồi lên bậc thang, đừng chụm hai gối thẳng về phía máy", them: "Ngồi chính diện, hai gối chụm trước ngực làm người co lại.", kiem: K.ngoi },
        { ai: "mau", noi: "Khép hai chân lại rồi xếp nghiêng sang một bên", them: "Chân xếp nghiêng trông dài và gọn hơn." },
        { ai: "mau", hinh: "ngoi_bac_1", noi: "Một tay chống cằm, khuỷu tay tì lên gối", them: "", kiem: K.tay_len },
        { ai: "tho", noi: "Ngồi thấp xuống, máy ngang ngực người mẫu, dựng thẳng máy", them: "", kiem: K.may_thang },
        { cuoi: true },
      ], sau: "Tấm nữa: duỗi một chân xuống bậc dưới, chân kia co, một tay chạm nhẹ lên tóc, một tay đặt lên đầu gối." },
    { ma: "ngoi_dat", ten: "Ngồi dưới đất", mo_ta: "Ngồi bệt trên sàn, bãi cỏ", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "mau", noi: "Ngồi xuống, đừng ôm gối trước ngực", them: "Ôm gối làm người thành một khối tròn.", kiem: K.ngoi },
        { ai: "mau", noi: "Ngả hai chân sang một bên", them: "" },
        { ai: "mau", hinh: "ngoi_dat_1", noi: "Hai tay khép lại đặt sang bên kia, nghiêng đầu", them: "Tay và chân về hai phía cho dáng cân." },
        { ai: "tho", noi: "Hạ máy thấp ngang mặt người mẫu, dựng thẳng máy", them: "Chụp từ trên xuống làm đầu to, chân ngắn.", kiem: K.may_thang },
        { cuoi: true },
      ], sau: "Tấm nữa: duỗi hai chân ra bắt chéo lại về phía máy, một tay chống cằm. Hoặc hai tay chống ra phía sau, đặt túi xách che phần đùi." },
    { ma: "tim_sang", ten: "Tìm ánh sáng bằng bàn tay", mo_ta: "Cận mặt ngoài trời, mặt đang tối", kieu: "nua_nguoi",
      buoc: [
        { ai: "mau", noi: "Giơ một bàn tay ra trước mặt, lòng bàn tay hướng vào mình", them: "Bàn tay cho thấy ánh sáng rơi lên mặt như thế nào." },
        { ai: "mau", noi: "Xoay người từ từ, nhìn vào bàn tay. Dừng lại khi cả bàn tay sáng đều, không còn nửa sáng nửa tối", them: "Đó là hướng đứng mà mặt sáng đẹp nhất." },
        { ai: "tho", noi: "Đi vòng theo, đứng trước mặt người mẫu, bấm nút 1,5x", them: "", kiem: K.sang_mat },
        { ai: "tho", noi: "Canh cho trán người mẫu nằm ngang vạch lưới thứ nhất từ trên xuống", them: "", kiem: (c) => Math.abs(c.m.dau_tren + 0.35 * c.m.k - 1 / 3) < 0.06 },
        { ai: "mau", noi: "Vuốt hết tóc sang phía có nắng, hơi nghiêng đầu", them: "Tóc bắt nắng sẽ bóng mượt hơn.", kiem: K.tay_len },
        { cuoi: true },
      ], sau: "Tấm nữa: một tay đưa lên che nắng ngang trán, cười." },
    { ma: "dia_danh", ten: "Check-in địa danh", mo_ta: "Người nhỏ, tượng đài hoặc công trình ở xa", kieu: "toan_than", cao_min: 0.18,
      buoc: [
        { ai: "tho", noi: "Lùi xa người mẫu, bấm nút 3x", them: "Zoom lên kéo địa danh ở xa lại gần và to hơn phía sau người." },
        { ai: "tho", noi: "Đặt người mẫu ở ô lưới góc dưới bên trái, địa danh ở phía trên bên phải", them: "Người và địa danh nằm trên một đường chéo, không che nhau.", kiem: (c) => c.m.thay_chan && c.m.x_giua < 0.42 && c.m.dau_tren > 0.3 },
        { ai: "tho", noi: "Xem đường chân trời, bờ sông có cắt ngang đầu người mẫu không; có thì nâng hoặc hạ máy", them: "Nâng máy cao để lấy cả mặt đất phía dưới, hoặc hạ thấp máy cho người nổi lên nền trời." },
        { ai: "mau", noi: "Đứng nghiêng người, quay mặt nhìn về phía địa danh", them: "Có thể cầm một món đồ nhỏ, tay thả lỏng." },
        { cuoi: true },
      ], sau: "Tấm nữa: đặt người và địa danh cùng ở vùng giữa khung, người quay lưng nhìn về địa danh." },
    { ma: "bien_ten", ten: "Bên biển tên địa danh", mo_ta: "8 dáng liên tiếp cạnh biển tên, bức tường check-in", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi ra, bấm nút 2x, lấy cả người và trọn biển tên vào khung", them: "Đừng cắt mất chữ trên biển và bàn chân người mẫu.", kiem: K.ca_nguoi },
        { ai: "mau", noi: "Đứng sát một bên biển tên, đừng đứng che chữ, người hơi nghiêng về phía biển", them: "Đứng thẳng đơ giơ hai ngón tay là dáng nên bỏ." },
        { ai: "mau", hinh: "bien_ten_1", noi: "Dáng 1 trên 8. Một tay đưa lên che nắng ngang trán, đá nhẹ một chân ra trước", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_2", noi: "Dáng 2 trên 8. Một tay giơ cao lên trời, nâng một chân ra sau", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_3", noi: "Dáng 3 trên 8. Đưa hai tay chỉ về phía biển tên", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_4", noi: "Dáng 4 trên 8. Đưa một ngón tay chỉ vào biển tên, mặt quay nhìn biển", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_5", noi: "Dáng 5 trên 8. Bắn tim bằng ngón tay ở sát má", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_6", noi: "Dáng 6 trên 8. Một tay che miệng cười, nâng một chân ra sau", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_7", noi: "Dáng 7 trên 8. Một tay giữ vành mũ, hơi cúi đầu", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "bien_ten_8", noi: "Dáng 8 trên 8. Một tay bắn tim, tay kia cầm túi buông xuống", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { cuoi: true },
      ], sau: "Đã đủ 8 dáng. Xem lại và chụp bù dáng nào chưa ưng." },
    { ma: "cong_trinh", ten: "Trước công trình cao", mo_ta: "Tháp, tòa nhà, tượng đài ngay phía sau", kieu: "toan_than", cao_min: 0.25,
      buoc: [
        { ai: "mau", noi: "Đừng đứng chính giữa che công trình. Đứng lệch sang một bên", them: "Người đứng thẳng hàng với tháp thì tháp như mọc trên đầu." },
        { ai: "tho", noi: "Lùi lại ba bước rồi bấm nút 2x", them: "Lùi ra và zoom lên kéo công trình lại gần người, cả hai cùng to rõ." },
        { ai: "tho", noi: "Đặt người mẫu trên vạch lưới một phần ba, công trình ở phần còn lại", them: "", kiem: (c) => Math.min(Math.abs(c.m.x_giua - 1 / 3), Math.abs(c.m.x_giua - 2 / 3)) < 0.09 },
        { ai: "tho", noi: "Hạ thấp máy cho đến khi thấy trọn đỉnh công trình, dựng thẳng máy", them: "Người mẫu đang ngồi thì thợ chụp cũng lùi ba bước và hạ máy thấp hơn nữa.", kiem: K.may_thang },
        { ai: "mau", noi: "Nghiêng người về phía công trình, một tay đưa lên, cười", them: "", kiem: K.tay_len },
        { cuoi: true },
      ], sau: "Công trình quá cao không lọt khung: chuyển sang Camera của máy, bật góc rộng 0,5x và hạ thấp máy." },
    { ma: "cay_cao", ten: "Bên cây thông, cây lớn", mo_ta: "Cây thông Noel, cây hoa, cổng trang trí", kieu: "nua_nguoi",
      buoc: [
        { ai: "mau", noi: "Đừng đứng chính diện ngay trước cây. Đứng sang bên cạnh, bước chéo ra phía trước một bước", them: "Đứng dán vào cây làm người chìm vào nền." },
        { ai: "tho", noi: "Hạ máy xuống ngang bụng người mẫu, bấm nút 1,5x", them: "Máy thấp cho thấy ngọn cây và làm người cao lên." },
        { ai: "tho", noi: "Chia khung làm hai nửa: người một nửa, cây một nửa", them: "Chụp toàn thân thì đặt người trên vạch lưới một phần ba.", kiem: (c) => Math.abs(c.m.x_giua - 0.5) > 0.12 },
        { ai: "mau", noi: "Xoay vai chéo về phía máy, một tay đưa lên chạm cành cây hoặc đồ trang trí", them: "", kiem: K.tay_len },
        { cuoi: true },
      ], sau: "Tấm nữa: thợ chụp đưa một cành cây sát ống kính làm tiền cảnh mờ. Hoặc người mẫu ngồi xuống, thợ chụp đi sang góc chéo, đặt người ở các ô lưới phía dưới." },
    { ma: "dang_ban_an", khung: "goc_ban_an_4", ten: "5 dáng tay ở bàn ăn", mo_ta: "Ngồi nhà hàng, quán nước, có đồ ăn trên bàn", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Ngồi đối diện, cách người mẫu khoảng hai sải tay, bấm nút 1,5x", them: "Chụp sát ở 1x làm đầu người mẫu to ra.", kiem: K.nua_nguoi },
        { ai: "tho", noi: "Nâng máy lên ngang trán người mẫu, dựng thẳng máy", them: "Vừa thon gọn vừa chụp được đồ ăn trên bàn.", kiem: K.may_thang },
        { ai: "tho", noi: "Canh cho mắt người mẫu nằm trên vạch lưới ngang thứ nhất", them: "Phần dưới khung dành cho mặt bàn và đĩa đồ ăn.", kiem: (c) => Math.abs(c.m.mat_y - 1 / 3) < 0.06 },
        { ai: "mau", noi: "Ngồi thẳng lưng, dùng tay chống nhẹ lên bàn để nâng người, đừng gù lưng", them: "Gù lưng làm vai to và cổ ngắn." },
        { ai: "mau", noi: "Dáng 1 trên 5. Một tay đặt nhẹ hoặc chống lên bàn, tay kia chống hờ dưới cằm, nghiêng đầu về phía tay đó", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", noi: "Dáng 2 trên 5. Một tay chạm cốc nước, tay kia cầm thìa áp nhẹ vào má", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", noi: "Dáng 3 trên 5. Hai tay gác lên thành ghế, ngồi nghiêng sang một bên", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", noi: "Dáng 4 trên 5. Đan hai bàn tay vào nhau, chống nhẹ dưới cằm", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { ai: "mau", hinh: "goc_ban_an_2", noi: "Dáng 5 trên 5. Một tay cầm ly đưa lên ngang má, tay kia đặt trên bàn, nghiêng đầu nhìn máy, cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp để sang dáng kế." },
        { cuoi: true },
      ], sau: "Chờ đồ ăn lên: thợ chụp giơ máy lên cao, bấm 1,5x; người mẫu chạm nhẹ bàn tay lên má rồi cúi đầu. Đỡ má thì chỉ dùng một tay. Hoặc một tay chạm tóc bên thái dương, tay kia cầm ly nước." },
    { ma: "canh_rong", ten: "Giữa cảnh rộng", mo_ta: "Núi, tuyết, biển, đồng trống", kieu: "toan_than", cao_min: 0.18,
      buoc: [
        { ai: "tho", noi: "Đứng cách người mẫu khoảng bốn mét, bấm nút 3x", them: "Chụp sát ở 1x làm người chiếm hết khung, mất cảnh." },
        { ai: "tho", noi: "Đặt người mẫu ở hai ô lưới giữa phía dưới, cảnh chiếm phần trên", them: "Có con dốc hay bờ suối thì đặt người ở phía dưới dốc, trên một vạch lưới.", kiem: (c) => c.m.thay_chan && c.m.dau_tren > 0.3 },
        { ai: "tho", noi: "Hạ thấp máy để lấy cả núi và trời, dựng thẳng máy", them: "Chụp chúc xuống chỉ thấy mặt đất, không thấy hậu cảnh.", kiem: K.may_thang },
        { ai: "mau", noi: "Đứng nghiêng người, nhìn ra xa, hai tay thả lỏng hoặc dang nhẹ", them: "" },
        { cuoi: true },
      ], sau: "Tấm nữa: người mẫu ngồi xổm, thợ chụp cũng ngồi xuống ngang tầm, bấm 2x. Tấm người nhỏ: bấm 1x, đặt người ở điểm giao lưới góc dưới bên phải." },
    { ma: "nam_lan_can", ten: "5 dáng ở ban công quán", mo_ta: "Toàn thân, quán có lan can và ghế cao", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người và cả lan can, hạ máy ngang bụng, dựng thẳng máy", them: "Để vườn cây phía sau làm nền, chừa khoảng trống trên đầu.", kiem: K.ca_nguoi },
        { ai: "mau", hinh: "ban_cong_1", noi: "Dáng 1 trên 5. Ngồi lên lan can chắc chắn, hai tay chống hai bên, một chân duỗi, một chân co, quay mặt nhìn sang bên", them: "Người thả lỏng, cười tự nhiên. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ban_cong_2", noi: "Dáng 2 trên 5. Đứng tựa lưng vào lan can, một tay khoác lên lan can, bắt chéo chân, tay kia đưa lên chạm gáy", them: "Người thả lỏng, cười tự nhiên. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ban_cong_3", noi: "Dáng 3 trên 5. Đứng nghiêng, một tay vịn lan can, bước chéo một chân lên trước, tay kia nắm vạt áo, ngước nhìn lên", them: "Người thả lỏng, cười tự nhiên. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ban_cong_4", noi: "Dáng 4 trên 5. Chống khuỷu tay lên lưng ghế, tay kia chống cằm, một chân duỗi ra sau", them: "Người thả lỏng, cười tự nhiên. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ban_cong_5", noi: "Dáng 5 trên 5. Tựa hờ vào ghế cao, một chân duỗi thẳng, chân kia co đặt lên thanh ghế, một tay vuốt tóc", them: "Người thả lỏng, cười tự nhiên. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 5 dáng. Chỉ ngồi lên lan can khi lan can chắc và thấp; không chắc thì bỏ dáng 1." },
    { ma: "du_lich", ten: "Ảnh du lịch có chiều sâu", mo_ta: "Người và cảnh đẹp phía sau: hoàng hôn, biển, cây, cầu", kieu: "toan_than", cao_min: 0.2,
      buoc: [
        { ai: "tho", noi: "Hậu cảnh có một vật nổi bật như cái cây, ngọn tháp, cây cầu: đặt vật đó trên vạch lưới dọc một bên, người mẫu trên vạch dọc bên kia", them: "Hậu cảnh chỉ đẹp chung như hoàng hôn, mặt biển: để cảnh lấp đầy nửa trên khung, người mẫu đứng giữa." },
        { ai: "tho", noi: "Đặt người mẫu hơi thấp xuống trong khung, đầu nằm dưới vạch lưới ngang thứ nhất", them: "Phần trên dành cho cảnh, ảnh sẽ rõ cả người lẫn cảnh và có không khí hơn.", kiem: (c) => c.m.dau_tren > 0.3 },
        { ai: "tho", noi: "Trong khung có lan can, bức tường, mép đường thì đừng chụp chính diện. Bước sang bên, xoay máy cho các đường đó chạy chéo và chụm về phía người mẫu", them: "Các đường hội tụ dẫn mắt người xem vào người mẫu, ảnh có chiều sâu." },
        { ai: "mau", noi: "Đứng thả lỏng, nhìn ra phía cảnh hoặc quay lại nhìn máy", them: "Quay lưng nhìn cảnh cũng là một tấm đẹp." },
        { cuoi: true },
      ], sau: "Tấm nữa: giữ nguyên khung, người mẫu quay lưng, một tay đưa lên che nắng nhìn về phía cảnh." },    { ma: "hang_rao", ten: "6 dáng bên hàng rào, bờ đá", mo_ta: "Hàng rào gỗ, bờ tường thấp ở nông trại, đồng cỏ", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Đứng chếch với hàng rào, lệch trái hay phải đều được, miễn thấy hàng rào chạy xiên vào khung, lấy căn nhà hoặc đồi cây phía sau làm nền, bấm nút 2x", them: "Dáng chồm lên rào thì chụp nửa người, lại gần thêm cho nền mờ.", kiem: K.may_thang },
        { ai: "mau", hinh: "hang_rao_1", noi: "Dáng 1 trên 6. Chồm người lên hàng rào, hai khuỷu tay tì lên thanh trên, hai bàn tay ôm má, nghiêng đầu cười", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "hang_rao_2", noi: "Dáng 2 trên 6. Quay mặt vào hàng rào, lưng về phía máy. Chồm tới tì hai cẳng tay lên thanh trên, một chân co bắt chéo ra sau, rồi ngoái đầu qua vai nhìn máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "hang_rao_3", noi: "Dáng 3 trên 6. Đứng cạnh cọc rào, một tay đặt lên đầu cọc, tay kia cầm ly nước ngang ngực, nhìn ra xa", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "hang_rao_4", noi: "Dáng 4 trên 6. Đứng sau hàng rào, gác một khuỷu tay lên đầu cọc, bàn tay đó đưa lên gần cằm; tay kia cầm ly nước ngang ngực, nhìn máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "hang_rao_5", noi: "Dáng 5 trên 6. Chồm lên hàng rào, hai tay cầm ly nước đưa lên uống, mắt nhìn máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "hang_rao_6", noi: "Dáng 6 trên 6. Ngồi lên mép bờ đá thấp, hai tay chống hai bên, một chân duỗi chạm đất, chân kia gác chéo lên, hơi chồm người tới trước và cười", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Có ly nước, máy ảnh hay bó hoa thì cầm trên tay cho tay có việc để làm." },    { ma: "dong_lua", ten: "Giữa đồng lúa, đồng cỏ", mo_ta: "Cánh đồng rộng, có lối đi hoặc cụm cây xa xa", kieu: "toan_than", cao_min: 0.15,
      buoc: [
        { ai: "tho", noi: "Tấm 1. Hạ điện thoại xuống ngang ngọn lúa, để vài ngọn lúa sát ống kính làm tiền cảnh mờ", them: "Đừng đứng thẳng chụp chúc xuống ở 1x: người lùn và mất cả cánh đồng.", kiem: K.may_thang },
        { ai: "mau", noi: "Đi thong thả về phía máy, hai tay dang nhẹ lướt trên ngọn lúa", them: "Thợ chụp bấm liên tiếp vài tấm lúc người mẫu đang bước." },
        { ai: "tho", noi: "Tấm 2. Lùi ra xa, bấm nút 2x hoặc 3x, đặt người mẫu nhỏ ở phần dưới khung, cụm cây và bầu trời ở phía trên", them: "Zoom xa kéo cụm cây lại gần và làm cánh đồng trông dày hơn.", kiem: (c) => c.m.dau_tren > 0.3 },
        { ai: "mau", noi: "Quay lưng lại máy, dang rộng hai tay, ngửa mặt nhìn trời", them: "" },
        { ai: "tho", noi: "Tấm 3. Xoay ngang máy. Người mẫu đứng bên PHẢI khung, nghiêng người, một tay vuốt tóc hoặc đưa tay về phía cụm cây", them: "Chụp hai tấm ngang rồi ghép trên dưới thành một ảnh dọc cũng đẹp." },
        { ai: "tho", noi: "Tấm 4. Tìm lối đi giữa đồng, bước sang TRÁI một bước để lối đi chạy chéo qua khung, bấm 2x", them: "Đường chéo dài dẫn mắt người xem tới người mẫu." },
        { ai: "mau", noi: "Cứ thong thả bước đi trên lối, không cần nhìn máy", them: "" },
        { cuoi: true },
      ], sau: "Đã đủ 4 tấm. Trời nắng gắt thì chụp lúc sáng sớm hoặc chiều muộn cho lúa lên màu đẹp." },    { ma: "goc_ban_an", ten: "5 góc máy ở bàn ăn", mo_ta: "Nhà hàng, bàn nhiều món, chụp cả người lẫn đồ ăn", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", hinh: "goc_ban_an_1", noi: "Góc 1. Thợ chụp ngồi đối diện người mẫu, để 1x. Người mẫu ở giữa, đồ ăn nằm ở phần dưới khung", them: "Góc rộng 0,5x từ xa làm người nhỏ xíu, bàn méo. Người mẫu cầm đũa hoặc thìa đưa lên cạnh mặt, cười với máy.", kiem: K.nua_nguoi },
        { ai: "tho", hinh: "goc_ban_an_2", noi: "Góc 2. Từ chỗ ngồi đối diện, thợ chụp đứng dậy, bước sang PHẢI một bước, giơ máy cao hơn mắt người mẫu. Bàn và đồ ăn nằm bên TRÁI khung, người mẫu nằm bên PHẢI", them: "Người mẫu cầm ly trà đưa lên ngang má, ở phía bàn; tay kia đặt trên mặt bàn. Nghiêng đầu, nhìn máy, cười tươi." },
        { ai: "tho", hinh: "goc_ban_an_3", noi: "Góc 3. Thợ chụp bước tiếp sang PHẢI, tới khi đứng ngang hông người mẫu, bấm nút 2x. Người mẫu nằm nửa PHẢI khung, đồ ăn nằm nửa TRÁI", them: "Người mẫu quay mặt về phía bàn, một tay chống cằm, nhìn xuống đồ ăn và cười.", kiem: (c) => Math.abs(c.m.x_giua - 0.5) > 0.1 },
        { ai: "tho", hinh: "goc_ban_an_4", noi: "Góc 4. Thợ chụp về lại chỗ đối diện, ngả máy ra xa, bấm nút 1,5x, giơ máy cao ngang trán người mẫu", them: "Người mẫu cầm thìa hoặc đũa đưa lên cạnh mặt, nháy mắt.", kiem: K.nua_nguoi },
        { ai: "mau", hinh: "goc_ban_an_5", noi: "Góc 5. Hai tay bưng đĩa món chính, nghiêng mặt đĩa về phía máy, đưa đĩa ra trước", them: "Tấm này cần góc rộng 0,5x: chuyển sang Camera của máy, đặt đĩa ở sáu ô lưới phía dưới, mặt ở phía trên." },
        { cuoi: true },
      ], sau: "Đã đủ 5 góc. Chụp nhanh trước khi đồ ăn nguội; dọn giấy ăn, điện thoại ra khỏi khung." },    { ma: "ghe_da", ten: "6 dáng trên ghế công viên", mo_ta: "Ghế dài ở công viên, vườn, sân trường", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người và cả chiếc ghế, hạ máy ngang ngực người mẫu đang ngồi, bấm nút 2x", them: "Chọn phía có nền cây cỏ xa phía sau cho nền mờ.", kiem: K.may_thang },
        { ai: "mau", hinh: "ghe_da_1", noi: "Dáng 1 trên 6. Ngồi trên ghế, đừng ngồi thẳng hai chân khép. Duỗi một chân chéo sang bên, một tay chống ra sau lên mặt ghế, tay kia đặt lên trước ngực, nghiêng đầu nhìn xuống", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ghe_da_2", noi: "Dáng 2 trên 6. Chụp ngang: đừng ngả lưng vào ghế. Ngồi nhích ra mép ghế, lưng thẳng, hai tay đặt lên đầu gối, ngẩng đầu nhìn ra xa", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ghe_da_3", noi: "Dáng 3 trên 6. Co hai chân lên ghế, ngồi dọc theo ghế. Thẳng lưng lên, một tay đặt lên đầu gối, tay kia đưa lên giữ vành mũ hoặc chạm tóc", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ghe_da_4", noi: "Dáng 4 trên 6. Ra đứng sau lưng ghế, quay lưng về phía ghế và máy; thợ chụp đứng bên mặt ghế. Đừng tựa vào ghế: bước ra một bước, hai tay đưa ra sau đặt lên thành tựa ghế, quay mặt sang một bên cho thấy góc nghiêng, cúi nhìn xuống", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ghe_da_5", noi: "Dáng 5 trên 6. Ngồi ở một đầu ghế, xoay nghiêng so với máy, vắt chéo chân. Tay gần máy đặt lên đùi, tay kia đưa lên đỡ trán hoặc chạm vành mũ, cúi mặt nhìn xuống cười tươi", them: "Thợ chụp lùi xa, đứng ngang với ghế, lấy cả người, cả ghế và bụi hoa hay hàng cây phía trên." },
        { ai: "mau", hinh: "ghe_da_6", noi: "Dáng 6 trên 6. Ngồi tựa người ra sau, khuỷu tay gần máy gác lên thành tựa ghế, bàn tay thả hờ trước người. Tay kia vuốt tóc sau tai, ngẩng mặt nhìn ra xa cười tươi", them: "Túi hoặc mũ đặt trên ghế bên cạnh. Thợ chụp lại gần, đứng chếch một bên, bấm 2x lấy từ gối trở lên." },
        { cuoi: true },
      ], sau: "Tấm nữa: ngồi dọc theo ghế, co gối, hai tay bắt chéo đặt hờ lên đầu gối, ngẩng mặt nhắm mắt cười. Hoặc gối đầu lên cánh tay đặt trên thành ghế, nhắm mắt, thợ chụp lại gần chụp cận. Hoặc đứng cạnh ghế ôm bó hoa, xoay nhẹ cho váy bay." },    { ma: "kien_truc_co", ten: "Kiến trúc cổ, tránh đám đông", mo_ta: "Chùa, lầu, tháp, cổng thành đông người qua lại", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Tấm 1. Đừng đứng thẳng chụp ở 1x, tòa nhà sẽ bé xíu. Lùi lại hai mét, ngồi xổm xuống, hất máy lên, bấm nút 2x", them: "Góc thấp hất lên che bớt người qua lại phía sau và làm tòa nhà cao lớn." },
        { ai: "tho", hinh: "kien_truc_co_1", noi: "Đưa trọn tòa nhà vào khung, đặt người mẫu ở bốn ô lưới góc dưới", them: "Người mẫu đứng nghiêng người, cầm quạt, nón hoặc ly nước trước ngực, nghiêng đầu cười với máy.", kiem: (c) => c.m.dau_tren > 0.3 },
        { ai: "mau", noi: "Tấm 2. Lên đứng trên cầu hoặc bậc thềm, tựa nhẹ vào lan can, cách thợ chụp khoảng năm bước. Cầm quạt hoặc ly nước trước ngực, quay mặt nhìn ra xa", them: "" },
        { ai: "tho", hinh: "kien_truc_co_2", noi: "Bấm nút 3x. Đặt người mẫu ở nửa TRÁI phía dưới khung, mái tòa nhà ở góc trên bên PHẢI", them: "Clip dùng 4x; muốn kéo tòa nhà gần hơn nữa thì chụp bằng Camera của máy.", kiem: (c) => Math.abs(c.m.x_giua - 0.5) > 0.12 },
        { ai: "tho", hinh: "kien_truc_co_3", noi: "Tấm 3. Đi vòng sang bên hông tòa nhà cho vắng người. Thợ chụp ngồi xổm. Người mẫu nằm nửa PHẢI khung, tòa nhà nằm nửa TRÁI", them: "Người mẫu đứng nghiêng, quay mặt nhìn về phía tòa nhà." },
        { ai: "tho", noi: "Tấm nghệ thuật: chuyển sang Camera của máy, bật Chân dung 2x, chạm lấy nét vào tòa nhà để người mẫu mờ nhẹ ở tiền cảnh", them: "App này không làm mờ được nên tấm này phải chụp bằng Camera của máy." },
        { cuoi: true },
      ], sau: "Đã đủ 3 tấm. Chỗ quá đông thì đợi vài giây cho người đi khuất sau lưng người mẫu rồi bấm." },    { ma: "hoa_thap", ten: "Bên luống hoa thấp", mo_ta: "Hoa mọc thấp ven đường, thảm hoa, bồn hoa", kieu: "nua_nguoi",
      buoc: [
        { ai: "mau", hinh: "hoa_thap_1", noi: "Tấm 1. Ngồi xuống sát mép luống hoa, đừng đứng. Hai tay đặt lên gối, ngửa mặt lên, nhắm mắt như đang đón nắng", them: "Đứng chụp ở 1x thì hoa thấp tít dưới chân, chỉ thấy đường đất." },
        { ai: "tho", noi: "Bước sang trái hoặc phải một bước, giơ cao điện thoại chụp chúc xuống, bấm nút 2x, kéo thanh Sáng lên một chút", them: "Góc cao lấp đầy khung bằng hoa, trông như đang ngồi giữa rừng hoa.", kiem: K.nua_nguoi },
        { ai: "tho", hinh: "hoa_thap_2", noi: "Tấm 2. Xoay ngang máy, vẫn 2x. Đặt mặt người mẫu ở một điểm giao lưới, hoa lấp phần còn lại", them: "Người mẫu một tay đưa lên chạm tóc, cười với máy. Chụp thêm tấm nữa tay che miệng cười rồi ghép trên dưới thành một ảnh." },
        { ai: "tho", hinh: "hoa_thap_3", noi: "Tấm 3. Trở lại máy dọc, đứng chếch, giơ cao máy, 2x. Chia khung làm đôi: người một nửa, hoa một nửa", them: "Người mẫu ngồi co gối, duỗi hai tay gác lên gối, nghiêng đầu ngước nhìn máy và cười.", kiem: (c) => Math.abs(c.m.x_giua - 0.5) > 0.1 },
        { ai: "mau", hinh: "hoa_thap_4", noi: "Tấm 4. Luống hoa có khe hở thì đừng bỏ qua. Nằm xuống khe hở đó, một tay đưa lên trán, cười", them: "Đừng nằm đè lên hoa. Thợ chụp đứng thẳng phía trên, chụp thẳng từ trên xuống, để 1x." },
        { cuoi: true },
      ], sau: "Đã đủ 4 tấm. Đội vòng hoa hoặc cài một bông lên tóc cho hợp cảnh." },    { ma: "gian_hoa", ten: "9 dáng bên giàn hoa, tường hoa", mo_ta: "Giàn hoa giấy, tường hoa, con đường hoa", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Cho người mẫu đứng sát giàn hoa để hoa phủ kín nền. Bấm nút 2x, mắt người mẫu ngang vạch lưới ngang thứ nhất", them: "Dáng toàn thân thì lùi ra, hạ máy ngang bụng. Dáng cận mặt thì đưa một chùm hoa sát ống kính làm tiền cảnh mờ.", kiem: K.nua_nguoi },
        { ai: "mau", hinh: "gian_hoa_1", noi: "Dáng 1 trên 9. Đứng nghiêng hẳn người sát giàn hoa, hai tay cầm túi phía trước, ngẩng cằm nhìn lên phía trước", them: "Thợ chụp lùi ra lấy cả người, đứng ngang hông người mẫu. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_2", noi: "Dáng 2 trên 9. Ngồi thấp xuống sát giàn hoa, một bàn tay áp lên má, nghiêng đầu nhìn máy", them: "Thợ chụp lại gần, chụp cận từ ngực trở lên, hơi từ trên xuống, để một chùm hoa che mờ góc khung. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_3", noi: "Dáng 3 trên 9. Bước đi dọc lối hoa, rồi xoay hẳn người lại phía máy, vừa bước vừa cười, tay thả lỏng", them: "Thợ chụp lấy từ đầu gối trở lên, bấm liên tiếp lúc người mẫu vừa xoay lại. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_4", noi: "Dáng 4 trên 9. Đứng lẫn vào giàn hoa, hai tay nâng một chùm hoa sát bên má, nghiêng đầu nhìn máy", them: "Thợ chụp lại gần, chụp cận từ ngực trở lên. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_5", noi: "Dáng 5 trên 9. Ngậm nhẹ một cánh hoa trên môi, hai tay thả lỏng, nhìn thẳng máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_6", noi: "Dáng 6 trên 9. Đứng nghiêng sát hoa, ngửa mặt lên, nhắm mắt lại", them: "Thợ chụp lại gần chụp cận góc nghiêng khuôn mặt, đưa máy sát một chùm hoa để hoa che mờ góc dưới khung. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_7", noi: "Dáng 7 trên 9. Ngồi bệt xuống trước giàn hoa, xòe váy ra quanh người, chắp hai bàn tay áp lên một bên má, nghiêng đầu", them: "Thợ chụp hạ máy ngang mặt người mẫu, lấy cả người và giàn hoa phủ kín phía trên. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_8", noi: "Dáng 8 trên 9. Đứng nghiêng, ngẩng cằm nhìn lên, đưa một tay lên chạm vào chùm hoa phía trên", them: "Thợ chụp lại gần, chụp cận góc nghiêng từ ngực trở lên, lấy cả bàn tay chạm hoa. Chụp xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "gian_hoa_9", noi: "Dáng 9 trên 9. Cầm một cành hoa nhỏ, quay lưng về máy rồi ngoái lại nhìn qua vai", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 9 dáng. Mặc áo váy trắng hoặc màu nhạt thì người nổi hẳn trên nền hoa đậm màu." },
    { ma: "bon_the", ten: "4 bố cục dùng ở đâu cũng được", mo_ta: "Đứng, ngồi, ngồi xổm, nửa người trước quán, góc phố", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Tấm 1, đứng. Hạ máy xuống ngang ngực, để 1x, hơi ngả máy hất lên một chút", them: "Cầm máy cao chụp chúc xuống làm đầu to, chân ngắn." },
        { ai: "mau", noi: "Đứng bắt chéo chân, một tay cầm túi, tay kia đưa lên gần má", them: "Thợ chụp để người mẫu ở hai ô lưới giữa và dưới, mũi chân sát mép dưới của ảnh.", kiem: K.goi_chung },
        { ai: "mau", noi: "Tấm 2, ngồi. Ngồi ở mép ghế, một chân duỗi thẳng đặt chéo, chân còn lại co gập lại", them: "Ngồi khép hai chân thẳng về phía máy làm chân ngắn.", kiem: K.ngoi },
        { ai: "mau", noi: "Tấm 3, ngồi xổm. Xoay nghiêng người, đừng để đầu gối hướng thẳng vào máy. Giữ lưng thẳng, duỗi thẳng tay ra trước gối", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "tho", noi: "Tấm 4, nửa người. Đừng đứng quá gần. Lùi lại một bước cho thấy cả một phần chân, người mẫu ở hai ô lưới giữa và dưới", them: "Cắt ngang hông làm người trông to và nặng." },
        { ai: "mau", noi: "Co một chân ra sau, nghiêng đầu nhẹ, một tay thả lỏng", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 4 tấm. Bốn bố cục này dùng lại được ở quán, góc phố, trước cửa kính." },
    { ma: "nam_cong_trinh", ten: "5 bố cục với công trình nổi tiếng", mo_ta: "Nhà thờ, tháp, tòa nhà đẹp, quảng trường đông người", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Tấm 1, chỗ đông người. Hạ máy thấp hất lên, bấm nút 2x. Chia đôi khung: công trình một nửa, người mẫu một nửa", them: "Góc thấp giấu bớt người qua lại ở phía sau." },
        { ai: "tho", noi: "Tấm 2, lấy trọn công trình. Mở góc rộng 0,8x bằng Camera của máy, đặt người mẫu vào hai ô lưới dưới cùng", them: "App không có góc rộng; không mở được thì lùi ra xa ở 1x. Người mẫu đưa một tay về phía máy." },
        { ai: "tho", noi: "Tấm 3, chụp ngồi. Người mẫu ngồi ghế, đưa máy ngang tầm mắt, bấm nút 1,5x. Công trình ở góc trên một bên, người mẫu ở góc dưới bên kia", them: "Công trình và người nằm trên một đường chéo." },
        { ai: "tho", noi: "Tấm 4, nửa người. Bấm nút 2x, đặt người mẫu ở một phần ba khung, công trình lấp phần còn lại", them: "Clip dùng 2,5x. Người mẫu đứng nghiêng, ngước nhìn lên công trình.", kiem: (c) => Math.abs(c.m.x_giua - 0.5) > 0.1 },
        { ai: "tho", noi: "Tấm 5. Mở chế độ Chân dung 2x trong Camera của máy, đặt người mẫu vào bốn ô lưới ở góc dưới, công trình ở góc trên bên kia", them: "App không làm mờ được nên tấm này chụp bằng Camera của máy. Người mẫu quay mặt đi, nhìn về phía nắng." },
        { cuoi: true },
      ], sau: "Đã đủ 5 tấm. Mặc màu ấm hoặc màu tương phản với công trình cho người nổi lên." },
    { ma: "rung_la", ten: "6 dáng trong công viên nhiều lá", mo_ta: "Công viên, hàng cây lá vàng lá đỏ", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Chọn nền là tán lá ở xa phía sau, bấm nút 2x hoặc 3x, lại gần cho người mẫu lấp nửa khung", them: "Nền càng xa người thì càng gọn. Áo màu nổi như đỏ làm người bật khỏi nền lá.", kiem: K.nua_nguoi },
        { ai: "mau", noi: "Dáng 1 trên 6. Ngồi xuống thảm lá, quay lưng chéo về máy, cúi mặt nhìn qua vai", them: "Cài vài chiếc lá lên tóc. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 2 trên 6. Đứng nghiêng, vai hướng về máy, ngước mắt nhìn lên tán lá", them: "Tấm nữa giữ nguyên người, chỉ quay mặt nhìn máy qua vai." },
        { ai: "mau", noi: "Dáng 3 trên 6. Chồm người tới trước, nghiêng đầu, một tay cầm chiếc lá đưa sát cằm, mắt liếc lên", them: "Có mũ thì đội vào. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 4 trên 6. Đứng thẳng, một tay luồn vào tóc trên đỉnh đầu, cúi mặt nhìn xuống", them: "Tấm nữa giữ tay trên tóc, ngẩng lên nhìn máy và cười." },
        { ai: "mau", noi: "Dáng 5 trên 6. Nằm nghiêng xuống thảm lá, một tay vòng lên đầu, nhìn máy", them: "Thợ chụp xoay ngang máy, hạ máy sát đất để thấy tán lá phía sau." },
        { ai: "tho", noi: "Dáng 6 trên 6. Lùi thật xa, để 1x, lấy trọn cây lớn. Người mẫu đứng nhỏ ở góc dưới một bên, thong thả bước", them: "Cành cây vươn ngang phía trên làm thành khung tự nhiên." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Phủi lá, xem chỗ nằm có sạch và khô không trước khi chụp dáng 5. Có ghế gỗ thì xem thêm kiểu 6 dáng trên ghế công viên." },
    { ma: "thu_cong_vien", ten: "5 dáng ở công viên mùa thu", mo_ta: "Công viên có cây, bãi cỏ, ghế gỗ; đứng, ngồi ghế, ngồi cỏ", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Chọn nền là hàng cây ở xa phía sau, dựng thẳng máy", them: "Dáng 1 và 4 lùi xa lấy cả người; dáng 2, 3, 5 bấm nút 2x và lại gần lấy nửa người." },
        { ai: "mau", hinh: "thu_cong_vien_1", noi: "Dáng 1 trên 5. Đứng cả người, đừng đứng thẳng đơ. Khoanh hai tay trước ngực, kiễng một chân, nghiêng mặt nhìn về phía xa", them: "Thợ chụp lùi xa lấy từ đầu đến chân. Bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "thu_cong_vien_2", noi: "Dáng 2 trên 5. Ngồi ghế gỗ, đừng thu mình lại. Vắt chéo chân, một tay duỗi ra chạm túi xách đặt bên cạnh, tay kia đặt lên đầu gối, nghiêng đầu nhìn máy", them: "Thợ chụp bấm nút 2x. Bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "thu_cong_vien_3", noi: "Dáng 3 trên 5. Quay lưng chéo về máy rồi ngoái lại: đừng chỉ quay cái đầu, đưa vai xoay trước để cả thân trên xoay theo, nghiêng đầu cười với máy", them: "Thợ chụp hạ máy thấp ngang hông, hơi ngước lên để tán lá làm nền." },
        { ai: "mau", hinh: "thu_cong_vien_4", noi: "Dáng 4 trên 5. Ngồi xuống cỏ, đừng đổ người về phía trước. Ngả người ra sau, một tay chống ra sau, hai chân duỗi một trước một sau, ngửa đầu nhắm mắt", them: "Thợ chụp lùi xa, hạ máy thấp, lấy cả người nằm ngang khung và hàng cây phía trên." },
        { ai: "mau", hinh: "thu_cong_vien_5", noi: "Dáng 5 trên 5. Cầm một chiếc lá. Xoay nghiêng người 45 độ, giơ lá lên cao, tay kia đặt thấp hơn đỡ khuỷu tay, ngửa đầu nhìn vào chiếc lá", them: "Thợ chụp bấm nút 2x, lấy từ đùi trở lên, chừa chỗ phía trên cho chiếc lá." },
        { cuoi: true },
      ], sau: "Đã đủ 5 dáng. Áo màu nổi như đỏ làm người bật khỏi nền lá vàng." },
    { ma: "loi_di", ten: "3 cách chụp trên lối đi dài", mo_ta: "Con đường, lối đi bộ dài có hàng cây hai bên", kieu: "toan_than", cao_min: 0.2,
      buoc: [
        { ai: "tho", noi: "Gặp lối đi đẹp thì đừng đứng xa chụp chính diện ở 1x. Bấm nút 2x", them: "Chụp 1x từ xa làm người bé tí, lối đi chiếm hết khung." },
        { ai: "tho", hinh: "loi_di_1", noi: "Cách 1. Đặt người mẫu vào hai ô lưới giữa phía dưới, bàn chân chạm sát mép dưới khung", them: "Chân chạm mép dưới làm chân trông dài hơn. Người mẫu đứng quay mặt về máy, hai tay khoanh hờ ngang eo, nghiêng đầu cười tươi." },
        { ai: "mau", hinh: "loi_di_2", noi: "Cách 2. Ngồi xuống giữa lối đi, xoay ngang người so với máy, co hai gối. Một tay duỗi đặt lên gối, tay kia chống cằm, nhìn ra xa và cười tươi", them: "Thợ chụp hạ điện thoại xuống thấp ngang người mẫu, bấm 4x, đưa người vào giữa khung rồi chụp." },
        { ai: "tho", hinh: "loi_di_3", noi: "Cách 3. Muốn thấy chiều sâu lối đi: nâng điện thoại lên cao, bấm 2x, đặt người mẫu vào bốn ô lưới góc dưới bên trái", them: "Người mẫu đứng thẳng, hai tay cầm túi phía trước, quay mặt nhìn về phía cuối lối đi và cười tươi. Lối đi chạy chéo từ người mẫu lên góc trên bên kia. Chụp 1x ở đây làm lối đi bị méo." },
        { cuoi: true },
      ], sau: "Đã đủ 3 cách. Nhớ: luôn bấm 2x trở lên khi chụp trên lối đi dài." },
    { ma: "bai_bien", ten: "7 kiểu chụp ở bãi biển", mo_ta: "Bờ biển, bờ hồ rộng, trời nhiều mây", kieu: "toan_than", cao_min: 0.2,
      buoc: [
        { ai: "tho", noi: "Dựng thẳng máy, bật lưới 9 ô. Giữ đường chân trời nằm ngang", them: "Mỗi kiểu dưới đây đặt người vào số ô lưới khác nhau." },
        { ai: "mau", hinh: "bai_bien_1", noi: "Kiểu 1 trên 7, chụp từ phía sau. Quay lưng về máy, nhìn ra biển, giơ một tay lên cao", them: "Thợ chụp đặt người vào hai ô lưới giữa phía dưới, trời chiếm phần trên." },
        { ai: "tho", hinh: "bai_bien_2", noi: "Kiểu 2 trên 7, toàn thân. Lùi xa cho người nhỏ lại, chừa khoảng trống: trời và biển chiếm hai phần ba khung", them: "Người mẫu bước chậm về phía máy, một tay đưa lên chạm má, cười tươi." },
        { ai: "mau", hinh: "bai_bien_3", noi: "Kiểu 3 trên 7, bán thân. Đứng xoay nghiêng, một tay giơ cao ra phía biển, tay kia vươn về phía máy như mời gọi, nghiêng đầu nhìn máy cười tươi", them: "Thợ chụp đặt người vào bốn ô lưới phía dưới bên trái." },
        { ai: "tho", hinh: "bai_bien_4", noi: "Kiểu 4 trên 7, cận cảnh. Bấm nút 3x, lấy từ eo trở lên", them: "Người mẫu quay lưng chéo về máy, quay mặt nghiêng ra biển, cười tươi, để gió thổi tóc bay." },
        { ai: "tho", hinh: "bai_bien_5", noi: "Kiểu 5 trên 7, tạo cảm giác thoáng. Đặt người gọn trong nửa khung bên trái, nửa bên phải chỉ có biển và trời", them: "Lấy từ gối trở lên. Người mẫu quay lưng về máy, tay buông tự nhiên, quay mặt nghiêng nhìn ra biển, cười tươi." },
        { ai: "mau", hinh: "bai_bien_6", noi: "Kiểu 6 trên 7. Ngồi lên tảng đá sát bờ, xoay ngang người so với máy. Hai chân duỗi ra trước, một tay đặt lên đá, ngẩng mặt nhìn ra biển cười tươi", them: "Thợ chụp đặt người vào sáu ô lưới phía dưới, hạ máy thấp." },
        { ai: "tho", hinh: "bai_bien_7", noi: "Kiểu 7 trên 7, ảnh kể chuyện. Xoay ngang điện thoại, chụp hai tấm có biển và trời trải rộng", them: "Tấm một: người mẫu ngửa mặt lên trời, hai tay duỗi ra sau đón gió. Tấm hai: lại gần, người mẫu ngoái mặt nghiêng qua vai cười tươi. Ghép trên dưới thành một ảnh." },
        { cuoi: true },
      ], sau: "Đã đủ 7 kiểu. Ra biển chọn giờ nắng dịu, đứng xa mép sóng cho an toàn." },
    { ma: "goc_cay", ten: "6 dáng bên gốc cây to", mo_ta: "Toàn thân, đứng cạnh thân cây lớn ở công viên", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Lùi ra lấy cả người từ đầu đến chân, thân cây nằm bên PHẢI khung, bấm nút 2x, dựng thẳng máy", them: "Nền là bãi cỏ và hàng cây ở xa phía sau." },
        { ai: "mau", hinh: "goc_cay_1", noi: "Dáng 1 trên 6. Một tay vịn thân cây ngang vai, ngả người và nghiêng đầu ra phía ngoài. Chân xa cây đá chéo qua trước chân trụ về phía cây, tay kia dang ra, nhìn máy cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "goc_cay_2", noi: "Dáng 2 trên 6. Đứng cách cây một chút, giơ tay gần cây lên cao quá đầu, đặt lòng bàn tay vào thân cây. Tay kia đút túi quần, chân xa cây bắt chéo ra trước, nhón gót, nhìn máy cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "goc_cay_3", noi: "Dáng 3 trên 6. Một tay đặt lên thân cây ngang vai, co một chân đá gót ra sau cao ngang gối. Tay kia thả ra ngoài, xòe nhẹ ngang hông, cúi nhìn xuống bàn tay đó và cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "goc_cay_4", noi: "Dáng 4 trên 6. Một tay vịn thân cây ngang vai, ngả người và nghiêng đầu ra phía ngoài. Chân xa cây duỗi chéo ra ngoài, tay kia giơ chữ V cạnh má, nhìn máy cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "goc_cay_5", noi: "Dáng 5 trên 6. Xoay nghiêng người, tựa lưng vào thân cây, co một chân đạp bàn chân lên thân cây ngang gối. Khoanh tay trước ngực, ngẩng mặt đón nắng, cười tươi", them: "Tấm nữa: một tay thả xuống chạm đầu gối chân co, tay kia đút túi quần, nhìn máy cười." },
        { ai: "mau", hinh: "goc_cay_6", noi: "Dáng 6 trên 6. Tựa lưng vào thân cây, một tay đút túi quần, tay kia đưa lên cao qua đầu, ngửa lòng bàn tay. Bắt chéo chân, ngẩng mặt về phía tay giơ, cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Xem thân cây có kiến, nhựa cây không trước khi tựa." },
    { ma: "bien_hoa", ten: "6 dáng giữa biển hoa", mo_ta: "Cánh đồng hoa cao ngang hông, vườn hoa rộng", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Người mẫu đứng giữa vườn hoa. Hạ máy ngang ngọn hoa, bấm nút 2x hoặc 3x, để vài bông sát ống kính che phần dưới khung", them: "Hoa ở trước, người ở giữa, hàng cây ở sau: ảnh có ba lớp. Đi theo lối có sẵn, đừng giẫm lên hoa.", kiem: K.nua_nguoi },
        { ai: "mau", noi: "Dáng 1 trên 6. Dang rộng hai tay, nghiêng đầu cười với máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 2 trên 6. Hai tay để trước ngực, ngẩng mặt lên đón nắng", them: "Có mũ thì đội vào. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 3 trên 6. Quay lưng lại, rồi xoay người về nhìn ống kính", them: "Thợ chụp bấm liên tiếp lúc tóc và váy đang bay." },
        { ai: "mau", noi: "Dáng 4 trên 6. Nhắm mắt, ngửa nhẹ mặt như đang ngửi hương hoa, một tay đưa lên gần vai", them: "Tay kia cầm mũ để trước bụng. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 5 trên 6. Quay lưng về máy, rồi ngoái đầu lại cười", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 6 trên 6. Giơ cao một tay cầm mũ, tay kia dang ra, bước tới trước", them: "Thợ chụp chừa chỗ phía trên cho cánh tay, bấm liên tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Hoa thấp dưới đầu gối thì dùng kiểu Bên luống hoa thấp." },
    { ma: "truoc_quan", ten: "6 dáng đứng trước cửa quán", mo_ta: "Toàn thân, trước cửa quán, bảng hiệu đẹp", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Để 1x, lùi ra cho thấy cả người và trọn bảng hiệu phía trên. Người mẫu đứng gần giữa, mũi chân sát mép dưới của ảnh", them: "Bảng hiệu, cửa và bàn ghế cho biết đang ở quán nào. Chân sát mép dưới trông dài hơn.", kiem: K.ca_nguoi },
        { ai: "mau", noi: "Dáng 1 trên 6. Hai tay cầm hai bên váy xòe nhẹ ra, bắt chéo chân, mũi chân trước chạm đất, nhìn máy", them: "Mặc quần thì thả hai tay tách khỏi thân. Thợ chụp bấm chụp, xong bấm Xong, tiếp.", kiem: K.goi_chung },
        { ai: "mau", noi: "Dáng 2 trên 6. Hai tay cầm túi trước ngực, đứng một chân, chân kia gập gót ra phía sau sang bên, nghiêng đầu cười", them: "Đứng cho vững rồi mới nhấc chân. Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 3 trên 6. Một tay cầm lọn tóc kéo nhẹ sang bên, tay kia giữ vạt váy, co một gối lên phía trước", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 4 trên 6. Hai tay duỗi thẳng xuống, cổ tay bẻ nhẹ, gập một chân ra phía sau, nghiêng người và đầu cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", noi: "Dáng 5 trên 6. Một tay chạm má, tay kia cầm vạt váy, bắt chéo chân", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp.", kiem: K.tay_len },
        { ai: "mau", noi: "Dáng 6 trên 6. Hai tay chống hông, co một gối lên, chân trụ đứng thẳng, nhìn máy", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Chân luôn một thẳng một co hoặc bắt chéo, đừng đứng hai chân song song." },
    { ma: "dan_mat", ten: "5 bố cục dẫn mắt vào người", mo_ta: "Con đường, lan can, sân ga, cửa, khung cửa sổ", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Tấm 1, người ở cuối đường dẫn. Tìm lề đường, lan can, vạch kẻ. Đứng sao cho các đường đó chạy về phía người mẫu", them: "Mắt người xem đi theo đường và dừng ở người mẫu. Người mẫu một tay chạm cổ, nhìn máy." },
        { ai: "tho", noi: "Tấm 2, người ở đầu đường dẫn. Người mẫu đứng gần máy, đường chạy từ người ra xa phía sau", them: "Người mẫu quay mặt nghiêng, nhắm mắt hoặc nhìn ra xa: ảnh trông lặng và cô đơn." },
        { ai: "tho", noi: "Tấm 3, người ở giữa đường dẫn. Lùi xa, cho lan can hoặc con dốc chạy chéo qua khung, người mẫu ở giữa đường đó", them: "Người mẫu tựa lan can hoặc bước đi. Hợp với ảnh đang làm một việc gì đó." },
        { ai: "mau", noi: "Tấm 4, mảng che. Nép sau cánh cửa hoặc mép tường, chỉ ló nửa khuôn mặt, nhìn máy", them: "Thợ chụp để cánh cửa chiếm khoảng nửa khung. Khoảng còn lại hẹp nên mắt dồn vào người." },
        { ai: "tho", noi: "Tấm 5, khung trong khung. Đứng trong chỗ tối chụp ra ô cửa sáng, người mẫu nghiêng mặt đứng gọn trong ô cửa", them: "Muốn ảnh mơ màng thì đưa một chùm lá, chùm hoa sát ống kính cho mờ quanh khung." },
        { cuoi: true },
      ], sau: "Đã đủ 5 tấm. Nền rối quá thì cho người mẫu mặc màu nổi hẳn so với xung quanh." },
    { ma: "di_cafe", ten: "6 dáng khi đi cà phê", mo_ta: "Quán có sân vườn, hiên, ghế tựa, bậc đá, bàn thấp", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Chọn góc có cây, tường đá hoặc hiên nhà phía sau chỗ ngồi, dựng thẳng máy", them: "Dáng 1, 3, 5, 6 lùi ra lấy cả người. Dáng 2, 4 lại gần, lấy từ gối trở lên.", kiem: K.may_thang },
        { ai: "mau", hinh: "di_cafe_1", noi: "Dáng 1 trên 6. Ngồi lên bậc đá hoặc ghế thấp, xoay người chéo so với máy. Hai tay thả vào lòng, một gối co cao, chân kia duỗi nhẹ xuống bậc dưới, nghiêng đầu nhìn sang một bên và cười tươi", them: "Thợ chụp lùi ra, lấy cả người và bậc đá. Túi xách đặt cạnh bên." },
        { ai: "mau", hinh: "di_cafe_2", noi: "Dáng 2 trên 6. Ngồi ghế tựa, vắt chéo chân cho gối trên nhô cao. Một tay duỗi thẳng chống xuống mặt ghế bên cạnh, người hơi nghiêng về tay đó, tay kia cầm ly ngang ngực, cúi nhìn ly và cười", them: "Thợ chụp lại gần, lấy từ gối trở lên." },
        { ai: "mau", hinh: "di_cafe_3", noi: "Dáng 3 trên 6. Ngồi nghiêng trên ghế, bắt chéo chân, chân dưới duỗi dài ra. Một khuỷu tay gác lên lưng ghế, bàn tay chạm tóc trên đầu, tay kia cầm ly đặt lên đùi, nhìn máy cười", them: "Thợ chụp đứng chếch phía trước, lấy cả người và chiếc ghế." },
        { ai: "mau", hinh: "di_cafe_4", noi: "Dáng 4 trên 6. Đứng cạnh ghế, một tay vịn hờ lên lưng ghế, đầu gối hơi chùng. Tay kia đưa lên chạm tóc bên thái dương, nghiêng đầu, cúi nhìn xuống và cười", them: "Chỉ vịn hờ, đừng dồn cả người lên ghế. Thợ chụp lại gần, lấy từ gối trở lên." },
        { ai: "mau", hinh: "di_cafe_5", noi: "Dáng 5 trên 6. Ngồi xuống bậc hiên hoặc đệm thấp, xoay ngang so với máy, tựa một khuỷu tay lên chiếc bàn thấp phía sau, bàn tay ấy thả hờ trên đùi. Co hai gối, tay kia duỗi dài đặt lên gối, ngửa đầu nhắm mắt cười", them: "Xem bàn có vững không trước khi tựa. Thợ chụp đứng ngang, lùi ra lấy cả người và hiên nhà." },
        { ai: "mau", hinh: "di_cafe_6", noi: "Dáng 6 trên 6. Đứng thẳng lưng, một chân bước chéo sang trước chân kia. Hai tay đưa lên ôm sau gáy, khuỷu tay mở rộng, nghiêng đầu và nửa thân trên sang một bên, nhắm mắt cười", them: "Thợ chụp lùi ra lấy cả người tới mũi giày, chừa khoảng trống phía trên đầu và khuỷu tay." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Mặc áo sẫm với quần hoặc váy sáng màu cho người nổi trên nền cây." },
    { ma: "den_chua", ten: "5 dáng ở đền chùa", mo_ta: "Sân đền, chùa có lan can gỗ, lan can đá, bậc thềm, cổng", kieu: "nua_nguoi",
      buoc: [
        { ai: "tho", noi: "Đứng thấp hơn người mẫu một chút, hơi ngước máy lên để lấy được mái đền phía sau", them: "Mái đền nằm ở phía trên khung. Dáng 1 đến 3 lại gần; dáng 4, 5 lùi ra lấy cả người." },
        { ai: "mau", hinh: "den_chua_1", noi: "Dáng 1 trên 5. Đứng tựa lưng vào lan can gỗ, mặt hướng về máy. Một tay duỗi ngang đặt lên lan can, tay kia cầm túi thả xuống. Co một chân, bàn chân gác lên thanh dưới, nhìn máy cười tươi", them: "Thợ chụp lấy từ dưới gối trở lên cho thấy chân co." },
        { ai: "mau", hinh: "den_chua_2", noi: "Dáng 2 trên 5. Đứng trước lan can đá, người xoay chéo. Một tay đút túi áo, tay kia đưa lên chạm cổ áo, nghiêng đầu nhìn máy cười tươi", them: "Túi xách treo ở cổ tay bên đút túi." },
        { ai: "mau", hinh: "den_chua_3", noi: "Dáng 3 trên 5. Đứng thẳng, hai tay thả dài, cùng cầm quai túi xách phía trước, nhìn thẳng vào máy thật đoan trang, cười tươi", them: "Dáng nghiêm trang hợp với nơi thờ tự." },
        { ai: "mau", hinh: "den_chua_4", noi: "Dáng 4 trên 5. Tựa lưng vào lan can đá. Một tay đưa nhẹ ra sau đặt lên lan can, tay kia cầm túi thả xuống. Co một chân, tì gót vào chân lan can, hơi nghiêng đầu nhìn máy cười tươi", them: "Thợ chụp lùi xa, lấy cả người và ngọn tháp hoặc cây cổ thụ phía sau." },
        { ai: "mau", hinh: "den_chua_5", noi: "Dáng 5 trên 5. Đứng giữa lối đá trước cổng, hai chân khép. Một tay nắm cổ áo, tay kia cầm túi thả xuống, mắt nhìn sang bên cạnh cười tươi", them: "Thợ chụp lùi xa, đặt người ở giữa khung, bậc thềm và cổng ở phía sau." },
        { cuoi: true },
      ], sau: "Đã đủ 5 dáng. Ở đền chùa nên mặc kín đáo, giữ yên lặng, không leo trèo lên lan can." },
    { ma: "goc_may_dung", ten: "5 khẩu quyết đứng theo góc máy", mo_ta: "Đứng trên đường, lối đi; đổi dáng theo từng góc máy", kieu: "toan_than",
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người, từ đầu đến chân, dựng thẳng máy", them: "Mỗi góc máy có một câu dễ nhớ. Thợ chụp đổi góc, người mẫu đổi dáng theo.", kiem: K.ca_nguoi },
        { ai: "mau", hinh: "goc_may_dung_1", noi: "Dáng 1 trên 5. Chụp chính diện thì cúi đầu. Đứng đối mặt với máy, khép hai chân, hai bàn chân sát nhau. Một tay vòng ngang bụng đỡ khuỷu tay kia, ngón tay kia chạm nhẹ má gần cằm, cúi mặt nhìn xuống cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "goc_may_dung_2", noi: "Dáng 2 trên 5. Chụp nghiêng thì ngẩng đầu. Xoay ngang người so với máy, chân phía gần máy chùng gối, kiễng mũi chân. Tay phía gần máy đút túi quần, tay kia đưa lên chạm tóc trên trán, ngẩng cằm nhìn lên cười tươi", them: "" },
        { ai: "mau", hinh: "goc_may_dung_3", noi: "Dáng 3 trên 5. Chụp sau lưng thì ngoái đầu. Quay lưng về máy, người hơi xoay chéo sang một bên, hai chân khép thẳng, tay buông tự nhiên, ngoái mặt qua vai nhìn máy cười tươi", them: "Xoay cả vai theo, đừng chỉ quay cái đầu." },
        { ai: "mau", hinh: "goc_may_dung_4", noi: "Dáng 4 trên 5. Góc thấp thì người vươn ra trước. Thợ chụp hạ máy xuống ngang gối. Người mẫu chùng một gối, kiễng mũi chân đó, một tay đặt lên đùi sát trên gối, tay kia đặt ở hông, nghiêng thân trên vươn chéo về phía máy, nhìn máy cười tươi", them: "Vươn người về máy để đầu không bị nhỏ khi chụp từ dưới lên." },
        { ai: "mau", hinh: "goc_may_dung_5", noi: "Dáng 5 trên 5. Góc cao thì ngửa đầu ra sau. Thợ chụp giơ máy cao hơn đầu. Người mẫu bắt chéo chân, một tay đút túi quần, tay kia ngửa lòng bàn tay ngang vai, đầu nghiêng về phía tay ngửa, ngửa mặt lên nhìn máy cười tươi", them: "Ngửa mặt lên để máy thấy rõ mặt, không chỉ thấy đỉnh đầu." },
        { cuoi: true },
      ], sau: "Đã đủ 5 dáng. Nhớ gọn: chính diện cúi đầu, nghiêng ngẩng đầu, sau lưng ngoái đầu, góc thấp vươn tới, góc cao ngửa mặt." },
    { ma: "ngoi_chan_dai", ten: "6 dáng ngồi trên bệ, bậc, tảng đá", mo_ta: "Bệ, bậc thềm, bờ kè, tảng đá, mép bồn cây cao ngang ghế; dáng cho chân dài", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Lùi ra cho thấy cả người, hạ máy xuống ngang ngực người mẫu đang ngồi, dựng thẳng máy", them: "Chân duỗi về góc dưới khung giống hình mẫu, chân trông dài hẳn ra. Mũi chân nằm gần mép dưới, đừng cắt mất bàn chân.", kiem: K.may_thang },
        { ai: "mau", hinh: "ngoi_chan_dai_1", noi: "Dáng 1 trên 6. Đừng ngồi thẳng, hai gối chụm về máy. Xoay người chéo ra ngoài, một chân duỗi dài theo đường chéo, chân kia vắt qua trên, cẳng chân dựng thẳng, mũi chân hướng về máy. Một tay chống ra sau, tay kia chạm vành mũ hoặc tóc, cúi nhìn xuống cười tươi", them: "Thợ chụp bấm chụp, xong bấm Xong, tiếp." },
        { ai: "mau", hinh: "ngoi_chan_dai_2", noi: "Dáng 2 trên 6. Ngồi sát mép bệ, một tay chống xuống mặt bệ phía sau, tay kia thả thẳng cạnh gối. Một chân duỗi dài về góc chéo trước mặt, chân kia co lên gác ngang qua gối chân duỗi, móc mũi chân lên, nhìn vào máy cười tươi", them: "Chỉ ngồi ở mép để đùi không bị ép bè ra." },
        { ai: "mau", hinh: "ngoi_chan_dai_3", noi: "Dáng 3 trên 6. Vắt chân, duỗi cả hai chân chéo sang góc dưới bên kia của khung. Hai tay thả thẳng về phía ngược với chân, bàn tay chồng hờ bên cạnh đùi, cúi nhìn xuống phía tay cười tươi", them: "Tay thả thẳng che bớt phần đùi, trông thon gọn hơn." },
        { ai: "mau", hinh: "ngoi_chan_dai_4", noi: "Dáng 4 trên 6. Vắt chân rồi duỗi cả hai ra theo đường chéo, nhấc chân phía trên lên cao một chút. Một tay chống ra sau, tay kia duỗi thẳng xuôi theo chân, chạm nhẹ dưới gối, cúi nhìn xuống cười tươi", them: "Nhấc chân lên để bắp chân, đùi không bị ép vào nhau." },
        { ai: "mau", noi: "Dáng 5 trên 6. Một chân co, một chân duỗi. Nghiêng người ra trước, cẳng tay gác lên gối co, tay kia đặt lên đùi, nhìn máy cười tươi", them: "Hợp khi ngồi trên tảng đá, gốc cây. Thợ chụp lấy cả tảng đá và mũi chân." },
        { ai: "mau", noi: "Dáng 6 trên 6. Một chân co, một chân duỗi. Một tay chống lên mặt đá phía sau, tay kia đưa lên trán như che nắng, nghiêng đầu cười tươi", them: "Tấm nữa giữ dáng, ngước mắt nhìn lên tán cây." },
        { cuoi: true },
      ], sau: "Đã đủ 6 dáng. Xem mặt đá, mặt bệ có khô, sạch và vững không trước khi ngồi. Mang bốt hoặc giày cùng màu với quần, tất thì chân trông liền và dài hơn." },
    { ma: "nui_ho", ten: "3 bố cục bên hồ nước, núi", mo_ta: "Hồ dưới chân núi, núi tuyết, hồ trên cao, suối rộng", kieu: "toan_than", cao_min: 0.2,
      buoc: [
        { ai: "tho", noi: "Gặp hồ nước dưới chân núi thì đừng đứng gần chụp thẳng ngay", them: "Đứng gần thì người che mất mặt hồ. Mỗi tấm dưới đây có chỗ đứng khác nhau." },
        { ai: "tho", noi: "Tấm 1, chia đôi núi và hồ. Lùi ra xa năm mét, giơ cao điện thoại, bấm 1x. Nửa trên là núi, nửa dưới là mặt hồ, đặt người nằm gọn trong phần mặt hồ", them: "Giơ cao máy thì mặt hồ mới hiện rộng ra sau lưng người mẫu. Người mẫu bước đi ngang khung, ngẩng mặt cười." },
        { ai: "tho", noi: "Tấm 2, chia ba. Ngồi xổm xuống, bấm 1x, lấy trời, núi và hồ mỗi phần một dải ngang. Đặt người vào hai ô lưới giữa và dưới, lấy cả bàn chân", them: "Ngồi thấp để có thêm bầu trời, đầu người mẫu nổi trên nền núi. Người mẫu đứng nghiêng, gác gậy hoặc khăn lên vai, tay kia thả lỏng, quay mặt cười." },
        { ai: "tho", noi: "Tấm 3, mặt hồ làm phông nền. Lùi ra xa năm mét, bấm 3x kéo lại gần, lấy từ đùi trở lên cho mặt hồ phủ kín phía sau", them: "Clip dùng 4x; app có 3x, muốn 4x thì chụp bằng Camera của máy. Người mẫu đứng nghiêng, một tay nắm quai ba lô, quay mặt nhìn ra hồ cười." },
        { cuoi: true },
      ], sau: "Tấm nữa bằng Camera của máy: bấm 0,5x, xoay ngang điện thoại, giơ cao chụp xuống; người mẫu đứng cách một sải tay ở vạch một phần ba, một tay vươn về ống kính, tay kia dang ra sau. Đứng xa mép nước, mép băng." },
    { ma: "cho_tet", ten: "8 dáng áo dài ở chợ Tết", mo_ta: "Chợ hoa, chợ Tết, gian hàng nhiều màu; áo dài, khăn vuông, kính mát", kieu: "toan_than", cao_min: 0.3,
      buoc: [
        { ai: "tho", noi: "Chọn gian hàng nhiều màu làm nền, cho người mẫu đứng cách gian hàng vài bước, bấm nút 2x", them: "Nền xa và zoom 2x thì hàng hóa mờ bớt, áo dài nổi lên. Đạo cụ: khăn vuông, kính mát, một món dài cầm tay như ống tre, cây quạt, cành hoa." },
        { ai: "mau", noi: "Dáng 1 trên 8. Ngồi xuống, một gối dựng, một gối hạ sát đất. Một tay chống lên cây dài dựng bên cạnh, tay kia kéo kính xuống mũi, nhìn máy qua vành kính cười tươi", them: "Thợ chụp ngồi thấp ngang người mẫu, lấy cả người." },
        { ai: "mau", noi: "Dáng 2 trên 8. Đứng chống một tay lên cây dài, bước một chân lên trước, chồm nhẹ người tới. Tay kia chạm gọng kính, nghiêng đầu cười với máy", them: "Thợ chụp lại gần, lấy từ gối trở lên." },
        { ai: "mau", noi: "Dáng 3 trên 8. Trùm khăn hờ lên đầu, hai tay cầm hai góc khăn kéo rộng ra hai bên ngang vai. Co một chân đá gót ra sau, cười tươi", them: "Thợ chụp lùi ra lấy cả người." },
        { ai: "mau", noi: "Dáng 4 trên 8. Một tay cầm cây dài đưa chéo trước người, tay kia che miệng cười, quay mặt nhìn theo cây như vừa thấy chuyện vui", them: "Thợ chụp lấy từ gối trở lên." },
        { ai: "mau", noi: "Dáng 5 trên 8. Gác cây dài lên vai, tay kia nắm góc khăn trước ngực. Bước một chân chéo ra trước, chùng gối, cười với máy", them: "Thợ chụp lùi ra lấy cả người." },
        { ai: "mau", noi: "Dáng 6 trên 8. Tháo kính, khoác khăn qua hai vai, hai tay cầm hai đầu khăn trước bụng. Quay mặt nhìn sang bên cười tươi", them: "Thợ chụp lại gần, lấy từ đùi trở lên." },
        { ai: "mau", noi: "Dáng 7 trên 8. Đứng thẳng, một tay cầm cây dài chếch xuống, tay kia chống hông, khuỷu tay mở ra, cười với máy", them: "Thợ chụp lùi ra lấy cả người." },
        { ai: "mau", noi: "Dáng 8 trên 8. Đưa cây dài chỉ thẳng về phía máy, tay kia nắm nhẹ tà áo, co một gối, cười tươi", them: "Tấm nữa: thu cây về tựa lên vai, tay kia chống hông, liếc nhìn sang bên. Thợ chụp lấy từ gối trở lên." },
        { cuoi: true },
      ], sau: "Đã đủ 8 dáng. Chợ đông thì chụp nhanh, xin phép chủ gian hàng trước và đừng đứng chắn lối đi." },
    { ma: "chup_tuyet", ten: "9 dáng chơi tuyết", mo_ta: "Bãi tuyết, rừng tuyết, du lịch mùa đông", kieu: "toan_than", cao_min: 0.25,
      buoc: [
        { ai: "tho", noi: "Chọn chỗ tuyết sạch chưa có dấu chân, phía sau là trời xanh hoặc rừng cây. Để nắng chiếu vào mặt người mẫu, tránh bóng của thợ chụp lọt vào khung", them: "Tuyết trắng dễ làm mặt bị tối: chạm vào mặt người mẫu hoặc bấm Sáng theo mặt. Mặc áo màu hồng, đỏ cho nổi trên nền trắng." },
        { ai: "mau", noi: "Dáng 1 trên 9. Thợ chụp ngồi xuống, lùi xa. Người mẫu dang hai tay, tay bên TRÁI khung giơ chếch lên cao, đá mạnh tuyết chếch về phía máy, cười to", them: "Bấm chụp nhiều tấm liền lúc tuyết bay lên. Muốn tuyết tung rộng khắp khung thì mở Camera máy, chọn 0,5x. Đừng đá thẳng vào điện thoại." },
        { ai: "mau", noi: "Dáng 2 trên 9. Thợ chụp ngồi thấp, hơi ngửa máy lên lấy trời xanh làm nền. Người mẫu nằm ở hai phần ba dưới khung, hai tay tung tuyết lên cao rồi xòe lòng bàn tay ra hai bên, ngẩng mặt cười", them: "Chừa trống một phần ba phía trên cho tuyết bay. Bấm chụp nhiều tấm liền." },
        { ai: "mau", noi: "Dáng 3 trên 9. Thợ chụp hạ máy sát mặt tuyết, bấm nút 1,5x. Người mẫu đứng xa trên gò tuyết, ở giữa khung, sải một bước dài, hai tay dang ngang, mặt nhìn theo hướng bước", them: "Trời chiếm hai phần ba phía trên, tuyết một phần ba phía dưới. Người nhỏ giữa cảnh rộng nên phải bước thật dài mới rõ dáng." },
        { ai: "mau", noi: "Dáng 4 trên 9. Nặn tuyết thành hình trái tim. Hai tay nâng trái tim sang bên TRÁI khung, ngang miệng, quay mặt về phía trái tim như sắp hôn, mắt cười", them: "Thợ chụp bấm nút 2x, lấy từ ngực trở lên, mắt người mẫu nằm ngang vạch lưới thứ nhất." },
        { ai: "mau", noi: "Dáng 5 trên 9. Thợ chụp giơ máy cao quá đầu, chúc xuống. Người mẫu ngước nhìn máy, đưa hai tay lên gần ống kính, chụm thành hình trái tim bao quanh khuôn mặt, cười tươi", them: "Tay ở gần máy nên trông to, mặt nằm gọn giữa trái tim. Chạm vào mặt để lấy nét. Đeo găng màu nổi càng đẹp." },
        { ai: "mau", noi: "Dáng 6 trên 9. Ngồi xổm xuống tuyết, nghiêng đầu. Một tay giơ cao quá đầu rắc tuyết rơi xuống, tay kia ngửa lòng bàn tay hứng trước ngực, nhắm mắt cười", them: "Thợ chụp đứng xa ra, bấm nút 2x, đặt đầu người mẫu ở ô giữa khung. Rắc từ từ, bấm chụp nhiều tấm liền." },
        { ai: "mau", noi: "Dáng 7 trên 9. Nằm ngửa xuống tuyết, đầu ở bên PHẢI khung, quay mặt nhìn máy cười. Một tay vươn về phía ống kính, tay kia giơ lên, một chân giơ thẳng lên trời", them: "Mở Camera máy, chọn 0,5x, dựng điện thoại sát mặt tuyết. Người nằm trong hai phần ba dưới khung. Lót áo mưa hoặc khăn, đừng nằm lâu." },
        { ai: "mau", noi: "Dáng 8 trên 9. Tự chụp: bấm nút đổi camera, một tay giơ điện thoại cao quá đầu, chúc xuống cho tuyết lấp kín nền. Tay kia che miệng cười, nháy một mắt", them: "Trán nằm ngang vạch lưới thứ nhất." },
        { ai: "mau", noi: "Dáng 9 trên 9. Thợ chụp giơ máy cao, chúc xuống, đưa tay còn lại vào từ bên TRÁI khung chạm nhẹ lên mũ người mẫu. Người mẫu đứng khép chân, hai tay xòe nhẹ hai bên hông, cúi mắt cười", them: "Mở Camera máy, chọn 0,5x. Bàn chân nằm sát mép dưới khung, trông người nhỏ nhắn dễ thương." },
        { cuoi: true },
      ], sau: "Đã đủ 9 dáng. Lau khô ống kính, giữ điện thoại trong áo cho đỡ tụt pin. Không có tuyết thì dáng 2 và 6 làm được với lá khô, cánh hoa." },
  ];
  // Nhận dạng tình huống trong khung hình -> các kiểu ảnh hợp (chỉ số trong KIEU, kiểu hợp nhất đứng đầu)
  const theo_ma = (...ds) => ds.map((m) => KIEU.findIndex((k) => k.ma === m)).filter((i) => i >= 0);   // gợi ý viết theo mã kiểu, thêm bớt kiểu không bị lệch
  function nhan_dang(c) {
    const m = c.m;
    if (!m.co) return null;
    if (K.ngoi(c)) return { ma: "ngoi", ten: "người đang ngồi", goi_y: theo_ma("ghe_da", "ngoi_chan_dai", "ngoi_bac", "ngoi_dat") };
    if (m.thay_chan && K.buoc_dai(c)) return { ma: "buoc", ten: "người đang bước đi, thấy cả người", goi_y: theo_ma("buoc_di", "dung") };
    if (m.thay_chan || m.thay_goi) return { ma: "dung", ten: "người đang đứng, thấy gần hết người", goi_y: theo_ma("dung", "hang_rao", "nam_lan_can", "du_lich") };
    if (m.thay_hong && m.k < 0.2) return { ma: "nua", ten: "khung nửa người", goi_y: theo_ma("lan_can", "dang_ban_an", "goc_ban_an") };
    return { ma: "can", ten: "khung cận mặt", goi_y: theo_ma("tim_sang", "can_mat") };
  }
  // Bối cảnh -> các kiểu hợp (theo mã kiểu, kiểu hợp nhất đứng đầu). Người dùng tự chọn, hoặc app đoán theo màu nền.
  const CANH = [
    { ma: "hoa", ten: "Hoa, vườn hoa", kieu: ["gian_hoa", "hoa_thap", "bien_hoa", "cay_cao"] },
    { ma: "quan", ten: "Quán, bàn ăn", kieu: ["nam_lan_can", "di_cafe", "dang_ban_an", "goc_ban_an", "truoc_quan"] },
    { ma: "cong_trinh", ten: "Công trình, địa danh", kieu: ["cong_trinh", "nam_cong_trinh", "kien_truc_co", "den_chua", "dia_danh", "bien_ten"] },
    { ma: "canh_rong", ten: "Núi, biển, đồng", kieu: ["canh_rong", "nui_ho", "chup_tuyet", "bai_bien", "loi_di", "du_lich", "dong_lua", "hang_rao"] },
    { ma: "cong_vien", ten: "Công viên, cây xanh", kieu: ["ghe_da", "rung_la", "thu_cong_vien", "goc_cay", "loi_di", "cay_cao", "hang_rao", "ngoi_dat", "ngoi_chan_dai"] },
    { ma: "pho", ten: "Phố, tường, bậc thềm", kieu: ["bon_the", "tua_tuong", "ngoi_bac", "buoc_di", "lan_can", "truoc_quan", "dan_mat", "goc_may_dung", "ngoi_chan_dai", "cho_tet"] },
  ];
  const kieu_cua_canh = (ma) => { const c = CANH.find((x) => x.ma === ma); return c ? c.kieu.map((k) => KIEU.findIndex((x) => x.ma === k)).filter((i) => i >= 0) : []; };
  // Đoán bối cảnh theo màu nền (ngoài khung người). d: dữ liệu RGBA của ảnh W x H; hop: [x0, y0, x1, y1] khung người theo tỉ lệ 0..1.
  // Chỉ đoán được ba loại rõ màu: hoa (hồng, đỏ, tím), cảnh rộng (nhiều trời), cây xanh. Còn lại trả về null.
  function doan_canh(d, W, H, hop) {
    let n = 0, hoa = 0, xanh = 0, nt = 0, troi = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (hop && x / W > hop[0] && x / W < hop[2] && y / H > hop[1] && y / H < hop[3]) continue;
      const i = (y * W + x) * 4, r = d[i] / 255, g2 = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), c = mx - mn;
      const s = mx ? c / mx : 0; let h = 0;
      if (c > 0) { h = mx === r ? ((g2 - b) / c) % 6 : mx === g2 ? (b - r) / c + 2 : (r - g2) / c + 4; h *= 60; if (h < 0) h += 360; }
      n++;
      if (mx > 0.4 && ((h >= 275 && h <= 350 && s > 0.35) || ((h > 350 || h < 12) && s > 0.6))) hoa++;
      else if (h >= 65 && h <= 170 && s > 0.2 && mx > 0.15) xanh++;
      if (y < H / 2) { nt++; if ((h >= 185 && h <= 250 && s > 0.15 && mx > 0.5) || (mx > 0.86 && s < 0.12)) troi++; }
    }
    if (n < W * H * 0.2) return { ma: null, hoa: 0, xanh: 0, troi: 0 };
    const kq = { hoa: hoa / n, xanh: xanh / n, troi: nt ? troi / nt : 0 };
    kq.ma = kq.hoa >= 0.035 ? "hoa" : kq.troi >= 0.45 ? "canh_rong" : kq.xanh >= 0.4 ? "cong_vien" : null;
    return kq;
  }
  const DaoDien = { KIEU, K, nhan_dang, CANH, kieu_cua_canh, doan_canh };
  if (typeof module !== "undefined" && module.exports) module.exports = DaoDien;
  g.DaoDien = DaoDien;
})(typeof window !== "undefined" ? window : globalThis);
