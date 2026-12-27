const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ locale: 'vi-VN' }); const p = await c.newPage();
  await p.route('**/*', r => (new URL(r.request().url()).host === 'www.facebook.com' ? r.continue() : r.abort()));
  await p.goto(process.argv[2], { timeout: 60000, waitUntil: 'domcontentloaded' });
  const h = await p.content(); fs.writeFileSync(process.argv[3], h); console.log(p.url().slice(0, 90), h.length); await b.close();
})();
