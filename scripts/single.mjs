/**
 * Packs the build into one self-contained HTML file for testing on the phone:
 * CSS and JS inline, fonts as data URIs (woff2 only). Same way as the Henoch demo.
 * Output: dist-single/schreiber.html
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-single';
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const cssHref = /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"/.exec(html)?.[1];
const jsSrc = /<script type="module"[^>]*src="\.\/([^"]+)"/.exec(html)?.[1];
if (!cssHref || !jsSrc) throw new Error('Unexpected index.html shape');

let css = readFileSync(join(dir, cssHref), 'utf8');
css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\("woff"\)/g, '');
css = css.replace(/url\(\/?\.?\/?(?:assets\/)?([^)]+\.woff2)\)/g, (_, f) => {
  const data = readFileSync(join(dir, 'assets', f.replace(/^.*\//, ''))).toString('base64');
  return `url(data:font/woff2;base64,${data})`;
});
const js = readFileSync(join(dir, jsSrc), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/�/g, '\\uFFFD');
const themeScript = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

const out = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>Schreiber</title>
<script>${themeScript}</script>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${js}</script>
</body>
</html>
`;
writeFileSync(join(dir, 'schreiber.html'), out);
console.log(`dist-single/schreiber.html ${(out.length / 1024).toFixed(0)} KB`);
