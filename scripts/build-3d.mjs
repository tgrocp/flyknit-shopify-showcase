/**
 * Zero-dependency build script using Node.js native stripTypeScriptTypes.
 * Compiles src/3d/*.ts -> docs/js/flyknit-3d-widget.js and verifies syntax via node --check.
 * Zero base64 assets are embedded: PNG layers load via assetBaseUrl / assetUrls.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'src', '3d');
const OUT_DIR = path.join(ROOT, 'docs', 'js');
const OUT_FILE = path.join(OUT_DIR, 'flyknit-3d-widget.js');

fs.mkdirSync(OUT_DIR, { recursive: true });

const order = ['types.ts', 'physics.ts', 'layers.ts', 'widget.ts'];

const strippedParts = order.map((file) => {
  const full = path.join(SRC_DIR, file);
  const tsCode = fs.readFileSync(full, 'utf8');
  const jsCode = stripTypeScriptTypes(tsCode, { mode: 'strip', sourceUrl: file });
  const cleaned = jsCode
    .replace(/^export\s+/gm, '')
    .replace(/^declare\s+[^\n]+$/gm, '')
    .replace(/^[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `  /* ── ${file} ── */\n${cleaned}`;
});

const banner = `/*!
 * Fly-Knit 3D Exploded Anatomy Widget
 * Public API: window.mountFlyKnit3D(containerEl, options) -> controller
 * Built from src/3d/*.ts via Node native stripTypeScriptTypes (zero base64 bloat)
 */`;

const combinedJs = `${banner}\n(function (window, document) {\n  'use strict';\n\n${strippedParts.join('\n\n')}\n\n})(window, document);\n`;

fs.writeFileSync(OUT_FILE, combinedJs, 'utf8');

// Verify syntax via node --check
execFileSync(process.execPath, ['--check', OUT_FILE], { stdio: 'inherit' });

const stats = fs.statSync(OUT_FILE);
const cssFile = path.join(ROOT, 'docs', 'css', 'flyknit-3d-widget.css');
const cssSize = fs.existsSync(cssFile) ? fs.statSync(cssFile).size : 0;

console.log(
  `Built ${path.relative(ROOT, OUT_FILE)} (${stats.size} bytes / ${(stats.size / 1024).toFixed(1)} KB, node --check OK)`
);
if (cssSize > 0) {
  console.log(
    `Stylesheet ${path.relative(ROOT, cssFile)} (${cssSize} bytes / ${(cssSize / 1024).toFixed(1)} KB)`
  );
}
