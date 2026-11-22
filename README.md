# Dekas — Windows masaüstü prototipi

Android garson uygulamasının kaynakları `mobile/` altında. 0.1.1 test APK’si hazırlandı ve kullanıcı fiziksel telefonda Ahmet hesabıyla giriş yaptı. Giriş, atanmış görevler, sipariş onayı, servis ve çağrı kapatma kaynakları mevcut. Canlı kurulum ve test adımları [mobil rehberde](mobile/README.md), güncel doğrulama durumu [proje planında](PROJECT_PLAN.md).

## Güncel durum — 22 Kasım 2026

- Manuel masa atama/devir ve garson silmede otomatik dağıtım eklendi. **Masalar → masa seç → Atanacak garson → Garson ata/değiştir**. Silmek için **Garsonlar → Garson sil**. Açık siparişler/çağrılar aktarılır; geçmiş siparişler korunur. Masası olan garsonu silmek için devralacak başka aktif garson gerekir.
- Güncel Windows paketi `release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe`. Ayrı test profiliyle giriş ekranının açılması ve paket içindeki yeni kontroller doğrulandı. 21 Kasım paketi `release/Dekas-win32-x64/` altında eski sürüm olarak durur.
- `dekas-dev` projesinde core, mobile ve waiter_management migration’ları ile seed uygulandı. Bu dosyaları mevcut projede tekrar çalıştırma. Canlı staff rolüyle 12 masa/yeni alanlar ve anonim komut erişiminin kapalı olduğu doğrulandı. Yeni özellik testi için gerçek garson silinmedi.
- 75 birim/SQL testi, masaüstü üretim derlemesi, mobil tip kontrolü ve Chrome/PGlite arayüz testi geçti. Arayüz testindeki barındırılan Auth/HTTP taşıması taklit edildi. Yeni devir/silme işlemleri fiziksel telefonda henüz doğrulanmadı.
- Android 0.1.1 APK’si değişmedi; Ahmet hesabıyla fiziksel giriş doğrulandı. Firebase Android istemci ayarı hazır. FCM v1/Expo sunucu anahtarı ve Supabase push-dispatch/secret/Vault/Cron kurulumu ile gerçek push testi bekliyor. Kamera başlamadı.
- 22 Kasım Git teslimi yeni özelliklerin kaynaklarını, migration’ı, testleri ve güncel belgeleri `codex/qr-web-integration` dalında kapsar. EXE/APK ve yerel ayarlar Git dışında kalır. Ayrıntılı geçmiş [proje bağlamında](PROJECT_CONTEXT.md), sıradaki kontroller [kullanıcı kontrol listesinde](USER_CHECKLIST.md).

Turuncu-beyaz / turuncu-antrasit temalı, dokunmatik kullanıma uygun restoran ve mutfak uygulaması. Electron + React + TypeScript + Vite.

Kaynak deposu: [ArminSalman/dekas](https://github.com/ArminSalman/dekas) — **private**. İlk prototip `master` dalına `807cafd` commit'iyle gönderildi.

## Çalıştırma

Telefonla QR testinde 22 Kasım paketinin adres kökü `http://192.168.1.169:3000`. Telefon aynı Wi-Fi’de olmalı ve müşteri web sunucusu ayrıca `npm run web:dev` ile çalışmalıdır. IP değişirse yerel ayarlar ve paket yenilenir; bu tarihli IP kalıcı yayın adresi değildir.

Bu bilgisayardaki güncel, Supabase test ortamına bağlı Windows paketini `release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe` dosyasından açın. Yanındaki dosyalarla aynı klasörde kalmalıdır; tek başına EXE kopyalanmaz. Bu yerel geliştirme paketi kod imzalı bir kurulum dosyası değildir. Paket GitHub'a yüklenmedi; yeni klonda `npm run package:win` ile oluşturulur.

Kaynak üzerinden (Node.js 22.12+ veya 24):

```powershell
npm ci
npm run build
npm start
```

Geliştirme: `npm run desktop:dev`. Tarayıcı önizlemesi: `npm run dev`. Windows paketi: `npm run package:win`.

## Yerel demoda ilk deneme

1. Masalar ekranında bir masa seçin ve **Deneme siparişi ekle** düğmesini kullanın.
2. Ürün adetlerini seçip sipariş oluşturun. Garson otomatik atanır.
3. **Mutfak** ekranında siparişi hazırlama → hazır → servis edildi adımlarından geçirin.
4. **Ayarlar → Sipariş akışı → Önce personel onayı** seçin. Yeni siparişi **Siparişler** ekranında onaylayın; ardından mutfakta görünür.
5. Üstteki ay/güneş düğmesiyle temayı değiştirin. Ayarlarda bağlantı kesintisini deneyin; işlemler engellenir.

Garsonlar ekranında aktif masası olmayan personel pasife alınabilir. Hiç aktif garson yoksa sipariş kaydedilir ve atama bekler; garson aktif olunca atanır. Bağlı sunucuda bütün siparişleri servis edilen ve açık çağrısı kalmayan masanın ataması bırakılır. Boş masaya elle yapılan atama, sonraki siparişte korunur ve görevler tamamlandığında bırakılır.

## Sınırlar

- Bağlantı ayarı yokken **yerel demo** çalışır. Supabase ayarları girildiğinde personel girişi ve ortak veritabanı kullanılır. Mobil push kurulumu ve kamera bekler. Temel gerçek Supabase ve telefon akışı 20 Kasım’da, eski EXE’de bulut girişi/sipariş/servis ve bağlantı geri dönüşü 21 Kasım’da doğrulandı. 22 Kasım paketinde ayrı profille giriş ekranı ve yeni kontrollerin arşivde bulunması doğrulandı; yeni atama/silmenin fiziksel testi bekler.
- Yerel demoda siparişler/ayarlar bu bilgisayarda Electron profilindeki yerel depoda tutulur; bağlı sürüm restoran verilerini Supabase’de saklar. Uygulamayı tekrar açınca korunur. Ayarlar ekranından örnek veriler sıfırlanabilir.
- Demo bağlantısı sunucunun sağlıklı olduğu iddiası değildir. Ağın çevrimdışı sinyali veya simülasyon işlemleri durdurur. Temel gerçek bağlantı geri dönüşü 21 Kasım’da doğrulandı; yeni devir/silme özelliklerinin fiziksel kontrolleri ayrıca bekler.
- Geçici atama kuralı: en az aktif masası olan aktif garson; eşitlikte listedeki sıra. Aktif masanın ataması elle devir veya garson silme işlemi yapılmadıkça korunur. Sunucu eşitlikte garson kimliğini, demo listedeki sırayı kullanır.
- Varsayılan akış doğrudan mutfaktır. Ayar değişikliği mevcut siparişleri değiştirmez. Onay rolü bu demoda hesaplarla sınırlandırılmamıştır.
- Masa doluluğu kamerayla ölçülse bile uzaktaki QR kullanıcısının masada olduğu tek başına kanıtlanamaz.

## Kontroller

```powershell
npm test
npm run build
npm run test:desktop
npm run test:packaged
node tests/waiter-management-smoke.mjs
```

22 Kasım garson yönetimi arayüz testi gerçek Chrome ve PGlite kullanır; Auth/HTTP taşıması taklit edilir ve canlı Supabase verisine yazılmaz. `test:packaged` komutu varsayılan `release/Dekas-win32-x64/` paketini hedefler; yeni tarihli ayrı paketin açılış/arşiv doğrulaması ayrıca yapıldı.

Mantık testleri sipariş yönlendirme, atama, geçersiz girdiler, çevrimdışı işlem engeli ve kayıt kurtarmayı kontrol eder. Masaüstü testi ayrı geçici profil kullanır; ikinci örnek koruması, iki tema, sipariş ekleme/onay/mutfak/servis, kalıcılık, bağlantı kesintisi ve 1024 piksel genişlik kontrol edilir. Ekran görüntüleri `artifacts/` altında oluşturulur.

11 Kasım 2026 doğrulaması: **9 mantık testi, üretim derlemesi, kaynaktan Electron testi ve paketlenmiş uygulama testi başarılı.** Paket testi öncesinde Windows paketi oluşturulmuş olmalı. Ek geliştirme modu kontrolünün sonucu oturum kesintisi nedeniyle alınamadı; geliştirme modu başarıyla doğrulandı şeklinde değerlendirilmemeli.

Git deposu kaynak kodu, testleri ve belgeleri içerir. `node_modules`, `dist`, `release`, `artifacts` ve ortam dosyaları Git'e dahil edilmez.

Ürün kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). Genel yol haritası: [PROJECT_PLAN.md](PROJECT_PLAN.md).

Ekranları denemek ve geri bildirim vermek için: [Kullanıcı kontrol listesi](USER_CHECKLIST.md). Supabase olmadan menü önizlemesi ve masaüstü demo; kurulum sonrasında gerçek bağlantı kontrolleri ayrı adımlarla açıklanır.

## QR menüsü ve ortak veritabanı — 12 Kasım 2026

[Supabase kurulum rehberi](SUPABASE_SETUP.md), başlangıç migration'ı ve örnek restoran verileri hazır. `npm test` dokuz mevcut mantık, sekiz SQL ve dört bağlantı/tekrar gönderim testi çalıştırır. SQL testleri PGlite üzerinde; gerçek Supabase Auth/API veya telefon entegrasyonunu doğrulamaz.

QR menüsü: `npm run web:dev` ardından http://localhost:3000/preview. Önizlemede gerçek sipariş gönderilmez. Masaların gerçek adresi `/t/<masa-tokeni>` şeklindedir.

Ortak bağlantı için rehberdeki Supabase şemasını yükleyip iki `.env.local` dosyasını doldur. Sonra web sunucusu ile `npm run desktop:dev` komutunu ayrı terminallerde çalıştır. Masaüstü personel girişi, sipariş/çağrı takibi, QR görüntüleme ve sunucuda durum güncelleme içerir. Veriler 3 saniyede bir yenilenir; bağlantı kesilince işlemler kapanır. Müşteri gönderiminin yanıtı kaybolursa sayfa aynı sipariş kimliğiyle tekrarlar; çevrimdışı kuyruk yoktur.

`npm run test:connected` iki arayüzü PGlite SQL ile sınar; Supabase Auth/API taşıması test içinde taklit edilir. Bu test canlı Supabase veya gerçek telefon denemesinin yerine geçmez. Test için yüklü Chrome gerekir (alternatif: `DEKAS_TEST_BROWSER=msedge`). Görseller `artifacts/qr-mobile-light.png`, `artifacts/qr-mobile-dark.png`, `artifacts/desktop-connected.png` içinde.

Web derlemesi: `npm run web:build`; üretim sunucusu: `npm run web:start`. Windows EXE 21 Kasım’da güncel kod ve yerel bağlantı ayarlarıyla yeniden paketlendi; gerçek giriş ve telefondan QR sipariş alımı doğrulandı. Gerçek Supabase test projesi kuruldu ve temel akış denendi. Web yayın ortamı henüz kurulmadı.

Son arayüz düzenlemesi: logo ve karşılama başlıklarındaki dekoratif noktalar kaldırıldı. Güncel görünümü geliştirme sunucusundan kontrol et; önceki ekran görüntüleri eski metinleri gösterebilir. 20 Kasım LAN ayarı düzeltmesinden sonra 21 test yeniden geçti. Önceki derleme/Electron sonuçları tarihsel kayıttır; güncel Windows paketi oluşturuldu; temel giriş/QR/sipariş alımı ayrıca doğrulandı.
