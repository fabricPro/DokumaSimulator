# Kalibrasyon notları — Gardisette Bendix Stripe, Varyant 3

Fotoğraflar bir kez okundu (2026-11-27); ölçümler burada, görselleri yeniden açmaya gerek yok.
Fotoğraflar `calibration/photos/` altında yerelde durur (depoya girmez; `.gitignore`).

## Ölçek (özgün px/mm; cetvel "1 interval = 0,1 mm", 0–10 = 10 mm)

Tüm sarı bant fotoğraflarında **çözgü yatay** → render ile karşılaştırırken 90° döndürülür.

| dosya (IMG20261127…) | içerik | px/mm |
|---|---|---|
| 144446 | kahve bant ön, sayaç çerçevesi, cetvelsiz | ≈53 (pencere 1 cm varsayımı) |
| 144504 | kahve bant ön | 44.2 |
| 144834 | sarı bant ön, sayaç çerçevesi | ≈57 (varsayım) |
| **144915** | sarı bant ön, yakın (ana referans) | **105** |
| 144918 | sarı bant ön, geniş | 46.5 |
| 144934 | sarı bant arka, sayaç çerçevesi | ≈60 (varsayım) |
| 144948 | sarı bant arka, geniş | 45.3 |
| 144954 | sarı bant arka, yakın | 88.3 |

## Yapı ve yüzey (144915; yaklaşık ±%15)

- Ön yüz atkı baskın; beyaz çözgü 4 atkıda 1 küçük başlık. Arka yüz çözgü baskın (uzun yassı beyaz float).
- Çözgü başlığı: boy ≈0.5 mm (çözgü boyunca; atkıyı iki yandan aşar), en ≈0.25 mm (yuvarlak ⌀0.17'nin ≈1.4 katı),
  pürüzsüz, parlak, yassı.
- Atkı: görünür en 0.35–0.38 mm, yuvarlak / halat, komşular arasında ≤0.1 mm koyu çizgi; eğik büküm şeridi
  periyodu ≈0.15 mm (≈0.5·d); ince dağınık tüy aralıkları aşıyor; atkı hafif dalgalı. Ply oluğu yok.
- Uzaktan: düz, mat yüzey; bant kenarları net; atkı sırtı belirsiz.

## Renk

Fotoğraf örnekleri (sRGB; bölge medyanı: orta / aydınlık; telefon ışığı soğuk, mutlak doğru değil):

| fotoğraf | sarı | beyaz |
|---|---|---|
| 144915 | #7c6f48 / #9f9260 | #c2bfbb / #dcd9d7 |
| 144834 | #826636 / #a68b54 | #a49c9a / #b7aeaa |
| 144918 | #9f8b56 / #beaa6d | #bab6ab / #d0ccbf |
| 144954 (arka) | #6f5e3d / #9a8757 | #aca7a3 / #c0bcb7 |

Demo verisi, Varyant 3: çözgü #a8926a (bej), atkı #b8a67e, #efe8d8, **#e0c068 (altın; atkı C = iplik 2)**, #412f0b.

9 renk yolunun hiçbirinde beyaz çözgü + hardal / haki sarı birlikte yok (beyaz çözgü #e7ddc8 olan 8 renk yolunda
kullanılan atkılarda H 45–60° ve S ≥ 0.35 renk bulunmuyor). Bu yüzden referans preset'inde renk geçersiz kılma var
(`calibration/presets/gardisette-referansi.json`): çözgü #ece6d8, iplik 2 #b4a252 (VARSAYIM: yukarıdaki örnekler
ve "yeşilimsi hardal" tarifinden). Demo verisi ve kullanıcının renk yolları değişmez.

## Referans girdisi

Çözgü 20/cm, makine atkı 19/cm, çekme %10 / %10 → simülatör mamul gramajı 187.0 g/m² (gerçek 190).
