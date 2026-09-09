#!/usr/bin/env node

/**
 * Generates ASCII-only font metrics subsets for embedding.
 *
 * These minimal metrics enable text measurement/layout before the full
 * MSDF atlas loads from CDN. Only chars 32–126 + ASCII kerning pairs.
 *
 * Usage: node scripts/generate-embedded-metrics.js
 * Output: src/core/font-defaults.generated.ts
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fontsDir = join(__dirname, '..', 'fonts');
const outFile = join(__dirname, '..', 'src', 'core', 'font-defaults.generated.ts');

function stripToAscii(metricsPath) {
  const data = JSON.parse(readFileSync(metricsPath, 'utf8'));

  // Keep only ASCII printable chars (32–126)
  const chars = data.chars.filter((c) => c.id >= 32 && c.id <= 126);

  // Keep only kerning pairs where both chars are ASCII
  const kernings = (data.kernings || []).filter(
    (k) => k.first >= 32 && k.first <= 126 && k.second >= 32 && k.second <= 126
  );

  // Keep only fields needed for measurement (measureText / wrapTextMSDF / cursor layout).
  // Atlas coords (x, y, xoffset, yoffset, page, chnl) are only for GPU rendering
  // and aren't needed until the full metrics + texture load from CDN.
  // We still include width/height because layout checks glyph.width > 0 for visibility.
  const strippedChars = chars.map((c) => ({
    id: c.id,
    width: c.width,
    height: c.height,
    xoffset: 0,
    yoffset: 0,
    xadvance: c.xadvance,
    chnl: 15,
    x: 0,
    y: 0,
    page: 0,
  }));

  // Strip info to only the field the layout engine uses (info.size)
  const info = {
    face: data.info.face,
    size: data.info.size,
    bold: data.info.bold,
    italic: data.info.italic,
    charset: [],
    stretchH: data.info.stretchH,
    smooth: data.info.smooth,
    aa: data.info.aa,
    padding: data.info.padding,
    spacing: data.info.spacing,
  };

  return {
    pages: data.pages,
    chars: strippedChars,
    info,
    common: data.common,
    distanceField: data.distanceField,
    kernings,
  };
}

const regular = stripToAscii(join(fontsDir, 'GoogleSans-Regular.json'));
const semibold = stripToAscii(join(fontsDir, 'GoogleSans-SemiBold.json'));

const output = `/**
 * AUTO-GENERATED — do not edit manually.
 * Run: node scripts/generate-embedded-metrics.js
 *
 * ASCII-only font metrics subsets for instant text measurement
 * before the full MSDF atlas loads from CDN.
 */

import type { FontMetrics } from '../utils/text-layout';

export const EMBEDDED_METRICS_REGULAR: FontMetrics = ${JSON.stringify(regular)};

export const EMBEDDED_METRICS_SEMIBOLD: FontMetrics = ${JSON.stringify(semibold)};
`;

writeFileSync(outFile, output, 'utf8');

const sizeKB = (Buffer.byteLength(output, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${outFile}`);
console.log(`  Regular: ${regular.chars.length} chars, ${regular.kernings.length} kernings`);
console.log(`  Semibold: ${semibold.chars.length} chars, ${semibold.kernings.length} kernings`);
console.log(`  File size: ${sizeKB} KB`);
