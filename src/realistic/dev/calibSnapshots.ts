/**
 * Görünüm doğrulaması (standart): /dev/realistic-snapshots?phase=calib&stage=once|sonra → samples/realistic/calib/
 * HER ZAMAN iki referans kumaşta (calibration/presets), her biri Lup / Göz / Uzak:
 *  - karsilastirma-<aşama>.png: satır = kumaş, sütun = mod;
 *  - <aşama>.json: kumaş başına gramaj, örtme, açıklık, düz beyaz albedo oranı (Göz / Uzak / Lup), koyu iplik
 *    oranı ve calibration/metrik-taban.json varsa tabanla karşılaştırma.
 * `window.__calibMeasure(tuning)`: kod değiştirmeden ışık ayarı denemek için aynı sayılar.
 */
import gardisette from '../../../calibration/presets/gardisette-referansi.json';
import lhotse from '../../../calibration/presets/lhotse-referansi.json';
import { bandCentreMm, bandColor, referenceSpec } from '../../app/referans';
import { computeMetrics } from '../../render-engine/physical/metrics';
import { fabricInputFromSpec } from '../adapters/fromSpec';
import { createRealisticRenderer } from '../index';
import { parsePreset, type RealisticPreset } from '../presets';
import { srgbToLinear } from '../surface';
import type { FabricInput, Tuning, ViewParams } from '../types';
import { label, saveTo } from './reedFixSnapshots';

type Dist = NonNullable<ViewParams['distance']>;
type Rgb = [number, number, number];
type Key = 'gardisette' | 'lhotse';

export const CALIB_REFS: Array<{ key: Key; preset: RealisticPreset }> = [
  { key: 'gardisette', preset: parsePreset(JSON.stringify(gardisette)) },
  { key: 'lhotse', preset: parsePreset(JSON.stringify(lhotse)) },
];

/** Kumaştan bağımsız deneme renkleri (düz alan ölçümü): sıcak beyaz ve koyu kahve. */
const TEST_WHITE = '#ece6d8';
const TEST_DARK = '#412f0b';

const lum = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const linHex = (h: string) => [1, 3, 5].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as Rgb;

export function draw(input: FabricInput, w: number, h: number, ppm: number, x0: number, y0: number, distance: Dist, tuning: Tuning = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const r = createRealisticRenderer(cv, { preserveDrawingBuffer: true });
  const background = distance === 'loupe' ? 'darkgray' : 'light';
  r.render(input, {
    pxPerCm: ppm * 10,
    offsetCm: [x0 / 10, y0 / 10],
    light: CALIB_REFS[0].preset.light,
    quality: 'high',
    distance,
    tuning: { background, farBackground: 'light', ...tuning },
  });
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')!.drawImage(cv, 0, 0);
  r.dispose();
  return out;
}

/** Tuvalin doğrusal uzaydaki ortalama parlaklığı. */
function meanLum(c: HTMLCanvasElement): number {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const lut = Array.from({ length: 256 }, (_, v) => srgbToLinear(v / 255));
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += lum([lut[d[i]], lut[d[i + 1]], lut[d[i + 2]]]);
  return s / (c.width * c.height);
}

const uniform = (input: FabricInput, color: string): FabricInput => ({
  ...input,
  warp: input.warp.map((t) => ({ ...t, color })),
  weft: input.weft.map((t) => ({ ...t, color })),
});

export function loadReference(preset: RealisticPreset) {
  const ref = preset.reference!;
  const spec = referenceSpec(ref);
  const input = fabricInputFromSpec(spec, undefined, { densities: 'finished' });
  return { spec, input, bandMm: bandCentreMm(input, bandColor(ref)!) };
}

export interface CalibRow {
  gsm: number;
  cover: number;
  open: number;
  albedo: { eye: number; far: number; loupe: number };
  dark: { eye: number; far: number };
}

/** Sayılar (görüntü kaydetmez). `extra`: her çizime eklenen ışık / görünüm ayarı. */
export function calibMeasure(extra: Tuning = {}): Record<Key, CalibRow> {
  return Object.fromEntries(
    CALIB_REFS.map(({ key, preset }) => {
      const { spec, input } = loadReference(preset);
      const m = computeMetrics(spec);
      const ratio = (color: string, d: Dist) => {
        const ppm = d === 'loupe' ? 60 : 8;
        const c = draw(uniform(input, color), 240, 240, ppm, 2, 2, d, { irregularity: 0, fabricIrregularity: 0, ...extra });
        return +(meanLum(c) / lum(linHex(color))).toFixed(3);
      };
      const row: CalibRow = {
        gsm: +m.gsm.toFixed(1),
        cover: +m.coverPacked.toFixed(1),
        open: +m.openPct.toFixed(1),
        albedo: { eye: ratio(TEST_WHITE, 'eye'), far: ratio(TEST_WHITE, 'far'), loupe: ratio(TEST_WHITE, 'loupe') },
        dark: { eye: ratio(TEST_DARK, 'eye'), far: ratio(TEST_DARK, 'far') },
      };
      return [key, row];
    }),
  ) as Record<Key, CalibRow>;
}

/** Tabanla fark: gramaj ±3, örtme / açıklık ±1, albedo ±0.03 dışına çıkanlar (boş liste = geçti). */
async function againstBaseline(now: Record<Key, CalibRow>): Promise<string[] | null> {
  const res = await fetch(`/calibration/metrik-taban.json?t=${Date.now()}`);
  if (!res.ok) return null;
  const text = await res.text();
  if (!text.trim().startsWith('{')) return null;
  const base = JSON.parse(text).demos as Record<Key, CalibRow>;
  const out: string[] = [];
  const check = (name: string, a: number, b: number, tol: number) => {
    if (Math.abs(a - b) > tol) out.push(`${name}: ${b} → ${a}`);
  };
  for (const { key } of CALIB_REFS) {
    const row = now[key];
    const b = base[key];
    check(`${key} gramaj`, row.gsm, b.gsm, 3);
    check(`${key} örtme`, row.cover, b.cover, 1);
    check(`${key} açıklık`, row.open, b.open, 1);
    for (const d of ['eye', 'far', 'loupe'] as const) check(`${key} albedo ${d}`, row.albedo[d], b.albedo[d], 0.03);
  }
  return out;
}

const LUP = 360;
const LUP_PPM = 60;
const EYE_PPM = 12;
const FAR_W = 220;
const GAP = 8;

export type CalibStage = 'once' | 'sonra';

export async function calibSnapshots(say: (t: string) => void, stage: CalibStage) {
  const c = document.createElement('canvas');
  c.width = 2 * LUP + FAR_W + 2 * GAP;
  c.height = CALIB_REFS.length * LUP + (CALIB_REFS.length - 1) * GAP;
  const g = c.getContext('2d')!;
  g.fillStyle = '#222';
  g.fillRect(0, 0, c.width, c.height);
  CALIB_REFS.forEach(({ preset }, row) => {
    const { input, bandMm } = loadReference(preset);
    const y = row * (LUP + GAP);
    const farPpm = LUP / input.positions!.weft!.periodMm;
    const views: Array<[string, HTMLCanvasElement, number]> = [
      [`Lup ${LUP_PPM} px/mm`, draw(input, LUP, LUP, LUP_PPM, 10, bandMm - LUP / 2 / LUP_PPM, 'loupe'), 0],
      [`Göz ${EYE_PPM} px/mm`, draw(input, LUP, LUP, EYE_PPM, 5, bandMm - LUP / 2 / EYE_PPM, 'eye'), LUP + GAP],
      ['Uzak · tam rapor', draw(input, FAR_W, LUP, farPpm, 5, 0, 'far'), 2 * (LUP + GAP)],
    ];
    for (const [name, view, x] of views) {
      g.drawImage(view, x, y);
      label(g, x + 6, y + 6, `${preset.name.replace(' referansı', '')} · ${name}`);
    }
  });
  await saveTo('calib', `karsilastirma-${stage}.png`, c.toDataURL('image/png'), 'png');
  const demos = calibMeasure();
  const report = { stage, demos, tabanFarki: await againstBaseline(demos) };
  await saveTo('calib', `${stage}.json`, JSON.stringify(report, null, 2), 'json');
  (window as unknown as { __calibMeasure: typeof calibMeasure }).__calibMeasure = calibMeasure;
  say(JSON.stringify(report));
  return report;
}
