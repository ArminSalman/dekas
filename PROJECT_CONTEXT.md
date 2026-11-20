# Restoran ve kafe sistemi — proje bağlamı

Son güncelleme: 21 Kasım 2026.

Bu belge kullanıcı kararlarını kaydeder; tamamlanmış uygulamanın kanıtı değildir. Öneriler ile açık kararlar ayrı tutulmalıdır.

## Güncel durum — 21 Kasım 2026

- `dekas-dev` Supabase test projesi kuruldu; migration ve seed SQL Editor üzerinden uygulandı. Örnek restoran, 12 masa, 8 ürün ve 4 garson doğrulandı. Migration SQL Editor ile uygulandığı için bulut migration geçmişinde CLI kaydı yoktur; başlangıç SQL dosyası yeniden uygulanmamalı.
- Test personeli oluşturulup restorana bağlandı. Yerel ortam dosyaları hazır ve Git dışında; parola veya gizli sunucu anahtarı depoya eklenmedi.
- Gerçek Supabase Auth/API ile personel girişi, iki masada doğrudan/onaylı sipariş, otomatik atama, mutfak–servis ve müşteri makbuz güncellemeleri denendi. Garson çağrısı görünüp kapatıldı. İlk iki akış Vite/React arayüzünde denendi; sonrasında aşağıda belirtilen yeni EXE’de giriş ve telefondan sipariş alımı ayrıca doğrulandı.
- Kullanıcı fiziksel telefonda menü, sipariş ve garson çağırmanın çalıştığını doğruladı. Ek telefon siparişi personel ekranında servis edildi durumunda görüldü.
- Telefonun ağ adresinde menünün yüklenmede kalması yeniden üretildi. Next.js geliştirme kaynakları için yalnız `DEKAS_DEV_HOST` adresine izin eklendi; aynı LAN adresinde menünün açıldığı doğrulandı. Kurulum rehberi ve ortam örneği güncellendi.
- 21 Kasım: kullanıcı fiziksel telefonda bağlantı kesilince işlem düğmelerinin pasifleşmesini, internet geri gelince yenilemeden etkinleşmesini ve ardından yeni siparişin ulaşmasını doğruladı. Personel ekranı bağlantı kesintisi/geri dönüş kontrolünün de çalıştığını bildirdi.
- Gerçek Supabase API üzerinde yanıt kaybı fetch sınırında enjekte edildi: kaydedilen siparişin tekrarı aynı kimlik/makbuzla sonuçlandı; farklı içerikle aynı kimlik reddedildi. Anonim personel işlemleri, doğrudan sipariş tablosu okuma ve başka masadan makbuz okuma reddedildi. Bu test işletim sistemi ağ kesintisinin yerine geçmez.
- Üyeliği olmayan gerçek test hesabında snapshot erişimi reddedildi. Yanıltıcı bağlantı uyarısı düzeltildi: artık “Restorana erişilemiyor” / “Bu restorana erişim yetkiniz yok.” gösteriliyor. Yetki reddinde eski snapshot ve QR temizlenir; ağ hatasında varsa eski snapshot salt okunur korunur.
- Son düzeltmede 26 test ve masaüstü ön yüz üretim derlemesi geçti; mevcut 500 kB parça boyutu uyarısı sürüyor.
- Güncel Windows x64 paketi 21 Kasım’da `release/Dekas-win32-x64/Dekas.exe` yolunda oluşturuldu (Electron 39.8.10, kaynak 15b92c5). Gerçek Supabase girişi, 12 masa/mevcut sipariş ve LAN adresli masa QR penceresi EXE içinde gözlendi. Kullanıcı bu QR kodunu fiziksel telefonda okutup sipariş verdiğini ve siparişin EXE’de doğru masaya düştüğünü doğruladı.
- Paket klasörünün bütün dosyaları birlikte tutulmalı. Bu taşınabilir test paketi imzalı kurulum değildir; müşteri web sunucusunu içermez/başlatmaz. QR kökü mevcut Wi-Fi adresi `http://192.168.1.107:3000`; IP değişirse yeniden derleme/paketleme gerekir. Paket ve yerel ortam dosyaları Git dışında kalır. EXE’de bütün servis/çevrimdışı regresyonları bu yeni paketle yeniden denenmedi.
- Sıradaki açık işler: ikinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımı ve yeni EXE’de kalan servis/çevrimdışı kontrolleri. Android/bildirimler ve kamera henüz başlamadı. Web yayında değil; telefon testi aynı Wi-Fi üzerinde yapıldı.

## Amaç

Masa servisi yapılan restoran ve kafelere satılabilecek, farklı işletmelerde kullanılacak bir sistem. Önce sistem geliştirilecek, ardından gerçek işletmede test için görüşülecek.

## Kullanıcının netleştirdiği kapsam

- Önce Windows masaüstü uygulaması hazırlanacak. Aynı uygulama mutfakta da çalışacak.
- Ardından masaların QR kodlarıyla ulaşılan müşteri web sitesi hazırlanacak ve masaüstüyle birlikte test edilecek. Next.js kullanıcının muhtemel tercihi; kesin teknoloji seçimi değil.
- Bu testlerden sonra Android garson mobil uygulamasına geçilecek. Garsonların telefonda web sayfasını açık tutması yerine mobil uygulama tercih edildi.
- Kamera entegrasyonu ikinci aşamada, temel uygulamalardan sonra ele alınacak.
- QR ile menüye ulaşılıp sipariş verilecek. Sipariş ilgili masaya bağlanarak restoran ekranına ve mutfağa iletilecek.
- Masaya garson otomatik atanacak. Dağıtım algoritması ve devir kuralları henüz seçilmedi.
- Restoran, siparişin doğrudan mutfağa veya önce personel onayına gitmesini uygulamadaki bir ayardan seçecek. Varsayılan mod ve onaylayan rol açık.
- Müşteri sayfasında Garson çağır düğmesi olacak. Sipariş ve çağrılar ilgili garsona mobil bildirim olarak ulaşacak.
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
- Garson atamasında vardiya, bölge veya iş yükü kullanmak; gerektiğinde elle devir sağlamak.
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

Aşağıdaki 11–12 Kasım kayıtları tarihsel durumu anlatır; tamamlanma durumu için üstteki 20 Kasım bölümünü esas al.

Ana ilerleme kaydı `PROJECT_PLAN.md` dosyasıdır. Kullanıcı yapılanları beğendiğini söyledi ve geliştirmeye devam edilmesini istedi; bütün masaüstü senaryolarını tek tek denediği varsayılmamalı. Güncel çalışma QR müşteri web sitesi ve ortak veritabanı aşamasının kalan hata/erişim kontrolleri ve Windows paket doğrulamasıdır.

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
