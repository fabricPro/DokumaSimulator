/**
 * İki demolu görünüm / yapı regresyonu (calibration/ILKELER.md). Gramaj, örtme ve açıklık burada hesaplanır;
 * düz beyaz albedo oranı GPU render'ından ölçülür (node'da hesaplanamaz): calib sayfası tabanla karşılaştırır,
 * burada kayıtlı tabanın hedef aralığı ve ışık denkleminin CPU ikizi denetlenir.
 */
import { describe, expect, it } from 'vitest';
import gardisette from '../../../calibration/presets/gardisette-referansi.json';
import lhotse from '../../../calibration/presets/lhotse-referansi.json';
import baseline from '../../../calibration/metrik-taban.json';
import { referenceSpec } from '../../app/referans';
import { computeMetrics } from '../../render-engine/physical/metrics';
import { parsePreset } from '../presets';

const REFS = { gardisette, lhotse };

describe.each(Object.entries(REFS))('regresyon: %s', (key, preset) => {
  const base = baseline.demos[key as keyof typeof REFS];
  const m = computeMetrics(referenceSpec(parsePreset(JSON.stringify(preset)).reference!));

  it('gramaj taban ±3 g/m²', () => {
    expect(Math.abs(m.gsm - base.gsm)).toBeLessThanOrEqual(3);
  });
  it('örtme ve açıklık taban ±1', () => {
    expect(Math.abs(m.coverPacked - base.cover)).toBeLessThanOrEqual(1);
    expect(Math.abs(m.openPct - base.open)).toBeLessThanOrEqual(1);
  });
  it('kayıtlı düz beyaz albedo oranı 1.0\'ı aşmaz', () => {
    for (const v of Object.values(base.albedo)) expect(v).toBeLessThanOrEqual(1);
  });
});

describe('regresyon: bilinen hedefler', () => {
  it('Gardisette gramajı 188 ± 3 g/m² (numune 190)', () => {
    const m = computeMetrics(referenceSpec(parsePreset(JSON.stringify(gardisette)).reference!));
    expect(m.gsm).toBeGreaterThanOrEqual(185);
    expect(m.gsm).toBeLessThanOrEqual(191);
  });
  it('Gardisette düz beyaz Göz / Uzak tabanı 0.90 – 1.00', () => {
    for (const d of ['eye', 'far'] as const) {
      expect(baseline.demos.gardisette.albedo[d]).toBeGreaterThanOrEqual(0.9);
      expect(baseline.demos.gardisette.albedo[d]).toBeLessThanOrEqual(1);
    }
  });
});
