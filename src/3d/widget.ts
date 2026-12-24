/**
 * Embeddable Fly-Knit 3D Exploded Anatomy Widget.
 * Exposes window.mountFlyKnit3D(containerEl, options) -> FlyKnit3DController.
 * Loads external transparent PNGs via assetBaseUrl (or assetUrls overrides) with zero base64 bloat.
 */

const FK3D_SVG_NS = 'http://www.w3.org/2000/svg';

function normalizeBaseUrl(raw?: string): string {
  const value = (raw && raw.trim().length > 0) ? raw.trim() : './assets/3d/';
  return value.endsWith('/') ? value : `${value}/`;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0.85;
  return Math.max(0, Math.min(1, val));
}

function validateColorway(raw?: string): ColorwayId {
  if (raw === 'cherry' || raw === 'navy' || raw === 'oat' || raw === 'sage') return raw;
  return 'sage';
}

function validateTheme(raw?: string): StageTheme {
  if (raw === 'light' || raw === 'warm' || raw === 'dark') return raw;
  return 'dark';
}

function validateLocale(raw?: string): Locale {
  return raw === 'en' ? 'en' : 'zh';
}

function validateFocus(raw?: number): LayerId | -1 {
  if (raw === 0 || raw === 1 || raw === 2 || raw === 3) return raw;
  return -1;
}

function nextTheme(current: StageTheme): StageTheme {
  if (current === 'dark') return 'warm';
  if (current === 'warm') return 'light';
  return 'dark';
}

function resolveContainer(containerEl: HTMLElement | string): HTMLElement {
  if (typeof containerEl === 'string') {
    const found = document.querySelector<HTMLElement>(containerEl);
    if (!found) {
      throw new Error(`mountFlyKnit3D: container not found for selector "${containerEl}"`);
    }
    return found;
  }
  if (!containerEl) {
    throw new Error('mountFlyKnit3D: valid container element is required');
  }
  return containerEl;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function mountFlyKnit3D(
  containerEl: HTMLElement | string,
  options: FlyKnit3DOptions = {}
): FlyKnit3DController {
  const container = resolveContainer(containerEl);
  const compact = Boolean(options.compact);
  const baseUrl = normalizeBaseUrl(options.assetBaseUrl);
  const assetOverrides = options.assetUrls || {};
  const onColorChange = typeof options.onColorChange === 'function' ? options.onColorChange : null;

  function resolveAssetUrl(key: AssetKey): string {
    const override = assetOverrides[key];
    if (override && override.trim().length > 0) return override;
    return `${baseUrl}${key}.png`;
  }

  const initialExplode =
    options.initialExplode !== undefined ? clamp01(options.initialExplode) : 0.85;
  const initialFocus = validateFocus(options.initialFocus);

  const state: SceneState = {
    targetExplode: initialExplode,
    colorway: validateColorway(options.initialColor),
    splashEnabled: Boolean(options.initialSplash),
    autoOrbit: Boolean(options.initialOrbit),
    focusedLayer: initialFocus,
    theme: validateTheme(options.theme),
    locale: validateLocale(options.locale),
    targetRotX: -6,
    targetRotY: 8,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
  };

  // Springs for smooth inertia
  const explodeSpring: SpringValue = createSpring(initialExplode, 130, 20);
  const rotXSpring: SpringValue = createSpring(state.targetRotX, 120, 18);
  const rotYSpring: SpringValue = createSpring(state.targetRotY, 120, 18);
  const focusScales: SpringValue[] = SHOE_LAYERS.map((l) =>
    createSpring(initialFocus === l.id ? 1.08 : 1.0, 160, 22)
  );
  const layerOpacities: SpringValue[] = SHOE_LAYERS.map((l) =>
    createSpring(initialFocus === -1 || initialFocus === l.id ? 1.0 : 0.22, 160, 24)
  );

  // Build scoped DOM shell (.fk3d-*)
  container.innerHTML = '';
  const root = createEl('div', 'fk3d-root');
  root.dataset.theme = state.theme;
  root.dataset.mode = compact ? 'compact' : 'full';
  root.dataset.locale = state.locale;

  // Topbar
  const topbar = createEl('div', 'fk3d-topbar');
  const tbLeft = createEl('div', 'fk3d-tb-left');
  const badgeEl = createEl('span', 'fk3d-badge');
  const titleWrap = createEl('div', 'fk3d-tb-titles');
  const titleEl = createEl('div', 'fk3d-tb-title');
  const subtitleEl = createEl('div', 'fk3d-tb-sub');
  titleWrap.appendChild(titleEl);
  titleWrap.appendChild(subtitleEl);
  tbLeft.appendChild(badgeEl);
  tbLeft.appendChild(titleWrap);

  const tbActions = createEl('div', 'fk3d-tb-actions');
  const btnAssemble = createEl('button', 'fk3d-pill-btn');
  btnAssemble.type = 'button';
  const btnExplode = createEl('button', 'fk3d-pill-btn');
  btnExplode.type = 'button';
  const btnOrbit = createEl('button', 'fk3d-pill-btn');
  btnOrbit.type = 'button';
  const btnSplash = createEl('button', 'fk3d-pill-btn');
  btnSplash.type = 'button';
  const btnTheme = createEl('button', 'fk3d-pill-btn');
  btnTheme.type = 'button';
  const btnLocale = createEl('button', 'fk3d-pill-btn fk3d-locale-btn');
  btnLocale.type = 'button';

  tbActions.appendChild(btnAssemble);
  tbActions.appendChild(btnExplode);
  tbActions.appendChild(btnOrbit);
  tbActions.appendChild(btnSplash);
  tbActions.appendChild(btnTheme);
  tbActions.appendChild(btnLocale);

  topbar.appendChild(tbLeft);
  topbar.appendChild(tbActions);

  // Main layout
  const mainGrid = createEl('div', 'fk3d-main');

  // Interactive 3D Stage
  const stageWrap = createEl('div', 'fk3d-stage');
  stageWrap.setAttribute('role', 'region');
  const ambientGlow = createEl('div', 'fk3d-glow');
  const floorShadow = createEl('div', 'fk3d-floor-shadow');
  const shoeStage = createEl('div', 'fk3d-shoe-stage');

  const calloutSvg = document.createElementNS(FK3D_SVG_NS, 'svg');
  calloutSvg.setAttribute('class', 'fk3d-callout-svg');
  calloutSvg.setAttribute('preserveAspectRatio', 'none');

  const dropletCanvas = createEl('canvas', 'fk3d-droplet-canvas');
  const ctx = dropletCanvas.getContext('2d');

  const hintEl = createEl('div', 'fk3d-hint');

  const bottomBar = createEl('div', 'fk3d-bottom-bar');
  const sliderLeftEl = createEl('span', 'fk3d-sl-label');
  const explodeSlider = createEl('input', 'fk3d-slider');
  explodeSlider.type = 'range';
  explodeSlider.min = '0';
  explodeSlider.max = '100';
  explodeSlider.value = String(Math.round(state.targetExplode * 100));
  const sliderRightEl = createEl('span', 'fk3d-sl-label');
  const explodeReadout = createEl('span', 'fk3d-readout', `${Math.round(state.targetExplode * 100)}%`);
  bottomBar.appendChild(sliderLeftEl);
  bottomBar.appendChild(explodeSlider);
  bottomBar.appendChild(sliderRightEl);
  bottomBar.appendChild(explodeReadout);

  stageWrap.appendChild(ambientGlow);
  stageWrap.appendChild(floorShadow);
  stageWrap.appendChild(shoeStage);
  stageWrap.appendChild(calloutSvg);
  stageWrap.appendChild(dropletCanvas);
  stageWrap.appendChild(hintEl);
  stageWrap.appendChild(bottomBar);

  // Side Inspector
  const inspector = createEl('aside', 'fk3d-inspector');

  const swatchSec = createEl('div', 'fk3d-sec');
  const swatchHead = createEl('div', 'fk3d-sec-lbl');
  const swatchHeadTitle = createEl('span', '');
  const swatchHeadSub = createEl('span', 'fk3d-sec-sub');
  swatchHead.appendChild(swatchHeadTitle);
  swatchHead.appendChild(swatchHeadSub);
  const swatchRow = createEl('div', 'fk3d-swatch-row');
  swatchSec.appendChild(swatchHead);
  swatchSec.appendChild(swatchRow);

  const layersSec = createEl('div', 'fk3d-sec');
  const layersHead = createEl('div', 'fk3d-sec-lbl');
  const layersHeadTitle = createEl('span', '');
  const btnResetFocus = createEl('button', 'fk3d-reset-btn');
  btnResetFocus.type = 'button';
  layersHead.appendChild(layersHeadTitle);
  layersHead.appendChild(btnResetFocus);
  const layerList = createEl('div', 'fk3d-layer-list');
  layersSec.appendChild(layersHead);
  layersSec.appendChild(layerList);

  const detailCard = createEl('div', 'fk3d-detail-box');

  inspector.appendChild(swatchSec);
  inspector.appendChild(layersSec);
  inspector.appendChild(detailCard);

  mainGrid.appendChild(stageWrap);
  mainGrid.appendChild(inspector);

  root.appendChild(topbar);
  root.appendChild(mainGrid);
  container.appendChild(root);

  const dropletEngine = new DropletEngine();

  // Create 4 layered DOM image containers
  const layerEls: HTMLElement[] = [];
  const layerImgs: HTMLImageElement[] = [];

  for (const spec of SHOE_LAYERS) {
    const el = createEl('div', 'fk3d-shoe-layer');
    el.dataset.layerId = String(spec.id);
    const img = createEl('img', '');
    img.src = resolveAssetUrl(spec.assetKey);
    img.alt = state.locale === 'en' ? spec.titleEn : spec.titleZh;
    img.draggable = false;
    el.appendChild(img);

    el.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      toggleFocus(spec.id);
    });

    shoeStage.appendChild(el);
    layerEls.push(el);
    layerImgs.push(img);
  }

  // Create SVG callout line & pill nodes per layer
  interface CalloutNodes {
    line1: SVGLineElement;
    line2: SVGLineElement;
    dot: SVGCircleElement;
    ring: SVGCircleElement;
    label: SVGTextElement;
    sublabel: SVGTextElement;
    bg: SVGRectElement;
  }

  const callouts: CalloutNodes[] = SHOE_LAYERS.map(() => {
    const line1 = document.createElementNS(FK3D_SVG_NS, 'line');
    const line2 = document.createElementNS(FK3D_SVG_NS, 'line');
    const ring = document.createElementNS(FK3D_SVG_NS, 'circle');
    const dot = document.createElementNS(FK3D_SVG_NS, 'circle');
    const bg = document.createElementNS(FK3D_SVG_NS, 'rect');
    const label = document.createElementNS(FK3D_SVG_NS, 'text');
    const sublabel = document.createElementNS(FK3D_SVG_NS, 'text');

    line1.setAttribute('stroke-width', '1.35');
    line2.setAttribute('stroke-width', '1.35');
    ring.setAttribute('r', '7.5');
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke-width', '1.35');
    dot.setAttribute('r', '3.2');
    bg.setAttribute('rx', '8');
    bg.setAttribute('height', '40');
    bg.setAttribute('width', '172');

    label.setAttribute('font-size', '11');
    label.setAttribute('font-weight', '700');
    sublabel.setAttribute('font-size', '9.5');

    calloutSvg.appendChild(line1);
    calloutSvg.appendChild(line2);
    calloutSvg.appendChild(ring);
    calloutSvg.appendChild(dot);
    calloutSvg.appendChild(bg);
    calloutSvg.appendChild(label);
    calloutSvg.appendChild(sublabel);

    return { line1, line2, dot, ring, bg, label, sublabel };
  });

  function strings(): LocaleStrings {
    return LOCALE_STRINGS[state.locale];
  }

  function updateCalloutTexts(): void {
    const isEn = state.locale === 'en';
    for (let i = 0; i < SHOE_LAYERS.length; i++) {
      const spec = SHOE_LAYERS[i];
      const cn = callouts[i];
      cn.label.textContent = `${spec.code} ${isEn ? spec.calloutTitleEn : spec.calloutTitleZh}`;
      cn.sublabel.textContent = isEn ? spec.calloutSubEn : spec.calloutSubZh;
      layerImgs[i].alt = isEn ? spec.titleEn : spec.titleZh;
    }
  }

  function renderSwatches(): void {
    const isEn = state.locale === 'en';
    swatchRow.innerHTML = '';
    for (const cw of COLORWAYS) {
      const btn = createEl('button', 'fk3d-swatch-btn' + (state.colorway === cw.id ? ' is-active' : ''));
      btn.type = 'button';
      btn.title = `${cw.labelZh} / ${cw.labelEn}`;
      const dot = createEl('span', 'fk3d-sw-dot');
      dot.style.background = cw.swatchHex;
      const lbl = createEl('span', 'fk3d-sw-lbl', isEn ? cw.labelEn : cw.labelZh);
      btn.appendChild(dot);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        applyColorway(cw.id, true);
      });
      swatchRow.appendChild(btn);
    }
  }

  function applyColorway(id: ColorwayId, notify: boolean): void {
    const valid = validateColorway(id);
    state.colorway = valid;
    const cw = COLORWAYS.find((c) => c.id === valid)!;
    layerImgs[0].src = resolveAssetUrl(cw.upperAssetKey);
    ambientGlow.style.background = `radial-gradient(circle, ${cw.glowRgba} 0%, rgba(0,0,0,0) 70%)`;
    renderSwatches();
    updateDetailCard();
    if (notify && onColorChange) {
      onColorChange(valid);
    }
  }

  function renderLayerCards(): void {
    const isEn = state.locale === 'en';
    layerList.innerHTML = '';
    for (const spec of SHOE_LAYERS) {
      const isActive = state.focusedLayer === spec.id;
      const card = createEl('button', 'fk3d-layer-card' + (isActive ? ' is-active' : ''));
      card.type = 'button';
      const top = createEl('div', 'fk3d-lc-top');
      top.appendChild(createEl('span', 'fk3d-lc-code', spec.code));
      top.appendChild(createEl('span', 'fk3d-lc-tag', isEn ? spec.tagEn : spec.tagZh));
      const title = createEl('div', 'fk3d-lc-title', isEn ? spec.titleEn : spec.titleZh);
      const sub = createEl('div', 'fk3d-lc-sub', isEn ? spec.titleZh : spec.titleEn);
      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(sub);
      card.addEventListener('click', () => toggleFocus(spec.id));
      layerList.appendChild(card);
    }
  }

  function updateDetailCard(): void {
    const s = strings();
    const isEn = state.locale === 'en';
    detailCard.innerHTML = '';

    if (state.focusedLayer === -1) {
      const cw = COLORWAYS.find((c) => c.id === state.colorway)!;
      const cwLabel = isEn ? cw.labelEn : `${cw.labelZh}（${cw.labelEn}）`;
      detailCard.appendChild(createEl('div', 'fk3d-dc-kicker', `${s.overviewKicker} · ${cwLabel}`));
      detailCard.appendChild(createEl('div', 'fk3d-dc-title', s.overviewTitle));
      detailCard.appendChild(
        createEl('div', 'fk3d-dc-desc', compact ? s.overviewDescCompact : s.overviewDescFull)
      );
      btnResetFocus.style.display = 'none';
    } else {
      const spec = SHOE_LAYERS[state.focusedLayer];
      detailCard.appendChild(
        createEl('div', 'fk3d-dc-kicker', `${spec.code} · ${isEn ? spec.tagEn : spec.tagZh}`)
      );
      detailCard.appendChild(createEl('div', 'fk3d-dc-title', isEn ? spec.titleEn : spec.titleZh));
      detailCard.appendChild(createEl('div', 'fk3d-dc-metric', isEn ? spec.metricEn : spec.metricZh));
      detailCard.appendChild(createEl('div', 'fk3d-dc-desc', isEn ? spec.descEn : spec.descZh));
      btnResetFocus.style.display = 'inline-flex';
    }
  }

  function applyLocale(): void {
    const s = strings();
    root.dataset.locale = state.locale;
    badgeEl.textContent = s.badge;
    titleEl.textContent = s.title;
    subtitleEl.textContent = s.subtitle;
    btnAssemble.textContent = s.btnAssemble;
    btnExplode.textContent = s.btnExplode;
    btnLocale.textContent = s.btnLocaleToggle;
    hintEl.textContent = compact ? s.hintCompact : s.hintFull;
    stageWrap.setAttribute('aria-label', s.stageAriaLabel);
    sliderLeftEl.textContent = s.sliderLeft;
    sliderRightEl.textContent = s.sliderRight;
    swatchHeadTitle.textContent = s.swatchesHeading;
    swatchHeadSub.textContent = s.swatchesSub;
    layersHeadTitle.textContent = s.layersHeading;
    btnResetFocus.textContent = s.btnResetFocus;

    updateCalloutTexts();
    applyTheme();
    syncButtons();
    renderSwatches();
    renderLayerCards();
    updateDetailCard();
  }

  function applyTheme(): void {
    const s = strings();
    root.dataset.theme = state.theme;
    const label =
      state.theme === 'dark'
        ? s.btnThemeWarm
        : state.theme === 'warm'
          ? s.btnThemeLight
          : s.btnThemeDark;
    btnTheme.textContent = label;
  }

  function syncButtons(): void {
    const s = strings();
    btnSplash.classList.toggle('is-active-blue', state.splashEnabled);
    btnSplash.textContent = state.splashEnabled ? s.btnSplashStop : s.btnSplashStart;
    btnOrbit.classList.toggle('is-active-gold', state.autoOrbit);
    btnOrbit.textContent = state.autoOrbit ? s.btnOrbitStop : s.btnOrbitStart;
    btnAssemble.classList.toggle('is-active-pill', state.targetExplode < 0.15);
    btnExplode.classList.toggle('is-active-pill', state.targetExplode > 0.75);
    const pct = Math.round(state.targetExplode * 100);
    explodeReadout.textContent = `${pct}%`;
    explodeSlider.value = String(pct);
    explodeSlider.setAttribute('aria-label', state.locale === 'en' ? 'Explode distance' : '爆炸拆解进度');
  }

  function toggleFocus(id: LayerId): void {
    state.focusedLayer = state.focusedLayer === id ? -1 : id;
    if (state.focusedLayer !== -1 && state.targetExplode < 0.45) {
      state.targetExplode = 0.85;
      syncButtons();
    }
    renderLayerCards();
    updateDetailCard();
  }

  function prewarmSplash(): void {
    for (let k = 0; k < 28; k++) {
      dropletEngine.update(0.032, true, stageH, {
        centerX: stageW * 0.5 - 14 * stageScaleCurrent,
        centerY: stageH * 0.51 - 135 * stageScaleCurrent,
        radiusX: Math.max(80, 134 * stageScaleCurrent),
        radiusY: Math.max(40, 62 * stageScaleCurrent),
      });
    }
  }

  // Controls
  explodeSlider.addEventListener('input', () => {
    state.targetExplode = clamp01(Number(explodeSlider.value) / 100);
    syncButtons();
  });

  btnAssemble.addEventListener('click', () => {
    state.targetExplode = 0;
    state.focusedLayer = -1;
    renderLayerCards();
    updateDetailCard();
    syncButtons();
  });

  btnExplode.addEventListener('click', () => {
    state.targetExplode = 1;
    syncButtons();
  });

  btnOrbit.addEventListener('click', () => {
    state.autoOrbit = !state.autoOrbit;
    syncButtons();
  });

  btnSplash.addEventListener('click', () => {
    state.splashEnabled = !state.splashEnabled;
    if (state.splashEnabled && state.targetExplode < 0.25) {
      state.targetExplode = 0.75;
    }
    if (!state.splashEnabled) dropletEngine.reset();
    syncButtons();
  });

  btnTheme.addEventListener('click', () => {
    state.theme = nextTheme(state.theme);
    applyTheme();
  });

  btnLocale.addEventListener('click', () => {
    state.locale = state.locale === 'zh' ? 'en' : 'zh';
    applyLocale();
  });

  btnResetFocus.addEventListener('click', () => {
    state.focusedLayer = -1;
    renderLayerCards();
    updateDetailCard();
  });

  // Pointer drag for 3D perspective parallax rotation (mouse + touch)
  const onStagePointerDown = (e: PointerEvent): void => {
    if ((e.target as HTMLElement | null)?.closest('button, input')) return;
    state.dragging = true;
    state.autoOrbit = false;
    state.lastPointerX = e.clientX;
    state.lastPointerY = e.clientY;
    stageWrap.classList.add('is-grabbing');
    syncButtons();
  };

  const onWindowPointerMove = (e: PointerEvent): void => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastPointerX;
    const dy = e.clientY - state.lastPointerY;
    state.lastPointerX = e.clientX;
    state.lastPointerY = e.clientY;
    state.targetRotY = Math.max(-24, Math.min(24, state.targetRotY + dx * 0.16));
    state.targetRotX = Math.max(-18, Math.min(18, state.targetRotX - dy * 0.13));
  };

  const onWindowPointerUp = (): void => {
    if (state.dragging) {
      state.dragging = false;
      stageWrap.classList.remove('is-grabbing');
    }
  };

  const onStageClick = (e: MouseEvent): void => {
    if (e.target === stageWrap || e.target === dropletCanvas) {
      state.focusedLayer = -1;
      renderLayerCards();
      updateDetailCard();
    }
  };

  stageWrap.addEventListener('pointerdown', onStagePointerDown);
  window.addEventListener('pointermove', onWindowPointerMove);
  window.addEventListener('pointerup', onWindowPointerUp);
  window.addEventListener('pointercancel', onWindowPointerUp);
  stageWrap.addEventListener('click', onStageClick);

  // Wheel-to-explode ONLY in standalone full mode so storefronts never hijack scrolling
  const onStageWheel = (e: WheelEvent): void => {
    e.preventDefault();
    state.targetExplode = clamp01(state.targetExplode + e.deltaY * 0.0012);
    syncButtons();
  };
  if (!compact) {
    stageWrap.addEventListener('wheel', onStageWheel, { passive: false });
  }

  // Responsive canvas & SVG sizing
  let stageW = 720;
  let stageH = compact ? 460 : 560;
  let stageScaleCurrent = 1;

  function resizeCanvas(): void {
    const rect = stageWrap.getBoundingClientRect();
    stageW = Math.max(260, rect.width || (compact ? 640 : 720));
    stageH = Math.max(320, rect.height || (compact ? 460 : 560));
    stageScaleCurrent = Math.min(1, stageW / 720, stageH / 540);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dropletCanvas.width = Math.round(stageW * dpr);
    dropletCanvas.height = Math.round(stageH * dpr);
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    calloutSvg.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
  }

  window.addEventListener('resize', resizeCanvas);
  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(stageWrap);
  }

  // Initialize state UI
  applyColorway(state.colorway, false);
  applyLocale();
  resizeCanvas();

  // Pre-warm droplets if splash starts enabled
  if (state.splashEnabled) {
    prewarmSplash();
  }

  let destroyed = false;
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function updateFrame(now: number): void {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (state.autoOrbit && !state.dragging) {
      state.targetRotY = Math.sin(elapsed * 0.85) * 16;
      state.targetRotX = -4 + Math.cos(elapsed * 0.65) * 7;
    }

    const expVal = stepSpring(explodeSpring, state.targetExplode, dt);
    const rx = stepSpring(rotXSpring, state.targetRotX, dt);
    const ry = stepSpring(rotYSpring, state.targetRotY, dt);

    const isDark = state.theme === 'dark';
    const stageScale = Math.min(1, stageW / 720, stageH / 540);
    stageScaleCurrent = stageScale;
    const shoeBaseW = 460 * stageScale;
    const cx = stageW * 0.5;
    const cy = stageH * 0.50;

    // Ambient floor shadow
    const shadowScale = 1.0 - expVal * 0.18;
    const shadowOpacity = (isDark ? 0.52 : state.theme === 'warm' ? 0.16 : 0.18) * (1 - expVal * 0.32);
    floorShadow.style.width = `${Math.round(390 * stageScale)}px`;
    floorShadow.style.transform = `translate(-50%, 0) scale(${shadowScale.toFixed(3)})`;
    floorShadow.style.opacity = shadowOpacity.toFixed(3);
    floorShadow.style.top = `${Math.round(cy + (116 + expVal * 124) * stageScale)}px`;

    // 3D floating stage tilt
    shoeStage.style.transform = `translate(-50%, -50%) perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

    const showCallouts = expVal > 0.42 && stageW >= (compact ? 600 : 560);
    const calloutAlphaBase = Math.max(0, Math.min(1, (expVal - 0.42) / 0.32));
    const pillW = Math.min(176, Math.max(140, Math.round(stageW * 0.235)));
    const pillH = 40;
    const marginX = 10;
    const marginY = 42;

    let upperCenterX = cx;
    let upperCenterY = cy - 40 * stageScale;
    let upperRadiusX = 140 * stageScale;
    let upperRadiusY = 58 * stageScale;

    for (let i = 0; i < SHOE_LAYERS.length; i++) {
      const spec = SHOE_LAYERS[i];
      const el = layerEls[i];
      const targetScale = state.focusedLayer === spec.id ? 1.08 : 1.0;
      const targetOp = state.focusedLayer === -1 || state.focusedLayer === spec.id ? 1.0 : 0.22;
      const sc = stepSpring(focusScales[i], targetScale, dt);
      const op = stepSpring(layerOpacities[i], targetOp, dt);

      const yOffset = (spec.assembledY + (spec.explodedY - spec.assembledY) * expVal) * stageScale;
      const floatWave = Math.sin(elapsed * 1.4 + i * 0.9) * 3.6 * expVal * stageScale;
      const zOffset = spec.baseZ * (0.35 + expVal * 1.35) * stageScale;
      const px = spec.offsetX * stageScale;
      const layerW = shoeBaseW * spec.widthRatio;

      // Gently tuck heel pillow collar ring inside when assembled (< 25%)
      const pillowTuck = i === 1 ? Math.max(0, Math.min(1, (expVal - 0.12) / 0.28)) : 1;
      el.style.width = `${layerW.toFixed(1)}px`;
      el.style.opacity = (op * pillowTuck).toFixed(3);
      el.style.zIndex = String(40 - i * 5 + (state.focusedLayer === spec.id ? 20 : 0));
      el.style.transform = `translate(-50%, -50%) translate3d(${px.toFixed(1)}px, ${(yOffset + floatWave).toFixed(1)}px, ${zOffset.toFixed(1)}px) scale(${sc.toFixed(3)})`;
      el.classList.toggle('is-focused', state.focusedLayer === spec.id);

      const estH = layerW * (i === 1 ? 0.72 : i === 2 ? 0.34 : i === 3 ? 0.40 : 0.63);
      const parallaxX = ry * (zOffset / 120) * 1.5;
      const parallaxY = -rx * (zOffset / 140) * 1.2;
      const lx = cx + px + parallaxX;
      const ly = cy + yOffset + floatWave + parallaxY;

      if (i === 0) {
        upperCenterX = lx;
        upperCenterY = ly + estH * 0.14;
        upperRadiusX = layerW * 0.42;
        upperRadiusY = estH * 0.34;
      }

      const cn = callouts[i];
      const ax = lx + (spec.anchorX - 0.5) * layerW * sc;
      const ay = ly + (spec.anchorY - 0.5) * estH * sc;
      const showThis = showCallouts && (state.focusedLayer === -1 || state.focusedLayer === spec.id);
      const ca = showThis ? calloutAlphaBase * (state.focusedLayer === spec.id ? 1 : 0.90) : 0;

      const isLeft = spec.calloutSide === 'left';
      const rawRectX = isLeft
        ? ax - 54 * stageScale - pillW
        : ax + 54 * stageScale;
      const rectX = Math.max(marginX, Math.min(stageW - pillW - marginX, rawRectX));
      const rawElbowY = ay - (i === 0 ? 18 : i === 3 ? -12 : 8) * stageScale;
      const elbowY = Math.max(marginY + pillH * 0.5, Math.min(stageH - 64 - pillH * 0.5, rawElbowY));
      const rectY = elbowY - pillH * 0.5;
      const endX = isLeft ? rectX + pillW : rectX;
      const elbowX = isLeft ? Math.min(ax - 12, endX + 16) : Math.max(ax + 12, endX - 16);

      const accentStroke = state.theme === 'warm' ? '#2D5A3D' : state.theme === 'light' ? '#3D6B52' : '#38BDF8';
      const focusedStroke = isDark ? '#F5D28E' : state.theme === 'warm' ? '#B62432' : '#212A2F';
      const strokeCol =
        state.focusedLayer === spec.id
          ? focusedStroke
          : isDark
            ? 'rgba(203, 213, 225, 0.55)'
            : 'rgba(51, 65, 85, 0.45)';
      const pillBg = isDark
        ? 'rgba(15, 23, 42, 0.84)'
        : state.theme === 'warm'
          ? 'rgba(255, 253, 249, 0.94)'
          : 'rgba(255, 255, 255, 0.92)';
      const pillBorder =
        state.focusedLayer === spec.id
          ? focusedStroke
          : isDark
            ? 'rgba(148, 163, 184, 0.35)'
            : state.theme === 'warm'
              ? '#DDD2C2'
              : '#CBD5E1';
      const txtCol = isDark ? '#F8FAFC' : state.theme === 'warm' ? '#1C1917' : '#212A2F';
      const subCol = isDark ? '#94A3B8' : state.theme === 'warm' ? '#6B6258' : '#5C686E';

      cn.bg.setAttribute('width', String(pillW));
      cn.bg.setAttribute('height', String(pillH));

      cn.line1.setAttribute('x1', ax.toFixed(1));
      cn.line1.setAttribute('y1', ay.toFixed(1));
      cn.line1.setAttribute('x2', elbowX.toFixed(1));
      cn.line1.setAttribute('y2', elbowY.toFixed(1));
      cn.line1.setAttribute('stroke', strokeCol);
      cn.line1.setAttribute('opacity', ca.toFixed(2));

      cn.line2.setAttribute('x1', elbowX.toFixed(1));
      cn.line2.setAttribute('y1', elbowY.toFixed(1));
      cn.line2.setAttribute('x2', endX.toFixed(1));
      cn.line2.setAttribute('y2', elbowY.toFixed(1));
      cn.line2.setAttribute('stroke', strokeCol);
      cn.line2.setAttribute('opacity', ca.toFixed(2));

      cn.dot.setAttribute('cx', ax.toFixed(1));
      cn.dot.setAttribute('cy', ay.toFixed(1));
      cn.dot.setAttribute('fill', state.focusedLayer === spec.id ? focusedStroke : accentStroke);
      cn.dot.setAttribute('opacity', ca.toFixed(2));

      cn.ring.setAttribute('cx', ax.toFixed(1));
      cn.ring.setAttribute('cy', ay.toFixed(1));
      cn.ring.setAttribute('stroke', state.focusedLayer === spec.id ? focusedStroke : accentStroke);
      cn.ring.setAttribute('opacity', (ca * 0.7).toFixed(2));

      cn.bg.setAttribute('x', rectX.toFixed(1));
      cn.bg.setAttribute('y', rectY.toFixed(1));
      cn.bg.setAttribute('fill', pillBg);
      cn.bg.setAttribute('stroke', pillBorder);
      cn.bg.setAttribute('stroke-width', state.focusedLayer === spec.id ? '1.5' : '1');
      cn.bg.setAttribute('opacity', ca.toFixed(2));

      cn.label.setAttribute('x', (rectX + 10).toFixed(1));
      cn.label.setAttribute('y', (rectY + 17).toFixed(1));
      cn.label.setAttribute('fill', txtCol);
      cn.label.setAttribute('opacity', ca.toFixed(2));

      cn.sublabel.setAttribute('x', (rectX + 10).toFixed(1));
      cn.sublabel.setAttribute('y', (rectY + 32).toFixed(1));
      cn.sublabel.setAttribute('fill', subCol);
      cn.sublabel.setAttribute('opacity', ca.toFixed(2));
    }

    if (ctx) {
      ctx.clearRect(0, 0, stageW, stageH);
      dropletEngine.update(dt, state.splashEnabled, stageH, {
        centerX: upperCenterX,
        centerY: upperCenterY,
        radiusX: upperRadiusX,
        radiusY: upperRadiusY,
      });
      dropletEngine.render(ctx, isDark);
    }

    rafId = requestAnimationFrame(updateFrame);
  }

  rafId = requestAnimationFrame(updateFrame);

  // Public controller API
  return {
    setColorway(id: ColorwayId): void {
      if (destroyed) return;
      applyColorway(id, false);
    },
    setExplode(val: number): void {
      if (destroyed) return;
      state.targetExplode = clamp01(val);
      syncButtons();
    },
    setSplash(enabled: boolean): void {
      if (destroyed) return;
      const next = Boolean(enabled);
      if (next && !state.splashEnabled) {
        state.splashEnabled = true;
        if (state.targetExplode < 0.25) state.targetExplode = 0.75;
        prewarmSplash();
      } else if (!next) {
        state.splashEnabled = false;
        dropletEngine.reset();
      }
      syncButtons();
    },
    setTheme(t: StageTheme): void {
      if (destroyed) return;
      state.theme = validateTheme(t);
      applyTheme();
    },
    setLocale(loc: Locale): void {
      if (destroyed) return;
      state.locale = validateLocale(loc);
      applyLocale();
    },
    setFocus(layerId: number): void {
      if (destroyed) return;
      state.focusedLayer = validateFocus(layerId);
      if (state.focusedLayer !== -1 && state.targetExplode < 0.45) {
        state.targetExplode = 0.85;
        syncButtons();
      }
      renderLayerCards();
      updateDetailCard();
    },
    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      window.removeEventListener('resize', resizeCanvas);
      stageWrap.removeEventListener('pointerdown', onStagePointerDown);
      stageWrap.removeEventListener('click', onStageClick);
      if (!compact) {
        stageWrap.removeEventListener('wheel', onStageWheel);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      dropletEngine.reset();
      container.innerHTML = '';
    },
  };
}

window.mountFlyKnit3D = mountFlyKnit3D;
