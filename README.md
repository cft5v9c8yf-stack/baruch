# Baruch

Eine eigene App für Erkenntnisse aus Büchern, im Design von Henoch. Der Name nach Baruch, dem Schreiber Jeremias (Jer 36,4). Konzept: `docs/KONZEPT.md`, Entwürfe: `docs/entwurf/`.

Gleiche Technik wie Henoch: React 18, Vite, TypeScript, Dexie (IndexedDB), Vitest, vite-plugin-pwa. Farben, Leiste und
Umschalter kommen 1:1 aus Henoch (`src/styles/tokens.css` und `base.css` sind Kopien, die Leiste hat fünf Plätze, Heute in der Mitte).

```bash
npm install
npm test
npm run build        # die App in dist/: installierbar, läuft ohne Internet (Service Worker wie in Henoch)
npm run build:test   # eine Datei dist-single/baruch.html mit Schriften, zum Testen als Claude-Artefakt
```

- Adresse: https://cft5v9c8yf-stack.github.io/baruch/ (GitHub Pages, gebaut von `main`, `.github/workflows/pages.yml`).
- Vorschau wie in Henoch: der Zweig `vorschau` erscheint unter https://cft5v9c8yf-stack.github.io/baruch/vorschau/, mit eigenem Namen, eigener Datenbank und eigenen Einstellungen (`PREVIEW=1`).
- Die App wird aus dem Browser installiert (iPhone: Safari, Teilen, Zum Home-Bildschirm; Android: Chrome, App installieren). Die Anleitung steht in der App unter Mehr, App installieren.
- Eine neue Version wartet, bis man „Jetzt aktualisieren“ tippt, wie in Henoch.
- `BASE_PATH=/pfad/ npm run build` baut für einen Unterpfad. Ohne Angabe läuft die App an der Wurzel einer Adresse.
- Die Symbole in `public/icons/` entstehen aus `docs/entwurf/symbol.svg`: `node scripts/icons.cjs` (braucht Playwright mit Chromium).

Testfassung: https://claude.ai/artifact/XnXXHDdNE79gC87u5JSNB8 (dort sichert „Exportieren“ über Claude).
Die Datenbank heißt `henoch-lesen`, das Format der Sicherung `henoch-lesen` (aus dem Arbeitstitel): nie umbenennen, sonst gehen Einträge und Sicherungen verloren.
