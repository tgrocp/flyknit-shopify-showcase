/* SOLA KNIT — Persistent Multi-Page Cart, Currency & Shared Navigation Engine
 * Strict zero-dollar currency formatting: AUD 75 / USD 50 / GBP 39 / AED 184.
 */
(function () {
  'use strict';

  var CART_KEY = 'sola_cart_v1';
  var CURRENCY_KEY = 'sola_currency_v1';
  var listeners = [];

  function safeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {
      // Ignore storage quota / private mode restrictions
    }
  }

  var state = {
    currency: safeGet(CURRENCY_KEY, 'AUD'),
    cart: safeGet(CART_KEY, []),
    drawerOpen: false,
    mobileNavOpen: false
  };

  if (!window.SOLA_CURRENCIES || !window.SOLA_CURRENCIES[state.currency]) {
    state.currency = 'AUD';
  }
  if (!Array.isArray(state.cart)) {
    state.cart = [];
  }

  function formatMoney(amount, code) {
    var c = code || state.currency || 'AUD';
    return c + ' ' + Math.round(Number(amount) || 0);
  }

  function getUnitPrice(product, code) {
    var c = code || state.currency || 'AUD';
    return product.prices[c] || product.prices.AUD;
  }

  function getComparePrice(product, code) {
    var c = code || state.currency || 'AUD';
    return product.compareAt[c] || product.compareAt.AUD;
  }

  function computeTotals(promoCode) {
    var c = state.currency;
    var curCfg = window.SOLA_CURRENCIES[c] || window.SOLA_CURRENCIES.AUD;
    var totalPairs = 0;
    var subtotal = 0;

    for (var i = 0; i < state.cart.length; i++) {
      var item = state.cart[i];
      var prod = window.getSolaProduct(item.handle);
      var unit = getUnitPrice(prod, c);
      var q = Math.max(1, Number(item.qty) || 1);
      totalPairs += q;
      subtotal += unit * q;
    }

    var bundleUnlocked = totalPairs >= curCfg.freeThresholdPairs;
    var bundleDiscount = bundleUnlocked ? Math.round(subtotal * 0.15) : 0;
    var afterBundle = subtotal - bundleDiscount;
    var promoClean = String(promoCode || '').trim().toUpperCase();
    var promoValid = promoClean === 'SOLA10' || promoClean === 'WELCOME10';
    var promoDiscount = promoValid && afterBundle > 0 ? Math.round(afterBundle * 0.10) : 0;
    var shipping = totalPairs === 0 ? 0 : (bundleUnlocked ? 0 : curCfg.flatShipping);
    var grandTotal = Math.max(0, afterBundle - promoDiscount + shipping);

    return {
      currency: c,
      totalPairs: totalPairs,
      subtotal: subtotal,
      bundleUnlocked: bundleUnlocked,
      bundleDiscount: bundleDiscount,
      promoValid: promoValid,
      promoCode: promoValid ? promoClean : '',
      promoDiscount: promoDiscount,
      shipping: shipping,
      grandTotal: grandTotal,
      pairsNeeded: Math.max(0, curCfg.freeThresholdPairs - totalPairs)
    };
  }

  function persist() {
    safeSet(CART_KEY, state.cart);
    safeSet(CURRENCY_KEY, state.currency);
  }

  function notify() {
    renderHeaderCount();
    renderDrawer();
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](state);
      } catch (e) {
        // Keep other listeners running
      }
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  function setCurrency(code) {
    if (!window.SOLA_CURRENCIES[code]) return;
    state.currency = code;
    persist();
    var sel = document.getElementById('sk-currency-select');
    if (sel) sel.value = code;
    notify();
  }

  function addItem(entry, openDrawerAfter) {
    var handle = entry.handle || 'aria-mary-jane';
    var prod = window.getSolaProduct(handle);
    var col = window.getSolaColor(prod, entry.colorId || prod.defaultColor);
    var sizeEu = entry.sizeEu || 'EU 38';
    var width = entry.width || 'Medium';
    var qty = Math.max(1, Number(entry.qty) || 1);

    var found = false;
    for (var i = 0; i < state.cart.length; i++) {
      var it = state.cart[i];
      if (it.handle === prod.handle && it.colorId === col.id && it.sizeEu === sizeEu && it.width === width) {
        it.qty += qty;
        found = true;
        break;
      }
    }
    if (!found) {
      state.cart.push({
        handle: prod.handle,
        colorId: col.id,
        sizeEu: sizeEu,
        width: width,
        qty: qty
      });
    }
    persist();
    notify();
    showToast('Added ' + prod.shortName + ' (' + col.name + ', ' + sizeEu + ') to bag');
    if (openDrawerAfter !== false) {
      openDrawer();
    }
  }

  function updateQty(index, delta) {
    if (index < 0 || index >= state.cart.length) return;
    state.cart[index].qty += delta;
    if (state.cart[index].qty <= 0) {
      state.cart.splice(index, 1);
    }
    persist();
    notify();
  }

  function removeItem(index) {
    if (index < 0 || index >= state.cart.length) return;
    state.cart.splice(index, 1);
    persist();
    notify();
  }

  function clearCart() {
    state.cart = [];
    persist();
    notify();
  }

  function openDrawer() {
    state.drawerOpen = true;
    var bd = document.getElementById('sk-drawer-backdrop');
    var dr = document.getElementById('sk-drawer');
    if (bd) bd.classList.add('is-open');
    if (dr) dr.classList.add('is-open');
    renderDrawer();
  }

  function closeDrawer() {
    state.drawerOpen = false;
    var bd = document.getElementById('sk-drawer-backdrop');
    var dr = document.getElementById('sk-drawer');
    if (bd) bd.classList.remove('is-open');
    if (dr) dr.classList.remove('is-open');
  }

  function toggleMobileNav(open) {
    state.mobileNavOpen = typeof open === 'boolean' ? open : !state.mobileNavOpen;
    var bd = document.getElementById('sk-mobile-nav-backdrop');
    var nav = document.getElementById('sk-mobile-nav');
    if (bd) bd.classList.toggle('is-open', state.mobileNavOpen);
    if (nav) nav.classList.toggle('is-open', state.mobileNavOpen);
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('sk-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('is-show');
    }, 2600);
  }

  function renderHeaderCount() {
    var totals = computeTotals('');
    var badge = document.getElementById('sk-bag-count');
    if (badge) badge.textContent = String(totals.totalPairs);
  }

  function renderDrawer() {
    var body = document.getElementById('sk-drawer-body');
    var progText = document.getElementById('sk-drawer-prog-text');
    var progFill = document.getElementById('sk-drawer-prog-fill');
    var foot = document.getElementById('sk-drawer-foot');
    if (!body || !foot) return;

    var totals = computeTotals('');
    var pct = Math.min(100, Math.round((totals.totalPairs / 2) * 100));
    if (progFill) progFill.style.width = pct + '%';
    if (progText) {
      if (totals.totalPairs === 0) {
        progText.textContent = 'Add any 2 pairs to unlock 15% Bundle Off + FREE Express Air Shipping';
      } else if (totals.pairsNeeded > 0) {
        progText.textContent = 'Just 1 more pair away from 15% Bundle Off + FREE Express Air Shipping!';
      } else {
        progText.textContent = 'Unlocked! 15% Bundle Discount + FREE Express Air Shipping applied.';
      }
    }

    if (state.cart.length === 0) {
      body.innerHTML =
        '<div style="text-align:center;padding:34px 10px;">' +
          '<div style="font-family:var(--serif);font-size:21px;font-weight:700;margin-bottom:8px;">Your bag is empty</div>' +
          '<p style="font-size:13.5px;color:var(--muted);margin:0 0 20px;">Start with our featherweight 3D-knit icons. Mix and match any 2 pairs to save 15%.</p>' +
          '<a href="./shop.html" class="sk-btn sk-btn-primary sk-btn-sm">Explore All 3 Silhouettes</a>' +
        '</div>';
    } else {
      var html = '';
      for (var i = 0; i < state.cart.length; i++) {
        var it = state.cart[i];
        var prod = window.getSolaProduct(it.handle);
        var col = window.getSolaColor(prod, it.colorId);
        var lineAmt = getUnitPrice(prod) * it.qty;
        html +=
          '<div class="sk-cart-item">' +
            '<img class="sk-cart-thumb" src="' + col.mainImg + '" alt="' + prod.shortName + '" />' +
            '<div>' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">' +
                '<a href="./product.html?handle=' + prod.handle + '&color=' + col.id + '" style="font-weight:800;font-size:14px;">' + prod.shortName + '</a>' +
                '<strong style="font-size:13.5px;white-space:nowrap;">' + formatMoney(lineAmt) + '</strong>' +
              '</div>' +
              '<div style="font-size:12px;color:var(--muted);margin-top:2px;">' + col.name + ' · ' + it.sizeEu + ' · ' + it.width + '</div>' +
              '<div class="sk-qty-row">' +
                '<div class="sk-qty-ctrl">' +
                  '<button type="button" data-cart-dec="' + i + '" aria-label="Decrease quantity">-</button>' +
                  '<span>' + it.qty + '</span>' +
                  '<button type="button" data-cart-inc="' + i + '" aria-label="Increase quantity">+</button>' +
                '</div>' +
                '<button type="button" data-cart-rm="' + i + '" style="background:none;border:none;color:var(--muted);font-size:12px;cursor:pointer;text-decoration:underline;">Remove</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      if (!totals.bundleUnlocked) {
        var upsellProd = state.cart[0].handle === 'aria-mary-jane'
          ? window.getSolaProduct('aero-travel-slipon')
          : window.getSolaProduct('aria-mary-jane');
        var upsellCol = window.getSolaColor(upsellProd, upsellProd.defaultColor);
        html +=
          '<div style="background:var(--cherry-soft);border:1px dashed rgba(182,36,50,0.4);border-radius:12px;padding:12px;margin-top:6px;">' +
            '<div style="font-size:11px;font-weight:800;color:var(--cherry);text-transform:uppercase;letter-spacing:0.06em;">Unlock 15% Off + Free Shipping</div>' +
            '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;">' +
              '<img src="' + upsellCol.mainImg + '" alt="' + upsellProd.shortName + '" style="width:52px;height:52px;border-radius:8px;object-fit:cover;" />' +
              '<div style="flex:1;">' +
                '<div style="font-size:13px;font-weight:700;">' + upsellProd.shortName + '</div>' +
                '<div style="font-size:11.5px;color:var(--muted);">' + upsellCol.name + ' · ' + formatMoney(getUnitPrice(upsellProd)) + '</div>' +
              '</div>' +
              '<button type="button" class="sk-btn sk-btn-primary sk-btn-sm" id="sk-drawer-upsell-btn" data-handle="' + upsellProd.handle + '" data-color="' + upsellCol.id + '">+ Add</button>' +
            '</div>' +
          '</div>';
      }
      body.innerHTML = html;
    }

    var shipStr = totals.totalPairs === 0 ? formatMoney(0) : (totals.shipping === 0 ? 'FREE' : formatMoney(totals.shipping));
    foot.innerHTML =
      '<div class="sk-sum-line"><span>Subtotal (' + totals.totalPairs + ' pair' + (totals.totalPairs === 1 ? '' : 's') + ')</span><strong>' + formatMoney(totals.subtotal) + '</strong></div>' +
      (totals.bundleDiscount > 0
        ? '<div class="sk-sum-line is-discount"><span>2-Pair Bundle Savings (15% Off)</span><span>-' + formatMoney(totals.bundleDiscount) + '</span></div>'
        : '') +
      '<div class="sk-sum-line"><span>Express Air Shipping</span><strong>' + shipStr + '</strong></div>' +
      '<div class="sk-sum-line is-total"><span>Estimated Total</span><span>' + formatMoney(totals.grandTotal) + '</span></div>' +
      '<a href="./checkout.html" class="sk-btn sk-btn-primary sk-btn-full" style="' + (totals.totalPairs === 0 ? 'opacity:0.65;' : '') + '">Proceed to Express Checkout</a>' +
      '<div style="text-align:center;font-size:11.5px;color:var(--muted);">30-Day Blister-Free Wear Trial · Direct Air Dispatch in 24-48h</div>';

    var decBtns = body.querySelectorAll('[data-cart-dec]');
    for (var d = 0; d < decBtns.length; d++) {
      decBtns[d].addEventListener('click', function () { updateQty(Number(this.getAttribute('data-cart-dec')), -1); });
    }
    var incBtns = body.querySelectorAll('[data-cart-inc]');
    for (var n = 0; n < incBtns.length; n++) {
      incBtns[n].addEventListener('click', function () { updateQty(Number(this.getAttribute('data-cart-inc')), 1); });
    }
    var rmBtns = body.querySelectorAll('[data-cart-rm]');
    for (var r = 0; r < rmBtns.length; r++) {
      rmBtns[r].addEventListener('click', function () { removeItem(Number(this.getAttribute('data-cart-rm'))); });
    }
    var upBtn = document.getElementById('sk-drawer-upsell-btn');
    if (upBtn) {
      upBtn.addEventListener('click', function () {
        addItem({
          handle: this.getAttribute('data-handle'),
          colorId: this.getAttribute('data-color'),
          sizeEu: state.cart[0] ? state.cart[0].sizeEu : 'EU 38',
          width: 'Medium',
          qty: 1
        }, true);
      });
    }
  }

  function buildShell(activeNav) {
    var navItems = [
      { id: 'shop', label: 'Shop All', href: './shop.html' },
      { id: 'aria', label: 'Aria Mary Jane', href: './product.html?handle=aria-mary-jane' },
      { id: 'margot', label: 'Margot Flat', href: './product.html?handle=margot-pointed-flat' },
      { id: 'aero', label: 'Aero Slip-On', href: './product.html?handle=aero-travel-slipon' },
      { id: 'craft', label: '3D Craft & Care', href: './craft.html' },
      { id: 'fit', label: 'Size & Fit', href: './fit-guide.html' }
    ];

    var navHtml = '';
    var mobileNavHtml = '';
    for (var i = 0; i < navItems.length; i++) {
      var cls = navItems[i].id === activeNav ? ' class="is-active"' : '';
      navHtml += '<a href="' + navItems[i].href + '"' + cls + '>' + navItems[i].label + '</a>';
      mobileNavHtml += '<a href="' + navItems[i].href + '"' + cls + '>' + navItems[i].label + '</a>';
    }

    var curOpts = '';
    var keys = Object.keys(window.SOLA_CURRENCIES);
    for (var k = 0; k < keys.length; k++) {
      var code = keys[k];
      curOpts += '<option value="' + code + '"' + (code === state.currency ? ' selected' : '') + '>' + code + '</option>';
    }

    var headerMount = document.getElementById('sk-header-mount');
    if (headerMount) {
      headerMount.innerHTML =
        '<div class="sk-announce">' +
          '<div class="sk-container sk-announce-inner">' +
            '<div class="sk-announce-copy">' +
              '<span class="sk-announce-pill">Bundle Offer</span>' +
              '<span>Buy Any 2 Pairs, Save 15% + Free Express Air Shipping · 30-Day Blister-Free Wear Trial</span>' +
            '</div>' +
            '<a class="sk-studio-link" href="./design-hub.html">Design Hub &amp; 3 Demos &nearr;</a>' +
          '</div>' +
        '</div>' +
        '<header class="sk-header">' +
          '<div class="sk-container sk-header-inner">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<button type="button" class="sk-menu-btn" id="sk-menu-open" aria-label="Open menu">&#9776;</button>' +
              '<a class="sk-logo" href="./index.html"><span class="sk-logo-mark">S</span>SOLA KNIT</a>' +
            '</div>' +
            '<nav class="sk-nav" aria-label="Primary">' + navHtml + '</nav>' +
            '<div class="sk-header-actions">' +
              '<select id="sk-currency-select" class="sk-currency-select" aria-label="Currency">' + curOpts + '</select>' +
              '<button type="button" id="sk-bag-open" class="sk-bag-btn">' +
                '<span>Bag</span>' +
                '<span class="sk-bag-count" id="sk-bag-count">0</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<div class="sk-mobile-nav-backdrop" id="sk-mobile-nav-backdrop"></div>' +
        '<aside class="sk-mobile-nav" id="sk-mobile-nav" aria-label="Mobile Navigation">' +
          '<div class="sk-mobile-nav-head">' +
            '<span class="sk-logo" style="font-size:17px;"><span class="sk-logo-mark">S</span>SOLA KNIT</span>' +
            '<button type="button" id="sk-menu-close" style="background:none;border:none;font-size:22px;cursor:pointer;">&times;</button>' +
          '</div>' +
          '<a href="./index.html"' + (activeNav === 'home' ? ' class="is-active"' : '') + '>Home</a>' +
          mobileNavHtml +
          '<a href="./policies.html">Shipping, Returns &amp; FAQ</a>' +
          '<a href="./checkout.html">Express Checkout</a>' +
          '<a href="./design-hub.html" style="margin-top:auto;border:1px solid var(--line-strong);text-align:center;">Design Hub &amp; 3 Demos</a>' +
        '</aside>';
    }

    var footerMount = document.getElementById('sk-footer-mount');
    if (footerMount) {
      footerMount.innerHTML =
        '<footer class="sk-footer">' +
          '<div class="sk-container">' +
            '<div class="sk-footer-grid">' +
              '<div>' +
                '<a class="sk-logo" href="./index.html" style="color:#FAF7F2;margin-bottom:12px;"><span class="sk-logo-mark">S</span>SOLA KNIT</a>' +
                '<p style="font-size:13.5px;color:#B8AFA3;margin:0 0 16px;max-width:340px;">Featherweight 3D-knitted footwear engineered directly in our knit atelier. Zero break-in blisters, cold machine washable, shipped direct worldwide via express air.</p>' +
                '<div style="font-size:12px;color:var(--gold);font-weight:700;">AUD · USD · GBP · AED Supported · 30-Day Fit Guarantee</div>' +
              '</div>' +
              '<div>' +
                '<h4>Shop Silhouettes</h4>' +
                '<ul>' +
                  '<li><a href="./shop.html">Shop Full Collection</a></li>' +
                  '<li><a href="./product.html?handle=aria-mary-jane">The Aria Knit Mary Jane</a></li>' +
                  '<li><a href="./product.html?handle=margot-pointed-flat">The Margot Pointed Flat</a></li>' +
                  '<li><a href="./product.html?handle=aero-travel-slipon">The Aero 360g Slip-On</a></li>' +
                  '<li><a href="./checkout.html">Express Checkout</a></li>' +
                '</ul>' +
              '</div>' +
              '<div>' +
                '<h4>Craft &amp; Sizing</h4>' +
                '<ul>' +
                  '<li><a href="./craft.html">4-Layer 3D Knit Engineering</a></li>' +
                  '<li><a href="./3d-lab.html">Fullscreen 3D Anatomy Lab</a></li>' +
                  '<li><a href="./fit-guide.html">Interactive Size &amp; Fit Calculator</a></li>' +
                  '<li><a href="./craft.html#wash-care">3-Step Cold Machine Wash</a></li>' +
                '</ul>' +
              '</div>' +
              '<div>' +
                '<h4>Support &amp; Studio</h4>' +
                '<ul>' +
                  '<li><a href="./policies.html#shipping">Global Air Shipping (5-9 Days)</a></li>' +
                  '<li><a href="./policies.html#returns">30-Day Returns &amp; Exchanges</a></li>' +
                  '<li><a href="./policies.html#faq">Frequently Asked Questions</a></li>' +
                  '<li><a href="./policies.html#privacy">Privacy &amp; Terms</a></li>' +
                  '<li><a href="./design-hub.html" style="color:var(--gold);">Design &amp; Theme Studio (3 Demos)</a></li>' +
                '</ul>' +
              '</div>' +
            '</div>' +
            '<div class="sk-footer-bottom">' +
              '<span>&copy; 2026 SOLA KNIT Direct Footwear Atelier. All rights reserved.</span>' +
              '<span>Zero-Stock Direct Air Fulfillment · Shopify OS 2.0 Ready</span>' +
            '</div>' +
          '</div>' +
        '</footer>';
    }

    if (!document.getElementById('sk-drawer')) {
      var drawerWrap = document.createElement('div');
      drawerWrap.innerHTML =
        '<div class="sk-drawer-backdrop" id="sk-drawer-backdrop"></div>' +
        '<aside class="sk-drawer" id="sk-drawer" aria-label="Shopping Bag">' +
          '<div class="sk-drawer-head">' +
            '<strong style="font-family:var(--serif);font-size:20px;">Your Shopping Bag</strong>' +
            '<button type="button" id="sk-drawer-close" style="background:none;border:none;font-size:24px;cursor:pointer;line-height:1;">&times;</button>' +
          '</div>' +
          '<div class="sk-drawer-progress">' +
            '<div id="sk-drawer-prog-text"></div>' +
            '<div class="sk-progress-bar"><div class="sk-progress-fill" id="sk-drawer-prog-fill" style="width:0%;"></div></div>' +
          '</div>' +
          '<div class="sk-drawer-body" id="sk-drawer-body"></div>' +
          '<div class="sk-drawer-foot" id="sk-drawer-foot"></div>' +
        '</aside>' +
        '<div class="sk-toast" id="sk-toast" role="status" aria-live="polite"></div>';
      document.body.appendChild(drawerWrap);
    }

    var curSel = document.getElementById('sk-currency-select');
    if (curSel) {
      curSel.addEventListener('change', function () {
        setCurrency(this.value);
      });
    }
    var bagOpen = document.getElementById('sk-bag-open');
    if (bagOpen) bagOpen.addEventListener('click', openDrawer);
    var drawerClose = document.getElementById('sk-drawer-close');
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    var drawerBd = document.getElementById('sk-drawer-backdrop');
    if (drawerBd) drawerBd.addEventListener('click', closeDrawer);

    var menuOpen = document.getElementById('sk-menu-open');
    if (menuOpen) menuOpen.addEventListener('click', function () { toggleMobileNav(true); });
    var menuClose = document.getElementById('sk-menu-close');
    if (menuClose) menuClose.addEventListener('click', function () { toggleMobileNav(false); });
    var menuBd = document.getElementById('sk-mobile-nav-backdrop');
    if (menuBd) menuBd.addEventListener('click', function () { toggleMobileNav(false); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeDrawer();
        toggleMobileNav(false);
      }
    });
  }

  function initPage(opts) {
    var cfg = opts || {};
    buildShell(cfg.activeNav || 'home');
    renderHeaderCount();
    renderDrawer();
  }

  window.SolaStore = {
    initPage: initPage,
    getState: function () { return state; },
    subscribe: subscribe,
    setCurrency: setCurrency,
    formatMoney: formatMoney,
    getUnitPrice: getUnitPrice,
    getComparePrice: getComparePrice,
    computeTotals: computeTotals,
    addItem: addItem,
    updateQty: updateQty,
    removeItem: removeItem,
    clearCart: clearCart,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    showToast: showToast
  };
})();
