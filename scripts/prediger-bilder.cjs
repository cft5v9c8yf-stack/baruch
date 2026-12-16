// Bilder der Prediger-Entwürfe: node scripts/prediger-bilder.cjs (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.resolve(__dirname, '../docs/entwurf/prediger.html'));
  await p.evaluate(() => document.fonts.ready);
  for (const id of await p.$$eval('section.screen', (s) => s.map((e) => e.id))) {
    await p.locator('#' + id).screenshot({ path: path.resolve(__dirname, `../docs/entwurf/prediger/${id}.png`), omitBackground: true });
  }
  await b.close();
})();
