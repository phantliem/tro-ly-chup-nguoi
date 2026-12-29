import { FilesetResolver, PoseLandmarker } from "./vendor/vision_bundle.mjs";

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
  if (nen) { if (nen.sw) c.drawImage(video, nen.sx, nen.sy, nen.sw, nen.sh, 0, 0, W, H); else c.drawImage(nen, 0, 0, W, H); }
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

/* ---------- lời nhắc ---------- */
const MUI = {
  trai: "M20 12H5m6-6-6 6 6 6", phai: "M4 12h15m-6-6 6 6-6 6", len: "M12 20V5m-6 6 6-6 6 6", xuong: "M12 4v15m-6-6 6 6 6-6",
  lui: "M9 9 4 4m0 4V4h4m7 5 5-5m-4 0h4v4M9 15l-5 5m0-4v4h4m7-5 5 5m-4 0h4v-4",
  tien: "M4 4l5 5m0-4v4H5m15-5-5 5m0-4v4h4M4 20l5-5m-4 0h4v4m11 1-5-5m4 0h-4v4",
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
  $("buoc").hidden = false;
  $("buoc-so").textContent = `${k.ten} · bước ${tt.buoc + 1}/${k.buoc.length}`;
  $("buoc-lui").disabled = tt.buoc === 0; $("buoc-toi").hidden = !!b.cuoi;
  document.querySelectorAll("[data-kich]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.kich === tt.kich)));
  ma_hien = null; dd_dat_tu = 0;
  if (b.cuoi) dd_hinh(null);
  if (b.cuoi) { $("ai").hidden = false; $("ai").textContent = "Thợ chụp · canh khung lần cuối"; $("noi").textContent = "Giữ nguyên dáng"; $("vi-sao").textContent = "Đang kiểm tra khung hình…"; ve_mui("tho"); doc("Người mẫu giữ nguyên dáng. Thợ chụp canh khung.", true); return; }
  dd_hinh(b.hinh);
  const ten = b.ai === "mau" ? "Người mẫu" : "Thợ chụp";
  $("nhac-luyen").dataset.tt = "dd"; $("khung-luyen").dataset.tt = "sua";
  $("ai").hidden = false; $("ai").textContent = ten;
  $("noi").textContent = b.noi;
  $("vi-sao").textContent = (b.them ? b.them + " " : "") + (b.kiem && chay ? "Làm đúng thì app tự chuyển bước." : "Làm xong bấm Xong, tiếp.");
  ve_mui(b.ai);
  doc(ten + ". " + b.noi, true);
}
function dd_hinh(ma) {                                                 // hình minh họa dáng cạnh lời nhắc
  const o = $("hinh-dang"), h = ma && window.HinhDang ? window.HinhDang.ve(ma) : "";
  o.innerHTML = h; o.hidden = !h; $("nhac-luyen").classList.toggle("co-hinh", !!h);
}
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
function dat_che(c) {
  tt.che = c; ma_hien = null;
  document.querySelectorAll("[data-che]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.che === c)));
  $("dd").hidden = c !== "dao_dien";
  if (c === "dao_dien" && tt.kich != null) dd_hien();
  else {
    $("ai").hidden = true;
    if (c === "dao_dien") { nd_ma = null; nd_ung = null; $("nhac-luyen").dataset.tt = "dd"; $("noi").textContent = chay ? "Hướng máy vào người mẫu" : "Bật camera rồi hướng máy vào người mẫu"; $("vi-sao").textContent = "App tự nhận ra kiểu khung hình và gợi ý cách chụp. Cũng có thể tự chọn một kiểu bên dưới."; ve_mui("mau"); }
    else dd_goi_y(null, true);
  }
}
(function () {
  const o = $("kieu-anh");
  DD.KIEU.forEach((k, i) => {
    const b = document.createElement("button"); b.dataset.kich = i; b.setAttribute("aria-pressed", "false");
    b.append(k.ten); const s = document.createElement("span"); s.textContent = k.mo_ta; b.append(s);
    b.addEventListener("click", () => dd_chon(i)); o.append(b);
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
// Vùng của video đang hiện trong khung ngắm (cắt giữa theo zoom phần mềm): vẽ thẳng một lần, không qua canvas trung gian.
function vung() { const w = video.videoWidth, h = video.videoHeight, z = Math.max(1, tt.zoom_so), sw = w / z, sh = h / z; return { sx: (w - sw) / 2, sy: (h - sh) / 2, sw, sh }; }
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
function vong() {
  if (!chay) return;
  requestAnimationFrame(vong);
  const gio = performance.now();
  if (tt.trang !== "luyen" || video.readyState < 2 || !video.videoWidth) return;
  // Hình camera luôn được vẽ lên lớp canvas ở mọi khung hình (kín cả khung ngắm); nhận diện dáng chỉ chạy khoảng 9 lần mỗi giây.
  if (gio - lan_cuoi < 110) { if (ve_cuoi) ve_lop($("ve-luyen"), ve_cuoi[0], ve_cuoi[1], vung()); return; }
  lan_cuoi = gio;
  let lm = null;
  const ng = nguon();
  try { lm = tt.may.detectForVideo(ng.src, gio).landmarks[0]; } catch { return; }
  const m = QT.so_do(lm);
  if (m.co && gio - them_luc > 450) { them_luc = gio; try { them = phan_tich_anh(ng.src, ng.w, ng.h, m); } catch { them = {}; } }
  const b = dd_buoc();
  if (tt.che === "dao_dien" && tt.kich == null) {
    ve_cuoi = [m, []]; ve_lop($("ve-luyen"), m, [], vung());
    dd_doan_canh(ng.src, lm, gio);
    dd_nhan_dang({ lm, m, them, nghieng: nghieng_hien(), ar: ng.w / ng.h }, gio); return;
  }
  if (b && !b.cuoi) {                                                  // đang chỉ đạo: chỉ kiểm tra điều kiện của bước
    ve_cuoi = [m, [b]]; ve_lop($("ve-luyen"), m, [b], vung());
    let dat = false;
    if (b.kiem && m.co && lm) { try { dat = b.kiem({ lm, m, them, nghieng: nghieng_hien(), ar: ng.w / ng.h }) === true; } catch { dat = false; } }
    if (!dat) dd_dat_tu = 0; else if (!dd_dat_tu) dd_dat_tu = gio; else if (gio - dd_dat_tu > 900) dd_di(1);
    return;
  }
  const kd = b ? DD.KIEU[tt.kich] : null;
  const ds = QT.danh_gia(m, kd ? kd.kieu : tt.kieu, tt.bo_cuc, m.co ? { ...them, nghieng: nghieng_hien(), zoom: tt.zoom, cao_min: kd && kd.cao_min } : null);
  ve_cuoi = [m, ds]; ve_lop($("ve-luyen"), m, ds, vung());
  const ma = ds.length ? ds[0].ma + ds[0].noi : "tot";
  if (ma !== ma_ung) { ma_ung = ma; ung_tu = gio; }
  if (ma !== ma_hien && gio - ung_tu > 450) { ma_hien = ma; hien(ds, m); }
}
let ve_cuoi = null;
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
  $("cho-luyen").hidden = true; $("nut-chup").disabled = false; $("nut-doi").disabled = false;
  $("noi").textContent = "Hướng máy vào người cần chụp"; $("vi-sao").textContent = "Camera đang chạy.";
  chay = true; ma_hien = null; vong();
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
    const img = $("anh-chup"); if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
    tt.anh = b; img.src = URL.createObjectURL(b); $("anh-nho").src = img.src; $("nut-xem").hidden = false;
    if (dd_dang() && DD.KIEU[tt.kich].sau) { $("goi-y-sau").textContent = "Tấm tiếp theo: " + DD.KIEU[tt.kich].sau; doc("Đã chụp. " + DD.KIEU[tt.kich].sau, true); }
    else $("goi-y-sau").textContent = "";
    $("kq-luyen").hidden = !$("goi-y-sau").textContent;
  }, "image/jpeg", 0.92);
}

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
$("nut-chup").addEventListener("click", chup);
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
  const tep = new File([tt.anh], ten, { type: "image/jpeg" });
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
