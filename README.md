# Mini Tower Defense

Sims/Heroforge tarzı 3D karakter oluşturucu panel fikrinden doğan bu proje, artık basit ama genişletilebilir bir tower defense oyun sahnesi içeriyor. Sahnedeki tüm görseller basit geometrilerle çizildiği için kendi model, sprite ve efektlerinizi kolayca ekleyebilirsiniz.

## Özellikler

- Önceden tanımlanmış bir yol boyunca ilerleyen 4 dalgalı düşman ordusu
- Her dalga farklı hız, can ve ödül değerlerine sahip
- Sabit kule yuvalarına tıklayarak kule yerleştirme ve ekonomi yönetimi
- Kulelerin otomatik hedef alıp mermi fırlatması, can çubuğu ve basit VFX efektleri
- Hazırlık ve savaş aşamaları, zafer/yenilgi ekranları
- Canvas tabanlı olduğu için hızlı şekilde özelleştirilip görselleştirilebilir

## Çalıştırma

Ek bir derleme adımı gerekmez. Projeyi bir statik sunucuda ya da doğrudan tarayıcıda açabilirsiniz.

```bash
# Örneğin Python ile basit bir sunucu başlatabilirsiniz
python -m http.server
```

Ardından tarayıcıda `http://localhost:8000` adresine gidin ve oyunu oynayın.

## Özelleştirme

- **Assetler**: `drawPath`, `drawTowerSpots`, `Tower.draw` ve `Enemy.draw` fonksiyonları gibi görsel çizim yapan bölümleri güncelleyerek kendi görsellerinizi kullanabilirsiniz.
- **Dalga Ayarları**: `js/main.js` içinde yer alan `waves` dizisini düzenleyerek yeni düşman tipleri, hızlar ve ödüller tanımlayabilirsiniz.
- **Kule Davranışları**: `Tower` ve `Projectile` sınıflarını geliştirerek farklı kule tipleri, alan hasarı veya statü etkileri ekleyebilirsiniz.

İyi savunmalar!
