// Chọn bối cảnh cho một tấm ảnh chụp thử: cộng điểm đồ vật, cảnh mà mô hình nhận ra (nhãn tiếng Anh) với màu nền.
// Mọi việc chạy trên máy, ảnh không gửi đi đâu. Đoán có thể sai nên giao diện luôn cho đổi bối cảnh.
(function (g) {
  const NHAN = {
    tiec: { candle: 1, balloon: 1, goblet: 0.8, trifle: 0.8, torch: 0.3 },
    hoa: { daisy: 1, vase: 0.5, bee: 0.6, "pot": 0.3, monarch: 0.6, "cabbage butterfly": 0.6 },
    quan: { restaurant: 1, "dining table": 1, plate: 1, "hot pot": 1, candle: 0.3, espresso: 1, "coffee mug": 1, cup: 1, coffeepot: 1, teapot: 1, pizza: 1, menu: 1, eggnog: 0.8, "wine bottle": 1, "red wine": 1, "beer glass": 1, bakery: 1, confectionery: 0.7, patio: 0.7, "rocking chair": 0.5, "window shade": 0.5, "ice cream": 0.7 },
    cong_trinh: { "bell cote": 1, monastery: 1, palace: 1, church: 1, mosque: 1, stupa: 1, "tile roof": 1, castle: 1, dome: 1, obelisk: 1, "triumphal arch": 1, fountain: 0.6, megalith: 1, vault: 1, altar: 1, "suspension bridge": 0.8, "steel arch bridge": 0.8 },
    canh_rong: { seashore: 1, lakeside: 1, sandbar: 1, breakwater: 1, alp: 1, valley: 1, promontory: 1, cliff: 1, volcano: 1, pelican: 0.6, canoe: 0.3, dock: 0.7, boathouse: 0.5, ski: 0.5, snowmobile: 0.5, geyser: 0.7, hay: 0.8, sarong: 0.3 },
    cong_vien: { "park bench": 1, swing: 0.6, "worm fence": 0.6, "picket fence": 0.6, "croquet ball": 0.5, "soccer ball": 0.5, maze: 0.8, greenhouse: 0.5, "mountain bike": 0.4, "bicycle-built-for-two": 0.4 },
    pho: { bannister: 1, jinrikisha: 1, "street sign": 1, "traffic light": 1, cab: 1, moped: 1, "motor scooter": 0.8, tricycle: 0.6, streetcar: 1, trolleybus: 1, minibus: 1, "stone wall": 0.7, "sliding door": 0.7, ashcan: 0.5, "tobacco shop": 1, bookshop: 1, "butcher shop": 1, "grocery store": 1, "shoe shop": 1, "parking meter": 1, crutch: 0 },
  };
  const MAU = { hoa: 0.14, canh_rong: 0.1, cong_vien: 0.1 };
  const KIEU = { "park bench": ["ghe_da"], "worm fence": ["hang_rao"], "picket fence": ["hang_rao"], bannister: ["ngoi_bac"], seashore: ["bai_bien"], sandbar: ["bai_bien"], breakwater: ["bai_bien"], restaurant: ["goc_ban_an", "dang_ban_an"], "dining table": ["goc_ban_an", "dang_ban_an"], plate: ["goc_ban_an", "dang_ban_an"], "bell cote": ["den_chua"], monastery: ["den_chua"], stupa: ["den_chua"], palace: ["kien_truc_co"], castle: ["kien_truc_co"], church: ["kien_truc_co"], alp: ["nui_ho"], lakeside: ["nui_ho"], swing: ["goc_cay"] };
  // ds: danh sách { nhãn: điểm } của từng mảnh ảnh; mau: mã bối cảnh đoán theo màu hoặc null
  function cham(ds, mau) {
    const n = Math.max(1, ds.length), tb = {}, diem = {}, kieu = {};
    for (const o of ds) for (const q in o) tb[q] = (tb[q] || 0) + o[q] / n;
    for (const c in NHAN) { diem[c] = mau === c ? MAU[c] || 0 : 0; for (const q in NHAN[c]) diem[c] += (tb[q] || 0) * NHAN[c][q]; }
    for (const q in KIEU) if (tb[q]) for (const k of KIEU[q]) kieu[k] = (kieu[k] || 0) + tb[q];
    const thu_tu = Object.keys(diem).sort((a, b) => diem[b] - diem[a]);
    return { thu_tu, diem, kieu, chac: diem[thu_tu[0]] >= 0.08 && diem[thu_tu[0]] >= 1.5 * diem[thu_tu[1]], co: diem[thu_tu[0]] >= 0.03 };
  }
  g.NhinCanh = { cham };
  if (typeof module !== "undefined" && module.exports) module.exports = g.NhinCanh;
})(typeof window !== "undefined" ? window : globalThis);
