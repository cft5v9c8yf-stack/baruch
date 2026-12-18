// Run from the repository root: node scripts/icons.cjs (needs Playwright with Chromium).
// Renders the app sign (docs/entwurf/symbol.svg) to the PNG icons of the installable app.
const { chromium } = require('playwright');
const fs = require('fs');
const svg = fs.readFileSync('docs/entwurf/symbol.svg', 'utf8');
// Without rounded corners: the phone rounds them itself. Maskable: the sign within the safe circle (80 %).
const square = svg.replace(/rx="14"/g, 'rx="0"');
const inner = square.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect height="512" width="512" fill="#2E4057"/><g transform="translate(51.2 51.2) scale(0.8)">${inner}</g></svg>`;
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
