# QR ve ortak veri entegrasyonu

## Kapsam ve yetki

Kullanıcı masaüstünü beğendi ve sonraki aşamaya başlamayı istedi. Supabase projesi henüz yok; kullanıcı kurulum adımlarının hazırlanmasını istedi. Bu çalışma kod, migration, kurulum belgeleri ve yerel doğrulamayı kapsar. Canlı Supabase bağlantısı, internete yayın ve gerçek telefon denemesi kuruluma bağlıdır; tamamlanmış gösterilmeyecek.

## Tasarım

Next.js müşteri sayfası, Supabase Postgres RPC'leri ve personel girişiyle masaüstü bağlantısı. Ortak veri: restoran, üyelik, masa/QR tokeni, ürün, garson, sipariş ve çağrı. Müşteri QR tokeniyle yalnız menüye ve kendi sipariş makbuzuna erişir; fiyat/masa/atama sunucuda belirlenir. Personel erişimi auth.uid ve restoran üyeliğiyle sınırlandırılır. Doğrudan tablo yazımı kapalıdır; mutation fonksiyonları restoran satırını kilitleyerek atama yarışlarını önler. Sipariş gönderimi idempotent; durum geçişi beklenen eski durumla karşılaştırılır.

Masaüstü açıkça ayrı iki modda çalışır: yapılandırma yoksa mevcut yerel demo, varsa personel girişi ve ortak sunucu. Sunucu hatasında demoya geçmez, son görüntü salt okunur kalır. İlk entegrasyonda 3 saniyelik polling kullanılır; WebSocket/push iddiası yok. Mevcut demo işlemleri korunur. Uzaktan bağlı modda örnek veri sıfırlama ve yerel sipariş oluşturma kapalı; gerçek siparişler QR sayfasından gelir.

## Görevler

- [x] SQL migration, seed ve gerçek SQL testleri: restoran ayrımı, anonim erişim, fiyat, idempotency, yönlendirme, atama, eski durum, çağrı.
- [x] Next.js mobil menü, kategori/sepet, sipariş makbuzu/durum, garson çağırma, yapılandırma ve hata ekranları.
- [x] Supabase personel girişi, snapshot/command adapter, masaüstünde çağrı listesi ve QR görüntüleme.
- [x] Derleme, birim/SQL ve mevcut masaüstü regresyonları; mobil görünüm kontrolü.
- [x] Supabase kurulum rehberi, ortam örnekleri ve güncel ilerleme kaydı. Canlı olmayan kontroller açıkça listelenir.

## Ara teslim — kurulum hazırlığı

Kullanıcının “Henüz yok; kurulum adımlarını hazırla” yanıtıyla [SUPABASE_SETUP.md](../../../SUPABASE_SETUP.md) hazırlandı. Sekiz SQL ve dokuz mevcut mantık testi geçti. Bu kayıt tüm entegrasyonun tamamlandığı anlamına gelmez; bu ara teslimde istemci işleri ve gerçek servis doğrulaması açıktı. Aşağıdaki devam kaydı güncel durumu gösterir.

## Riskler ve test sınırları

PGlite gerçek PostgreSQL motoruyla migration mantığını sınar; Supabase Auth/PostgREST altyapısını veya çoklu sunucu yükünü doğrulamaz. Test auth.uid ortamı yalnız test dosyasında hazırlanır. QR tokenini bilen müşterinin masada olduğu kanıtlanmaz; ilk deneme erişimi kullanıcı kararıyla açıktır. Kamuya yayın öncesi hız sınırı, operasyonel izleme ve deployment ayrıca değerlendirilir.

## Devam kaydı — istemci uygulaması

Kullanıcı “ilerleyelim” talimatıyla QR ve masaüstü bağlantısının geliştirilmesini istedi. Mevcut özellik dalındaki önceki değişiklikler korunarak devam edildi; yeni worktree veya yayın oluşturulmadı. Planın görevleri bir uygulama listesi olduğu için ilerleme bu belgede tutuldu.

- Next.js `/t/[token]` menüsü ve açıkça işaretli `/preview` örnek menüsü hazır. Kategori, sepet, garson çağırma ve son sipariş durumu mevcut.
- Supabase girişli masaüstü, QR ve çağrılar hazır; sunucu hatasında son görüntü korunur, işlemler durur. Yerel demo kaydı uzak veriyle ezilmez.
- Müşteri idempotency kaydı sekmeye/masaya özel sessionStorage içinde, ağ çağrısından önce yazılır. Depoya yazılamazsa gönderim başlamaz. Sekme kapatma/veriyi silme yeni oturum sayılır; cihazlar arasında idempotency paylaşılmaz.
- İncelemede eski makbuz yanıtının yenisini ezmesi ve ilk hata sonrası makbuzun kaybolması bulundu. Hedef sipariş kimliğiyle koruma ve yeniden sorgulama eklendi. Başarısız kurtarma testi önce kırmızı, sonra yeşil görüldü. HTTP LAN erişiminde randomUUID bulunmaması da testle üretilip getRandomValues tabanlı UUID ile düzeltildi.
- Ruling: Canlı Supabase hesabı olmadığı için barındırılan Auth/PostgREST yerine yalnız test dosyasında PGlite'a yönlenen taşıma kullanıldı; gerçek giriş/ağ davranışı sonradan ayrıca doğrulanmalı.
- Ruling: Var olan EXE güncel olarak sunulmaz; kaynak çalıştırma komutları belgelendi. Gerçek bağlantı ayarlarından sonra yeniden paketleme gerekir.

Canlı hizmet, fiziksel telefon, yük/eşzamanlı istemci testleri tamamlanmadı. Sonuçları bu yerel testlerden çıkarma.

Son doğrulama: 21 birim/SQL testi, npm run build, npm run web:build, npm run test:desktop ve genişletilmiş test:connected başarılı. Web testinde 390 pikselde yatay taşma yok; açık/koyu ekran görüntüleri incelendi. Vite masaüstü derlemesi 500 kB üstü ana parça için boyut uyarısı veriyor; derlemeyi engellemiyor. Bağımsız incelemenin makbuz bulgusu giderildi. Git commit/push ve yeniden Windows paketleme bu devam çalışmasında yapılmadı.

## Kullanıcı değerlendirmesi ve belge güncellemesi

Kullanıcı QR görünümünü beğendi, `dekas` ve `İyi ki geldiniz` gibi yerlerdeki dekoratif noktaların kaldırılmasını istedi. Web logosu, karşılama ve ana sayfa başlıkları, alt slogan, masaüstü/giriş logosu güncellendi. Kaynak metin kontrolü yapıldı; bu metin değişikliğinden sonra tüm testler tekrar çalıştırılmadı.

İlerleme ve bağlam dosyaları güncellendi; [USER_CHECKLIST.md](../../../USER_CHECKLIST.md) eklendi. Kullanıcının yapacağı kontroller tamamlanmış sayılmadı. Öncelik: önizlemenin görsel değerlendirmesi, ardından Supabase kurulumu ve fiziksel telefonla gerçek bağlantı testi. Bu belge güncellemesi commit/push veya EXE paketleme içermez.

## Gerçek Supabase kontrolü — 20 Kasım 2026

- `dekas-dev` test projesinde başlangıç migration ve seed SQL Editor üzerinden başarıyla uygulandı. SQL Editor uygulaması migration geçmişine CLI kaydı eklemez; başlangıç migration yeniden çalıştırılmamalı.
- 1 restoran, 12 masa, 8 ürün, 4 garson doğrulandı. Anonim sipariş tablosu okuma ve personel komutu kapalı; anonim menü fonksiyonu açık.
- Kullanıcının oluşturduğu tek test personeli örnek restorana bağlandı. Kök ve web `.env.local` dosyaları publishable key ile hazırlandı; Git dışında oldukları doğrulandı. Veritabanı/personel parolası dosyalara yazılmadı.
- Gerçek Supabase Auth ile personel girişi ve PostgREST/RPC üzerinden arayüzler birlikte denendi. Masa 1: 1 burger (320 TL), doğrudan mutfak → hazırlanıyor → hazır → servis edildi. Masa 2: 1 çay (40 TL), onay beklerken mutfak boş; personel onayından sonra bütün servis aşamaları tamamlandı. Müşteri makbuzları servis edildi durumuna güncellendi.
- Garson otomatik ataması, garson çağrısının görünmesi/kapatılması ve servis sonunda atamaların kalkması doğrulandı. Son durumda 12 boş masa, 0 aktif sipariş. Yönlendirme tekrar doğrudan mutfağa alındı. İki test siparişi tamamlanan kayıtlarda bırakıldı.
- Bu oturum başında 21 test geçti. Canlı arayüz testi Electron kabuğu yerine masaüstünün Vite/React ön yüzünde yapıldı (`http://127.0.0.1:5174`); yeni EXE doğrulanmadı. Web sunucusu 3000 portunda.
- Fiziksel telefon, canlı bağlantı kesintisi/yanıt kaybı, başka restoran/üyeliksiz hesap ve eşzamanlı yük kontrolleri henüz yapılmadı. Android ve kamera başlanmadı.
- Telefon için aynı Wi-Fi üzerinde bu oturumun adresi: `http://192.168.1.107:3000/t/807a6e0f-ad16-49c3-bb04-6b02e4b7d8d2`. IP değişebilir; güvenlik duvarı değiştirilmedi. Masaüstü QR kökü hâlâ localhost; telefon testinde yukarıdaki açık adres kullanılmalı.
- Kanıt görseli: `artifacts/supabase-live-staff.png`. Kod değişikliği, commit/push veya yeniden paketleme yapılmadı.

### Telefon ağ adresi düzeltmesi — 20 Kasım 2026

Kullanıcının telefonda “Menü yükleniyor” bildirimini aynı LAN adresinde Chrome ile yeniden ürettik. Next.js dev sunucusu 192.168.1.107 kaynaklı geliştirme isteklerini engelliyordu. `web/next.config.mjs` içinde yalnız `DEKAS_DEV_HOST` değerine izin eklendi; yerel ortam ve boş örnek ayar belgelendi. Sunucu yeniden başlayınca aynı LAN sayfasında gerçek menü/masa/ürünler yüklendi, tarayıcı hata/uyarı kaydı boştu. Kanıt: `artifacts/lan-menu-fixed.png`. Fiziksel telefonda kullanıcının yeniden denemesi bekliyor; EXE testi istenmedi.

### Fiziksel telefon kontrolü — 20 Kasım 2026

Kullanıcı aynı Wi-Fi üzerinden menünün, sipariş gönderiminin ve garson çağırmanın çalıştığını doğruladı. Personel ekranında önceki iki test kaydına ek yeni Masa 1 burger siparişi (320 TL, sonu 6c291) servis edildi durumunda görüldü; aktif sipariş ve açık çağrı görünmüyordu. Çağrı gönderiminin telefon tarafı sonucu kullanıcı beyanıdır; bu kontrolde açık çağrı gözlenmedi. Eski EXE testi yapılmadı. Sonraki açık kontroller: bağlantı kaybı/yeniden bağlanma, gerçek Auth/API ile yetkisiz hesap/restoran ayrımı, güncel Electron/Windows paket doğrulaması. Android/push henüz başlanmadı.
