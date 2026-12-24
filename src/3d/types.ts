/**
 * Strict domain types for the embeddable Fly-Knit 3D Exploded Anatomy Widget.
 */

export type LayerId = 0 | 1 | 2 | 3;

export type ColorwayId = 'sage' | 'cherry' | 'navy' | 'oat';

export type StageTheme = 'dark' | 'light' | 'warm';

export type Locale = 'en' | 'zh';

export type AssetKey =
  | 'layer1_upper_sage'
  | 'layer1_upper_cherry'
  | 'layer1_upper_navy'
  | 'layer1_upper_oat'
  | 'layer2_heel_pillow'
  | 'layer3_insole'
  | 'layer4_outsole';

export interface ColorwaySpec {
  readonly id: ColorwayId;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly swatchHex: string;
  readonly glowRgba: string;
  readonly upperAssetKey: AssetKey;
}

export interface ShoeLayerSpec {
  readonly id: LayerId;
  readonly code: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly tagZh: string;
  readonly tagEn: string;
  readonly metricZh: string;
  readonly metricEn: string;
  readonly calloutTitleZh: string;
  readonly calloutTitleEn: string;
  readonly calloutSubZh: string;
  readonly calloutSubEn: string;
  readonly descZh: string;
  readonly descEn: string;
  readonly assetKey: AssetKey;
  /** Vertical offset (px) when fully assembled (0%). */
  readonly assembledY: number;
  /** Vertical offset (px) when fully exploded (100%). */
  readonly explodedY: number;
  /** Real 3D depth slot (px) along the Z axis for parallax rotation. */
  readonly baseZ: number;
  /** Relative horizontal width inside the reference stage. */
  readonly widthRatio: number;
  /** Horizontal alignment tweak (px) so all 4 layers stack accurately. */
  readonly offsetX: number;
  /** Relative anchor (0..1) on the layer image for the SVG laser callout line. */
  readonly anchorX: number;
  readonly anchorY: number;
  /** Side that the laser callout label extends toward. */
  readonly calloutSide: 'left' | 'right';
}

export interface LocaleStrings {
  readonly badge: string;
  readonly title: string;
  readonly subtitle: string;
  readonly btnAssemble: string;
  readonly btnExplode: string;
  readonly btnOrbitStart: string;
  readonly btnOrbitStop: string;
  readonly btnSplashStart: string;
  readonly btnSplashStop: string;
  readonly btnThemeDark: string;
  readonly btnThemeWarm: string;
  readonly btnThemeLight: string;
  readonly btnLocaleToggle: string;
  readonly hintFull: string;
  readonly hintCompact: string;
  readonly sliderLeft: string;
  readonly sliderRight: string;
  readonly swatchesHeading: string;
  readonly swatchesSub: string;
  readonly layersHeading: string;
  readonly btnResetFocus: string;
  readonly overviewKicker: string;
  readonly overviewTitle: string;
  readonly overviewDescFull: string;
  readonly overviewDescCompact: string;
  readonly stageAriaLabel: string;
}

export interface SpringValue {
  value: number;
  velocity: number;
  readonly stiffness: number;
  readonly damping: number;
}

export interface WaterDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bounced: boolean;
  alpha: number;
  life: number;
}

export interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface SceneState {
  targetExplode: number; // 0..1
  colorway: ColorwayId;
  splashEnabled: boolean;
  autoOrbit: boolean;
  focusedLayer: LayerId | -1;
  theme: StageTheme;
  locale: Locale;
  targetRotX: number;
  targetRotY: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
}

export interface FlyKnit3DOptions {
  /** Base URL where the 7 transparent PNG layers live (default './assets/3d/'). */
  assetBaseUrl?: string;
  /** Optional explicit per-asset URL overrides (useful for CDN cache-busted URLs). */
  assetUrls?: Partial<Record<AssetKey, string>>;
  /** Visual studio theme: 'dark' | 'light' | 'warm'. */
  theme?: StageTheme;
  /** Initial upper colorway: 'sage' | 'cherry' | 'navy' | 'oat'. */
  initialColor?: ColorwayId;
  /** Initial explode ratio between 0 and 1 (default 0.85). */
  initialExplode?: number;
  /** Start hydrophobic water-droplet bounce physics immediately. */
  initialSplash?: boolean;
  /** Start gentle cinematic 3D orbit immediately. */
  initialOrbit?: boolean;
  /** Initial focused layer (0..3) or -1 for full stack. */
  initialFocus?: LayerId | -1;
  /** Compact mode for embedding inside storefronts (disables wheel scroll hijacking). */
  compact?: boolean;
  /** Initial UI language: 'zh' | 'en' (default 'zh'). */
  locale?: Locale;
  /** Fired when a user selects a colorway swatch inside the widget. */
  onColorChange?: (colorwayId: ColorwayId) => void;
}

export interface FlyKnit3DController {
  setColorway(id: ColorwayId): void;
  setExplode(val: number): void;
  setSplash(enabled: boolean): void;
  setTheme(t: StageTheme): void;
  setLocale(loc: Locale): void;
  setFocus(layerId: number): void;
  destroy(): void;
}

declare global {
  interface Window {
    mountFlyKnit3D?: (
      containerEl: HTMLElement | string,
      options?: FlyKnit3DOptions
    ) => FlyKnit3DController;
  }
}
