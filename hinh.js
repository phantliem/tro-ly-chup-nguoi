// Hình minh họa dáng hiện cạnh lời chỉ đạo. Hình do người dùng tự tạo bằng AI (nhân vật không phải người thật).
// Bước nào trong dao_dien.js có khóa hinh: "<mã>" thì hiện file hinh/<mã>.jpg.
(function (g) {
  const CO = new Set(["gian_hoa_1", "gian_hoa_2", "gian_hoa_3", "gian_hoa_4", "gian_hoa_5", "gian_hoa_6", "gian_hoa_7", "gian_hoa_8", "gian_hoa_9", "buoc_di_1", "ban_cong_1", "ban_cong_2", "ban_cong_3", "ban_cong_4", "ban_cong_5", "ghe_da_1", "ghe_da_2", "ghe_da_3", "ghe_da_4", "hang_rao_1", "hang_rao_2", "hang_rao_3", "hang_rao_4", "hang_rao_5", "hang_rao_6", "bien_ten_1", "bien_ten_2", "bien_ten_3", "bien_ten_4", "bien_ten_5", "bien_ten_6", "bien_ten_7", "bien_ten_8", "hoa_thap_1", "hoa_thap_2", "hoa_thap_3", "hoa_thap_4", "kien_truc_co_1", "kien_truc_co_2", "kien_truc_co_3", "goc_ban_an_1", "goc_ban_an_2", "goc_ban_an_3", "goc_ban_an_4", "goc_ban_an_5", "tua_tuong_1", "ngoi_bac_1", "ngoi_dat_1", "thu_cong_vien_1", "thu_cong_vien_2", "thu_cong_vien_3", "thu_cong_vien_4", "thu_cong_vien_5", "loi_di_1", "loi_di_2", "loi_di_3", "bai_bien_1", "bai_bien_2", "bai_bien_3", "bai_bien_4", "bai_bien_5", "bai_bien_6", "bai_bien_7"]);
  function ve(ma) { return CO.has(ma) ? `<img src="hinh/${ma}.jpg" alt="Hình minh họa dáng" loading="lazy">` : ""; }
  g.HinhDang = { ve };
})(typeof window !== "undefined" ? window : globalThis);
