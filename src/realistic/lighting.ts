/**
 * Global ışık / pozlama ayarları (saf, testli). Değerler bakış moduna bağlıdır, kumaşa ya da ipliğe DEĞİL.
 *
 * Işık modeli (lit.glsl.ts LIT_FS): iplik = albedo · (ambient·AO + diffuse·D·gölge·AO) · kavite + speküler,
 * D = N·L·0.75 + 0.25; çıkış = ton(renk · pozlama).
 *  - Lup: yakın bakış — gölge, AO ve kesit derinliği korunur.
 *  - Göz / Uzak: bu mesafede göz iplik içi gölgeyi çözemez; yüzey düz ve mat okunur. Ortam ışığı yüksek, AO / gölge /
 *    kavite ve normal eğimi (atkı sırtı kontrastı) düşük; düz yüzeyde (ambient + diffuse·D)·pozlama ≈ 1 olduğundan
 *    parlaklık iplik albedosuna yakın kalır.
 * VARSAYIM: sayılar gerçek numune fotoğrafıyla gözle / ölçümle ayarlandı (calibration/NOTES.md).
 */
import type { ViewDistance } from './viewDistance';

export interface LightingParams {
  /** Ortam ışığı katsayısı. */
  ambient: number;
  /** Yönlü difüz katsayısı. */
  diffuse: number;
  /** AO şiddeti çarpanı (Tuning.aoStrength ile çarpılır). */
  ao: number;
  /** İplik pikselinde AO tabanı (alttaki iplik en fazla bu kadar kararır). */
  aoFloor: number;
  /** Yönlü gölgenin en büyük karartması (0..1). */
  shadow: number;
  /** Kontakt gölge çarpanı (Tuning.contactShadow ile çarpılır). */
  contact: number;
  /** Kavite (kat oluğu ve kesit kenarı kararması) ağırlığı, 0..1. */
  cavity: number;
  /** Normal eğimi çarpanı: 1 = tam kesit / krepaj normali, 0 = düz yüzey. */
  normal: number;
  /** Speküler çarpanı (Tuning.specularStrength ile çarpılır). */
  specular: number;
  /** Çıkış pozlaması. */
  exposure: number;
  /**
   * İplikler arası küçük boşluğun dolgusu: yerel iplik renginin gölgeli hali (× bu katsayı). 0 = dolgu yok (seçili
   * zemin görünür). Göz / Uzak'ta açık; tarak / regülatör açıklığı gibi gerçek delikler yine zemini gösterir.
   */
  gap: number;
}

export const LIGHTING: Record<ViewDistance, LightingParams> = {
  loupe: { ambient: 0.28, diffuse: 0.95, ao: 1, aoFloor: 0.35, shadow: 0.75, contact: 1, cavity: 1, normal: 1, specular: 1, exposure: 1.25, gap: 0 },
  eye: { ambient: 0.5, diffuse: 0.62, ao: 0.5, aoFloor: 0.55, shadow: 0.4, contact: 0.5, cavity: 0.45, normal: 0.65, specular: 0.08, exposure: 1.14, gap: 0.72 },
  far: { ambient: 0.58, diffuse: 0.52, ao: 0.35, aoFloor: 0.65, shadow: 0.3, contact: 0.35, cavity: 0.3, normal: 0.45, specular: 0.05, exposure: 1.1, gap: 0.65 },
};

/** Bakış modunun ışığı; `override` (Tuning.lighting) alan alan ezer. */
export function lightingFor(distance: ViewDistance, override?: Partial<LightingParams>): LightingParams {
  return { ...LIGHTING[distance], ...(override ?? {}) };
}

/** Ton eşleme (lit.glsl.ts `tone` ile aynı): 0.75 altı aynen, üstü yumuşak omuz, beyaz noktası `white`. */
export function tone(x: number, white = 2): number {
  const k = 0.75;
  if (x < k) return x;
  const wu = (white - k) / (1 - k);
  const u = (x - k) / (1 - k);
  return Math.min(1, k + ((1 - k) * u * (1 + u / (wu * wu))) / (1 + u));
}

/**
 * Düz, gölgesiz yüzeyin (normal yukarı, AO = gölge = kavite = 1, speküler yok) çıkış / albedo oranı (doğrusal).
 * Shader ışık denkleminin CPU ikizi.
 */
export function flatSurfaceRatio(p: LightingParams, albedoLinear: number, elevationDeg: number): number {
  const d = Math.min(1, Math.max(0, Math.sin((elevationDeg * Math.PI) / 180) * 0.75 + 0.25));
  return tone(albedoLinear * (p.ambient + p.diffuse * d) * p.exposure) / albedoLinear;
}
