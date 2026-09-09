/**
 * Font defaults for CDN-based MSDF font loading.
 *
 * Ships minimal ASCII-only metrics for instant text measurement.
 * Full metrics + atlas textures load from CDN at runtime.
 */

export { EMBEDDED_METRICS_REGULAR, EMBEDDED_METRICS_SEMIBOLD } from './font-defaults.generated';

/**
 * Default CDN base URL for MSDF font assets.
 * Points to the fonts/ directory of this package on jsdelivr.
 *
 * Override via the `fontBaseUrl` prop on <KookieFlow>.
 */
export const DEFAULT_FONT_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@kushagradhawan/kookie-flow@0.0.1-alpha.0/fonts/';

/** CDN file paths relative to base URL */
export const FONT_FILES = {
  regular: {
    metrics: 'GoogleSans-Regular.json',
    atlas: 'google-sans-regular-msdf.png',
  },
  semibold: {
    metrics: 'GoogleSans-SemiBold.json',
    atlas: 'google-sans-semibold-msdf.png',
  },
} as const;
