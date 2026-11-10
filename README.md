# Dekas — Windows masaüstü prototipi

Turuncu-beyaz / turuncu-antrasit temalı, dokunmatik kullanıma uygun restoran ve mutfak uygulaması. Electron + React + TypeScript + Vite.

Kaynak deposu: [ArminSalman/dekas](https://github.com/ArminSalman/dekas) — **private**. İlk prototip `master` dalına `807cafd` commit'iyle gönderildi.

## Çalıştırma

Bu bilgisayarda oluşturulup test edilen Windows paketini `release/Dekas-win32-x64/Dekas.exe` dosyasından açın. Yanındaki dosyalarla aynı klasörde kalmalıdır; tek başına EXE kopyalanmaz. Bu yerel geliştirme paketi kod imzalı bir kurulum dosyası değildir. Paket GitHub'a yüklenmedi; yeni klonda `npm run package:win` ile oluşturulur.

Kaynak üzerinden (Node.js 22.12+ veya 24):

```powershell
npm ci
npm run build
npm start
```

Geliştirme: `npm run desktop:dev`. Tarayıcı önizlemesi: `npm run dev`. Windows paketi: `npm run package:win`.

## İlk deneme

1. Masalar ekranında bir masa seçin ve **Deneme siparişi ekle** düğmesini kullanın.
2. Ürün adetlerini seçip sipariş oluşturun. Garson otomatik atanır.
3. **Mutfak** ekranında siparişi hazırlama → hazır → servis edildi adımlarından geçirin.
4. **Ayarlar → Sipariş akışı → Önce personel onayı** seçin. Yeni siparişi **Siparişler** ekranında onaylayın; ardından mutfakta görünür.
5. Üstteki ay/güneş düğmesiyle temayı değiştirin. Ayarlarda bağlantı kesintisini deneyin; işlemler engellenir.

Garsonlar ekranında aktif masası olmayan personel pasife alınabilir. Hiç aktif garson yoksa sipariş kaydedilir ve atama bekler; garson aktif olunca atanır. Bütün siparişleri servis edilen masa boşalır.

## Sınırlar

- Bu aşama **yerel demo**: gerçek QR sitesi, bulut veritabanı, kullanıcı hesabı, mobil push ve kamera yoktur.
- Siparişler/ayarlar bu bilgisayarda Electron profilindeki yerel depoda tutulur. Uygulamayı tekrar açınca korunur. Ayarlar ekranından örnek veriler sıfırlanabilir.
- Demo bağlantısı sunucunun sağlıklı olduğu iddiası değildir. Ağın çevrimdışı sinyali veya simülasyon işlemleri durdurur. Gerçek internet/sunucu erişimi, web entegrasyonunda doğrulanacak.
- Geçici atama kuralı: en az aktif masası olan aktif garson; eşitlikte listedeki sıra. Aktif masanın ataması korunur.
- Varsayılan akış doğrudan mutfaktır. Ayar değişikliği mevcut siparişleri değiştirmez. Onay rolü bu demoda hesaplarla sınırlandırılmamıştır.
- Masa doluluğu kamerayla ölçülse bile uzaktaki QR kullanıcısının masada olduğu tek başına kanıtlanamaz.

## Kontroller

```powershell
npm test
npm run build
npm run test:desktop
npm run test:packaged
```

Mantık testleri sipariş yönlendirme, atama, geçersiz girdiler, çevrimdışı işlem engeli ve kayıt kurtarmayı kontrol eder. Masaüstü testi ayrı geçici profil kullanır; ikinci örnek koruması, iki tema, sipariş ekleme/onay/mutfak/servis, kalıcılık, bağlantı kesintisi ve 1024 piksel genişlik kontrol edilir. Ekran görüntüleri `artifacts/` altında oluşturulur.

11 Kasım 2026 doğrulaması: **9 mantık testi, üretim derlemesi, kaynaktan Electron testi ve paketlenmiş uygulama testi başarılı.** Paket testi öncesinde Windows paketi oluşturulmuş olmalı. Ek geliştirme modu kontrolünün sonucu oturum kesintisi nedeniyle alınamadı; geliştirme modu başarıyla doğrulandı şeklinde değerlendirilmemeli.

Git deposu kaynak kodu, testleri ve belgeleri içerir. `node_modules`, `dist`, `release`, `artifacts` ve ortam dosyaları Git'e dahil edilmez.

Ürün kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). Genel yol haritası: [PROJECT_PLAN.md](PROJECT_PLAN.md).
