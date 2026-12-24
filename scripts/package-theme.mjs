import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, '..');

const THEME_DIR = join(ROOT, 'shopify-theme');
const THEME_ASSETS_DIR = join(THEME_DIR, 'assets');
const DOCS_3D_DIR = join(ROOT, 'docs', 'assets', '3d');
const DOCS_JS = join(ROOT, 'docs', 'js', 'flyknit-3d-widget.js');
const DOCS_CSS = join(ROOT, 'docs', 'css', 'flyknit-3d-widget.css');
const DIST_DIR = join(ROOT, 'dist');
const ZIP_OUT = join(DIST_DIR, 'flyknit-shopify-2.0-theme.zip');

const LAYER_FILES = [
  'layer1_upper_sage.png',
  'layer1_upper_cherry.png',
  'layer1_upper_navy.png',
  'layer1_upper_oat.png',
  'layer2_heel_pillow.png',
  'layer3_insole.png',
  'layer4_outsole.png',
];

const THEME_FOLDERS = ['assets', 'config', 'layout', 'locales', 'sections', 'templates'];

function assertExists(filePath, label) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing required file (${label}): ${filePath}`);
  }
}

function validateJsonFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      count += validateJsonFiles(fullPath);
    } else if (entry.endsWith('.json')) {
      const raw = readFileSync(fullPath, 'utf8');
      try {
        JSON.parse(raw);
      } catch (err) {
        throw new Error(`Invalid JSON in ${fullPath}: ${err.message}`);
      }
      count += 1;
    } else if (entry.endsWith('.liquid')) {
      const raw = readFileSync(fullPath, 'utf8');
      const match = raw.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
      if (match) {
        try {
          JSON.parse(match[1].trim());
        } catch (err) {
          throw new Error(`Invalid {% schema %} JSON in ${fullPath}: ${err.message}`);
        }
        count += 1;
      }
    }
  }
  return count;
}

function main() {
  mkdirSync(THEME_ASSETS_DIR, { recursive: true });
  mkdirSync(DIST_DIR, { recursive: true });

  // 1. Copy 7 transparent 3D layer PNGs
  for (const name of LAYER_FILES) {
    const src = join(DOCS_3D_DIR, name);
    assertExists(src, `3D layer PNG ${name}`);
    copyFileSync(src, join(THEME_ASSETS_DIR, name));
  }

  // 2. Copy compiled 3D widget JS & CSS
  assertExists(DOCS_JS, '3D widget JS');
  assertExists(DOCS_CSS, '3D widget CSS');
  copyFileSync(DOCS_JS, join(THEME_ASSETS_DIR, 'flyknit-3d-widget.js'));
  copyFileSync(DOCS_CSS, join(THEME_ASSETS_DIR, 'flyknit-3d-widget.css'));

  // 3. Validate required theme directories
  for (const folder of THEME_FOLDERS) {
    assertExists(join(THEME_DIR, folder), `Shopify theme folder ${folder}/`);
  }
  assertExists(join(THEME_DIR, 'layout', 'theme.liquid'), 'layout/theme.liquid');
  assertExists(join(THEME_DIR, 'config', 'settings_schema.json'), 'config/settings_schema.json');
  assertExists(join(THEME_DIR, 'config', 'settings_data.json'), 'config/settings_data.json');
  assertExists(join(THEME_DIR, 'locales', 'en.default.json'), 'locales/en.default.json');

  // 4. Validate all JSON and Liquid {% schema %} blocks
  const jsonCount = validateJsonFiles(THEME_DIR);
  console.log(`[ok] Validated ${jsonCount} JSON / Liquid schema blocks.`);

  // 5. Build clean Shopify OS 2.0 zip (top-level theme folders only)
  if (existsSync(ZIP_OUT)) {
    rmSync(ZIP_OUT);
  }
  execFileSync('zip', ['-r', '-q', ZIP_OUT, ...THEME_FOLDERS, '-x', '*.DS_Store'], {
    cwd: THEME_DIR,
    stdio: 'inherit',
  });

  const zipSize = statSync(ZIP_OUT).size;
  console.log(`[ok] Built ${ZIP_OUT} (${zipSize} bytes / ${(zipSize / 1024).toFixed(1)} KB)`);
}

main();
