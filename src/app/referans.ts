/**
 * Referans kumaş (kalibrasyon): preset JSON'daki `reference` bölümünden FabricSpec kurar. Kumaşa özel hiçbir değer
 * kodda durmaz; demo + varyant adı, sıklık, çekme ve (varsa) renk geçersiz kılma preset verisidir.
 * Renk geçersiz kılma demo verisinin KOPYASINA uygulanır; demo ve kullanıcının renk yolları değişmez.
 */
import { atkiJsonToFabricSpec } from '../adapters/atkiJson';
import type { ReferenceFabric } from '../realistic/presets';
import type { FabricInput } from '../realistic/types';
import type { FabricSpec } from '../render-engine/types';
import { DEMO_DESENLER } from './demoDesenler';

export type { ReferenceFabric };

export function referenceSpec(ref: ReferenceFabric): FabricSpec {
  const demo = DEMO_DESENLER.find((d) => d.key === ref.demo);
  if (!demo) throw new Error(`Referans demo deseni yok: "${ref.demo}"`);
  const k = demo.json.varyasyonlar.findIndex((v) => v.ad === ref.variant);
  if (k < 0) throw new Error(`Referans renk yolu yok: "${ref.variant}"`);
  const json = structuredClone(demo.json);
  const kw = json.varyasyonlar[k].kolorway;
  for (const [key, renk] of Object.entries(ref.colors ?? {})) kw[key] = { ...kw[key], renk };
  return {
    ...atkiJsonToFabricSpec(json, { ...demo, varyantIndex: k }),
    warpDensityLoom: ref.warpDensity,
    weftDensityLoom: ref.weftDensity,
    warpShrinkPct: ref.warpShrinkPct,
    weftShrinkPct: ref.weftShrinkPct,
  };
}

/** Karşılaştırma bandının rengi: `band` anahtarının geçersiz kılınmış rengi, yoksa renk yolundaki rengi. */
export function bandColor(ref: ReferenceFabric): string | undefined {
  if (!ref.band) return undefined;
  const demo = DEMO_DESENLER.find((d) => d.key === ref.demo);
  const kw = demo?.json.varyasyonlar.find((v) => v.ad === ref.variant)?.kolorway;
  return ref.colors?.[ref.band] ?? kw?.[ref.band]?.renk;
}

/** Verilen atkı renginin en uzun ardışık bandının ortası (kumaş y'si, mm); atkı konum tablosu yoksa eşit aralık. */
export function bandCentreMm(input: FabricInput, color: string): number {
  const c = color.toLowerCase();
  let best = [0, 0];
  let run = 0;
  input.weft.forEach((t, i) => {
    run = t.color.toLowerCase() === c ? run + 1 : 0;
    if (run > best[1]) best = [i - run + 1, run];
  });
  const mid = best[0] + Math.floor(best[1] / 2);
  const p = input.positions?.weft;
  return p ? p.centersMm[mid % p.centersMm.length] : ((mid + 0.5) * 10) / input.density.weftPerCm;
}
