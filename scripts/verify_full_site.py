#!/usr/bin/env python3
"""
Comprehensive static, JS syntax, compliance, and headless Chrome visual QA audit
for the SOLA KNIT multi-page storefront + preserved 3-style demo showcase.
"""
import os
import re
import sys
import time
import socket
import subprocess
import tempfile
import threading
import http.server
import socketserver

ROOT = "/Users/eddie93/.gemini/antigravity/scratch/flyknit-shopify-showcase"
DOCS = os.path.join(ROOT, "docs")
OUT_DIR = "/Users/eddie93/.gemini/antigravity/brain/b8965b91-bc23-4eb7-8b06-08ea800564d8/scratch/sola_qa"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

os.makedirs(OUT_DIR, exist_ok=True)

HTML_FILES = [
    "index.html",
    "shop.html",
    "product.html",
    "craft.html",
    "fit-guide.html",
    "policies.html",
    "checkout.html",
    "404.html",
    "design-hub.html",
    "3d-lab.html",
    "vivaia/index.html",
    "rothys/index.html",
    "allbirds/index.html",
]

BANNED_JARGON = [
    "SKU", "MOQ", "BOM", "DTC", "OEM", "ODM", "ROAS", "CPA", "CTR",
    "UGC", "AOV", "PDP", "CTA", "赛道", "闭环", "赋能", "抓手",
    "护城河", "降维", "心智", "颗粒度", "破局"
]

errors = []

print("=== 1. LOCAL ASSET & LINK INTEGRITY ===")
ref_pat = re.compile(r'(?:src|href)=["\']([^"\']+)["\']')
js_img_pat = re.compile(r'["\'](\./assets/[^"\']+)["\']')

for rel in HTML_FILES:
    full = os.path.join(DOCS, rel)
    if not os.path.exists(full):
        errors.append(f"Missing HTML file: {rel}")
        continue
    text = open(full, encoding="utf-8").read()
    base_dir = os.path.dirname(full)
    for m in ref_pat.finditer(text):
        url = m.group(1).strip()
        if not url or url.startswith(("http://", "https://", "mailto:", "tel:", "#", "data:", "javascript:")):
            continue
        clean = url.split("?")[0].split("#")[0]
        if not clean:
            continue
        target = os.path.normpath(os.path.join(base_dir, clean))
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        if not os.path.exists(target):
            errors.append(f"Broken ref in {rel}: {url} -> {target}")

for js_rel in ["js/sola-catalog.js", "js/sola-store.js"]:
    full = os.path.join(DOCS, js_rel)
    text = open(full, encoding="utf-8").read()
    for m in js_img_pat.finditer(text):
        rel_asset = m.group(1).lstrip("./")
        target = os.path.join(DOCS, rel_asset)
        if not os.path.exists(target):
            errors.append(f"Broken JS asset in {js_rel}: {m.group(1)}")

print("Asset & link check done; errors so far:", len(errors))

print("=== 2. NODE SYNTAX CHECK (JS & INLINE SCRIPTS) ===")
for js_rel in ["js/flyknit-3d-widget.js", "js/sola-catalog.js", "js/sola-store.js"]:
    p = os.path.join(DOCS, js_rel)
    r = subprocess.run(["node", "--check", p], capture_output=True, text=True)
    if r.returncode != 0:
        errors.append(f"node --check failed for {js_rel}: {r.stderr}")

script_pat = re.compile(r'<script(?:\s[^>]*)?>(.*?)</script>', re.S | re.I)
for rel in HTML_FILES:
    full = os.path.join(DOCS, rel)
    text = open(full, encoding="utf-8").read()
    for idx, m in enumerate(script_pat.finditer(text)):
        code = m.group(1).strip()
        if not code:
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
            tf.write(code)
            tmp_js = tf.name
        r = subprocess.run(["node", "--check", tmp_js], capture_output=True, text=True)
        os.unlink(tmp_js)
        if r.returncode != 0:
            errors.append(f"Inline script #{idx} syntax error in {rel}: {r.stderr}")

print("JS syntax check done; errors so far:", len(errors))

print("=== 3. ZERO DOLLAR & ZERO FORBIDDEN JARGON CHECK ===")
zero_dollar_files = [
    os.path.join(ROOT, "README.md"),
    os.path.join(ROOT, "shopify-theme/README_SHOPIFY_IMPORT.md"),
    os.path.join(ROOT, "dist/sola-knit-shopify-products-import.csv"),
    os.path.join(DOCS, "css/sola-site.css"),
    os.path.join(DOCS, "js/sola-catalog.js"),
    os.path.join(DOCS, "js/sola-store.js"),
] + [os.path.join(DOCS, f) for f in [
    "index.html", "shop.html", "product.html", "craft.html",
    "fit-guide.html", "policies.html", "checkout.html", "404.html", "design-hub.html"
]]

for p in zero_dollar_files:
    text = open(p, encoding="utf-8").read()
    if "$" in text:
        errors.append(f"Found '$' character in {os.path.relpath(p, ROOT)}")

jargon_files = [
    os.path.join(ROOT, "README.md"),
    os.path.join(ROOT, "shopify-theme/README_SHOPIFY_IMPORT.md"),
    os.path.join(DOCS, "design-hub.html"),
]
for p in jargon_files:
    text = open(p, encoding="utf-8").read()
    for term in BANNED_JARGON:
        if re.search(r'(?<![A-Za-z])' + re.escape(term) + r'(?![A-Za-z])', text) if term.isascii() else (term in text):
            errors.append(f"Found forbidden jargon '{term}' in {os.path.relpath(p, ROOT)}")

print("Compliance check done; errors so far:", len(errors))

print("=== 4. HEADLESS CHROME VISUAL & DOM CAPTURE (FILE:// SANDBOX-SAFE) ===")
shots = [
    ("01_home_desktop.png", "index.html", "1440,1200"),
    ("02_home_mobile.png", "index.html", "390,844"),
    ("03_shop_desktop.png", "shop.html", "1440,1200"),
    ("04_pdp_aria_desktop.png", "product.html?handle=aria-mary-jane", "1440,1200"),
    ("05_pdp_aero_desktop.png", "product.html?handle=aero-travel-slipon", "1440,1200"),
    ("06_craft_desktop.png", "craft.html", "1440,1150"),
    ("07_fit_guide_desktop.png", "fit-guide.html", "1440,1000"),
    ("08_checkout_desktop.png", "checkout.html", "1440,1000"),
    ("09_design_hub_desktop.png", "design-hub.html", "1440,1000"),
]

for fname, route, size in shots:
    url = f"file://{DOCS}/{route}"
    out_png = os.path.join(OUT_DIR, fname)
    profile = f"/tmp/sola_qa_chrome_{int(time.time()*1000)}_{fname}"
    cmd = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-first-run",
        "--disable-crash-reporter",
        "--allow-file-access-from-files",
        f"--user-data-dir={profile}",
        f"--window-size={size}",
        "--virtual-time-budget=3800",
        f"--screenshot={out_png}",
        url,
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    if r.returncode != 0 or not os.path.exists(out_png):
        errors.append(f"Chrome screenshot failed for {route}: rc={r.returncode} {r.stderr[:200]}")
    else:
        print(f"Captured {fname} ({os.path.getsize(out_png)} B) from /{route}")

# Live DOM dump check on core pages to confirm 3D canvas + hydrated dynamic catalogs
for route, must_contain in [
    ("index.html", ["fk3d-root", "Aria Square-Toe", "Margot Architectural", "Aero 360g"]),
    ("shop.html", ["12 styles", "Cherry Red", "Midnight Navy", "Soft Sage"]),
    ("product.html?handle=aria-mary-jane", ["fk3d-root", "Add to Bag", "Mix &amp; Match 2-Pair Bundle"]),
    ("craft.html", ["fk3d-root", "330g - 360g", "3-Step Cold Wash Care"]),
    ("fit-guide.html", ["EU 38", "Complete International Size Conversion Table"]),
]:
    url = f"file://{DOCS}/{route}"
    profile = f"/tmp/sola_qa_dom_{int(time.time()*1000)}"
    cmd = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-first-run",
        "--disable-crash-reporter",
        "--allow-file-access-from-files",
        f"--user-data-dir={profile}",
        "--window-size=1440,1000",
        "--virtual-time-budget=3500",
        "--dump-dom",
        url,
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        errors.append(f"DOM dump failed for {route}")
    else:
        dom = r.stdout
        for needle in must_contain:
            if needle not in dom:
                errors.append(f"Rendered DOM of {route} missing expected content: {needle}")

print("=== SUMMARY ===")
if errors:
    print(f"FAILED with {len(errors)} issue(s):")
    for e in errors:
        print(" -", e)
    sys.exit(1)
else:
    print("ALL STATIC, SYNTAX, COMPLIANCE, AND CHROME RENDER CHECKS PASSED!")
