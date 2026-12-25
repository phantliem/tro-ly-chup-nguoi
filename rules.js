// Quy tắc hướng dẫn chụp người. Hàm thuần: nhận số đo khung hình, trả danh sách lời nhắc (ưu tiên trước -> sau).
// Tọa độ chuẩn hóa 0..1, gốc trên trái, ảnh camera sau (không lật gương).
(function (g) {
  const CHAM = [0, 11, 12, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];

  // Từ 33 điểm dáng người (x, y, visibility) -> số đo dùng cho quy tắc
  function so_do(lm) {
    if (!lm || lm.length < 33) return { co: false };
    const thay = (i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].y >= 0 && lm[i].y <= 1 && lm[i].x >= 0 && lm[i].x <= 1;
    const tb = (a, b, k) => (lm[a][k] + lm[b][k]) / 2;
    const vai_x = tb(11, 12, "x"), vai_y = tb(11, 12, "y");
    const mui = lm[0];
    const co_vai = Math.hypot(mui.x - vai_x, mui.y - vai_y);           // mũi -> giữa hai vai
    const k = Math.max(co_vai * 1.9, 0.02);                             // đỉnh đầu -> vai (xấp xỉ)
    const dau_tren = mui.y - co_vai * 0.9;
    const thay_hong = thay(23) || thay(24);
    const thay_goi = thay(25) || thay(26);
    const chan = [27, 28, 29, 30, 31, 32].filter(thay);
    const thay_chan = chan.length >= 2;
    const chan_y = thay_chan ? Math.max(...chan.map((i) => lm[i].y)) : null;
    const hong_x = tb(23, 24, "x");
    return {
      co: thay(11) || thay(12) || thay(0),
      mui_x: mui.x, mui_y: mui.y, mat_y: (lm[2].y + lm[5].y) / 2,
      dau_tren, vai_y, k,
      x_giua: thay_hong ? (vai_x + hong_x) / 2 : vai_x,
      thay_hong, hong_y: tb(23, 24, "y"),
      thay_goi, goi_y: Math.max(lm[25].y, lm[26].y),
      thay_chan, chan_y,
      cao: thay_chan ? chan_y - dau_tren : null,
    };
  }

  // Tự động: thấy đầu gối hoặc bàn chân thì coi là chụp toàn thân, không thì nửa người
  function kieu_tu_dong(m) { return m.thay_goi || m.thay_chan ? "toan_than" : "nua_nguoi"; }

  function dich_x(m, bo_cuc) {
    if (bo_cuc === "giua") return 0.5;
    return m.x_giua < 0.5 ? 1 / 3 : 2 / 3;                              // lệch 1/3: lấy vạch gần người hơn
  }

  // kieu: "toan_than" | "nua_nguoi"; bo_cuc: "lech" | "giua"
  // anh_sang: { mat, nen } độ sáng 0..255 (tùy chọn); vat_tren_dau: true/false (tùy chọn)
  function danh_gia(m, kieu, bo_cuc, them) {
    const kq = [];
    const them_ = them || {};
    const n = (ma, noi, vi_sao, huong) => kq.push({ ma, noi, vi_sao, huong });
    if (!m || !m.co) {
      n("khong_thay", "Hướng máy vào người cần chụp", "Chưa nhận ra người. Cần thấy rõ đầu và vai.", null);
      return kq;
    }
    const cat_dau = m.dau_tren < 0.02;
    const gan = (them_.zoom || 1) >= 2 ? "Lại gần hơn" : "Lại gần, hoặc bấm nút 2x";
    if (kieu === "tu_dong") kieu = kieu_tu_dong(m);

    if (kieu === "toan_than") {
      const cat_chan = !m.thay_chan || m.chan_y > 0.97;
      if (cat_dau && cat_chan) n("cat", "Lùi ra", "Đang cắt cả đầu và chân.", "lui");
      else if (cat_chan && !m.thay_goi) n("cat_chan", "Lùi ra xa hơn", "Chưa thấy chân. Nếu muốn chụp nửa người, chọn kiểu Nửa người.", "lui");
      else if (cat_chan && m.dau_tren > 0.2) n("cat_chan", "Chúc máy xuống một chút", "Đang cắt chân, phía trên đầu còn thừa nhiều.", "xuong");
      else if (cat_chan) n("cat_chan", "Lùi ra", "Chưa thấy hết chân.", "lui");
      else if (cat_dau && m.chan_y < 0.85) n("cat_dau", "Ngửa máy lên một chút", "Đang cắt đầu, phía dưới chân còn thừa.", "len");
      else if (cat_dau) n("cat_dau", "Lùi ra", "Đang cắt đầu.", "lui");
      else if (m.cao < (them_.cao_min || 0.45)) n("nho", gan, "Người quá nhỏ trong khung.", "tien");
      else if (m.cao > 0.9) n("to", "Lùi ra một bước", "Người sát mép khung, cần chừa khoảng trống trên đầu và dưới chân.", "lui");
      else if (m.chan_y < 0.72) n("san", "Ngửa máy lên, cho chân gần mép dưới", "Sàn phía trước chiếm nhiều khung, người trông lùn.", "len");
    } else {
      if (cat_dau && m.k > 0.2) n("cat_dau", "Lùi ra một chút", "Đang cắt đầu.", "lui");
      else if (cat_dau) n("cat_dau", "Ngửa máy lên một chút", "Đang cắt đầu.", "len");
      else if (m.k < 0.13) n("nho", gan, "Người còn nhỏ so với ảnh nửa người.", "tien");
      else if (m.k > 0.27) n("to", "Lùi ra một chút", "Mặt quá sát, dễ méo.", "lui");
      else if (m.mat_y > 0.46) n("thap", "Chúc máy xuống một chút", "Mắt nên nằm gần vạch lưới phía trên.", "xuong");
      else if (m.mat_y < 0.17) n("cao", "Ngửa máy lên một chút", "Phía trên đầu còn quá ít.", "len");
      else if (m.thay_goi && m.goi_y > 0.9 && !m.thay_chan) n("goi", "Lại gần hơn một chút", "Mép dưới đang cắt ngang đầu gối.", "tien");
    }

    const dich = dich_x(m, bo_cuc), lech = m.x_giua - dich;
    if (Math.abs(lech) > 0.08) {
      const cho = bo_cuc === "giua" ? "vào giữa khung" : "vào vạch lưới một phần ba";
      if (lech < 0) n("ngang", "Đưa máy sang trái", "Để người nằm " + cho + ".", "trai");
      else n("ngang", "Đưa máy sang phải", "Để người nằm " + cho + ".", "phai");
    }
    const ng = them_.nghieng;                                           // cảm biến: beta 90 = máy dựng thẳng, gamma = nghiêng trái phải
    if (ng && Math.abs(ng.gamma) < 45) {
      if (ng.beta < 68) n("chuc", "Hạ máy thấp xuống, dựng thẳng máy", "Máy đang chúc xuống nhiều, người sẽ bị ngắn chân.", "xuong");
      else if (ng.beta > 112) n("ngua", "Nâng máy lên, dựng thẳng máy", "Máy đang ngửa lên nhiều, người sẽ bị méo.", "len");
      else if (Math.abs(ng.gamma) > 7) n("nghieng", "Giữ thẳng máy", "Máy đang nghiêng sang một bên.", null);
    }
    const s = them_.anh_sang;
    if (s && s.nen > 90 && s.mat < s.nen * 0.55)
      n("nguoc_sang", "Ngược sáng, đổi hướng đứng", "Mặt tối hơn nền nhiều. Đi vòng để nguồn sáng ở sau lưng người chụp, hoặc bấm Sáng theo mặt.", null);
    else if (s && s.mat < 70) n("mat_toi", "Mặt bị tối, kéo thanh Sáng lên", "Hoặc bấm Sáng theo mặt, hoặc ra chỗ sáng hơn.", null);
    else if (s && s.mat > 228) n("mat_choi", "Mặt bị chói, kéo thanh Sáng xuống", "Vùng mặt quá sáng sẽ mất chi tiết.", null);
    if (them_.vat_tren_dau)
      n("vat_tren_dau", "Bước ngang một bước", "Có vật cao nằm ngay trên đầu người mẫu.", null);
    return kq;
  }

  const QuyTac = { so_do, danh_gia, dich_x, kieu_tu_dong, CHAM };
  if (typeof module !== "undefined" && module.exports) module.exports = QuyTac;
  g.QuyTac = QuyTac;
})(typeof window !== "undefined" ? window : globalThis);
