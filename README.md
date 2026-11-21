# Dekas — Windows masaüstü prototipi

Android garson uygulamasının kaynakları `mobile/` altında. 0.1.1 test APK’si hazırlandı ve kullanıcı fiziksel telefonda Ahmet hesabıyla giriş yaptı. Giriş, atanmış görevler, sipariş onayı, servis ve çağrı kapatma kaynakları mevcut. Canlı kurulum ve test adımları [mobil rehberde](mobile/README.md), güncel doğrulama durumu [proje planında](PROJECT_PLAN.md).

## Güncel durum — 22 Kasım 2026

- `dekas-dev` Supabase test projesi kuruldu; migration ve seed SQL Editor üzerinden uygulandı. Örnek restoran, 12 masa, 8 ürün ve 4 garson doğrulandı. Migration SQL Editor ile uygulandığı için bulut migration geçmişinde CLI kaydı yoktur; başlangıç SQL dosyası yeniden uygulanmamalı.
- Test personeli oluşturulup restorana bağlandı. Yerel ortam dosyaları hazır ve Git dışında; parola veya gizli sunucu anahtarı depoya eklenmedi.
- Gerçek Supabase Auth/API ile personel girişi, iki masada doğrudan/onaylı sipariş, otomatik atama, mutfak–servis ve müşteri makbuz güncellemeleri denendi. Garson çağrısı görünüp kapatıldı. İlk iki akış Vite/React arayüzünde denendi; sonrasında aşağıda belirtilen yeni EXE’de giriş ve telefondan sipariş alımı ayrıca doğrulandı.
- Kullanıcı fiziksel telefonda menü, sipariş ve garson çağırmanın çalıştığını doğruladı. Ek telefon siparişi personel ekranında servis edildi durumunda görüldü.
- Telefonun ağ adresinde menünün yüklenmede kalması yeniden üretildi. Next.js geliştirme kaynakları için yalnız `DEKAS_DEV_HOST` adresine izin eklendi; aynı LAN adresinde menünün açıldığı doğrulandı. Kurulum rehberi ve ortam örneği güncellendi.
- 21 Kasım: kullanıcı fiziksel telefonda bağlantı kesilince işlem düğmelerinin pasifleşmesini, internet geri gelince yenilemeden etkinleşmesini ve ardından yeni siparişin ulaşmasını doğruladı. Personel ekranı bağlantı kesintisi/geri dönüş kontrolünün de çalıştığını bildirdi.
- Gerçek Supabase API üzerinde yanıt kaybı fetch sınırında enjekte edildi: kaydedilen siparişin tekrarı aynı kimlik/makbuzla sonuçlandı; farklı içerikle aynı kimlik reddedildi. Anonim personel işlemleri, doğrudan sipariş tablosu okuma ve başka masadan makbuz okuma reddedildi. Bu test işletim sistemi ağ kesintisinin yerine geçmez.
- Üyeliği olmayan gerçek test hesabında snapshot erişimi reddedildi. Yanıltıcı bağlantı uyarısı düzeltildi: artık “Restorana erişilemiyor” / “Bu restorana erişim yetkiniz yok.” gösteriliyor. Yetki reddinde eski snapshot ve QR temizlenir; ağ hatasında varsa eski snapshot salt okunur korunur.
- Personel erişim mesajı düzeltmesinde 26 test ve masaüstü ön yüz üretim derlemesi geçti; mevcut 500 kB parça boyutu uyarısı sürüyor.
- Güncel Windows x64 paketi 21 Kasım’da `release/Dekas-win32-x64/Dekas.exe` yolunda oluşturuldu (Electron 39.8.10, kaynak 15b92c5). Gerçek Supabase girişi, 12 masa/mevcut sipariş ve LAN adresli masa QR penceresi EXE içinde gözlendi. Kullanıcı bu QR kodunu fiziksel telefonda okutup sipariş verdiğini ve siparişin EXE’de doğru masaya düştüğünü doğruladı.
- Paket klasörünün bütün dosyaları birlikte tutulmalı. Bu taşınabilir test paketi imzalı kurulum değildir; müşteri web sunucusunu içermez/başlatmaz. QR kökü mevcut Wi-Fi adresi `http://192.168.1.107:3000`; IP değişirse yeniden derleme/paketleme gerekir. Paket ve yerel ortam dosyaları Git dışında kalır.
- Kullanıcı yeni EXE’de hazırlanıyor → hazır → servis edildi akışını ve bilgisayarın interneti kesilip geri geldiğinde işlemlerin durup yeniden çalışmasını doğruladı (21 Kasım).
- Kullanıcı ikinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımını da yaptığını doğruladı (21 Kasım).
- Android 0.1.1 paketi ve canlı mobil migration hazır. Fiziksel telefonda Ahmet girişi doğrulandı. 63 test ve mobil tip kontrolü geçti.
- Sıradaki adım Expo FCM v1 anahtarı, Supabase gönderici/Cron kurulumu ve fiziksel mobil uçtan uca testler. Kullanıcı isteğiyle ilerleme kaydedilip çalışmaya ara verildi.



Turuncu-beyaz / turuncu-antrasit temalı, dokunmatik kullanıma uygun restoran ve mutfak uygulaması. Electron + React + TypeScript + Vite.

Kaynak deposu: [ArminSalman/dekas](https://github.com/ArminSalman/dekas) — **private**. İlk prototip `master` dalına `807cafd` commit'iyle gönderildi.

## Çalıştırma

Bu bilgisayarda 21 Kasım’da güncellenen, Supabase test ortamına bağlı Windows paketini `release/Dekas-win32-x64/Dekas.exe` dosyasından açın. Yanındaki dosyalarla aynı klasörde kalmalıdır; tek başına EXE kopyalanmaz. Bu yerel geliştirme paketi kod imzalı bir kurulum dosyası değildir. Paket GitHub'a yüklenmedi; yeni klonda `npm run package:win` ile oluşturulur.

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

- Bağlantı ayarı yokken **yerel demo** çalışır. Supabase ayarları girildiğinde personel girişi ve ortak veritabanı kullanılır. Mobil push ve kamera yoktur; temel gerçek Supabase ve telefon akışı 20 Kasım’da doğrulandı; güncel EXE’de bulut girişi ve sipariş alımı doğrulandı. Servis ve bağlantı kesintisi/geri dönüş kontrolleri kullanıcı doğrulamasıyla tamamlandı.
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

Ekranları denemek ve geri bildirim vermek için: [Kullanıcı kontrol listesi](USER_CHECKLIST.md). Supabase olmadan menü önizlemesi ve masaüstü demo; kurulum sonrasında gerçek bağlantı kontrolleri ayrı adımlarla açıklanır.

## QR menüsü ve ortak veritabanı — 12 Kasım 2026

[Supabase kurulum rehberi](SUPABASE_SETUP.md), başlangıç migration'ı ve örnek restoran verileri hazır. `npm test` dokuz mevcut mantık, sekiz SQL ve dört bağlantı/tekrar gönderim testi çalıştırır. SQL testleri PGlite üzerinde; gerçek Supabase Auth/API veya telefon entegrasyonunu doğrulamaz.

QR menüsü: `npm run web:dev` ardından http://localhost:3000/preview. Önizlemede gerçek sipariş gönderilmez. Masaların gerçek adresi `/t/<masa-tokeni>` şeklindedir.

Ortak bağlantı için rehberdeki Supabase şemasını yükleyip iki `.env.local` dosyasını doldur. Sonra web sunucusu ile `npm run desktop:dev` komutunu ayrı terminallerde çalıştır. Masaüstü personel girişi, sipariş/çağrı takibi, QR görüntüleme ve sunucuda durum güncelleme içerir. Veriler 3 saniyede bir yenilenir; bağlantı kesilince işlemler kapanır. Müşteri gönderiminin yanıtı kaybolursa sayfa aynı sipariş kimliğiyle tekrarlar; çevrimdışı kuyruk yoktur.

`npm run test:connected` iki arayüzü PGlite SQL ile sınar; Supabase Auth/API taşıması test içinde taklit edilir. Bu test canlı Supabase veya gerçek telefon denemesinin yerine geçmez. Test için yüklü Chrome gerekir (alternatif: `DEKAS_TEST_BROWSER=msedge`). Görseller `artifacts/qr-mobile-light.png`, `artifacts/qr-mobile-dark.png`, `artifacts/desktop-connected.png` içinde.

Web derlemesi: `npm run web:build`; üretim sunucusu: `npm run web:start`. Windows EXE 21 Kasım’da güncel kod ve yerel bağlantı ayarlarıyla yeniden paketlendi; gerçek giriş ve telefondan QR sipariş alımı doğrulandı. Gerçek Supabase test projesi kuruldu ve temel akış denendi. Web yayın ortamı henüz kurulmadı.

Son arayüz düzenlemesi: logo ve karşılama başlıklarındaki dekoratif noktalar kaldırıldı. Güncel görünümü geliştirme sunucusundan kontrol et; önceki ekran görüntüleri eski metinleri gösterebilir. 20 Kasım LAN ayarı düzeltmesinden sonra 21 test yeniden geçti. Önceki derleme/Electron sonuçları tarihsel kayıttır; güncel Windows paketi oluşturuldu; temel giriş/QR/sipariş alımı ayrıca doğrulandı.
