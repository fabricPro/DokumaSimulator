import { describe, expect, it } from 'vitest';
import preset from '../../../calibration/presets/gardisette-referansi.json';
import { DEMO_DESENLER } from '../../app/demoDesenler';
import { referenceSpec } from '../../app/referans';
import { flatSurfaceRatio, LIGHTING, lightingFor, tone } from '../lighting';
import { parsePreset, serializePreset } from '../presets';
import { srgbToLinear } from '../surface';
import { cappedFwhmMm, filterFwhmMm, FWHM_PER_SIGMA, prefilterFwhmMm } from '../viewDistance';

const REF = parsePreset(JSON.stringify(preset)).reference!;

/** Varsayılan ışık yüksekliği (app/RealisticLayer LIGHT). */
const ELEVATION = 45;

describe('global ışık / pozlama', () => {
  it('düz, gölgesiz beyaz alan Göz / Uzak modunda albedonun ≥ %90\'ı (ve taşmaz)', () => {
    const white = srgbToLinear(0xee / 255);
    for (const d of ['eye', 'far'] as const) {
      const r = flatSurfaceRatio(LIGHTING[d], white, ELEVATION);
      expect(r).toBeGreaterThanOrEqual(0.9);
      expect(r * white).toBeLessThanOrEqual(1);
    }
  });
  it('Uzak, Göz\'den daha düz ve mat; Lup gölge derinliğini korur', () => {
    for (const k of ['ao', 'shadow', 'cavity', 'normal', 'specular'] as const) {
      expect(LIGHTING.far[k]).toBeLessThan(LIGHTING.eye[k]);
      expect(LIGHTING.eye[k]).toBeLessThan(LIGHTING.loupe[k]);
    }
    expect(LIGHTING.loupe.shadow).toBe(0.75);
  });
  it('kullanıcı geçersiz kılması alan alan; ton eşleme 0.75 altında değiştirmez, 1\'i aşmaz', () => {
    expect(lightingFor('eye', { exposure: 2 })).toEqual({ ...LIGHTING.eye, exposure: 2 });
    expect(tone(0.5)).toBe(0.5);
    expect(tone(10)).toBeLessThanOrEqual(1);
    expect(tone(0.9)).toBeLessThan(0.9);
  });
});

describe('Gardisette referansı (preset verisi)', () => {
  it('renk geçersiz kılma yalnız referans kumaşta; demo verisi değişmez', () => {
    const before = JSON.stringify(DEMO_DESENLER);
    const spec = referenceSpec(REF);
    expect(spec.warpSlots[0].color).toBe(REF.colors!.zemin);
    expect(spec.weftSlots.map((s) => s.color)).toContain(REF.colors!['2']);
    expect(JSON.stringify(DEMO_DESENLER)).toBe(before);
    const plain = referenceSpec({ ...REF, colors: undefined });
    expect(plain.warpSlots[0].color).toBe('#a8926a');
    expect(plain.weftSlots.map((s) => s.color)).toContain('#e0c068');
  });
});

describe('uzak yüzey süzgeci', () => {
  it('tam rapor ölçeğinde Uzak daha geniş süzülür (σ ≈ 0.5 mm); Göz ve yakın zoom değişmez', () => {
    expect(prefilterFwhmMm('far', 5.4) / FWHM_PER_SIGMA).toBeCloseTo(0.5, 6);
    expect(prefilterFwhmMm('eye', 5.4)).toBe(cappedFwhmMm(filterFwhmMm('eye'), 5.4));
    expect(prefilterFwhmMm('far', 128)).toBeCloseTo(Math.max(cappedFwhmMm(filterFwhmMm('far'), 128), (3 / 128) * FWHM_PER_SIGMA), 9);
  });
});

describe('referans preset biçimi', () => {
  it('reference gidiş-dönüş; eksik alan reddedilir', () => {
    const p = parsePreset(JSON.stringify(preset));
    expect(p.reference).toEqual(preset.reference);
    expect(parsePreset(serializePreset(p))).toEqual(p);
    expect(() => parsePreset(JSON.stringify({ ...preset, reference: { demo: 'x' } }))).toThrow(/variant/);
  });
});
