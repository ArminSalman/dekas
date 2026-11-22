# Restoran ve kafe sistemi — prototip planı

Güncelleme: 22 Kasım 2026. Kullanıcı kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

Aşama sırası ve PROJECT_CONTEXT.md içinde kabul edilmiş olarak kaydedilen özellikler kullanıcı kararıdır. Henüz onaylanmamış ekran ayrıntıları ve gelecekteki seçenekler asistan önerisidir. Kullanıcı önerilen teknoloji setini denemeyi kabul etti. İlk Windows yerel prototipi geliştirildi; QR/ortak veri istemcileri ve SQL hazır; gerçek Supabase ve fiziksel telefonla temel akış doğrulandı; 21 Kasım Windows paketi ve telefon–EXE sipariş alımı da doğrulandı; Android 0.1.1 paketinin fiziksel telefonda Ahmet hesabıyla girişi de doğrulandı. Bildirim kurulumu ve mobil uçtan uca kontroller aşağıda. Çalıştırma bilgileri README.md içindedir.

## İlerleme özeti ve sıradaki işler

22 Kasım ek geliştirmesi: manuel masa atama/devir ve garson silmede otomatik dağıtım tamamlandı. Yeni migration gerçek test projesine uygulandı. 75 test ve Chrome/PGlite arayüz testi geçti. Ayrıntılar [uygulama planında](docs/superpowers/plans/2026-11-22-waiter-management.md). Yeni Windows paketi `release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe`; fiziksel cihazla devir/silme kontrolü [kontrol listesinde](USER_CHECKLIST.md).

Bu dosya projenin ana ilerleme kaydıdır. İlk prototipin ayrıntılı görev ve test kaydı [uygulama planında](docs/superpowers/plans/2026-11-11-desktop-prototype.md) tutulur.

- [x] İlk Windows masaüstü prototipi, paketleme ve yerel testler.
- [x] Kaynak kodunun private GitHub deposuna gönderilmesi.
- [x] Kullanıcının yapılanları beğendiğini belirtmesi ve sonraki aşamaya başlama talimatı.
- [ ] Ayrıntılı kullanım geri bildirimi ve gerekirse düzeltmeler.
- [x] Ortak veritabanı başlangıç şeması, örnek veriler ve Supabase kurulum rehberi.
- [x] Supabase test projesi, migration/seed ve temel izin doğrulaması.
- [x] QR müşteri web sitesi ve masaüstü ortak veri bağlantı kodu.
- [x] Kullanıcı geri bildirimiyle logo ve karşılama başlıklarındaki dekoratif noktaların kaldırılması.
- [x] Önizleme, yerel demo ve gerçek bağlantı için [kullanıcı kontrol listesi](USER_CHECKLIST.md).
- [x] Gerçek Supabase Auth/API ile temel giriş, sipariş, çağrı ve servis akışı.
- [x] Kullanıcıyla telefon/personel bağlantı kesintisi ve geri dönüş kontrolü.
- [x] Gerçek API yanıt kaybı/aynı kimlikle tekrar ve anonim erişim kontrolü.
- [x] Üyeliği olmayan gerçek hesabın snapshot erişiminin reddi ve doğru hata ekranı.
- [x] İkinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımı (21 Kasım, kullanıcı doğrulaması).
- [x] Fiziksel telefonda menü/sipariş/çağrı ve personel React arayüzünde servis doğrulaması.
- [x] 21 Kasım Windows x64 paketi, gerçek giriş/QR ve telefondan doğru masaya sipariş alımı.
- [x] Yeni EXE’de servis akışı ve bağlantı kesintisi/geri dönüş (21 Kasım, kullanıcı doğrulaması).
- [x] Android garson kaynakları, 0.1.1 test APK’si ve fiziksel telefonda Ahmet hesabıyla giriş.
- [x] Manuel masa atama/devir ve garson silmede otomatik dağıtım; ileri migration canlı test projesine uygulandı.
- [x] Yeni ayrı Windows paketi, 75 test ve Chrome/PGlite doğrulaması.
- [ ] Yeni manuel atama/silme işlemlerinin fiziksel Android ile doğrulanması.
- [ ] Canlı mobil bildirim kurulumu ve fiziksel uçtan uca mobil doğrulama.
- [ ] Kamera entegrasyonu ve olay bazında doğrulama.

**Hemen sıradaki kontrol:** Yeni EXE’de bir masayı başka garsona devret ve açık görevlerin fiziksel Android’de yeni garsona geçtiğini doğrula. Ardından silinebilir deneme garsonuyla otomatik dağıtım ve erişimin kapanması kontrol edilecek. Bunlar henüz kullanıcı tarafından doğrulanmadı.

**Sıradaki altyapı işi:** Firebase FCM v1 anahtarını Expo’ya bağlamak; Supabase push-dispatch, secret/Vault ve Cron kurulumunu tamamlamak. Sonrasında QR siparişi → mobil onay → mutfak → hazır bildirimi → servis ve arka plan/kapalı uygulamaya push akışı fiziksel telefonda doğrulanacak. Kamera bundan sonraki aşamadır.

**Git teslimi:** Kullanıcının 22 Kasım push talebi manuel atama/silme kaynaklarını, ileri migration’ı, testleri, yeni tasarım/uygulama planını ve güncel belgeleri `codex/qr-web-integration` dalında birlikte kapsar. Önceki Android commit’i `5aea8de`. Paketler ve yerel ayarlar Git dışında tutulur.

**Bu güncellemenin kapsamı:** Manuel atama/silme, uygulanmış `202611220001_waiter_management.sql`, yeni ayrı Windows paketi ve test sonuçlarının kaydı. [Garson yönetimi planı](docs/superpowers/plans/2026-11-22-waiter-management.md) son değişikliği, [entegrasyon planı](docs/superpowers/plans/2026-11-12-qr-integration.md) önceki geçmişi içerir.

## Önceki aşamaların doğrulama kaydı — 20–21 Kasım 2026

- `dekas-dev` Supabase test projesi kuruldu; migration ve seed SQL Editor üzerinden uygulandı. Örnek restoran, 12 masa, 8 ürün ve 4 garson doğrulandı. Migration SQL Editor ile uygulandığı için bulut migration geçmişinde CLI kaydı yoktur; başlangıç SQL dosyası yeniden uygulanmamalı.
- Test personeli oluşturulup restorana bağlandı. Yerel ortam dosyaları hazır ve Git dışında; parola veya gizli sunucu anahtarı depoya eklenmedi.
- Gerçek Supabase Auth/API ile personel girişi, iki masada doğrudan/onaylı sipariş, otomatik atama, mutfak–servis ve müşteri makbuz güncellemeleri denendi. Garson çağrısı görünüp kapatıldı. İlk iki akış Vite/React arayüzünde denendi; sonrasında aşağıda belirtilen yeni EXE’de giriş ve telefondan sipariş alımı ayrıca doğrulandı.
- Kullanıcı fiziksel telefonda menü, sipariş ve garson çağırmanın çalıştığını doğruladı. Ek telefon siparişi personel ekranında servis edildi durumunda görüldü.
- Telefonun ağ adresinde menünün yüklenmede kalması yeniden üretildi. Next.js geliştirme kaynakları için yalnız `DEKAS_DEV_HOST` adresine izin eklendi; aynı LAN adresinde menünün açıldığı doğrulandı. Kurulum rehberi ve ortam örneği güncellendi.
- 21 Kasım: kullanıcı fiziksel telefonda bağlantı kesilince işlem düğmelerinin pasifleşmesini, internet geri gelince yenilemeden etkinleşmesini ve ardından yeni siparişin ulaşmasını doğruladı. Personel ekranı bağlantı kesintisi/geri dönüş kontrolünün de çalıştığını bildirdi.
- Gerçek Supabase API üzerinde yanıt kaybı fetch sınırında enjekte edildi: kaydedilen siparişin tekrarı aynı kimlik/makbuzla sonuçlandı; farklı içerikle aynı kimlik reddedildi. Anonim personel işlemleri, doğrudan sipariş tablosu okuma ve başka masadan makbuz okuma reddedildi. Bu test işletim sistemi ağ kesintisinin yerine geçmez.
- Üyeliği olmayan gerçek test hesabında snapshot erişimi reddedildi. Yanıltıcı bağlantı uyarısı düzeltildi: artık “Restorana erişilemiyor” / “Bu restorana erişim yetkiniz yok.” gösteriliyor. Yetki reddinde eski snapshot ve QR temizlenir; ağ hatasında varsa eski snapshot salt okunur korunur.
- Personel erişim mesajı düzeltmesinde 26 test ve masaüstü ön yüz üretim derlemesi geçti; mevcut 500 kB parça boyutu uyarısı sürüyor.
- 21 Kasım Windows x64 paketi o gün `release/Dekas-win32-x64/Dekas.exe` yolunda oluşturuldu (Electron 39.8.10, kaynak 15b92c5). Gerçek Supabase girişi, 12 masa/mevcut sipariş ve LAN adresli masa QR penceresi EXE içinde gözlendi. Kullanıcı bu QR kodunu fiziksel telefonda okutup sipariş verdiğini ve siparişin EXE’de doğru masaya düştüğünü doğruladı.
- Paket klasörünün bütün dosyaları birlikte tutulmalı. Bu taşınabilir test paketi imzalı kurulum değildir; müşteri web sunucusunu içermez/başlatmaz. Bu eski paketin o tarihteki QR kökü `http://192.168.1.107:3000`; IP değişirse yeniden derleme/paketleme gerekir. Paket ve yerel ortam dosyaları Git dışında kalır.
- Kullanıcı yeni EXE’de hazırlanıyor → hazır → servis edildi akışını ve bilgisayarın interneti kesilip geri geldiğinde işlemlerin durup yeniden çalışmasını doğruladı (21 Kasım).
- Kullanıcı ikinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımını da yaptığını doğruladı (21 Kasım).
- Kullanıcı Android tasarımını onayladı ve garsonun bekleyen siparişleri telefondan onaylayabilmesini istedi. Expo 58 + React Native 0.88 kaynakları `mobile/` altında hazırlandı. Giriş/profil, atanmış görevler/masalar, onay, servis, çağrı kapatma, açık/koyu tema ve bağlantı yönetimi mevcut.
- `202611210001_mobile.sql` gerçek `dekas-dev` Supabase projesine SQL Editor üzerinden uygulandı. Garson rolleri, dar yetkili RPC'ler, çağrı ataması, cihaz kaydı ve transactional push kuyruğu eklendi. Anonim `waiter_profiles` ve `claim_push_jobs` çağrıları gerçek API'de 42501 ile reddedildi.
- Güncel Android paketi `release/Dekas-Garson-0.1.1.apk`, versionCode 2, 44.607.640 bayt. arm64-v8a ve x86_64 içerir. Test imzası doğrulandı. Yerel test derlemesinde R8 küçültme kapalı. SHA256 `1F4FCA7139A0B87B021C9F66C06E893F1281C09E06D91231D4A62EF8A6A3123E`.
- 63 test, mobil/worker tip kontrolü, Android JavaScript export ve APK derlemesi geçti. Masaüstü ve müşteri web üretim derlemeleri de geçti. Bağımsız incelemenin altı önemli bulgusu düzeltildi. Expo fingerprint/minimatch üzerinden üç orta düzey bağımlılık uyarısı sürüyor.
- Kullanıcıyla Firebase `dekas-dev` Spark projesi ve `com.dekas.waiter` Android uygulaması oluşturuldu. Expo proje kimliği `737eae3a-6750-4228-bf2e-168953643526`. Firebase Android istemci yapılandırması yerelde bağlandı ve Git dışında tutuldu.
- Mehmet denemesinde `invalid_credentials` sonucu görüldü. Kullanıcının isteğiyle ayrı Ahmet Auth hesabı oluşturulup yeni `ahmet` garson kaydına bağlandı. Gerçek SQL'de aktiflik ve e-posta doğrulaması görüldü. Kullanıcı 0.1.1 uygulamasında fiziksel telefondan Ahmet profiline başarıyla giriş yaptı.
- Sıradaki adım Firebase FCM v1 hizmet hesabı anahtarını Expo Android credentials bölümüne bağlamak. Ardından Supabase `push-dispatch` Edge Function, secret/Vault ve Cron kurulumu yapılacak. Sonrasında Ahmet hesabıyla QR siparişi → mobil onay → mutfak → hazır bildirimi → servis ve çağrı/bağlantı/kapalı uygulamaya push akışı fiziksel telefonda doğrulanacak.
- 21 Kasım’daki kayıt/push talebinden sonra çalışma durdurulmuştu. 22 Kasım’da kullanıcının manuel atama/silme talebiyle geliştirmeye devam edildi. Geçici APK indirme sunucusu kapatıldı. Kamera aşaması başlamadı. Müşteri web testi aynı Wi-Fi üzerindeki geliştirme sunucusuyla yapıldı.

## 1. Windows masaüstü uygulaması

**Durum: ilk yerel prototip tamamlandı ve Windows paketi test edildi.** Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar aynı uygulamada bulunuyor. 21 Kasım’da eski yerel demo paketi güncel Supabase bağlantılı paketle yenilendi; gerçek giriş ve telefon–EXE QR sipariş alımı doğrulandı.

Kullanıcı kararları: otomatik garson atama; restoranın seçtiği doğrudan mutfak veya personel onaylı sipariş akışı; dokunmatik kullanım; turuncu-beyaz açık ve turuncu-gri koyu tema.

Prototipte uygulanan geçici atama: aktif garsonlar arasında en az aktif masası olanı seçmek, eşitlikte liste sırasını kullanmak ve mevcut masa atamasını korumak. Uygun garson yoksa sipariş atama bekler; garson aktif olduğunda atanır. Masadaki bütün siparişler servis edilince masa boşalır. Bunlar nihai işletme politikası olarak ayrıca kesinleştirilmeli.

Prototipte varsayılan doğrudan mutfak akışı; ayar değişiklikleri yalnızca yeni siparişleri etkiliyor. Durumlar: isteğe bağlı personel onayı → sipariş alındı → hazırlanıyor → servise hazır → servis edildi. İlk yerel demoda hesap yoktu; bağlantı sürümünde Supabase personel girişi ve restoran üyeliği var. Ayrı onay/yönetici/mutfak rolleri henüz uygulanmadı.

Dokuz mantık testi, üretim derlemesi ve masaüstü/paket testleri geçti. Temalar görsel olarak incelendi, dokunmatik hedefler büyütüldü; 1024 pikselde yatay taşma kontrol edildi. Ayrıntılar uygulama planının doğrulama kaydında. Geliştirme modu için ek kontrol sonucu alınamadı; bu durum paket testlerinden ayrıdır.

## 2. QR müşteri web sitesi ve ortak sunucu

**Durum: Test Supabase projesi kuruldu ve temel gerçek akış doğrulandı.** Migration; restoran üyeliği, masa/QR, menü, sunucuda fiyat hesaplama, tekrar gönderim koruması, sipariş aşamaları ve garson çağrılarını kapsar. Sekiz SQL testi PGlite üzerinde geçti; bunlar Supabase Auth/PostgREST veya gerçek çoklu bağlantı testi değildir.

Next.js ile tek sitede masanın tokenine göre açılan `/t/[token]` menüsü uygulandı. Menü, kategori/sepet, sipariş, son sipariş durumu ve garson çağırma mevcut. `/preview` gerçek sipariş göndermeyen örnek menüdür. İlk denemelerde QR erişimi açık; kamera doğrulaması yok.

Uygulanan teknoloji **Next.js + TypeScript ve Supabase/PostgreSQL**. Test hesabı ve gerçek servis kuruldu; web dağıtımı henüz yapılmadı. Ortak veri yapısı, restoran üyeliği ve işletme ayrımı SQL'de tanımlandı; temel gerçek Auth/API doğrulandı; hesap/restoran ayrımı kullanıcı tarafından doğrulandı. Eşzamanlı yük testi bekliyor.

Bu aşamanın hedeflenen akışı:

1. QR kod ilgili restoran ve masanın menüsünü açar.
2. Müşteri ürünleri sepete ekleyip sipariş verir.
3. Sipariş ortak sunucu üzerinden doğru masa bilgisiyle Windows uygulamasına ulaşır.
4. Restoranın ayarına göre doğrudan mutfağa veya önce personel onayına gider.
5. Garson çağır isteği sisteme kaydedilir; telefona bildirim gönderilmesi Android aşamasında eklenir.

Ortak sunucu/veritabanı en geç bu aşamada bağlanır. Fiyat, masa, restoran ve sipariş kuralları sunucuda doğrulanmalıdır. Açık müşteri erişimi personel erişimini veya işletmelerin veri ayrımını kaldırmaz.

İnternet kesildiğinde yeni işlem yapılmayacak. Önerilen davranış: bağlantı uyarısı, işlem düğmelerini durdurma ve yeniden bağlanınca sunucudaki durumu okuma. Sonucu belirsiz bir isteğin başarılı veya başarısız olduğu varsayılmamalı; çift sipariş önlenmeli. Çevrimdışı işlem kuyruğu kapsamda değil.

## 3. Masaüstü ve web birlikte testi

**Durum: Yerel testin ardından gerçek Supabase ile temel akış ve fiziksel telefon denemesi yapıldı. Güncel EXE’de temel giriş/sipariş alımı doğrulandı; servis ve bağlantı kesintisi/geri dönüş kontrolleri kullanıcı doğrulamasıyla tamamlandı. İkinci restoran erişim ayrımı da kullanıcı tarafından doğrulandı.** Önceki yerel otomatik testin taşıma katmanı taklitti; 20 Kasım’daki manuel arayüz kontrolleri gerçek Auth/API kullandı.

Mobil uygulamaya geçmeden QR → sipariş → restoran ayarı → mutfak akışı denenir. İki farklı masadan sipariş, doğrudan/onaylı mutfak akışı, otomatik atama, çift gönderim, bağlantı kaybı ve yeniden bağlanma kontrol edilir. Mobil teslim henüz uygulanmadıysa garson çağrıları bu aşamada yalnızca kaydedilmiş olarak gösterilir.

**Önerilen tamamlanma ölçütü:** Gerçek telefondan QR ile verilen sipariş doğru restoran ve masaya düşer; hem doğrudan hem personel onaylı yönlendirme denenir ve sipariş masaüstü–mutfak akışında servis edildi durumuna kadar tamamlanır. Bu akış doğrulandıktan sonra Android garson uygulamasına geçilir.

## 4. Android garson uygulaması

**Durum: Mobil kaynaklar ve 0.1.1 APK hazır. Canlı migration ve fiziksel Ahmet girişi doğrulandı. Bildirim kurulumu ve mobil uçtan uca testler sırada. Kullanıcı talebiyle çalışma bu noktada durduruldu.**

Atanmış masalar ve sipariş/çağrı bildirimleri gösterilir. Önerilen teknoloji React Native + Expo. Görüldü ve tamamlandı gibi görev durumları ayrıca seçilmeli.

Kullanıcı garsonun telefondan bekleyen siparişleri de onaylayabilmesini istedi. [Onaylanan Android tasarımı](docs/superpowers/specs/2026-11-21-android-waiter-design.md) hesap eşleştirmesi, sunucu yetkileri, mobil akış ve bildirim teslimini tarif eder. [Uygulama planı](docs/superpowers/plans/2026-11-21-android-waiter.md) ilerlemeyi, [mobil kurulum rehberi](mobile/README.md) çalıştırma ve canlı kurulum adımlarını içerir.

- [x] Garson rolleri, atanmış görev API'si, onay/servis/çağrı yetkileri ve eski çağrıların ataması.
- [x] Expo giriş/profil, görevler, masalar, hesap/tema ve bağlantı geri dönüşü.
- [x] Cihaz sahipliği, kalıcı push kuyruğu, Expo göndericisi ve receipt takibi.
- [x] Bağımsız inceleme bulguları ve 63 yerel test, mobil tip kontrolü, Android JavaScript export.
- [x] Firebase projesi/Android kaydı, Expo projesi ve yerel Android istemci yapılandırması.
- [x] Firebase yapılandırmalı Android APK derlemesi, paket kimliği ve test imzası kontrolü.
- [x] Fiziksel telefonda APK kurulumu ve Ahmet hesabıyla giriş (kullanıcı doğrulaması).
- [x] Canlı mobil migration, Mehmet test üyeliği ve ardından Ahmet Auth hesabının yeni ahmet profiline bağlanması.
- [ ] Edge Function/Cron ve Expo FCM v1 sunucu anahtarı.
- [ ] Fiziksel Android'de sipariş onayı, servis, çağrı, kapalı uygulamaya bildirim ve bağlantı geri dönüşü.

Kontroller: doğru garsona teslim, garson değişimi, bildirim izni reddi, uygulama kapalıyken bildirim, bağlantı sonrası güncelleme. Bildirimin gönderilmesi görüldüğü anlamına gelmez.

## 5. Kamera entegrasyonu

**Durum: ertelendi; henüz uygulama veya model doğrulaması yok.**

Masa bölgeleri kamerayla eşleştirilir; müşteri sayısı/doluluk, temizlik ihtiyacı ve tanımlı yardım hareketleri ayrı değerlendirilir. Kullanıcının müşteri erişimini kamera bilgisiyle düzenleme hedefi var; kabul/ret kuralları seçilmedi. Doluluk, sipariş veren kişinin fiziksel konumunu tek başına doğrulamaz.

Model, kamera kaynağı, veri toplama/saklama, işleme donanımı ve kabul eşikleri sonra seçilir. Önce personelin doğruladığı denemelerde yanlış uyarı ve kaçırılan olayların ölçülmesi önerilir.

## Teknoloji yaklaşımı — ilk prototipte kabul edildi

| Alan | Öneri | Gerekçe ve karşılık |
| --- | --- | --- |
| Windows masaüstü | Electron + React + TypeScript + Vite | Web teknolojileriyle masaüstü; Chromium ve Node paketlediği için boyut ve kaynak tüketimi dikkate alınmalı |
| Masaüstü alternatifi | Tauri + React + TypeScript | Sistem web görünümü; Rust araç zinciri ve platform kurulumu da yönetilir |
| Müşteri web | Next.js + TypeScript | Kullanıcının eğilimiyle uyumlu; React bilgisi ve ortak veri tipleri paylaşılabilir |
| Ortak veri ve canlı güncellemeler | Supabase / PostgreSQL | Yönetilen veri, personel oturumu ve canlı olaylar; erişim politikaları ve sunucu işlemleri ayrıca tasarlanır |
| Android | React Native + Expo | React/TypeScript ile mobil geliştirme ve push entegrasyonu |
| Tema | Ortak tasarım değişkenleri, masaüstü/web için CSS | Renk ve ölçüler paylaşılır; mobil ekranlar ayrıca uygulanır |
| Kamera | Ayrı işleme bileşeni, teknoloji sonra | Model ve donanım seçilmeden kesinleştirilmez |

Kullanıcı Electron yaklaşımını denemeyi kabul etti; ilk prototip Electron + React + TypeScript + Vite kullanıyor. Tauri gerçek bir alternatiftir; paket boyutu ve cihaz kısıtları öncelikliyse ayrıca karşılaştırılmalı. Next.js müşteri web sitesinde kullanılır; masaüstüne zorunlu olarak gömülmez. Tauri gömülü ön yüzde sunucu tarafı render yaklaşımını desteklemez; sunucu işlevleri ayrı serviste tutulur.

React kullanmak, web ekranlarının Android üzerinde aynen çalışması demek değildir. Veri tipleri, uygun doğrulama mantığı ve tasarım değerleri paylaşılabilir. Supabase Realtime canlı ekran güncellemesidir; Android push bildiriminin yerine geçmez. Sipariş ve atama kuralları sunucuda tutarlı uygulanmalı.

İnternet zorunluluğu merkezi sunucu yaklaşımını uygun kılıyor. Supabase alternatifi ayrı Node.js API ve PostgreSQL sunucusudur; daha fazla kontrol karşılığında kurulum/bakım sorumluluğu getirir. Sağlayıcı, hesap, ücretli plan veya dağıtım seçilmedi.

## Tasarım yönü

Kullanıcı kararı: turuncu-beyaz açık tema, turuncu-gri koyu tema, dokunmatik kullanım.

Kullanıcı açık/koyu arayüz konseptini beğendi. İlk uygulamada antrasit koyu yüzeyler, büyük masa kartları, durum metinleri ve ayrı mutfak görünümü hazır. İlk açılış açık tema; seçim yerelde saklanır. Uygulanan renkler ve ölçüler `src/styles.css` içindedir; nihai marka tasarımı sayılmaz.

QR menüsünde de iki tema var (`web/app/style.css`). Kullanıcı isteğiyle logo, karşılama başlıkları ve alt slogandaki dekoratif noktalar kaldırıldı. Son metin değişiklikleri mevcut kaynakta; eski EXE ve önceki ekran görüntüleri bu değişikliği içermeyebilir.

## Sıradaki kararlar

1. Android garson uygulamasının işlem yetkileri, hesap–garson bağlantısı ve bildirim altyapısı.
2. Otomatik atama algoritması ve masa sorumluluğunun süresi.
3. Varsayılan sipariş yönlendirme modu, onay rolü ve sipariş durumları.
4. Çalışan ekranlar üzerinde kullanım ve görsel geri bildirim.
5. Web yayın ortamı; mevcut telefon testi aynı Wi-Fi üzerindeki geliştirme sunucusuyla sınırlı.

Ödeme/kasa kapsamı açık; bileklik gelecekteki seçenek; müşteri var ama sipariş yok uyarısı kapsam dışı.

## İncelenen resmî kaynaklar

- [Electron](https://www.electronjs.org/docs/latest)
- [Tauri ön yüz yaklaşımı](https://v2.tauri.app/start/frontend/)
- [Next.js](https://nextjs.org/docs)
- [Supabase canlı veritabanı olayları](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
- [Expo push bildirimleri](https://docs.expo.dev/push-notifications/overview/)

Kaynaklar ilk kez 11 Kasım 2026 tarihinde incelendi; kurulum rehberindeki Supabase kaynakları 12 Kasım'da tekrar kontrol edildi. Electron, Next.js ve SQL bağlantı kodu mevcut; gerçek Supabase üzerinde temel web–sunucu–personel akışı doğrulandı; kalan hata/erişim ve paket testleri, mobil ve kamera henüz tamamlanmadı.

## Kaynak kodunun teslimi

[ArminSalman/dekas](https://github.com/ArminSalman/dekas) private deposu oluşturuldu. İlk prototip `master` dalına `807cafd` commit'iyle Git üzerinden gönderildi. Windows paketi yerelde bulunur; derleme çıktıları ve bağımlılıklar kaynak deposuna dahil edilmedi.
