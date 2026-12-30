/* SOLA KNIT — Product Catalog, Pricing & Verified Customer Reviews
 * Strict zero-dollar formatting: AUD / USD / GBP / AED only.
 */
(function () {
  'use strict';

  var SOLA_CURRENCIES = {
    AUD: { code: 'AUD', label: 'AUD (Australia)', flatShipping: 14, freeThresholdPairs: 2 },
    USD: { code: 'USD', label: 'USD (United States)', flatShipping: 9, freeThresholdPairs: 2 },
    GBP: { code: 'GBP', label: 'GBP (United Kingdom)', flatShipping: 7, freeThresholdPairs: 2 },
    AED: { code: 'AED', label: 'AED (UAE)', flatShipping: 35, freeThresholdPairs: 2 }
  };

  var SOLA_SIZES = [
    { eu: 'EU 35', us: 'US 5', uk: 'UK 2.5', cm: '22.5 cm', minCm: 22.0, maxCm: 22.6 },
    { eu: 'EU 36', us: 'US 6', uk: 'UK 3.5', cm: '23.0 cm', minCm: 22.7, maxCm: 23.2 },
    { eu: 'EU 37', us: 'US 6.5', uk: 'UK 4', cm: '23.5 cm', minCm: 23.3, maxCm: 23.8 },
    { eu: 'EU 38', us: 'US 7.5', uk: 'UK 5', cm: '24.0 cm', minCm: 23.9, maxCm: 24.4 },
    { eu: 'EU 39', us: 'US 8', uk: 'UK 5.5', cm: '24.5 cm', minCm: 24.5, maxCm: 25.0 },
    { eu: 'EU 40', us: 'US 9', uk: 'UK 6.5', cm: '25.2 cm', minCm: 25.1, maxCm: 25.6 },
    { eu: 'EU 41', us: 'US 9.5', uk: 'UK 7', cm: '26.0 cm', minCm: 25.7, maxCm: 26.5 }
  ];

  var SOLA_PRODUCTS = [
    {
      handle: 'aria-mary-jane',
      shortName: 'Aria Mary Jane',
      title: 'The Aria Square-Toe Knit Mary Jane',
      subtitle: 'Stretch 3D-Knit Strap · 4mm Cloud Heel Pillow · Cold Washable',
      silhouette: 'mary-jane',
      silhouetteLabel: 'Mary Jane',
      badge: 'Best Seller · Bunion-Friendly',
      weightGrams: 340,
      rating: 4.9,
      reviewCount: 1284,
      fitNote: '92% True to Size · Bunion-Friendly Stretch Knit',
      prices: { AUD: 75, USD: 50, GBP: 39, AED: 184 },
      compareAt: { AUD: 98, USD: 65, GBP: 52, AED: 240 },
      description: 'Woven from breathable hydrophobic 3D knit yarn with an adjustable low-profile instep strap and a plush 4mm heel pillow. Built to glide through 10,000-step cobblestones, office hours, and flights with zero break-in blisters.',
      features: [
        '4mm integrated cloud heel pillow eliminates back-of-heel rubbing',
        'Square-toe elastic knit flexes gently over bunions and wider forefeet',
        'Water- and coffee-repellent surface treatment beads spills off cleanly',
        'Removable 5mm arch-support memory insole; cold machine washable'
      ],
      defaultColor: 'cherry',
      colors: [
        {
          id: 'cherry',
          name: 'Cherry Red',
          family: 'cherry',
          hex: '#B62432',
          threeDColor: 'cherry',
          mainImg: './assets/products/v_burgundy_pair.jpg',
          gallery: [
            { src: './assets/products/v_burgundy_pair.jpg', alt: 'Aria Mary Jane in Cherry Red studio view', portrait: false },
            { src: './assets/lookbook/look_cherry_denim.jpg', alt: 'Cherry Red knit Mary Jane worn on cobblestone street', portrait: true },
            { src: './assets/products/v_heel_macro.jpg', alt: '4mm cloud heel pillow detail', portrait: false },
            { src: './assets/products/v_insole.jpg', alt: 'Removable arch memory foam insole', portrait: false },
            { src: './assets/proof/proof_coffee_splash.jpg', alt: 'Hydrophobic coffee splash bead test', portrait: false }
          ]
        },
        {
          id: 'oat',
          name: 'Oatmeal Cream',
          family: 'oat',
          hex: '#CFC4AF',
          threeDColor: 'oat',
          mainImg: './assets/products/hero_vivaia_oatmeal.jpg',
          gallery: [
            { src: './assets/products/hero_vivaia_oatmeal.jpg', alt: 'Aria Mary Jane in Oatmeal Cream hero', portrait: false },
            { src: './assets/products/v_oat.jpg', alt: 'Aria Mary Jane Oatmeal Cream pair', portrait: false },
            { src: './assets/lookbook/look_oat_linen.jpg', alt: 'Oatmeal Cream knit flats styled with ivory linen', portrait: true },
            { src: './assets/products/v_heel_macro.jpg', alt: '4mm cloud heel pillow detail', portrait: false },
            { src: './assets/products/v_insole.jpg', alt: 'Removable arch memory foam insole', portrait: false }
          ]
        },
        {
          id: 'sage',
          name: 'Forest Sage',
          family: 'sage',
          hex: '#2D5A3D',
          threeDColor: 'sage',
          mainImg: './assets/products/v_forest_pair.jpg',
          gallery: [
            { src: './assets/products/v_forest_pair.jpg', alt: 'Aria Mary Jane in Forest Sage', portrait: false },
            { src: './assets/lookbook/look_sage_travel.jpg', alt: 'Sage knit flats travel look', portrait: true },
            { src: './assets/products/v_heel_macro.jpg', alt: '4mm cloud heel pillow detail', portrait: false },
            { src: './assets/products/v_insole.jpg', alt: 'Removable arch memory foam insole', portrait: false },
            { src: './assets/proof/proof_machine_wash.jpg', alt: 'Machine wash mesh bag proof', portrait: false }
          ]
        },
        {
          id: 'navy',
          name: 'Midnight Slate',
          family: 'navy',
          hex: '#1F3354',
          threeDColor: 'navy',
          mainImg: './assets/products/v_slate_pair.jpg',
          gallery: [
            { src: './assets/products/v_slate_pair.jpg', alt: 'Aria Mary Jane in Midnight Slate', portrait: false },
            { src: './assets/lookbook/look_navy_satin.jpg', alt: 'Midnight knit flat dressed up with satin skirt', portrait: true },
            { src: './assets/products/v_heel_macro.jpg', alt: '4mm cloud heel pillow detail', portrait: false },
            { src: './assets/products/v_insole.jpg', alt: 'Removable arch memory foam insole', portrait: false },
            { src: './assets/proof/proof_fold_tote.jpg', alt: '180 degree fold into carry-on tote', portrait: false }
          ]
        }
      ]
    },
    {
      handle: 'margot-pointed-flat',
      shortName: 'Margot Pointed Flat',
      title: 'The Margot Architectural Pointed Flat',
      subtitle: 'Tailored Elongated Toe · Recycled Seamless Knit · Office to Dinner',
      silhouette: 'pointed-flat',
      silhouetteLabel: 'Pointed Flat',
      badge: 'Office Icon · Machine Washable',
      weightGrams: 330,
      rating: 4.9,
      reviewCount: 946,
      fitNote: '94% True to Size · Roomy Tapered Knit Toe Box',
      prices: { AUD: 75, USD: 50, GBP: 39, AED: 184 },
      compareAt: { AUD: 98, USD: 65, GBP: 52, AED: 240 },
      description: 'Sharp boardroom tailoring meets sneaker-grade comfort. The Margot pairs an architectural sculpted vamp with soft, zero-pinch 3D knit ribs, heat-tested flexible rubber outsoles, and effortless cold-cycle machine washability.',
      features: [
        'Sculpted V-cut vamp elongates the silhouette without squeezing toes',
        '330g featherweight pair folds flat inside a work tote or weekender',
        '70C heat-tested eco-bond outsole resists summer pavement & cold wash cycles',
        'Available in both Medium (B) and Wide (W) forefoot profiles'
      ],
      defaultColor: 'navy',
      colors: [
        {
          id: 'navy',
          name: 'Midnight Navy',
          family: 'navy',
          hex: '#0F1E36',
          threeDColor: 'navy',
          mainImg: './assets/products/hero_rothys_navy.jpg',
          gallery: [
            { src: './assets/products/hero_rothys_navy.jpg', alt: 'Margot Pointed Flat in Midnight Navy editorial shot', portrait: false },
            { src: './assets/lookbook/look_navy_satin.jpg', alt: 'Midnight Navy flat worn on stone stairs', portrait: true },
            { src: './assets/products/r_navy.jpg', alt: 'Margot Midnight Navy studio angle', portrait: false },
            { src: './assets/products/r_knit_macro.jpg', alt: 'Fine architectural 3D knit texture macro', portrait: false },
            { src: './assets/proof/proof_fold_tote.jpg', alt: 'Foldable flat packed inside leather tote', portrait: false }
          ]
        },
        {
          id: 'cherry',
          name: 'Burgundy Wine',
          family: 'cherry',
          hex: '#7A2030',
          threeDColor: 'cherry',
          mainImg: './assets/products/r_burgundy.jpg',
          gallery: [
            { src: './assets/products/r_burgundy.jpg', alt: 'Margot Pointed Flat in Burgundy Wine', portrait: false },
            { src: './assets/lookbook/look_cherry_denim.jpg', alt: 'Red knit flat street styling', portrait: true },
            { src: './assets/products/r_knit_macro.jpg', alt: 'Fine 3D knit texture macro', portrait: false },
            { src: './assets/proof/proof_heel_pillow.jpg', alt: 'Soft heel cushion press test', portrait: false },
            { src: './assets/proof/proof_machine_wash.jpg', alt: 'Cold gentle wash proof', portrait: false }
          ]
        },
        {
          id: 'sage',
          name: 'Deep Forest',
          family: 'sage',
          hex: '#234B36',
          threeDColor: 'sage',
          mainImg: './assets/products/r_forest.jpg',
          gallery: [
            { src: './assets/products/r_forest.jpg', alt: 'Margot Pointed Flat in Deep Forest', portrait: false },
            { src: './assets/lookbook/look_sage_travel.jpg', alt: 'Forest green styling', portrait: true },
            { src: './assets/products/r_knit_macro.jpg', alt: 'Fine 3D knit texture macro', portrait: false },
            { src: './assets/products/v_insole.jpg', alt: 'Removable arch insole', portrait: false },
            { src: './assets/proof/proof_coffee_splash.jpg', alt: 'Hydrophobic splash proof', portrait: false }
          ]
        },
        {
          id: 'oat',
          name: 'Warm Charcoal',
          family: 'oat',
          hex: '#36383B',
          threeDColor: 'oat',
          mainImg: './assets/products/r_charcoal.jpg',
          gallery: [
            { src: './assets/products/r_charcoal.jpg', alt: 'Margot Pointed Flat in Warm Charcoal', portrait: false },
            { src: './assets/lookbook/look_oat_linen.jpg', alt: 'Minimal neutral styling', portrait: true },
            { src: './assets/products/r_knit_macro.jpg', alt: 'Fine 3D knit texture macro', portrait: false },
            { src: './assets/proof/proof_fold_tote.jpg', alt: 'Packable flat fold proof', portrait: false },
            { src: './assets/proof/proof_heel_pillow.jpg', alt: 'Heel pillow comfort detail', portrait: false }
          ]
        }
      ]
    },
    {
      handle: 'aero-travel-slipon',
      shortName: 'Aero Travel Slip-On',
      title: 'The Aero 360g Cloud Travel Slip-On',
      subtitle: 'DWR Water-Repellent Knit · 180° Packable · 15,000-Step Cushion',
      silhouette: 'travel-slipon',
      silhouetteLabel: 'Travel Slip-On',
      badge: '360g Ultralight · Rain-Repellent',
      weightGrams: 360,
      rating: 4.9,
      reviewCount: 1120,
      fitNote: '93% True to Size · Sock-Like Collar for Airport Security',
      prices: { AUD: 79, USD: 54, GBP: 42, AED: 195 },
      compareAt: { AUD: 105, USD: 70, GBP: 56, AED: 258 },
      description: 'Engineered for carry-on miles and sudden city showers. At just 360g per pair (nearly half the weight of traditional leather loafers), The Aero pairs a DWR water-beading 3D knit shell with dual-density rebound cushioning.',
      features: [
        '360g pair weight vs 680g leather loafers reduces end-of-day leg fatigue',
        'DWR hydrophobic upper makes raindrops and iced lattes bead right off',
        'Hands-free elastic collar slips on effortlessly at airport checkpoints',
        '180-degree flexible sole packs flat and springs right back into shape'
      ],
      defaultColor: 'sage',
      colors: [
        {
          id: 'sage',
          name: 'Soft Sage',
          family: 'sage',
          hex: '#8FA394',
          threeDColor: 'sage',
          mainImg: './assets/products/hero_allbirds_sage.jpg',
          gallery: [
            { src: './assets/products/hero_allbirds_sage.jpg', alt: 'Aero Cloud Travel Slip-On in Soft Sage with removable insole', portrait: false },
            { src: './assets/lookbook/look_sage_travel.jpg', alt: 'Aero Soft Sage worn beside aluminum carry-on luggage', portrait: true },
            { src: './assets/products/a_sage.jpg', alt: 'Aero Soft Sage studio profile', portrait: false },
            { src: './assets/products/a_droplet_macro.jpg', alt: 'Water droplets beading on knit surface', portrait: false },
            { src: './assets/products/a_insole_macro.jpg', alt: 'Dual-density removable travel insole', portrait: false }
          ]
        },
        {
          id: 'oat',
          name: 'Warm Oatmeal',
          family: 'oat',
          hex: '#D5CBB8',
          threeDColor: 'oat',
          mainImg: './assets/products/a_oat.jpg',
          gallery: [
            { src: './assets/products/a_oat.jpg', alt: 'Aero Cloud Travel Slip-On in Warm Oatmeal', portrait: false },
            { src: './assets/lookbook/look_oat_linen.jpg', alt: 'Warm Oatmeal effortless linen styling', portrait: true },
            { src: './assets/products/a_insole_macro.jpg', alt: 'Dual-density removable travel insole', portrait: false },
            { src: './assets/products/a_droplet_macro.jpg', alt: 'Water-beading knit macro', portrait: false },
            { src: './assets/proof/proof_fold_tote.jpg', alt: 'Packable travel fold proof', portrait: false }
          ]
        },
        {
          id: 'navy',
          name: 'Slate Blue',
          family: 'navy',
          hex: '#4B647D',
          threeDColor: 'navy',
          mainImg: './assets/products/a_slate_blue.jpg',
          gallery: [
            { src: './assets/products/a_slate_blue.jpg', alt: 'Aero Cloud Travel Slip-On in Slate Blue', portrait: false },
            { src: './assets/lookbook/look_navy_satin.jpg', alt: 'Navy knit commuter styling', portrait: true },
            { src: './assets/products/a_droplet_macro.jpg', alt: 'Water-beading knit macro', portrait: false },
            { src: './assets/products/a_insole_macro.jpg', alt: 'Dual-density removable insole', portrait: false },
            { src: './assets/proof/proof_coffee_splash.jpg', alt: 'Spill resistant coffee bead test', portrait: false }
          ]
        },
        {
          id: 'cherry',
          name: 'Obsidian Ink',
          family: 'cherry',
          hex: '#1E2226',
          threeDColor: 'cherry',
          mainImg: './assets/products/a_obsidian.jpg',
          gallery: [
            { src: './assets/products/a_obsidian.jpg', alt: 'Aero Cloud Travel Slip-On in Obsidian Ink', portrait: false },
            { src: './assets/lookbook/look_cherry_denim.jpg', alt: 'Urban street denim styling', portrait: true },
            { src: './assets/products/a_droplet_macro.jpg', alt: 'Water-beading knit macro', portrait: false },
            { src: './assets/products/a_insole_macro.jpg', alt: 'Dual-density removable insole', portrait: false },
            { src: './assets/proof/proof_machine_wash.jpg', alt: 'Machine wash mesh bag care', portrait: false }
          ]
        }
      ]
    }
  ];

  var SOLA_REVIEWS = [
    {
      author: 'Claire M. · Sydney, AU',
      verified: 'Verified Buyer · Aria Mary Jane (Cherry Red)',
      tag: 'wide',
      tagLabel: 'Wide Feet & Bunions',
      handle: 'aria-mary-jane',
      title: 'Zero blisters on day one — even with a left-foot bunion',
      body: 'I walked 12,400 steps around Surry Hills straight out of the box. The square knit toe box never pressed my bunion and that 4mm heel pillow is magic.'
    },
    {
      author: 'Hannah K. · London, UK',
      verified: 'Verified Buyer · Aero Travel Slip-On (Soft Sage)',
      tag: 'travel',
      tagLabel: 'Airport & Travel',
      handle: 'aero-travel-slipon',
      title: 'Survived Heathrow rain & 14 days in one carry-on',
      body: 'Raindrops literally rolled right off the knit upper during my walk to the Underground. Weighed them at home and they feel lighter than my house slippers.'
    },
    {
      author: 'Nadia A. · Dubai, UAE',
      verified: 'Verified Buyer · Margot Pointed Flat (Midnight Navy)',
      tag: 'wash',
      tagLabel: 'Machine Wash',
      handle: 'margot-pointed-flat',
      title: 'Washed three times already and still looks brand new',
      body: 'Spilled iced latte on the way to DIFC — most beaded off, and after a 20-minute cold wash in the mesh bag they air-dried overnight with zero glue lift.'
    },
    {
      author: 'Lauren T. · Melbourne, AU',
      verified: 'Verified Buyer · 2-Pair Bundle (Cherry + Oatmeal)',
      tag: 'wide',
      tagLabel: 'Wide Feet & Bunions',
      handle: 'aria-mary-jane',
      title: 'Ordered Cherry Red for fun, immediately added Oatmeal',
      body: 'The 2-pair 15% discount with free express air shipping made it an easy decision. Arrived in 6 business days in a sleek compact parcel with zero crushed boxes.'
    },
    {
      author: 'Sophie R. · New York, US',
      verified: 'Verified Buyer · Margot Pointed Flat (Burgundy)',
      tag: 'travel',
      tagLabel: 'Airport & Travel',
      handle: 'margot-pointed-flat',
      title: 'Folds right into my tote after client presentations',
      body: 'I used to dread switching from heels to commuter flats. The Margot looks dressy enough for the meeting itself and feels like walking on memory foam.'
    },
    {
      author: 'Mei L. · Singapore',
      verified: 'Verified Buyer · Aero Travel Slip-On (Warm Oatmeal)',
      tag: 'wash',
      tagLabel: 'Machine Wash',
      handle: 'aero-travel-slipon',
      title: 'Breathable in humid weather and easy to rinse fresh',
      body: 'The removable arch insole pops out in two seconds so everything dries fast. Finally a light-colored shoe I am not afraid to wear every single day.'
    }
  ];

  function getProductByHandle(handle) {
    for (var i = 0; i < SOLA_PRODUCTS.length; i++) {
      if (SOLA_PRODUCTS[i].handle === handle) return SOLA_PRODUCTS[i];
    }
    return SOLA_PRODUCTS[0];
  }

  function getColorById(product, colorId) {
    for (var i = 0; i < product.colors.length; i++) {
      if (product.colors[i].id === colorId) return product.colors[i];
    }
    return product.colors[0];
  }

  window.SOLA_CURRENCIES = SOLA_CURRENCIES;
  window.SOLA_SIZES = SOLA_SIZES;
  window.SOLA_PRODUCTS = SOLA_PRODUCTS;
  window.SOLA_REVIEWS = SOLA_REVIEWS;
  window.getSolaProduct = getProductByHandle;
  window.getSolaColor = getColorById;
})();
