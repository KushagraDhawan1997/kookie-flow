import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from 'react';
import * as THREE from 'three';
import type { FontPreset, FontConfig, FontWeightConfig } from '../types';
import type { FontMetrics, GlyphMap, KerningMap } from '../utils/text-layout';
import { buildGlyphMap, buildKerningMap } from '../utils/text-layout';
import {
  EMBEDDED_METRICS_REGULAR,
  EMBEDDED_METRICS_SEMIBOLD,
  DEFAULT_FONT_BASE_URL,
  FONT_FILES,
} from '../core/font-defaults';

/**
 * Loaded font data for WebGL rendering.
 * Includes pre-built lookup maps so consumers don't duplicate them.
 *
 * `texture` is null during the metrics-only phase (before CDN atlas loads).
 * Renderers must guard against null texture and skip drawing.
 */
export interface LoadedFontWeight {
  metrics: FontMetrics;
  texture: THREE.Texture | null;
  /** Pre-built glyph lookup map (O(1) by charCode) — shared across all consumers */
  glyphMap: GlyphMap;
  /** Pre-built kerning lookup map (O(1) by packed pair key) — shared across all consumers */
  kerningMap: KerningMap;
}

/**
 * Font context value for WebGL text rendering.
 */
export interface FontContextValue {
  /** Loaded regular weight font (metrics + texture) */
  regular: LoadedFontWeight | null;
  /** Loaded semibold weight font (metrics + texture) */
  semibold: LoadedFontWeight | null;
  /** Whether fonts are still loading (atlas not yet available) */
  isLoading: boolean;
  /** Current font preset name (if using a preset) */
  presetName: FontPreset | null;
}

const DEFAULT_CONTEXT: FontContextValue = {
  regular: null,
  semibold: null,
  isLoading: true,
  presetName: 'google-sans',
};

const FontContext = createContext<FontContextValue>(DEFAULT_CONTEXT);

interface FontProviderProps {
  children: ReactNode;
  /** Font preset or custom configuration. Default: 'google-sans' */
  font?: FontPreset | FontConfig;
  /** Base URL for CDN-hosted font assets. Default: jsdelivr CDN. */
  fontBaseUrl?: string;
}

/**
 * Loads a THREE.Texture from a URL. Returns a promise that resolves when loaded.
 */
function loadTextureAsync(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.flipY = false;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

/**
 * Creates a LoadedFontWeight from metrics alone (no texture).
 * Used for the instant-measurement phase before atlas loads.
 */
function createMetricsOnly(metrics: FontMetrics): LoadedFontWeight {
  return {
    metrics,
    texture: null,
    glyphMap: buildGlyphMap(metrics),
    kerningMap: buildKerningMap(metrics),
  };
}

/**
 * Loads font weight data (metrics + texture) from a FontWeightConfig.
 * Used for custom font configurations that provide their own atlas URL.
 */
function loadFontWeight(config: FontWeightConfig): LoadedFontWeight {
  const texture = new THREE.TextureLoader().load(config.atlasUrl);
  texture.flipY = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return {
    metrics: config.metrics,
    texture,
    glyphMap: buildGlyphMap(config.metrics),
    kerningMap: buildKerningMap(config.metrics),
  };
}

/**
 * Checks if the font prop is a preset name.
 */
function isPreset(font: FontPreset | FontConfig): font is FontPreset {
  return typeof font === 'string';
}

/**
 * Provides font configuration for WebGL text rendering.
 *
 * Two-phase loading for preset fonts:
 * 1. Sync: embedded ASCII-only metrics → text measurement works immediately
 * 2. Async: fetch full metrics + atlas from CDN → text becomes visible
 *
 * Custom FontConfig loads in a single phase (caller provides everything).
 */
interface FontState {
  regular: LoadedFontWeight | null;
  semibold: LoadedFontWeight | null;
  isLoading: boolean;
}

const EMPTY_LOADED: FontState = { regular: null, semibold: null, isLoading: false };

export function FontProvider({ children, font = 'google-sans', fontBaseUrl }: FontProviderProps) {
  // Phase 1: Sync — provide embedded ASCII metrics immediately for measurement
  const [fontState, setFontState] = useState<FontState>(() => {
    if (isPreset(font) && font !== 'system') {
      return {
        regular: createMetricsOnly(EMBEDDED_METRICS_REGULAR),
        semibold: createMetricsOnly(EMBEDDED_METRICS_SEMIBOLD),
        isLoading: true,
      };
    }
    return { regular: null, semibold: null, isLoading: font !== 'system' };
  });

  // Phase 2: Async — fetch full metrics + atlas from CDN
  useEffect(() => {
    let cancelled = false;

    async function loadFonts() {
      try {
        if (isPreset(font)) {
          if (font === 'system') {
            setFontState(EMPTY_LOADED);
            return;
          }

          const baseUrl = fontBaseUrl ?? DEFAULT_FONT_BASE_URL;
          const resolvedBaseUrl = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';

          // Resolve which font files to load
          const files = resolveFontFiles(font);
          if (!files) {
            setFontState(EMPTY_LOADED);
            return;
          }

          // Fetch full metrics + atlas in parallel
          const [regularMetrics, regularAtlas, semiboldMetrics, semiboldAtlas] = await Promise.all([
            fetchJson<FontMetrics>(resolvedBaseUrl + files.regular.metrics),
            loadTextureAsync(resolvedBaseUrl + files.regular.atlas),
            files.semibold
              ? fetchJson<FontMetrics>(resolvedBaseUrl + files.semibold.metrics)
              : Promise.resolve(null),
            files.semibold
              ? loadTextureAsync(resolvedBaseUrl + files.semibold.atlas)
              : Promise.resolve(null),
          ]);

          if (cancelled) return;

          setFontState({
            regular: {
              metrics: regularMetrics,
              texture: regularAtlas,
              glyphMap: buildGlyphMap(regularMetrics),
              kerningMap: buildKerningMap(regularMetrics),
            },
            semibold: semiboldMetrics && semiboldAtlas
              ? {
                  metrics: semiboldMetrics,
                  texture: semiboldAtlas,
                  glyphMap: buildGlyphMap(semiboldMetrics),
                  kerningMap: buildKerningMap(semiboldMetrics),
                }
              : null,
            isLoading: false,
          });
        } else {
          // Custom FontConfig — load directly (single phase)
          const regular = loadFontWeight(font.weights.regular);
          const semibold = font.weights.semibold
            ? loadFontWeight(font.weights.semibold)
            : null;
          if (cancelled) return;
          setFontState({ regular, semibold, isLoading: false });
        }
      } catch (error) {
        console.error('[KookieFlow] Failed to load fonts:', error);
        if (!cancelled) {
          // Keep embedded metrics-only state so measurement still works
          setFontState((prev) => ({ ...prev, isLoading: false }));
        }
      }
    }

    loadFonts();

    return () => {
      cancelled = true;
    };
  }, [font, fontBaseUrl]);

  const value = useMemo<FontContextValue>(
    () => ({
      regular: fontState.regular,
      semibold: fontState.semibold,
      isLoading: fontState.isLoading,
      presetName: isPreset(font) ? font : null,
    }),
    [fontState, font]
  );

  return <FontContext.Provider value={value}>{children}</FontContext.Provider>;
}

/**
 * Hook to access loaded fonts for WebGL rendering.
 */
export function useFont(): FontContextValue {
  return useContext(FontContext);
}

/**
 * Resolve the correct LoadedFontWeight for a numeric CSS font-weight.
 * - fontWeight < 600 → regular
 * - fontWeight >= 600 → semibold (if available), else regular
 */
export function resolveFontForWeight(
  fontContext: FontContextValue,
  fontWeight: number
): LoadedFontWeight | null {
  if (fontWeight >= 600 && fontContext.semibold) return fontContext.semibold;
  return fontContext.regular;
}

/**
 * Resolve font file paths for a preset.
 * Returns null for unsupported presets.
 */
function resolveFontFiles(preset: FontPreset): {
  regular: { metrics: string; atlas: string };
  semibold: { metrics: string; atlas: string } | null;
} | null {
  switch (preset) {
    case 'google-sans':
      return {
        regular: FONT_FILES.regular,
        semibold: FONT_FILES.semibold,
      };

    case 'inter':
    case 'roboto':
    case 'source-serif':
      console.warn(
        `[KookieFlow] Font preset "${preset}" does not have MSDF atlases. ` +
        `Falling back to Google Sans. To use ${preset}, provide a custom FontConfig ` +
        `with your own MSDF atlas via the \`font\` prop.`
      );
      return {
        regular: FONT_FILES.regular,
        semibold: FONT_FILES.semibold,
      };

    case 'system':
      return null;

    default:
      console.warn(
        `[KookieFlow] Unknown font preset "${preset}". ` +
        `Falling back to Google Sans.`
      );
      return {
        regular: FONT_FILES.regular,
        semibold: FONT_FILES.semibold,
      };
  }
}

/**
 * Fetch and parse JSON from a URL.
 */
async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.json();
}
