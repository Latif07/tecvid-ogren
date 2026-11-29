# Kur'an okuma hataları: canlandırma toplantısı — 29.11.2026

> Canlandırma toplantısıdır; gerçek kullanıcı görüşmesi değildir. Roller kodun gerçek davranışına bakılarak yazıldı.

## Bildirilen sorunlar
1. Sayfalar okunmadan "okundu" işaretleniyor ve okuma ilerlemiyor.
2. Dinle modunda (hoca okuyor) çok bekleme var.

## Bulgular
- **Kullanıcı/Veli:** sayfada yalnızca durmak okuma sayılmamalı; istatistik, seri ve günlük hedef şişiyordu.
- **Geliştirici:** `kuran.js` sayfada 30 sn sonra `markPageRead` çağırıyordu; bu sayfanın bütün ayetlerini de okunmuş yazıyordu. Dinle modu her ayet için yeni `Audio` açıp bitişte 300 ms ek bekliyordu.
- **Hoca:** dinleme akıcı olmalı, sayfa bitince kesilmemeli.

## Kararlar (uygulandı, 1.0.83)
1. 30 sn otomatik "okundu" kaldırıldı. Sayfa yalnız "Okudum", Sen oku ile bitirme ya da bütün ayetlerin okunmasıyla sayılır.
2. Dinle: sıradaki ayet önceden yüklenir, 300 ms bekleme kalktı.
3. Dinle: sayfa bitince sonraki sayfa açılır ve dinleme sürer (hedef `dinle`).

## Açık soru
- Daha önce 30 sn kuralıyla yanlış işaretlenen geçmiş günler düzeltilmeyecek (son 60 gün saklanıyor); gerekirse sıfırlama düğmesi eklenebilir.
