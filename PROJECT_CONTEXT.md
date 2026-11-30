# Restoran ve kafe sistemi — proje bağlamı

## Güncel özet ve devam noktası

**Duraklama noktası — 1 Aralık 2026:** Garson yönetiminin üç temel testi ve 0.1.1 ile dört gerçek push senaryosu kullanıcı tarafından başarıyla doğrulandı. FCM v1/Expo, Supabase Edge Function, secret/Vault ve Cron kurulu. Güncel Windows test paketi `release/brand-20261201/Dekas-win32-x64/Dekas.exe`; güncel Android test paketi `release/Dekas-Garson-0.1.3.apk`. Yeni paketlerde logo, otomatik LAN adresi ve bildirim durum göstergesi mevcut; fiziksel doğrulama henüz yapılmadı. 81 otomatik test, masaüstü/web üretim derlemeleri ve mobil tip kontrolü geçti. Paketler ve yerel gizli ayarlar Git dışında tutulur.

**Sonraki oturumda:**

- [ ] Yeni Windows paketini açıp giriş, logo ve otomatik QR adresini kontrol et; web sunucusunu yeniden başlatıp telefonda menüyü aç.
- [ ] Android 0.1.3’ü eski sürümün üzerine kur; logo, açılış ekranı ve yeşil bildirim durumunu kontrol et. Yeni sipariş, hazır sipariş, çağrı ve kapalı uygulama push testlerini tekrar et.
- [ ] QR → mobil onay → mutfak → hazır → mobil servis akışını, çağrı kapatmayı, bağlantı geri dönüşünü, izin değişimini ve profil/oturum değişimini doğrula. Garson devri/silme ayrıntılarını kontrol et.
- [ ] Kalıcı HTTPS müşteri sitesi yayın ortamını seç; basılı QR kodlarının yerel IP’ye bağımlılığını kaldır. Sonrasında kamera aşamasına geç; saha/pilot test daha sonra.

Aşağıdaki önceki tarihli kayıtlar tarihsel bağlamdır; güncel durum için bu özeti esas alın.

Son güncelleme: 1 Aralık 2026.

Bu belge kullanıcı kararlarını kaydeder; tamamlanmış uygulamanın kanıtı değildir. Öneriler ile açık kararlar ayrı tutulmalıdır.

## Güncel durum — 1 Aralık 2026

- 22 Kasım: kullanıcı manuel garson atama ve garson silme istedi; silmede masaların kalan aktif garsonlara otomatik dağıtılmasını seçti. Masa detayında boş/aktif masa ataması ve devir, Garsonlar ekranında silme onayı eklendi. Açık siparişler/çağrılar devredilir, tamamlanmış siparişlerin garsonu korunur. Masası varken başka aktif garson yoksa silme reddedilir. Son kural uygulayıcı güvenlik kararıdır.
- Yeni `202611220001_waiter_management.sql`, gerçek `dekas-dev` projesine SQL Editor üzerinden uygulandı. Önceki migration’lar yeniden çalıştırılmadı. Silme geçmişi koruyan kaldırmadır; garson ekipten gizlenir, bu restoranın garson üyeliği kaldırılır ve cihazları devre dışı bırakılır. Auth hesabı/diğer restoran üyelikleri korunur. Demo eski yerel kayıtları okuyabilir. Canlı personel sorgusunda 12 masa, yeni alanlar ve anonim komut erişiminin kapalı olduğu doğrulandı; gerçek kullanıcı silinmedi.
- Manuel atama hem önceki garsonu hem atama sürümünü doğrular. A → B → A devrinde eski ekran komutu reddedilir; push olayları da atama sürümüne bağlıdır. Bağımsız incelemede bulunan kilit sırası, eski atama, snapshot tutarlılığı ve iptal odağı sorunları giderildi. 75 test, masaüstü üretim derlemesi ve mobil tip kontrolü geçti; gerçek Chrome/PGlite arayüz testi de geçti. Barındırılan Auth/HTTP arayüz testinde taklit edildi; o tarihte yeni işlemler fiziksel telefonda henüz denenmemişti.
- Yeni Windows paketi ayrı `release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe` yolunda oluşturuldu ve ayrı profille giriş ekranına açılması doğrulandı. Paket arşivinde yeni kontroller/atama sürümü/güncel QR kökü bulundu, mobil dosyaların eklenmediği kontrol edildi. Önceki açık EXE korunur. Yeni QR kökü güncel Wi-Fi adresi `http://192.168.1.169:3000`; web sunucusu ayrıca çalışmalıdır. Android 0.1.1 ve FCM kurulumunun önceki durumu değişmedi.

- 22 Kasım Git teslimi `codex/qr-web-integration` dalında manuel atama/silme kaynaklarını, ileri migration’ı, testleri ve güncel belgeleri birlikte kapsar. Önceki Android commit’i `5aea8de`; güncel commit Git geçmişinden izlenir. Paketler ve yerel ayarlar Git dışında.
- 1 Aralık 2026: kullanıcı üç temel testin başarılı olduğunu bildirdi: Ahmet’e manuel masa atama ve Android’de görüntüleme, başka garsona devir ve geri atama, deneme garsonunu silerek otomatik masa dağıtımı. Açık sipariş/çağrı devri, geçmiş kayıtlar, silinen profilin erişimi ve son aktif garson koruması ayrı ayrı fiziksel olarak doğrulanmadı. Sonraki altyapı işi FCM v1/Expo ile Supabase gönderici/secret/Vault/Cron kurulumu ve tam mobil uçtan uca testtir. Bu kayıt güncellemesi yeni geliştirme veya yayın başlatmaz.

## 1 Aralık — canlı push ve yerel QR güncellemesi

1 Aralık 2026: Firebase FCM v1 anahtarı Expo’da `com.dekas.waiter` uygulamasına atandı; `push-dispatch` canlı `dekas-dev` projesine dağıtıldı, secret ve Vault kayıtları oluşturuldu, 10 saniyelik Cron (jobid 1) çalıştı ve HTTP 200 kullanıcı tarafından doğrulandı. Android bildirim cihazı etkin kaydedildi. Kullanıcı yeni sipariş, servise hazır, garson çağrısı ve uygulama kapalıyken push testlerinin tamamının çalıştığını bildirdi. Mobil onay/servis ve diğer ayrıntılı kontroller ayrıca doğrulanmayı bekler.

Yerel QR testi sırasında Wi-Fi adresi 192.168.1.169’dan 192.168.1.107’ye değişmişti. Yeni kaynakta masaüstü QR açarken güncel özel IPv4 adresini seçer (Wi-Fi öncelikli), Next.js başlatılırken yerel özel IPv4 adreslerini izin listesine alır. Adres değişince web geliştirme sunucusunu yeniden başlatıp QR’ı tekrar açmak gerekir; eski basılı QR ve kalıcı HTTPS yayın bu çözümün kapsamı dışındadır. Fiziksel yeni paket testi bekler. Yeni Windows paketi: `release/lan-auto-20261201/Dekas-win32-x64/Dekas.exe`. 79 test ve masaüstü üretim derlemesi geçti. Standart paketleme indirme sertifika hatası nedeniyle tamamlanmadı; önceki Electron 39.8.10 paketinin ikilileri ile yeni uygulama arşivi kullanıldı. Arşiv kontrolü geçti; otomatik EXE başlatma hem eski hem yeni pakette başarısız olduğundan fiziksel açılış henüz doğrulanmadı.

1 Aralık 2026: Android Hesap ekranı bildirim durumu için `enabled`, `disabled`, `checking`, `error` ayrımı kaynakta eklendi. Android izni ve etkin cihaz kaydı doğrulanınca yeşil “✓ Bildirimler etkin” gösterilir; izin yoksa etkinleştirme, hata varsa tekrar deneme görünür. Profil/oturum değişimlerinde durum sıfırlanır ve eski kayıt yanıtı etkisiz kalır. 0.1.2 (versionCode 3) kaynak sürümü hazır, 81 test ve mobil tip kontrolü geçti. Asistan ortamında Gradle önbelleği erişimi engellendi; kullanıcı kendi PowerShell oturumunda derlemeyi başarıyla tamamladı. APK `release/Dekas-Garson-0.1.2.apk` (44.608.976 bayt), versionCode 3, paket adı `com.dekas.waiter`, önceki sürümle aynı test imzası doğrulandı. SHA256 `0CBD88CAAB12032E73FD006F1A68D8A63CE68B0DB3C68805D7271138DD5B3C9E`. 0.1.1 korunuyor; fiziksel ekran ve push regresyon testi bekliyor.

## 1 Aralık — onaylanan marka kimliği

1 Aralık 2026: Kullanıcı turuncu d monogramı, servis kapağı ve onay işaretinden oluşan Dekas logosunu onayladı. Vektör ana simge `assets/brand/mark.svg`, Windows ICO ve web/Android türevleri eklendi; masaüstü giriş/kenar menüsü, QR müşteri ana sayfası/menü başlığı, favicon, Android giriş/profil/başlık ve launcher/adaptive/splash/bildirim simgeleri güncellendi. Android kaynak sürümü 0.1.3 (versionCode 4); native prebuild tamamlandı. Kullanıcı kendi PowerShell oturumunda derlemeyi başarıyla tamamladı; `release/Dekas-Garson-0.1.3.apk` (44.628.898 bayt), versionCode 4, `com.dekas.waiter` ve 0.1.2 ile aynı test imzası doğrulandı. SHA256 `E938EA24722F7A0B7B90A03D26D0EFFFA86B6B6207597AEAF2D77E338FB30CBA`. Fiziksel logo/bildirim durum ekranı ve push regresyon testi bekler. Windows logo test paketi `release/brand-20261201/Dekas-win32-x64/Dekas.exe` önceki Electron ikilileri ve yeni arşivle oluşturuldu; EXE içindeki ikon kaynakları doğrulandı, fiziksel açılış bekliyor. 81 test, masaüstü/web üretim derlemeleri ve mobil tip kontrolü geçti. Önceki EXE/APK korundu.

## Önceki aşamaların doğrulama kaydı — 20–21 Kasım 2026

Aşağıdaki paket yolları, IP adresi ve test sayıları o tarihlerdeki sonuçlardır. Güncel paket ve doğrulama durumu üstteki 22 Kasım bölümündedir.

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
- 21 Kasım’da kullanıcının talebiyle kayıt/push tamamlanıp çalışma durdurulmuştu; 22 Kasım’da manuel atama/silme talebiyle geliştirmeye devam edildi. Geçici APK indirme sunucusu kapatıldı. Kamera aşaması başlamadı. Müşteri web testi aynı Wi-Fi üzerindeki geliştirme sunucusuyla yapıldı.

## Amaç

Masa servisi yapılan restoran ve kafelere satılabilecek, farklı işletmelerde kullanılacak bir sistem. Önce sistem geliştirilecek, ardından gerçek işletmede test için görüşülecek.

## Kullanıcının netleştirdiği kapsam

- Önce Windows masaüstü uygulaması hazırlanacak. Aynı uygulama mutfakta da çalışacak.
- Ardından masaların QR kodlarıyla ulaşılan müşteri web sitesi hazırlanacak ve masaüstüyle birlikte test edilecek. Next.js kullanıcının muhtemel tercihi; kesin teknoloji seçimi değil.
- Bu testlerden sonra Android garson mobil uygulamasına geçilecek. Garsonların telefonda web sayfasını açık tutması yerine mobil uygulama tercih edildi.
- Kamera entegrasyonu ikinci aşamada, temel uygulamalardan sonra ele alınacak.
- QR ile menüye ulaşılıp sipariş verilecek. Sipariş ilgili masaya bağlanarak restoran ekranına ve mutfağa iletilecek.
- Masaya garson otomatik atanacak. Dağıtım algoritması ve devir kuralları henüz seçilmedi.
- Masaüstünden masaya elle garson atanabilecek/değiştirilebilecek. Garson silinince masaları kalan aktif garsonlara otomatik dağıtılacak (22 Kasım kullanıcı kararı).
- Restoran, siparişin doğrudan mutfağa veya önce personel onayına gitmesini uygulamadaki bir ayardan seçecek. Varsayılan mod ve onaylayan rol açık.
- Müşteri sayfasında Garson çağır düğmesi olacak. Sipariş ve çağrılar ilgili garsona mobil bildirim olarak ulaşacak.
- Android garson uygulamasında garson bekleyen siparişleri onaylayabilecek.
- İnternet kesildiğinde işlemler devam etmeyecek; çevrimdışı işlem desteği istenmiyor. Yeniden bağlanma ve yarım kalmış isteklerin davranışı tasarlanmalı.
- İlk denemelerde QR sayfasına erişen herkes sipariş verebilecek. Bu karar personel ekranlarının herkese açılması anlamına gelmez.
- Açık ve koyu tema ile dokunmatik kullanım olacak. Açık tema turuncu-beyaz; koyu tema son renk düzeltmesine göre turuncu-gri. Kesin tonlar seçilmedi.
- Kullanıcı QR arayüzünü beğendi; logo ve karşılama başlıklarındaki dekoratif noktaların kaldırılmasını istedi. `dekas`, `İyi ki geldiniz`, ana sayfa başlığı ve alt slogan noktasız güncellendi; masaüstü/giriş logosu da düzenlendi.

## Kamera aşaması

Kullanıcı restoran kameralarından görüntü alıp eğitmeyi düşündüğü modelle boş masa, müşteri ayrıldıktan sonra temizlik ihtiyacı ve el kaldırma gibi yardım çağrısı hareketlerini tespit etmek istiyor. Tespitler ilgili masa/garsonla eşleştirilerek mobil bildirim oluşturacak. Boş masanın tek başına bildirim üretmesi ve yardım hareketlerinin tam listesi henüz belirlenmedi.

Kullanıcı son tarifinde masadaki müşteri sayısını/doluluğunu kamerayla kontrol ederek müşteri erişimini ileride düzenlemek istedi. Sipariş kabul/ret kuralları ve doğrulama yöntemi açık. Masa doluluğu, QR üzerinden sipariş veren kişinin fiziksel olarak masada bulunduğunu tek başına kanıtlamaz; kamera tüm yardım ihtiyaçlarını anlayabiliyormuş gibi varsayılmamalı.

İlk fikirlerde boş masadan gelen siparişi otomatik reddetme düşüncesi vardı; kesin kural olarak kabul edilmedi. Kamera ilk prototipte siparişin ön koşulu değildir.

## Ertelenen ve çıkarılan konular

- Ekranlı bileklik yalnızca gelecekte değerlendirilecek seçenek; cihaz seçilmedi.
- Müşteri var ama sipariş gelmedi uyarısı kullanıcı tarafından şimdilik kapsamdan çıkarıldı.
- Ödeme/kasa entegrasyonu henüz kararlaştırılmadı.

## Asistan önerileri — onaylanmış gereksinim değil

- Her masaya ayrı site yerine aynı web sitesinde işletme ve masa bilgisine göre açılan ortak sayfa.
- Arayüzleri ortak sunucuya bağlamak; masaüstünün ana ekran olması bütün işlemlerin o bilgisayarda çalışmasını zorunlu kılmaz.
- Garson atamasında vardiya, bölge veya iş yükü kullanmak. Elle devir 22 Kasım’da kullanıcı kapsamına alındı.
- Görüldü, üstlenildi, tamamlandı durumları ve yanıtsız görevlerin başka sorumluya aktarılması.
- Uygulama kapalıyken bildirim davranışını tasarlamak ve test etmek.
- Kamera tespitlerini önce personelin doğruladığı denemelerde değerlendirmek.
- QR erişimi için gelecekte masaya özel süreli oturum değerlendirmek.

## Açık kararlar

Üretim sunucusu/yayın ortamı (Supabase test projesi kuruldu); kalıcı otomatik atama kuralları; onay rolü; kullanıcı hesapları ve işletme ayrımı; bildirim altyapısı; gerçek sunucuda yeniden bağlanma davranışı; kamera, model, veri ve donanım ayrıntıları.

## Plan ve çalışma durumu

[PROJECT_PLAN.md](PROJECT_PLAN.md) tamamlanan aşamayı ve sonraki işleri içerir. Kullanıcı önerilen teknoloji setini prototip için denemeyi kabul etti; alternatifler ve henüz uygulanmamış entegrasyonlar tamamlanmış iş sayılmaz.

İlk görüşmeler yalnızca fikir ve not kapsamındaydı. Kullanıcı daha sonra önerilen teknoloji setini denemeyi kabul etti, oluşturulan açık/koyu arayüz görselini beğendi ve ilk prototipin geliştirilmesini açıkça istedi. Sonrasında yapılanları beğendiğini belirterek sonraki QR/ortak veri aşamasına başlamayı istedi. Bu yetki mobil ve kamera aşamalarının tamamlandığı anlamına gelmez.

## Sonraki çalışma için bağlam

Aşağıdaki 11–12 Kasım kayıtları tarihsel durumu anlatır; tamamlanma durumu için üstteki güncel durum bölümünü esas al.

Ana ilerleme kaydı `PROJECT_PLAN.md` dosyasıdır. Kullanıcı yapılanları beğendiğini söyledi ve geliştirmeye devam edilmesini istedi; bütün masaüstü senaryolarını tek tek denediği varsayılmamalı. Android geliştirmesi ve fiziksel girişten sonra 22 Kasım’da manuel atama/silme eklendi. 1 Aralık’ta yeni EXE ile üç temel kullanıcı testi başarılı bildirildi; kalan mobil/bildirim işleri güncel durum bölümündedir.

QR müşteri web sitesi Next.js + TypeScript, ortak veri katmanı Supabase/PostgreSQL olarak uygulandı. Restoran üyeliği ve veri ayrımı SQL'de tanımlandı; gerçek servis üzerinde doğrulama bekliyor. Bu temel akış 20 Kasım’da gerçek Supabase ve telefonla doğrulandı; kalan kontroller yukarıdaki güncel durum bölümündedir. Garson çağrısı bu aşamada kaydedilir; mobil bildirim Android aşamasında eklenir. Web–masaüstü testi sonrasında Android, daha sonra kamera gelir.

Önceki yalnızca planlama talimatı daha sonraki “başlayalım” talimatıyla ilerletildi. Kullanıcı Supabase projesinin henüz olmadığını belirtti ve kurulum adımlarının hazırlanmasını istedi. [SUPABASE_SETUP.md](SUPABASE_SETUP.md) bu hazırlığı içerir. Bu hazırlığın ardından 20 Kasım’da test projesi kuruldu ve temel gerçek bağlantı doğrulandı.

12 Kasım geliştirmesi: SQL migration ve örnek restoran verileri, Next.js QR menüsü, sepet, sipariş makbuzu/durum takibi ve garson çağırma eklendi. Masaüstüne Supabase personel girişi, ortak sipariş/çağrı görünümü, durum komutları ve masa QR kodu eklendi. Ayarlar yoksa mevcut demo çalışır; eksik ayar veya sunucu hatasında demoya geçilmez. Siparişler üç saniyede bir sorgulanır. Yanıtı belirsiz müşteri gönderimi aynı kimlikle tekrar edilir; sunucu çift kaydı engeller. Gerçek Supabase kurulum ve doğrulaması henüz yapılmadı. SQL şemasında tüm restoran üyeleri aynı personel yetkisine sahip; ayrıntılı rol ayrımı açık karar olarak kalır. Sunucu ataması geçici olarak en az aktif masalı garsonu, eşitlikte garson kimliğini kullanır; demo uygulamasının liste sırası kuralından farklıdır ve nihai işletme politikası değildir.

## İlk masaüstü prototipi — 11 Kasım 2026

Electron + React + TypeScript + Vite ile yerel demo geliştirildi. Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar ekranları; örnek sipariş ekleme; açık/koyu tema; sipariş yönlendirme ayarı; yerel veri saklama bulunuyor. İlk teslimde gerçek sunucu, QR web sitesi, mobil uygulama, push bildirim ve kamera yoktu. QR ve sunucu bağlantı kodunun 12 Kasım durumu yukarıda ayrıca kayıtlıdır; mobil, push ve kamera hâlâ uygulanmadı.

Prototip için asistanın geçici uygulama kararları: en az aktif masası olan garsona atama, eşitlikte liste sırası; aktif masa atamasını koruma; bütün siparişleri servis edilince masayı boşaltma; varsayılan doğrudan mutfak akışı; ayar değişikliğini yalnızca yeni siparişlere uygulama. Bu kurallar nihai işletme politikası sayılmaz.

Deneme bağlantısı ve işletim sisteminin çevrimdışı sinyali işlem yapmayı engeller; gerçek sunucu sağlığı ölçülmez. Yerel veriyi korumak için uygulama tek örnek çalışır. Çalıştırma ve test bilgileri README.md içindedir. Mevcut durum sonraki çalışmalarda dosyalardan doğrulanmalı.

## Doğrulama ve teslim

- Dokuz mantık testi ve üretim derlemesi başarılı. GitHub'a ilk gönderimden önce mantık testleri ve derleme yeniden çalıştırıldı.
- Kaynaktan Electron ve paketlenmiş Windows uygulaması üzerinde sipariş oluşturma, personel onayı, mutfak aşamaları, servis, tema kalıcılığı, bağlantı kesintisi, garson ekranı ve 1024 piksel genişlik testleri geçti.
- Bağımsız kod incelemesinde bulunan eşzamanlı uygulama örneklerinin yerel veriyi ezme riski, tek örnek kilidiyle giderildi ve test edildi.
- Yerel Windows paketi: `release/Dekas-win32-x64/Dekas.exe`. Yanındaki dosyalarla birlikte çalışır; imzalı kurulum paketi değildir.
- Ek geliştirme modu kontrolünün sonucu oturum kesintisi nedeniyle alınamadı. Paketlenmiş uygulamanın başarılı testleri bundan ayrıdır.
- Kullanıcı arayüz konseptini ve sonrasında yapılanları beğendiğini belirtti; ayrıntılı saha değerlendirmesi henüz kaydedilmedi.

## GitHub ve Git

Kullanıcının talebiyle [ArminSalman/dekas](https://github.com/ArminSalman/dekas) deposu 11 Kasım 2026 tarihinde **private** olarak oluşturuldu. Yerel `origin` bu depoya bağlı; `master` dalı `origin/master` dalını izliyor.

İlk kaynak kod commit'i: `807cafd` — `feat: add Dekas Windows desktop prototype`. Git ile push edildi ve yerel/uzak commit eşleşmesi doğrulandı. Kaynak kodu, testler, kilit dosyası ve proje belgeleri depoda; `node_modules`, `dist`, `release`, `artifacts` ve ortam dosyaları `.gitignore` ile dışarıda. Windows paketi GitHub Release olarak yayımlanmadı.

## QR/ortak veri doğrulaması — 12 Kasım 2026

21 birim/SQL testi ve yerel Electron demo regresyonu geçti. Yerel tarayıcı testinde Next.js müşteri ekranı ile masaüstü React ekranı aynı PGlite SQL fonksiyonlarına bağlandı; sipariş, yanıt kaybı/tekrar, çağrı, QR, doğrudan/onaylı akış, mutfak/servis, yeniden bağlantı ve oturumdan çıkma denendi. Barındırılan Auth/PostgREST testte taklit edildi; gerçek Supabase, fiziksel telefon ve paketlenmiş EXE üzerinden bulut bağlantısı henüz doğrulanmadı. İlk EXE yeniden paketlenmedi; güncel geliştirme kaynak komutlarıyla çalıştırılır.

Son dekoratif nokta değişikliği kaynak metinlerinden kontrol edildi; bu metin düzenlemesinden sonra tam test paketi yeniden çalıştırılmadı. Kullanıcının kontrol edeceği ekranlar ve beklenen davranışlar [USER_CHECKLIST.md](USER_CHECKLIST.md) içinde. QR/bağlantı değişiklikleri mevcut özellik dalında; bu belge güncellemesinde commit/push yapılmadı.

## Android giriş incelemesi — 21 Kasım 2026

Kullanıcı 0.1.0 APK’sini fiziksel telefona kurdu, girişte genel hata mesajı aldı. Supabase SQL sonucunda yeni hesabın email_confirmed=true, role=waiter, waiter_id=mehmet, active=true olduğu görüldü. İlk APK’nin doğru Supabase adresini ve publishable anahtarını içerdiği ikili dosyadan doğrulandı.

0.1.1 (versionCode 2) kimlik bilgisi, doğrulama, ağ ve oran sınırı hatalarını ayıran mesajlarla derlendi. 63 test ve mobil tip kontrolü geçti. Güncellemenin test imzası önceki paketle aynı; dosya release/Dekas-Garson-0.1.1.apk (44.607.640 bayt), SHA256 1F4FCA7139A0B87B021C9F66C06E893F1281C09E06D91231D4A62EF8A6A3123E. 0.1.1 Mehmet hesabında invalid_credentials mesajını gösterdi. Ahmet hesabıyla girişin doğrulaması aşağıdadır. Geçici APK indirme sunucusu çalışma sonunda kapatıldı.

## Ahmet hesabıyla fiziksel giriş — 21 Kasım 2026

0.1.1 uygulaması Mehmet hesabında Supabase invalid_credentials hatasını gösterdi. Kullanıcının isteğiyle ayrı Ahmet hesabı oluşturuldu. Auth UID fd806b50-ffc1-41ec-a287-4144de4533f0, örnek restorandaki yeni ahmet garson kaydına bağlandı. Gerçek SQL sonucunda Ahmet / waiter / ahmet / active=true / email_confirmed=true görüldü. Kullanıcı fiziksel telefonda Ahmet profiliyle girişin başarılı olduğunu doğruladı. Kanıt artifacts/ahmet-account-linked.png. Sıradaki işler fiziksel sipariş/onay/servis kontrolü ve FCM v1/Expo anahtarı ile Edge Function/Cron kurulumudur.
