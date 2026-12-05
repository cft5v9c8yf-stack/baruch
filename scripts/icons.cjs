// Run from the repository root: node scripts/icons.cjs (needs Playwright with Chromium).
// Renders the app sign (docs/entwurf/symbol.svg) to the PNG icons of the installable app.
const { chromium } = require('playwright');
const fs = require('fs');
const svg = fs.readFileSync('docs/entwurf/symbol.svg', 'utf8');
// Without rounded corners: the phone rounds them itself. Maskable: the sign within the safe circle (80 %).
const square = svg.replace(/rx="14"/g, 'rx="0"');
const inner = square.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
// In the maskable icon the wrist runs on out of the picture, as in the round one.
const wrist = inner.replace(/ clip-path="url\(#clipl512\)"/, '').replace('C54 46 60 49 66 51V66C58 63 50 61 44 60', 'C56 47 66 52 76 56V76C62 66 52 61 44 60');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#F6F4EF"/><g transform="translate(6.4 6.4) scale(0.8)">${wrist}</g></svg>`;
const jobs = [
  ['icon-192.png', square, 192], ['icon-512.png', square, 512], ['apple-touch-icon.png', square, 180],
  ['icon-maskable-512.png', maskable, 512], ['favicon-64.png', svg, 64],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, s, size] of jobs) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${s.replace(/width="512" height="512"/, '')}`);
    await p.screenshot({ path: `public/icons/${name}`, omitBackground: true });
    await p.close();
  }
  await b.close();
})();
