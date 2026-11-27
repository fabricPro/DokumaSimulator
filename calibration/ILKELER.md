# Görünüm ilkeleri

1. Kumaşa ya da fotoğrafa özel sabit yok. Kumaş değerleri yalnız veri (preset) olarak durur; kod genel kalır.
2. İplik görünüm parametreleri fiziksel özelliklerden (çap, kat sayısı, büküm, elyaf) türetilir; göz kararı değil.
3. Görünüm değişikliği iki demoda (Gardisette Varyant 3, LHOTSE Varyasyon 1) ve metriklerde geçmeden kabul edilmez.

Doğrulama: `/dev/realistic-snapshots?phase=calib&stage=once` (değişiklikten önce) ve `stage=sonra`;
`sonra.json` → `tabanFarki` boş olmalı (`metrik-taban.json`: gramaj ±3, örtme / açıklık ±1, albedo ±0.03).
Taban yalnız bilinçli, onaylanmış bir değişiklikte güncellenir. `npx vitest run regresyon` sayısal tabanı denetler.
