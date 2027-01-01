// Tính chỗ người đứng trong từng hình mẫu, ghi ra khung_mau.js. Chạy lại mỗi khi thêm hình:
//   (python3 -m http.server 8766 &) ; node cong-cu/khung_mau.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const goc = path.join(__dirname, '..'), ds = fs.readdirSync(goc + '/hinh').map((f) => f.replace('.jpg', '')), cong = process.env.CONG || 8766;
  const b = await chromium.launch();
  const lam = async (phan) => {
    const p = await b.newPage(); await p.goto(`http://localhost:${cong}/manifest.webmanifest`);
    return p.evaluate(async ({ phan, goc }) => {
      const { FilesetResolver, PoseLandmarker } = await import(goc + 'vendor/vision_bundle.mjs');
      const m = await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(goc + 'vendor/wasm'), { baseOptions: { modelAssetPath: goc + 'vendor/pose_lite.bin', delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1 });
      const r = {};
      for (const u of phan) {
        const a = new Image(); a.src = goc + 'hinh/' + u + '.jpg'; await a.decode(); const k = m.detect(a); if (!k.landmarks.length) continue;
        const l = k.landmarks[0], g = (...i) => ['x', 'y'].map((t) => +(i.reduce((s, j) => s + l[j][t], 0) / i.length).toFixed(3)), hong = g(23, 24);
        r[u] = { ti: +(a.naturalWidth / a.naturalHeight).toFixed(3), mat: g(2, 5), vai: g(11, 12), hong: Math.min(l[23].visibility ?? 1, l[24].visibility ?? 1) > 0.6 && hong[1] < 0.97 ? hong : null };
      }
      return r;
    }, { phan, goc: `http://localhost:${cong}/` });
  };
  const kq = Object.assign({}, ...await Promise.all([0, 1, 2].map((i) => lam(ds.filter((_, n) => n % 3 === i)))));
  const dong = ds.filter((u) => kq[u]).map((u) => `"${u}":` + JSON.stringify(kq[u]));
  fs.writeFileSync(goc + '/khung_mau.js', '// Chỗ người đứng trong từng hình mẫu (tự tính bằng cong-cu/khung_mau.js): ti = rộng / cao của hình,\n// mat, vai, hong = vị trí giữa hai mắt, hai vai, hai hông (0..1).\nwindow.KHUNG_MAU = {\n' + dong.join(',\n') + '\n};\n');
  console.log(ds.length, 'hinh, khong thay nguoi:', ds.filter((u) => !kq[u])); await b.close();
})();
