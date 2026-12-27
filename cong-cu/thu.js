// Chạy thử app bằng camera giả: mở chế độ Đạo diễn, bấm qua mọi bước của mọi kiểu, báo lỗi console.
//   (python3 -m http.server 8766 &) ; node cong-cu/thu.js   -> dòng cuối "DAT" nếu không lỗi
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const loi = []; p.on('console', m => { if (m.type() === 'error') loi.push(m.text().slice(0, 200)); }); p.on('pageerror', e => loi.push('PAGEERR ' + e.message.slice(0, 200)));
  await p.goto('http://localhost:8766/');
  await p.click('#che-dd'); await p.click('#nut-bat'); await p.waitForSelector('#cho-luyen', { state: 'hidden', timeout: 120000 });
  const bam = (q) => p.evaluate((q) => document.querySelector(q).click(), q);   // bấm bằng mã, không phụ thuộc cuộn trang
  const n = await p.$$eval('[data-kich]', e => e.length); let hong = 0;
  for (let k = 0; k < n; k++) {
    await bam(`[data-kich="${k}"]`); let buoc = 0;
    for (; buoc < 40 && !(await p.isHidden('#buoc-toi')); buoc++) { if (!(await p.textContent('#noi')).trim()) hong++; await bam('#buoc-toi'); await p.waitForTimeout(120); }
    console.log(k, await p.textContent('#buoc-so'));
    if (buoc >= 40) hong++;
  }
  await bam('#che-sua'); await p.waitForTimeout(800);
  console.log('kieu:', n, 'loi:', loi, 'hong:', hong); console.log(n > 0 && !loi.length && !hong ? 'DAT' : 'KHONG DAT');
  await b.close();
})();
