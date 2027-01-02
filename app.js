import { FilesetResolver, PoseLandmarker, ImageClassifier } from "./vendor/vision_bundle.mjs";

const $ = (id) => document.getElementById(id);
const QT = window.QuyTac, DD = window.DaoDien;
const tt = { che: "sua", kich: null, buoc: 0, sang: 1, sang_so: 1, mat_goc: null, zoom: 1, zoom_so: 1, kieu: "tu_dong", bo_cuc: "lech", tieng: true, trang: "luyen", stream: null, may: null, che_do: null };
try {
  const l = JSON.parse(localStorage.getItem("tro-ly-chup") || "{}");
  if (l.kieu) tt.kieu = l.kieu; if (l.bo_cuc) tt.bo_cuc = l.bo_cuc; if (l.tieng === false) tt.tieng = false;
} catch {}
const luu = () => { try { localStorage.setItem("tro-ly-chup", JSON.stringify({ kieu: tt.kieu, bo_cuc: tt.bo_cuc, tieng: tt.tieng })); } catch {} };

/* ---------- nhận diện ---------- */
async function tao_may() {
  if (tt.may) return tt.may;
  const bo = await FilesetResolver.forVisionTasks("vendor/wasm");
  const tao = (delegate) => PoseLandmarker.createFromOptions(bo, {
    baseOptions: { modelAssetPath: "vendor/pose_lite.bin", delegate }, runningMode: "VIDEO", numPoses: 1,
  });
  try { tt.may = await tao("GPU"); } catch { tt.may = await tao("CPU"); }
  tt.che_do = "VIDEO";
  return tt.may;
}
async function che_do(m) { if (tt.che_do !== m) { await tt.may.setOptions({ runningMode: m }); tt.che_do = m; } }

/* ---------- phân tích độ sáng và vật trên đầu ---------- */
const nho = document.createElement("canvas");
const nho_ctx = nho.getContext("2d", { willReadFrequently: true });
function phan_tich_anh(nguon, w, h, m) {
  const W = 120, H = Math.max(40, Math.round(W * h / w));
  nho.width = W; nho.height = H;
  nho_ctx.drawImage(nguon, 0, 0, W, H);
  const d = nho_ctx.getImageData(0, 0, W, H).data;
  const sang = (x, y) => { const i = (y * W + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
  const tb = (x0, y0, x1, y1) => {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    let s = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += sang(x, y); n++; }
    return n ? s / n : null;
  };
  const kx = m.k * h / w;                                             // k đổi sang đơn vị chiều ngang
  const nen = tb(0, 0, W, H);
  const mat = tb((m.mui_x - kx * 0.25) * W, (m.mui_y - m.k * 0.25) * H, (m.mui_x + kx * 0.25) * W, (m.mui_y + m.k * 0.2) * H);
  // vật cao trên đầu: cột sáng/tối khác hẳn nền đều (trời) ngay phía trên đầu
  let vat = false;
  const y1 = (m.dau_tren - 0.02) * H, y0 = Math.max(0, (m.dau_tren - 0.24) * H);
  if (y1 - y0 >= 0.06 * H) {
    const cot = (x) => tb(x, y0, x + 1, y1);
    const giua = [], ngoai = [];
    for (let x = Math.floor((m.mui_x - kx * 1.3) * W); x <= (m.mui_x + kx * 1.3) * W; x++) {
      if (x < 0 || x >= W) continue;
      (Math.abs(x / W - m.mui_x) <= kx * 0.32 ? giua : ngoai).push(cot(x));
    }
    if (giua.length >= 2 && ngoai.length >= 6) {
      const s = [...ngoai].sort((a, b) => a - b), tv = s[s.length >> 1];
      const lech_chuan = Math.sqrt(ngoai.reduce((t, v) => t + (v - tv) ** 2, 0) / ngoai.length);
      const lech = Math.max(...giua.map((v) => Math.abs(v - tv)));
      vat = lech_chuan < 14 && lech > 32;
    }
  }
  if (mat != null) tt.mat_goc = mat;                                   // độ sáng mặt trước khi chỉnh bằng thanh Sáng
  const hs = (v) => Math.min(255, v * tt.sang_so);
  return { anh_sang: mat == null ? null : { mat: hs(mat), nen: hs(nen) }, vat_tren_dau: vat };
}

/* ---------- vẽ lưới, vùng đích, vị trí người ---------- */
function ve_lop(cv, m, ds, nen) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  if (nen) c.drawImage(nen, 0, 0, W, H);
  c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1;
  for (const t of [1 / 3, 2 / 3]) { c.beginPath(); c.moveTo(t * W, 0); c.lineTo(t * W, H); c.moveTo(0, t * H); c.lineTo(W, t * H); c.stroke(); }
  if (!m || !m.co) return;
  const tot = ds.length === 0, mau = tot ? "#3ddc97" : "#ffd23f";
  const dich = QT.dich_x(m, tt.bo_cuc);
  c.fillStyle = tot ? "rgba(61,220,151,.16)" : "rgba(255,210,63,.16)";
  c.fillRect((dich - 0.08) * W, 0, 0.16 * W, H);
  c.setLineDash([8, 6]); c.strokeStyle = mau; c.lineWidth = 2;
  c.beginPath(); c.moveTo(dich * W, 0); c.lineTo(dich * W, H); c.stroke(); c.setLineDash([]);
  // người: trục giữa thân, đỉnh đầu, chân
  const x = m.x_giua * W, yt = Math.max(0, m.dau_tren) * H, yb = (m.thay_chan ? m.chan_y : Math.min(1, m.thay_hong ? m.hong_y : m.vai_y)) * H;
  c.strokeStyle = tot ? "#3ddc97" : "#ff7a59"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, yt); c.lineTo(x, yb); c.moveTo(x - 16, yt); c.lineTo(x + 16, yt); c.moveTo(x - 16, yb); c.lineTo(x + 16, yb); c.stroke();
}

/* ---------- neo vị trí: so chỗ người đang đứng với chỗ người trong hình mẫu, nhắc thợ chụp xê máy ---------- */
function neo_lay(ar) {                                                 // ar = rộng / cao của khung ngắm
  if (!dd_dang()) return null;
  const k = DD.KIEU[tt.kich], ma = $("hinh-dang").dataset.ma, q = window.KHUNG_MAU || {}, g = q[ma] || q[k.khung];
  if (!g || Math.abs(g.ti - ar) > 0.15) return null;                   // hình ngang hoặc hình ghép: không neo được vào khung dọc
  const X = (x) => 0.5 + (x - 0.5) * g.ti / ar, d = (p) => p && [X(p[0]), p[1]];
  return { mat: d(g.mat), vai: d(g.vai), hong: d(g.hong) };
}
function neo_so(g, m, lm, ar, dang_dung) {                             // so chỗ người đang đứng với hình mẫu, trả về một việc cần làm
  if (!m.co || !lm) return { ma: "khong", noi: "Hướng máy vào người mẫu", huong: "mau" };
  const tb = (a, b) => [(lm[a].x + lm[b].x) / 2, (lm[a].y + lm[b].y) / 2], kc = (a, b) => Math.hypot((a[0] - b[0]) * ar, a[1] - b[1]);
  const mat = tb(2, 5), vai = tb(11, 12), hong = tb(23, 24), co_hong = g.hong && Math.min(lm[23].visibility ?? 1, lm[24].visibility ?? 1) > 0.6;
  const s = co_hong ? kc(mat, hong) / kc(g.mat, g.hong) : kc(mat, vai) / kc(g.mat, g.vai), n = dang_dung ? 1.35 : 1;   // đang đúng thì nới tay, lời nhắc đỡ nhấp nháy
  const dx = mat[0] - g.mat[0], dy = mat[1] - g.mat[1];
  if (s < 1 - 0.24 * n) return { ma: "gan", noi: "Bước LẠI GẦN người mẫu", huong: "tien" };
  if (s > 1 + 0.32 * n) return { ma: "lui", noi: "LÙI RA xa hơn", huong: "lui" };
  if (dx < -0.075 * n) return { ma: "trai", noi: "Đưa máy sang TRÁI", huong: "trai" };
  if (dx > 0.075 * n) return { ma: "phai", noi: "Đưa máy sang PHẢI", huong: "phai" };
  if (dy < -0.075 * n) return { ma: "len", noi: "Ngửa máy LÊN một chút", huong: "len" };
  if (dy > 0.075 * n) return { ma: "xuong", noi: "Chúc máy XUỐNG một chút", huong: "xuong" };
  const a = them && them.anh_sang, ng = nghieng_hien();                // đúng chỗ rồi mới xét ánh sáng và máy nghiêng
  if (a && a.nen > 90 && a.mat < a.nen * 0.55) return { ma: "nguoc", noi: "NGƯỢC SÁNG, mặt bị tối. Hai người đổi chỗ cho nhau để mặt người mẫu quay về phía sáng", huong: "sang" };
  if (a && a.mat < 70) return { ma: "toi", noi: "MẶT TỐI. Cho người mẫu quay mặt về phía đèn, cửa sổ hoặc chỗ sáng hơn", huong: "sang" };
  if (a && a.mat > 228) return { ma: "choi", noi: "MẶT CHÓI. Cho người mẫu lùi vào bóng râm", huong: "sang" };
  if (ng && Math.abs(ng.beta - 90) < 35 && Math.abs(ng.gamma) > 7 && Math.abs(ng.gamma) < 45) return { ma: "nghieng", noi: "Máy đang nghiêng, giữ thẳng lại", huong: "cham" };
  return { ma: "dung", noi: "Đúng chỗ, đủ sáng. Giống mẫu thì bấm chụp", huong: "tot" };
}
let neo_hien = "", neo_ung = "", neo_tu = 0, neo_giu = 0;
function neo_ve(g, r, gio) {                                           // không vẽ gì lên người, chỉ hiện mũi tên và lời nhắc
  ve_lop($("ve-luyen"), null, [], null);
  $("khung-luyen").classList.toggle("mau-trai", g.mat[0] > 0.56);      // hình mẫu nằm phía trống, không che mặt
  if (r.ma !== neo_ung) { neo_ung = r.ma; neo_tu = gio; }
  if (gio < neo_giu || r.ma === neo_hien || gio - neo_tu < 500) return;
  neo_hien = r.ma; neo_bao(r.noi, r.huong, r.ma === "dung");
  if (gio - noi_luc > 5000) doc(r.noi, true);                          // không cắt ngang lúc đang đọc lời nhắc dáng
}
function neo_bao(chu, huong, dung) {
  const o = $("neo"); o.hidden = false; o.classList.toggle("dung", !!dung);
  o.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${MUI[huong] || MUI.cham}"/></svg><span></span>`;
  o.lastChild.textContent = chu;
}
function neo_an() { $("neo").hidden = true; $("khung-luyen").classList.remove("mau-trai"); neo_hien = neo_ung = ""; neo_giu = 0; }

/* ---------- lời nhắc ---------- */
const MUI = {
  trai: "M20 12H5m6-6-6 6 6 6", phai: "M4 12h15m-6-6 6 6-6 6", len: "M12 20V5m-6 6 6-6 6 6", xuong: "M12 4v15m-6-6 6 6 6-6",
  lui: "M9 9 4 4m0 4V4h4m7 5 5-5m-4 0h4v4M9 15l-5 5m0-4v4h4m7-5 5 5m-4 0h4v-4",
  tien: "M4 4l5 5m0-4v4H5m15-5-5 5m0-4v4h4M4 20l5-5m-4 0h4v4m11 1-5-5m4 0h-4v4",
  sang: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M5 19l1.8-1.8M17.2 6.8 19 5",
  tot: "M5 12.5 10 17.5 19 7", cham: "M12 11.5v1",
  mau: "M12 3.5a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2ZM7 21v-6.5l-1.5-3.2c.4-1.4 2-2.3 3.5-2.3h6c1.5 0 3.1.9 3.5 2.3L17 14.5V21",
  tho: "M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4zM12 11a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z",
};
function ve_mui(huong) {
  $("mui-ten").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${MUI[huong] || MUI.cham}"/></svg>`;
}
let tts = null, tts_hoi = false, noi_luc = 0, noi_cuoi = "";
async function doc(chu, ep) {
  if (!tt.tieng || !chu) return;
  const gio = performance.now();
  if (!ep && chu === noi_cuoi && gio - noi_luc < 6000) return;
  if (!ep && gio - noi_luc < 2500) return;
  noi_luc = gio; noi_cuoi = chu;
  if (!tts_hoi) { tts_hoi = true; try { tts = await window.claude?.use?.("tts"); } catch { tts = null; } }
  if (tts) { try { await tts.speak(chu, { language: "vi", rate: 1.1 }); return; } catch (e) { if (e && e.code === "not_granted") tts = null; else return; } }
  try {
    const u = new SpeechSynthesisUtterance(chu); u.lang = "vi-VN"; u.rate = 1.05;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch {}
}
function hien(ds, m) {
  const tot = m && m.co && ds.length === 0, d = ds[0];
  $("ai").hidden = !dd_dang(); if (dd_dang()) $("ai").textContent = "Thợ chụp · canh khung lần cuối";
  $("nhac-luyen").dataset.tt = tot ? "tot" : "sua";
  $("khung-luyen").dataset.tt = tot ? "tot" : "sua";
  $("noi").textContent = tot ? "Được rồi, bấm chụp" : d.noi;
  $("vi-sao").textContent = tot ? "Bố cục ổn. Giữ nguyên vị trí." : d.vi_sao + (ds.length > 1 ? " Sau đó: " + ds[1].noi.toLowerCase() + "." : "");
  ve_mui(tot ? "tot" : d.huong);
  doc(tot ? "Được rồi, bấm chụp" : d.noi);
}

/* ---------- đạo diễn: chỉ đạo người mẫu và thợ chụp từng bước ---------- */
const dd_dang = () => tt.che === "dao_dien" && tt.kich != null;
const dd_buoc = () => (dd_dang() ? DD.KIEU[tt.kich].buoc[tt.buoc] : null);
let dd_dat_tu = 0;
function dd_hien() {
  const k = DD.KIEU[tt.kich], b = k.buoc[tt.buoc];
  $("buoc").hidden = false; ve_nut_chup();
  $("buoc-so").textContent = `${k.ten} · bước ${tt.buoc + 1}/${k.buoc.length}`;
  $("buoc-lui").disabled = tt.buoc === 0; $("buoc-toi").hidden = !!b.cuoi;
  document.querySelectorAll("[data-kich]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.kich === tt.kich)));
  ma_hien = null; dd_dat_tu = 0; neo_an();
  dd_hinh(dd_ma_hinh(k, tt.buoc));
  if (b.cuoi) { $("ai").hidden = false; $("ai").textContent = "Thợ chụp · canh khung lần cuối"; $("noi").textContent = "Giữ nguyên dáng"; $("vi-sao").textContent = $("hinh-dang").hidden ? "Đang kiểm tra khung hình…" : "Đã hết các dáng của kiểu này. Muốn chụp thêm thì canh theo lời nhắc trên khung ngắm rồi bấm chụp, hoặc vuốt hình mẫu sang kiểu khác."; ve_mui("tho"); doc("Người mẫu giữ nguyên dáng. Thợ chụp canh khung.", true); return; }
  const ten = b.ai === "mau" ? "Người mẫu" : "Thợ chụp";
  $("nhac-luyen").dataset.tt = "dd"; $("khung-luyen").dataset.tt = "sua";
  $("ai").hidden = false; $("ai").textContent = ten;
  $("noi").textContent = b.noi;
  $("vi-sao").textContent = (b.them ? b.them + " " : "") + (b.kiem && !b.hinh && chay ? "Làm đúng thì app tự chuyển bước." : b.hinh ? "Chụp xong, ưng rồi thì bấm Xong, tiếp." : "Làm xong bấm Xong, tiếp.");
  ve_mui(b.ai);
  doc(ten + ". " + b.noi, true);
}
function dd_hinh(ma) {                                                 // hình minh họa dáng cạnh lời nhắc
  const o = $("hinh-dang"), h = ma && window.HinhDang ? window.HinhDang.ve(ma) : "";
  if (o.dataset.ma !== (ma || "")) { o.innerHTML = h && h.replace("<img ", '<img draggable="false" ') + dd_so_hinh(ma); o.dataset.ma = ma || ""; o.classList.remove("to"); }
  o.hidden = !h;
}
function dd_so_hinh(ma) {                                              // số thứ tự dáng, ví dụ 2/6
  const k = DD.KIEU[tt.kich], ds = k ? k.buoc.filter((b) => b.hinh) : [], vt = ds.findIndex((b) => b.hinh === ma);
  return vt < 0 ? "" : `<span class="so-hinh">‹ ${vt + 1}/${ds.length} ›</span>`;
}
function dd_ma_hinh(k, n) {                                            // bước thợ chụp mượn hình dáng sắp tới, bước cuối giữ hình dáng vừa tạo
  const b = k.buoc[n]; if (b.hinh) return b.hinh;
  const ds = b.cuoi ? k.buoc.slice(0, n).reverse() : b.ai === "tho" ? k.buoc.slice(n + 1) : [];
  return (ds.find((x) => x.ai === "mau") || {}).hinh || null;
}
function ds_vuot() {                                                   // mọi hình mẫu vuốt được: các dáng của kiểu đang chọn, rồi tới kiểu khác cùng bối cảnh
  let ds = canh_hien() ? DD.kieu_cua_canh(canh_hien()) : [];
  if (!ds.includes(tt.kich)) ds = DD.KIEU.map((k, i) => i);
  return ds.flatMap((i) => DD.KIEU[i].buoc.map((b, n) => ({ i, n, ma: b.hinh })).filter((x) => x.ma && window.HinhDang.ve(x.ma)));
}
function vuot_mau(d) {                                                 // d: 1 hình sau, -1 hình trước
  if (!dd_dang()) return;
  const o = $("hinh-dang"), ds = ds_vuot(), vt = ds.findIndex((x) => x.ma === o.dataset.ma && x.i === tt.kich);
  if (vt < 0 || ds.length < 2) return;
  const x = ds[(vt + d + ds.length) % ds.length], to = o.classList.contains("to");
  tt.kich = x.i; tt.buoc = x.n; dd_hien(); o.classList.toggle("to", to);
  const im = o.querySelector("img"); if (im && im.animate) im.animate([{ transform: `translateX(${d * 60}%)`, opacity: 0.3 }, { transform: "none", opacity: 1 }], 160);
}
(function () {
  const o = $("hinh-dang"); let x0 = null, y0 = 0, vua_vuot = false;
  o.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; vua_vuot = false; try { o.setPointerCapture(e.pointerId); } catch {} });
  o.addEventListener("pointerup", (e) => {
    if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) { vua_vuot = true; vuot_mau(dx < 0 ? 1 : -1); setTimeout(() => { vua_vuot = false; }, 350); }
  });
  o.addEventListener("pointercancel", () => { x0 = null; });
  o.addEventListener("click", () => { if (!vua_vuot) o.classList.toggle("to"); });
  o.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") vuot_mau(1); else if (e.key === "ArrowLeft") vuot_mau(-1); });
})();
function dd_chon(i) { tt.kich = i; tt.buoc = 0; dd_goi_y(null, true); dd_hien(); }
let nd_ma = null, nd_ung = null, nd_tu = 0;
let canh_chon = "tu", canh_doan = null, canh_ung = null, canh_luc = 0, nd_cuoi = null;
const canh_hien = () => (canh_chon === "tu" ? canh_doan : canh_chon);
const canh_ten = (ma) => (DD.CANH.find((c) => c.ma === ma) || {}).ten || "";
function dd_ds_goi_y(nd) {                                               // kiểu hợp bối cảnh đứng trước, ưu tiên kiểu hợp cả tư thế
  const a = canh_hien() ? DD.kieu_cua_canh(canh_hien()) : [], p = nd ? nd.goi_y : [];
  return [...a.filter((i) => p.includes(i)), ...a.filter((i) => !p.includes(i)), ...p.filter((i) => !a.includes(i))];
}
function dd_goi_y(nd, tat) {                                            // đánh dấu và xếp các kiểu hợp lên đầu
  const ds = tat ? [] : dd_ds_goi_y(nd);
  document.querySelectorAll("[data-kich]").forEach((x) => {
    const vt = ds.indexOf(+x.dataset.kich);
    x.classList.toggle("goi-y", vt >= 0); x.style.order = vt >= 0 ? vt - 40 : "";
  });
  return ds;
}
function ve_canh() {
  document.querySelectorAll("[data-canh]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.canh === canh_chon));
    if (b.dataset.canh === "tu") b.textContent = canh_chon === "tu" && canh_doan ? "Tự nhận: " + canh_ten(canh_doan) : "Tự nhận";
  });
}
function dat_canh(ma) { canh_chon = ma; if (ma === "tu") { canh_doan = null; canh_ung = null; } ve_canh(); nd_ma = null; if (tt.che === "dao_dien" && tt.kich == null) dd_bao(nd_cuoi); }
const vai_canh = document.createElement("canvas"); vai_canh.width = 48; vai_canh.height = 64;
function dd_doan_canh(src, lm, gio) {                                    // đoán bối cảnh theo màu nền, phải ra cùng kết quả hai lần liền
  if (canh_chon !== "tu" || gio - canh_luc < 900) return;
  canh_luc = gio;
  let ma = null;
  try {
    const cx = vai_canh.getContext("2d", { willReadFrequently: true }); cx.drawImage(src, 0, 0, 48, 64);
    let hop = null;
    if (lm) { const xs = lm.map((p) => p.x), ys = lm.map((p) => p.y); hop = [Math.min(...xs) - 0.05, Math.min(...ys) - 0.08, Math.max(...xs) + 0.05, Math.max(...ys) + 0.04]; }
    ma = DD.doan_canh(cx.getImageData(0, 0, 48, 64).data, 48, 64, hop).ma;
  } catch { return; }
  if (ma !== canh_ung) { canh_ung = ma; return; }
  if (ma !== canh_doan) { canh_doan = ma; ve_canh(); nd_ma = null; }
}
function dd_bao(nd) {                                                    // hiện gợi ý theo tư thế và bối cảnh
  const ds = dd_goi_y(nd), c = canh_hien();
  $("nhac-luyen").dataset.tt = "dd"; $("khung-luyen").dataset.tt = "sua"; $("ai").hidden = false;
  if (!ds.length) { $("ai").textContent = "Đang nhận dạng"; $("noi").textContent = chay ? "Hướng máy vào người mẫu" : "Bật camera rồi hướng máy vào người mẫu"; $("vi-sao").textContent = "App tự nhận ra tư thế và đoán bối cảnh để gợi ý kiểu chụp. Cũng có thể tự chọn bối cảnh hoặc một kiểu bên dưới."; ve_mui("tho"); return; }
  const ten = ds.slice(0, 4).map((i) => DD.KIEU[i].ten), thay = [nd ? nd.ten : "", c ? "bối cảnh " + canh_ten(c).toLowerCase() : ""].filter(Boolean).join(", ");
  $("ai").textContent = "Nhận ra: " + thay;
  $("noi").textContent = "Hợp kiểu: " + ten.join(", ");
  $("vi-sao").textContent = "Bấm một kiểu được đánh dấu bên dưới, app sẽ chỉ đạo người mẫu và thợ chụp từng bước." + (c && canh_chon === "tu" ? " Bối cảnh app đoán theo màu nền, sai thì bấm chọn lại." : "");
  ve_mui("mau"); doc("Nhận ra " + thay + ". Hợp kiểu " + ten.slice(0, 3).join(", hoặc ") + ". Chọn một kiểu.", true);
}
function dd_nhan_dang(c, gio) {                                         // chưa chọn kiểu: tự nhận ra tình huống rồi gợi ý
  const nd = DD.nhan_dang(c), ma = (nd ? nd.ma : "khong") + "|" + (canh_hien() || "");
  if (ma !== nd_ung) { nd_ung = ma; nd_tu = gio; return; }
  if (ma === nd_ma || gio - nd_tu < 1200) return;
  nd_ma = ma; nd_cuoi = nd; dd_bao(nd);
}
function dd_moi() { tt.kich = null; tt.buoc = 0; nd_ma = null; nd_ung = null; $("buoc").hidden = true; document.querySelectorAll("[data-kich]").forEach((x) => x.setAttribute("aria-pressed", "false")); dat_che("dao_dien"); }
function dd_di(d) {
  if (!dd_dang()) return;
  const n = DD.KIEU[tt.kich].buoc.length;
  tt.buoc = Math.max(0, Math.min(n - 1, tt.buoc + d)); dd_hien();
}
function ve_nut_chup() {                                               // chưa chọn kiểu thì nút tròn dùng để tìm mẫu, chọn rồi mới là nút chụp
  const tim = tt.che === "dao_dien" && tt.kich == null, n = $("nut-chup");
  n.textContent = tim ? "Tìm mẫu" : ""; n.title = tim ? "Tìm mẫu" : "Chụp"; n.setAttribute("aria-label", n.title);
}
function dat_che(c) { dd_hinh(null); neo_an();
  tt.che = c; ma_hien = null; ve_nut_chup();
  document.querySelectorAll("[data-che]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.che === c)));
  $("dd").hidden = c !== "dao_dien";
  if (c === "dao_dien" && tt.kich != null) dd_hien();
  else {
    $("ai").hidden = true;
    if (c === "dao_dien") { nd_ma = null; nd_ung = null; $("nhac-luyen").dataset.tt = "dd"; $("noi").textContent = chay ? "Cho người mẫu đứng vào chỗ muốn chụp, rồi bấm Tìm mẫu" : "Bật camera rồi hướng máy vào người mẫu"; $("vi-sao").textContent = "App xem bối cảnh rồi hiện các hình mẫu hợp để chọn. Cũng có thể tự chọn một kiểu bên dưới."; ve_mui("mau"); }
    else dd_goi_y(null, true);
  }
}
(function () {
  const o = $("kieu-anh");
  DD.KIEU.forEach((k, i) => {
    const b = document.createElement("button"); b.dataset.kich = i; b.setAttribute("aria-pressed", "false");
    const h = (k.buoc.find((x) => x.hinh) || {}).hinh, a = h && window.HinhDang ? window.HinhDang.ve(h) : "";
    if (a) { b.innerHTML = a; b.classList.add("co-anh"); }
    b.append(k.ten); const s = document.createElement("span"); s.textContent = k.mo_ta; b.append(s);
    b.addEventListener("click", () => { dd_chon(i); $("khung-luyen").scrollIntoView({ block: "start", behavior: "smooth" }); }); o.append(b);
  });
  const oc = $("canh");
  [{ ma: "tu", ten: "Tự nhận" }, ...DD.CANH].forEach((c) => {
    const b = document.createElement("button"); b.dataset.canh = c.ma; b.textContent = c.ten; b.setAttribute("aria-pressed", String(c.ma === "tu"));
    b.addEventListener("click", () => dat_canh(c.ma)); oc.append(b);
  });
})();

/* ---------- cảm biến nghiêng (chỉ có khi chạy ngoài Claude, trên điện thoại) ---------- */
let nghieng = null;
function bat_cam_bien() {
  const nghe = () => addEventListener("deviceorientation", (e) => { if (e.beta != null && e.gamma != null) nghieng = { beta: e.beta, gamma: e.gamma, luc: performance.now() }; });
  try {
    if (typeof DeviceOrientationEvent === "undefined") return;
    if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then((r) => { if (r === "granted") nghe(); }).catch(() => {});
    else nghe();
  } catch {}
}
const nghieng_hien = () => (nghieng && performance.now() - nghieng.luc < 1500 && innerHeight >= innerWidth ? nghieng : null);

/* ---------- zoom: dùng zoom của camera nếu máy cho phép, không thì cắt giữa khung hình ---------- */
const cat = document.createElement("canvas");
function nguon() {
  const w = video.videoWidth, h = video.videoHeight, z = tt.zoom_so;
  if (z <= 1) return { src: video, w, h, cat: false };
  const cw = Math.round(w / z), ch = Math.round(h / z);
  if (cat.width !== cw || cat.height !== ch) { cat.width = cw; cat.height = ch; }
  cat.getContext("2d").drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cw, ch);
  return { src: cat, w: cw, h: ch, cat: true };
}
// tt.zoom = mức zoom đang hiện; tt.zoom_cung = zoom do camera làm (nếu máy cho phép); tt.zoom_so = phần còn lại, cắt giữa khung hình.
function hien_zoom(z) {
  document.querySelectorAll("[data-zoom]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.zoom === z)));
  const sz = $("so-zoom"), co_nut = [1, 1.5, 2, 3].includes(z); sz.hidden = co_nut; if (!co_nut) sz.textContent = z.toFixed(1).replace(".", ",") + "x";
}
async function dat_zoom(z) {                                           // bấm nút: ưu tiên zoom của camera
  const cung = tt.zoom_cung || 1;
  tt.zoom = z; tt.zoom_so = z / cung; ma_hien = null; hien_zoom(z);
  const tr = tt.stream?.getVideoTracks()[0];
  try {
    const kn = tr?.getCapabilities?.().zoom;
    if (kn && kn.max >= z && kn.min <= z) { await tr.applyConstraints({ advanced: [{ zoom: z }] }); tt.zoom_cung = z; tt.zoom_so = tt.zoom / z; }
    else if (kn && cung !== 1) { await tr.applyConstraints({ advanced: [{ zoom: 1 }] }); tt.zoom_cung = 1; tt.zoom_so = tt.zoom; }
  } catch {}
}
let ha_cung = false;
function keo_zoom(z) {                                                 // chụm, xòe ngón tay: chỉ đổi phần cắt hình nên mượt, không gọi camera mỗi nhịp
  const cung = tt.zoom_cung || 1;
  tt.zoom = z; ma_hien = null;
  if (z >= cung) { tt.zoom_so = z / cung; return; }
  tt.zoom_so = 1;                                                      // muốn nhỏ hơn mức camera đang zoom: hạ camera về 1x một lần
  if (ha_cung) return; ha_cung = true;
  const tr = tt.stream?.getVideoTracks()[0];
  Promise.resolve(tr?.applyConstraints({ advanced: [{ zoom: 1 }] })).then(() => { tt.zoom_cung = 1; tt.zoom_so = tt.zoom; }).catch(() => {}).finally(() => { ha_cung = false; });
}

/* ---------- sáng tối: bù sáng của camera nếu máy cho phép, không thì làm sáng hình bằng phần mềm ---------- */
async function dat_sang(v) {                                           // v: -2..2, mỗi đơn vị gấp đôi / giảm nửa độ sáng
  $("sang").value = v;
  tt.sang = Math.pow(2, v / 1.5); tt.sang_so = tt.sang; ma_hien = null; them_luc = 0;
  const tr = tt.stream?.getVideoTracks()[0];
  try {
    const kn = tr?.getCapabilities?.().exposureCompensation;
    if (kn && kn.max > kn.min) {
      const ev = Math.max(kn.min, Math.min(kn.max, v));
      await tr.applyConstraints({ advanced: [{ exposureMode: "continuous", exposureCompensation: ev }] });
      tt.sang_so = 1;
    }
  } catch {}
  const loc = tt.sang_so === 1 ? "" : `brightness(${tt.sang_so.toFixed(2)})`;
  video.style.filter = loc; $("ve-luyen").style.filter = loc;
}
function sang_theo_mat() {
  if (tt.mat_goc == null) return;
  const hs = Math.max(0.4, Math.min(2.5, 140 / Math.max(tt.mat_goc, 1)));
  dat_sang(Math.max(-2, Math.min(2, Math.round(Math.log2(hs) * 1.5 * 4) / 4)));
}
function lam_sang(cv) {                                                // áp độ sáng phần mềm vào ảnh chụp thử
  if (tt.sang_so === 1) return;
  const c = cv.getContext("2d"), d = c.getImageData(0, 0, cv.width, cv.height), a = d.data, k = tt.sang_so;
  for (let i = 0; i < a.length; i += 4) { a[i] = Math.min(255, a[i] * k); a[i + 1] = Math.min(255, a[i + 1] * k); a[i + 2] = Math.min(255, a[i + 2] * k); }
  c.putImageData(d, 0, 0);
}

/* ---------- camera ---------- */
const video = $("video");
let ma_hien = null, ma_ung = null, ung_tu = 0, lan_cuoi = 0, them_luc = 0, them = {}, chay = false;
let zoom_ve = 1;
function vong() {
  if (!chay) return;
  requestAnimationFrame(vong);
  const gio = performance.now();
  if (tt.trang !== "luyen" || video.readyState < 2 || !video.videoWidth) return;
  // Hình xem trước là thẻ video của máy (mượt, không phụ thuộc phần nhận diện); zoom phần mềm = phóng to thẻ video quanh tâm.
  if (zoom_ve !== tt.zoom_so) { zoom_ve = tt.zoom_so; video.style.transform = zoom_ve > 1 ? `scale(${zoom_ve})` : ""; }
  if (gio - lan_cuoi < 130) return;
  lan_cuoi = gio;
  let lm = null;
  const ng = nguon();
  try { lm = tt.may.detectForVideo(ng.src, gio).landmarks[0]; } catch { return; }
  const m = QT.so_do(lm);
  if (m.co && gio - them_luc > 450) { them_luc = gio; try { them = phan_tich_anh(ng.src, ng.w, ng.h, m); } catch { them = {}; } }
  const b = dd_buoc(); tt.lm = lm; tt.anh_sang = them && them.anh_sang;
  if (tt.che === "dao_dien" && tt.kich == null) {
    ve_lop($("ve-luyen"), m, [], null);
    if (!$("tim").hidden || !$("may").hidden) return;                                       // đang chọn hình mẫu thì không nhắc
    dd_doan_canh(ng.src, lm, gio);
    dd_nhan_dang({ lm, m, them, nghieng: nghieng_hien(), ar: ng.w / ng.h }, gio); return;
  }
  const neo = b ? neo_lay(ng.w / ng.h) : null;
  if (neo) neo_ve(neo, neo_so(neo, m, lm, ng.w / ng.h, neo_hien === "dung"), gio); else if (!$("neo").hidden) neo_an();
  if (b && b.cuoi && neo) return;
  if (b && !b.cuoi) {                                                  // đang chỉ đạo: chỉ kiểm tra điều kiện của bước
    if (!neo) ve_lop($("ve-luyen"), m, [b], null);
    let dat = false;
    if (b.kiem && !b.hinh && m.co && lm) { try { dat = b.kiem({ lm, m, them, nghieng: nghieng_hien(), ar: ng.w / ng.h }) === true; } catch { dat = false; } }
    if (!dat) dd_dat_tu = 0; else if (!dd_dat_tu) dd_dat_tu = gio; else if (gio - dd_dat_tu > 900) dd_di(1);
    return;
  }
  const kd = b ? DD.KIEU[tt.kich] : null;
  const ds = QT.danh_gia(m, kd ? kd.kieu : tt.kieu, tt.bo_cuc, m.co ? { ...them, nghieng: nghieng_hien(), zoom: tt.zoom, cao_min: kd && kd.cao_min } : null);
  ve_lop($("ve-luyen"), m, ds, null);
  const ma = ds.length ? ds[0].ma + ds[0].noi : "tot";
  if (ma !== ma_ung) { ma_ung = ma; ung_tu = gio; }
  if (ma !== ma_hien && gio - ung_tu > 450) { ma_hien = ma; hien(ds, m); }
}
// Mở camera ở độ phân giải cao (ảnh chụp nét hơn); tt.huong = "environment" (sau) hoặc "user" (trước).
const mo_luong = () => navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: tt.huong || "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
async function doi_camera() {
  if (!tt.stream) return;
  const cu = tt.huong || "environment"; tt.huong = cu === "user" ? "environment" : "user";
  $("nut-doi").disabled = true;
  tt.stream.getTracks().forEach((t) => t.stop());
  try { tt.stream = await mo_luong(); }
  catch { tt.huong = cu; try { tt.stream = await mo_luong(); } catch { tt.stream = null; chay = false; $("noi").textContent = "Camera không dùng được"; $("vi-sao").textContent = "Tải lại trang rồi bật camera lại."; return; } }
  video.srcObject = tt.stream; try { await video.play(); } catch {}
  tt.zoom_cung = 1; await dat_zoom(1); $("nut-doi").disabled = false;
}
async function bat_camera() {
  const nut = $("nut-bat"), chu = $("cho-chu");
  bat_cam_bien();
  nut.disabled = true; chu.textContent = "Đang mở camera và nạp bộ nhận diện (lần đầu mất vài giây)…";
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NotAllowedError" });
    tt.stream = await mo_luong();
  } catch (e) {
    nut.disabled = false;
    chu.textContent = e.name === "NotFoundError" ? "Không tìm thấy camera trên thiết bị này. Hãy dùng trang Chấm ảnh."
      : "Camera không dùng được. Hãy cho phép trang dùng camera (trên iPhone: Cài đặt > Safari > Camera), hoặc dùng trang Chấm ảnh (ở đó chụp bằng camera của máy).";
    return;
  }
  video.srcObject = tt.stream;
  try { await video.play(); } catch {}
  try { await tao_may(); await che_do("VIDEO"); } catch (e) {
    chu.textContent = "Không nạp được bộ nhận diện dáng người. Tải lại trang rồi thử lại."; nut.disabled = false; tat_camera(); return;
  }
  const dat = () => { if (video.videoWidth) $("khung-luyen").style.setProperty("--ti-le", video.videoWidth / video.videoHeight); };
  dat(); video.addEventListener("loadedmetadata", dat); video.addEventListener("resize", dat);
  $("cho-luyen").hidden = true; $("nut-chup").disabled = false; $("nut-tim").disabled = false; $("nut-may").disabled = false; $("nut-doi").disabled = false;
  $("noi").textContent = "Hướng máy vào người cần chụp"; $("vi-sao").textContent = "Camera đang chạy.";
  chay = true; ma_hien = null; if (tt.che === "dao_dien" && tt.kich == null) dat_che("dao_dien"); vong();
}
function tat_camera() { chay = false; tt.stream?.getTracks().forEach((t) => t.stop()); tt.stream = null; }
addEventListener("pagehide", tat_camera);

function chup() {
  if (!video.videoWidth) return;
  const ng = nguon();
  const cv = document.createElement("canvas"); cv.width = ng.w; cv.height = ng.h;
  cv.getContext("2d").drawImage(ng.src, 0, 0);
  lam_sang(cv);
  const ch = $("chop"); ch.classList.remove("chay"); void ch.offsetWidth; ch.classList.add("chay");
  cv.toBlob((b) => {
    if (!b) return;
    tt.tep_goc = null;
    const img = $("anh-chup"); if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
    tt.anh = b; img.src = URL.createObjectURL(b); $("anh-nho").src = img.src; $("nut-xem").hidden = false;
    if (dd_dang() && dd_buoc().cuoi && DD.KIEU[tt.kich].sau) { $("goi-y-sau").textContent = "Tấm tiếp theo: " + DD.KIEU[tt.kich].sau; doc("Đã chụp. " + DD.KIEU[tt.kich].sau, true); }
    else $("goi-y-sau").textContent = "";
    $("kq-luyen").hidden = !$("goi-y-sau").textContent;
    if (dd_dang() && !$("hinh-dang").hidden) { neo_giu = performance.now() + 3500; neo_hien = ""; neo_bao("Đã chụp. Ưng rồi thì vuốt hình mẫu sang dáng kế", "tot", true); }
  }, "image/jpeg", 0.92);
}

/* ---------- chuyển sang camera của máy ----------
   Trang web không đặt được zoom và độ sáng bên trong camera của máy, nên ghi sẵn mức đang canh để thợ chụp chỉnh lại cho giống. */
function may_hien() {
  if (!video.videoWidth) return;
  const ng = nguon(), ti = Math.min(1, 720 / Math.max(ng.w, ng.h)), cv = document.createElement("canvas");
  cv.width = Math.round(ng.w * ti); cv.height = Math.round(ng.h * ti); cv.getContext("2d").drawImage(ng.src, 0, 0, cv.width, cv.height);
  lam_sang(cv); $("may-khung").src = cv.toDataURL("image/jpeg", 0.8);
  const mau = $("hinh-dang").hidden ? "" : window.HinhDang.ve($("hinh-dang").dataset.ma);
  $("may-mau").innerHTML = mau; $("may-mau-o").hidden = !mau;
  const z = String(Math.round(tt.zoom * 10) / 10).replace(".", ",");
  $("may-zoom").textContent = tt.zoom < 1.05 ? "Zoom: để 1x" : "Zoom: chỉnh tới " + z + "x";
  const v = +$("sang").value, a = tt.anh_sang, toi = a && a.mat != null && a.mat < 90, choi = a && a.mat > 228;
  const len = v > 0 || (v === 0 && toi), xuong = v < 0 || (v === 0 && choi), nhieu = Math.abs(v) > 1;
  $("may-sang").textContent = "Sáng: chạm vào mặt người mẫu" + (len ? ", rồi vuốt lên" : xuong ? ", rồi vuốt xuống" : "");
  $("may-sang-2").textContent = len ? (nhieu ? "Vuốt nhiều" : "Vuốt nhẹ") + " cho hình sáng hơn, giống hình bên trên." : xuong ? (nhieu ? "Vuốt nhiều" : "Vuốt nhẹ") + " cho hình tối hơn, giống hình bên trên." : "Máy tự lấy nét và lấy sáng theo mặt, không cần chỉnh thêm.";
  $("may-tep").setAttribute("capture", tt.huong === "user" ? "user" : "environment");
  $("may").hidden = false; $("may").scrollTop = 0;
}
let mo_lai_ban = false;
async function mo_lai_camera() {                                         // camera máy chiếm camera của trang: quay lại thì mở lại, giữ mức zoom cũ
  if (mo_lai_ban || !tt.may_mo) return;
  mo_lai_ban = true; tt.may_mo = false;
  const z = tt.zoom;
  try {
    tt.stream?.getTracks().forEach((t) => t.stop()); tt.stream = await mo_luong();
    video.srcObject = tt.stream; try { await video.play(); } catch {}
    tt.zoom_cung = 1; await dat_zoom(z); ma_hien = null;
  } catch { $("noi").textContent = "Camera chưa mở lại được"; $("vi-sao").textContent = "Tải lại trang rồi bật camera lại."; }
  mo_lai_ban = false;
}
$("nut-may").addEventListener("click", may_hien);
$("may-dong").addEventListener("click", () => { $("may").hidden = true; mo_lai_camera(); });
$("may-mo").addEventListener("click", () => { tt.may_mo = true; tt.stream?.getTracks().forEach((t) => t.stop()); $("may-tep").click(); });
$("may-tep").addEventListener("cancel", mo_lai_camera);
$("may-tep").addEventListener("change", (e) => {
  const f = e.target.files[0]; e.target.value = ""; mo_lai_camera();
  if (!f) return;
  const img = $("anh-chup"); if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  tt.anh = f; tt.tep_goc = f; img.src = URL.createObjectURL(f); $("anh-nho").src = img.src; $("nut-xem").hidden = false;
  $("may").hidden = true; $("xem").hidden = false;
});

/* ---------- chụp thử một tấm rồi gợi ý hình mẫu hợp bối cảnh ---------- */
let may_canh = null, tim_ban = false, tim_kq = null;
async function tao_may_canh() {                                          // chỉ nạp khi cần (khoảng 5 MB, lần sau dùng bản lưu)
  return may_canh || (may_canh = await ImageClassifier.createFromOptions(await FilesetResolver.forVisionTasks("vendor/wasm"), {
    baseOptions: { modelAssetPath: "vendor/nhin_canh.bin", delegate: "CPU" }, runningMode: "IMAGE", maxResults: 1000 }));
}
function nhin_anh(cv) {                                                  // xem cả ảnh, hai bên và phía trên để bớt nhìn vào người
  const o = document.createElement("canvas"); o.width = o.height = 224; const cx = o.getContext("2d");
  return [[0, 0, 1, 1], [0, 0, 0.4, 0.8], [0.6, 0, 0.4, 0.8], [0, 0, 1, 0.4]].map(([x, y, w, h]) => {
    cx.drawImage(cv, x * cv.width, y * cv.height, w * cv.width, h * cv.height, 0, 0, 224, 224);
    const r = {}; for (const q of may_canh.classify(o).classifications[0].categories) if (q.score > 0.004) r[q.categoryName] = q.score;
    return r;
  });
}
async function tim_dang() {
  if (tim_ban || !video.videoWidth) return;
  tim_ban = true;
  const ng = nguon(), ti = Math.min(1, 720 / Math.max(ng.w, ng.h)), cv = document.createElement("canvas"), lm = tt.lm;
  cv.width = Math.round(ng.w * ti); cv.height = Math.round(ng.h * ti); cv.getContext("2d").drawImage(ng.src, 0, 0, cv.width, cv.height);
  chup();
  $("tim-anh").src = cv.toDataURL("image/jpeg", 0.8);
  $("tim-chu").textContent = "Đang xem bối cảnh…"; $("tim-nho").textContent = "Lần đầu cần nạp bộ nhận cảnh, mất vài giây.";
  $("tim-canh").textContent = ""; $("tim-luoi").textContent = ""; $("tim").hidden = false; $("tim").scrollTop = 0;
  let mau = null, ds = [];
  try {
    vai_canh.getContext("2d", { willReadFrequently: true }).drawImage(cv, 0, 0, 48, 64);
    let hop = null;
    if (lm) { const xs = lm.map((p) => p.x), ys = lm.map((p) => p.y); hop = [Math.min(...xs) - 0.05, Math.min(...ys) - 0.08, Math.max(...xs) + 0.05, Math.max(...ys) + 0.04]; }
    mau = DD.doan_canh(vai_canh.getContext("2d").getImageData(0, 0, 48, 64).data, 48, 64, hop).ma;
  } catch {}
  await new Promise((r) => setTimeout(r, 30));                            // cho màn hình kịp hiện ảnh vừa chụp
  try { await tao_may_canh(); ds = nhin_anh(cv); } catch { ds = []; }
  tim_kq = window.NhinCanh.cham(ds, mau); tim_ban = false;
  tim_ve(tim_kq.co ? tim_kq.thu_tu.slice(0, 2) : []);
}
function tim_ve(canh) {                                                  // canh: các bối cảnh đang hiện, đầu danh sách là hợp nhất
  const ten = canh.map((c) => canh_ten(c).toLowerCase());
  $("tim-chu").textContent = !ten.length ? "Chưa nhận ra chỗ này" : ten.length > 1 ? "Giống nhất: " + ten[0] + ". Cũng có thể: " + ten[1] : "Dáng hợp với: " + ten[0];
  $("tim-nho").textContent = !ten.length ? "Bấm chọn bối cảnh bên dưới để xem hình mẫu." : "Bấm một hình để chụp theo. App đoán sai thì bấm chọn lại bối cảnh.";
  const oc = $("tim-canh"), ol = $("tim-luoi"); oc.textContent = ""; ol.textContent = "";
  DD.CANH.forEach((c) => {
    const b = document.createElement("button"); b.textContent = c.ten; b.dataset.tim = c.ma; b.setAttribute("aria-pressed", String(canh.includes(c.ma)));
    b.addEventListener("click", () => tim_ve([c.ma])); oc.append(b);
  });
  const da = new Set(), diem = (i) => (tim_kq && tim_kq.kieu[DD.KIEU[i].ma]) || 0;
  let chua = 0;
  canh.forEach((c) => [...DD.kieu_cua_canh(c)].sort((a, b) => diem(b) - diem(a)).forEach((i) => {
    if (da.has(i)) return; da.add(i);
    const k = DD.KIEU[i], co = k.buoc.map((b, n) => ({ n, h: b.hinh })).filter((x) => x.h && window.HinhDang.ve(x.h));
    if (!co.length) { chua++; return; }
    co.slice(0, canh.length > 1 ? 2 : 4).forEach((x) => {
      const b = document.createElement("button"); b.dataset.mau = x.h; b.innerHTML = window.HinhDang.ve(x.h);
      const s = document.createElement("span"); s.textContent = k.ten; b.append(s);
      b.addEventListener("click", () => tim_chon(i, x.n)); ol.append(b);
    });
  }));
  if (canh.length && !ol.children.length) $("tim-nho").textContent = "Bối cảnh này chưa có hình mẫu. Chọn bối cảnh khác, hoặc đóng lại rồi chọn kiểu trong danh sách.";
  if (canh.length) { canh_chon = canh[0]; ve_canh(); nd_ma = null; }
}
function tim_chon(i, n) {                                                // vào đúng dáng đã chọn, có lời nhắc thợ chụp ngay trước thì bắt đầu từ đó
  $("tim").hidden = true;
  const b = DD.KIEU[i].buoc; dd_chon(i);
  tt.buoc = n > 0 && b[n - 1].ai === "tho" ? n - 1 : n; dd_hien();
  $("khung-luyen").scrollIntoView({ block: "start" });
}
$("nut-tim").addEventListener("click", tim_dang);
$("tim-lai").addEventListener("click", () => { $("tim").hidden = true; });

/* ---------- chấm ảnh ---------- */
async function cham(tep) {
  const ds_el = $("nhan-xet"); ds_el.textContent = "";
  const bao = (lop, dam, nhat) => { const li = document.createElement("li"); if (lop) li.className = lop; const b = document.createElement("b"); b.textContent = dam; const s = document.createElement("span"); s.textContent = nhat; li.append(b, s); ds_el.append(li); };
  bao("tot", "Đang xem ảnh…", "Lần đầu cần nạp bộ nhận diện, mất vài giây.");
  let anh;
  try {
    const url = URL.createObjectURL(tep); anh = new Image(); anh.src = url; await anh.decode(); URL.revokeObjectURL(url);
  } catch { ds_el.textContent = ""; bao("", "Không đọc được ảnh này", "Hãy chọn ảnh JPEG hoặc PNG. Ảnh HEIC của iPhone thường tự đổi khi chọn từ Thư viện ảnh."); return; }
  const ti = Math.min(1, 1400 / Math.max(anh.naturalWidth, anh.naturalHeight));
  const cv = document.createElement("canvas"); cv.width = Math.round(anh.naturalWidth * ti); cv.height = Math.round(anh.naturalHeight * ti);
  cv.getContext("2d").drawImage(anh, 0, 0, cv.width, cv.height);
  let m;
  try { await tao_may(); await che_do("IMAGE"); m = QT.so_do(tt.may.detect(cv).landmarks[0]); }
  catch { ds_el.textContent = ""; bao("", "Không nạp được bộ nhận diện", "Tải lại trang rồi thử lại."); return; }
  finally { if (tt.may && chay) try { await che_do("VIDEO"); } catch {} }
  const them_a = m.co ? phan_tich_anh(cv, cv.width, cv.height, m) : null;
  const ds = QT.danh_gia(m, tt.kieu, tt.bo_cuc, them_a);
  $("khung-cham").style.setProperty("--ti-le", cv.width / cv.height);
  $("cho-cham").hidden = true; $("nut-anh-khac").hidden = false;
  requestAnimationFrame(() => ve_lop($("ve-cham"), m, ds, cv));
  ds_el.textContent = "";
  if (m.co && !ds.length) bao("tot", "Bố cục ổn", "Vị trí người, kích thước và ánh sáng đều đạt theo kiểu chụp đang chọn.");
  for (const d of ds) bao("", d.noi, d.vi_sao);
  $("cham-kieu").textContent = `Chấm theo kiểu ${{ toan_than: "toàn thân", nua_nguoi: "nửa người" }[tt.kieu === "tu_dong" && m.co ? QT.kieu_tu_dong(m) : tt.kieu] || "tự động"}, bố cục ${tt.bo_cuc === "lech" ? "lệch 1/3" : "giữa"}. Đổi ở trang Luyện chụp.`;
}

/* ---------- điều khiển ---------- */
function ve_nut() {
  document.querySelectorAll("[data-kieu]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kieu === tt.kieu)));
  document.querySelectorAll("[data-bc]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.bc === tt.bo_cuc)));
  $("nut-tieng").setAttribute("aria-pressed", String(tt.tieng));
  $("nut-tieng").textContent = "Đọc lời nhắc: " + (tt.tieng ? "bật" : "tắt");
}
document.querySelectorAll("[data-kieu]").forEach((b) => b.addEventListener("click", () => { tt.kieu = b.dataset.kieu; ma_hien = null; luu(); ve_nut(); }));
document.querySelectorAll("[data-bc]").forEach((b) => b.addEventListener("click", () => { tt.bo_cuc = b.dataset.bc; ma_hien = null; luu(); ve_nut(); }));
$("nut-tieng").addEventListener("click", () => { tt.tieng = !tt.tieng; if (!tt.tieng) { try { tts?.stop(); speechSynthesis.cancel(); } catch {} } luu(); ve_nut(); });
document.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => dat_zoom(+b.dataset.zoom)));
document.querySelectorAll("[data-che]").forEach((b) => b.addEventListener("click", () => dat_che(b.dataset.che)));
$("buoc-moi").addEventListener("click", dd_moi);
$("buoc-lui").addEventListener("click", () => dd_di(-1));
$("buoc-toi").addEventListener("click", () => dd_di(1));
$("sang").addEventListener("input", (e) => dat_sang(+e.target.value));
$("nut-sang-mat").addEventListener("click", sang_theo_mat);
$("nut-bat").addEventListener("click", bat_camera);
$("nut-chup").addEventListener("click", () => { if (tt.che === "dao_dien" && tt.kich == null) tim_dang(); else chup(); });
$("nut-doi").addEventListener("click", doi_camera);
/* Chụm, xòe hai ngón tay trên khung ngắm: zoom hình bên trong (1x đến 5x), không phóng to cả trang */
{
  const kh = $("khung-luyen"); let d0 = 0, z0 = 1, cho = 0;
  const kc2 = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  kh.addEventListener("touchstart", (e) => { if (e.touches.length === 2) { d0 = kc2(e); z0 = tt.zoom; e.preventDefault(); } }, { passive: false });
  kh.addEventListener("touchmove", (e) => {
    if (e.touches.length !== 2 || !d0) return;
    e.preventDefault();
    const z = Math.min(5, Math.max(1, z0 * kc2(e) / d0));
    if (tt.stream) { keo_zoom(z); const gio = performance.now(); if (gio - cho > 120) { cho = gio; hien_zoom(Math.round(z * 10) / 10); } }
  }, { passive: false });
  kh.addEventListener("touchend", (e) => { if (e.touches.length < 2 && d0) { d0 = 0; const z = Math.round(tt.zoom * 10) / 10; keo_zoom(z); hien_zoom(z); } });
  for (const t of ["gesturestart", "gesturechange"]) kh.addEventListener(t, (e) => e.preventDefault());
}
$("nut-xem").addEventListener("click", () => { $("xem").hidden = false; });
$("xem-dong").addEventListener("click", () => { $("xem").hidden = true; });
$("xem-luu").addEventListener("click", async () => {
  if (!tt.anh) return;
  const ten = "chup-" + new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "") + ".jpg";
  const tep = tt.tep_goc || new File([tt.anh], ten, { type: "image/jpeg" });   // ảnh từ camera máy thì lưu nguyên bản gốc
  try { if (navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep] }); return; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = $("anh-chup").src; a.download = ten; a.click();
});
$("tep").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) cham(f); e.target.value = ""; });
document.querySelectorAll(".tab button").forEach((b) => b.addEventListener("click", () => {
  tt.trang = b.dataset.trang;
  document.querySelectorAll(".tab button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  for (const t of ["luyen", "cham", "the", "hoc"]) $("trang-" + t).hidden = t !== tt.trang;
  if (tt.trang === "hoc") tai_ds_hoc();
}));
ve_nut(); ve_mui(null);
window.__tro_ly = { tt, cham };                                       // để kiểm thử

// Trang "Đã học": đọc DA_HOC.md (lịch học hằng ngày cập nhật file này) và dựng thành thẻ.
let ds_hoc_xong = false;
async function tai_ds_hoc() {
  if (ds_hoc_xong) return;
  const o = document.getElementById("ds-hoc");
  try {
    const r = await fetch("DA_HOC.md?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const sach = (s) => s.replace(/`/g, "").replace(/\*\*/g, "").trim();
    const them = (the, chu, cha) => { const e = document.createElement(the); if (chu) e.textContent = chu; (cha || o).appendChild(e); return e; };
    o.textContent = "";
    let ul = null, dau = false, n = 0;
    for (const d of (await r.text()).split("\n")) {
      if (d.startsWith("## ")) { them("h2", sach(d.slice(3))); ul = null; }
      else if (d.startsWith("|")) {
        const c = d.split("|").slice(1, -1).map(sach);
        if (/^[-: ]+$/.test(c.join(""))) { dau = false; continue; }
        if (!ul) { ul = them("ul"); ul.className = "the"; dau = true; }
        if (dau) continue;                      // dòng tiêu đề bảng
        const li = them("li", "", ul); them("b", c[0], li); them("span", c[1] || "", li); n++;
      } else { if (ul) { ul = null; } if (d.startsWith("- ")) { const p = them("p", sach(d.slice(2))); p.className = "ghi"; } }
    }
    ds_hoc_xong = n > 0;
    if (!n) them("p", "Danh sách đang trống.").className = "ghi";
  } catch (e) {
    o.textContent = ""; const p = document.createElement("p"); p.className = "ghi";
    p.textContent = "Không tải được danh sách (cần có mạng). Bấm lại thẻ Đã học để thử lại."; o.appendChild(p);
  }
}
