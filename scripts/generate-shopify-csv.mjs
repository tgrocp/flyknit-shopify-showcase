/**
 * Generates an official Shopify-format Product Import CSV (84 variants across 3 hero
 * fly-knit silhouettes x 4 colors x 7 EU sizes), linking live GitHub Pages product photos
 * so Shopify Admin imports all photography automatically in one upload.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const DOWNLOADS_DIR = path.join(ROOT, 'docs', 'downloads');
fs.mkdirSync(DIST_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

const LIVE_BASE = 'https://tgrocp.github.io/flyknit-shopify-showcase/';

const SIZES = ['EU 35 / US 5', 'EU 36 / US 6', 'EU 37 / US 6.5', 'EU 38 / US 7.5', 'EU 39 / US 8', 'EU 40 / US 9', 'EU 41 / US 9.5'];

const PRODUCTS = [
  {
    handle: 'aria-mary-jane',
    title: 'The Aria Square-Toe Knit Mary Jane',
    bodyHtml: '<p>Breathable hydrophobic 3D-knit Mary Jane with an adaptive low-profile strap, plush 4mm cloud heel pillow, and removable arch-support memory insole. Built for 10,000-step comfort on wide feet and cold machine washable.</p><ul><li>340g featherweight pair weight</li><li>4mm integrated foam heel cushion</li><li>Water- and coffee-repellent knit treatment</li><li>70C heat-tested flexible rubber outsole</li></ul>',
    type: 'Mary Jane Flats',
    tags: 'Fly-Knit, Mary Jane, Wide-Foot Friendly, Machine Washable, Best Seller',
    grams: 340,
    priceAud: '75.00',
    compareAud: '98.00',
    colors: [
      { name: 'Cherry Red', img: 'assets/products/v_burgundy_pair.jpg', alt: 'Aria Square-Toe Knit Mary Jane in Cherry Red' },
      { name: 'Oatmeal Cream', img: 'assets/products/hero_vivaia_oatmeal.jpg', alt: 'Aria Square-Toe Knit Mary Jane in Oatmeal Cream' },
      { name: 'Forest Sage', img: 'assets/products/v_forest_pair.jpg', alt: 'Aria Square-Toe Knit Mary Jane in Forest Sage' },
      { name: 'Midnight Slate', img: 'assets/products/v_slate_pair.jpg', alt: 'Aria Square-Toe Knit Mary Jane in Midnight Slate' }
    ]
  },
  {
    handle: 'margot-pointed-flat',
    title: 'The Margot Architectural Pointed Flat',
    bodyHtml: '<p>Boardroom polish meets sneaker-level bounce. Sculpted V-cut vamp woven in seamless recycled 3D knit yarn that folds 180 degrees into your tote and washes clean on a cold gentle cycle.</p><ul><li>330g featherweight pair weight</li><li>Roomy tapered elastic knit toe box</li><li>Removable 5mm memory foam arch insole</li><li>Heat-tested durable bond for machine washing</li></ul>',
    type: 'Pointed Flats',
    tags: 'Fly-Knit, Pointed Flat, Office Ready, Packable, Machine Washable',
    grams: 330,
    priceAud: '75.00',
    compareAud: '98.00',
    colors: [
      { name: 'Midnight Navy', img: 'assets/products/hero_rothys_navy.jpg', alt: 'Margot Architectural Pointed Flat in Midnight Navy' },
      { name: 'Burgundy Wine', img: 'assets/products/r_burgundy.jpg', alt: 'Margot Architectural Pointed Flat in Burgundy Wine' },
      { name: 'Deep Forest', img: 'assets/products/r_forest.jpg', alt: 'Margot Architectural Pointed Flat in Deep Forest' },
      { name: 'Warm Charcoal', img: 'assets/products/r_charcoal.jpg', alt: 'Margot Architectural Pointed Flat in Warm Charcoal' }
    ]
  },
  {
    handle: 'aero-travel-slipon',
    title: 'The Aero 360g Cloud Travel Slip-On',
    bodyHtml: '<p>Engineered for carry-on miles and sudden city showers. Weighing just 360g per pair with a DWR water-repellent knit upper and hands-free sock collar for effortless airport travel.</p><ul><li>360g ultralight pair weight</li><li>DWR water-beading hydrophobic knit shield</li><li>180-degree packable flexible outsole</li><li>Removable dual-density rebound insole</li></ul>',
    type: 'Travel Slip-Ons',
    tags: 'Fly-Knit, Travel Slip-On, Water-Repellent, 360g Ultralight, Machine Washable',
    grams: 360,
    priceAud: '79.00',
    compareAud: '105.00',
    colors: [
      { name: 'Soft Sage', img: 'assets/products/hero_allbirds_sage.jpg', alt: 'Aero 360g Cloud Travel Slip-On in Soft Sage' },
      { name: 'Warm Oatmeal', img: 'assets/products/a_oat.jpg', alt: 'Aero 360g Cloud Travel Slip-On in Warm Oatmeal' },
      { name: 'Slate Blue', img: 'assets/products/a_slate_blue.jpg', alt: 'Aero 360g Cloud Travel Slip-On in Slate Blue' },
      { name: 'Obsidian Ink', img: 'assets/products/a_obsidian.jpg', alt: 'Aero 360g Cloud Travel Slip-On in Obsidian Ink' }
    ]
  }
];

function csvCell(val) {
  const s = String(val ?? '');
  if (s.includes('"') || s.includes(',') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

const HEADERS = [
  'Handle',
  'Title',
  'Body (HTML)',
  'Vendor',
  'Product Category',
  'Type',
  'Tags',
  'Published',
  'Option1 Name',
  'Option1 Value',
  'Option2 Name',
  'Option2 Value',
  'Variant Grams',
  'Variant Inventory Tracker',
  'Variant Inventory Policy',
  'Variant Fulfillment Service',
  'Variant Price',
  'Variant Compare At Price',
  'Variant Requires Shipping',
  'Variant Taxable',
  'Image Src',
  'Image Position',
  'Image Alt Text',
  'Variant Image',
  'Status'
];

const rows = [HEADERS.map(csvCell).join(',')];
let variantCount = 0;

for (const prod of PRODUCTS) {
  let firstRow = true;
  for (let cIdx = 0; cIdx < prod.colors.length; cIdx++) {
    const col = prod.colors[cIdx];
    const imgUrl = LIVE_BASE + col.img;
    for (let sIdx = 0; sIdx < SIZES.length; sIdx++) {
      const sz = SIZES[sIdx];
      const includeProdImage = sIdx === 0;
      const row = [
        prod.handle,
        firstRow ? prod.title : '',
        firstRow ? prod.bodyHtml : '',
        firstRow ? 'SOLA KNIT' : '',
        firstRow ? 'Apparel & Accessories > Shoes' : '',
        firstRow ? prod.type : '',
        firstRow ? prod.tags : '',
        firstRow ? 'TRUE' : '',
        'Color',
        col.name,
        'Size',
        sz,
        prod.grams,
        '',
        'continue',
        'manual',
        prod.priceAud,
        prod.compareAud,
        'TRUE',
        'TRUE',
        includeProdImage ? imgUrl : '',
        includeProdImage ? String(cIdx + 1) : '',
        includeProdImage ? col.alt : '',
        imgUrl,
        firstRow ? 'active' : ''
      ];
      rows.push(row.map(csvCell).join(','));
      firstRow = false;
      variantCount += 1;
    }
  }
}

const csvText = rows.join('\n') + '\n';
const outDist = path.join(DIST_DIR, 'sola-knit-shopify-products-import.csv');
const outDl = path.join(DOWNLOADS_DIR, 'sola-knit-shopify-products-import.csv');
fs.writeFileSync(outDist, csvText, 'utf8');
fs.writeFileSync(outDl, csvText, 'utf8');
console.log('Generated Shopify Product CSV: ' + variantCount + ' variants -> ' + outDist + ' (' + csvText.length + ' bytes)');
