// Re-render assets/portraits from the live models. Needs `npm start` running and Playwright available.
//   node tools/portraits.cjs [http://localhost:5173]
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
(async () => {
  const out = path.join(__dirname, '../assets/portraits'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.goto(process.argv[2] || 'http://localhost:5173'); await p.waitForFunction(() => window.__game);
  const map = await p.evaluate(() => window.__game.renderPortraits()); let n = 0;
  for (const id in map) for (const k in map[id]) { fs.writeFileSync(path.join(out, `${id}-${k}.webp`), Buffer.from(map[id][k].split(',')[1], 'base64')); n++; }
  console.log(n, 'portraits'); await b.close();
})();
