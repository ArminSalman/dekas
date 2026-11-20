# Restoran ve kafe sistemi — prototip planı

Güncelleme: 21 Kasım 2026. Kullanıcı kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

Aşama sırası kullanıcı kararıdır. Aşağıdaki ekran ayrıntıları, teknik yaklaşım ve kontrol senaryoları asistan önerisidir. Kullanıcı önerilen teknoloji setini denemeyi kabul etti. İlk Windows yerel prototipi geliştirildi; QR/ortak veri istemcileri ve SQL hazır; gerçek Supabase ve fiziksel telefonla temel akış doğrulandı; güncel Windows paketi ve telefon–EXE sipariş alımı da doğrulandı; kalan erişim/regresyon kontrolleri aşağıda. Çalıştırma bilgileri README.md içindedir.

## İlerleme özeti ve sıradaki işler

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
- [ ] İkinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımı.
- [x] Fiziksel telefonda menü/sipariş/çağrı ve personel React arayüzünde servis doğrulaması.
- [x] Güncel Windows x64 paketi, gerçek giriş/QR ve telefondan doğru masaya sipariş alımı.
- [ ] Yeni EXE’de servis aşamaları ve bağlantı kesintisi/geri dönüş regresyonunun tamamı.
- [ ] Android garson uygulaması ve mobil bildirimler.
- [ ] Kamera entegrasyonu ve olay bazında doğrulama.

**Hemen sıradaki adım:** İkinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımı ve yeni EXE’de kalan servis/çevrimdışı kontrolleri. Kullanıcının son çalışması yalnız EXE kapsamındaydı; Android aşaması henüz başlamadı.

**Bu güncellemenin kapsamı:** Supabase test kurulumu, gerçek Auth/API ve telefonla temel akış testi, LAN geliştirme erişimi düzeltmesi. Ayrıntılı geçmiş ve test sınırları [entegrasyon planında](docs/superpowers/plans/2026-11-12-qr-integration.md).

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

## 1. Windows masaüstü uygulaması

**Durum: ilk yerel prototip tamamlandı ve Windows paketi test edildi.** Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar aynı uygulamada bulunuyor. 21 Kasım’da eski yerel demo paketi güncel Supabase bağlantılı paketle yenilendi; gerçek giriş ve telefon–EXE QR sipariş alımı doğrulandı.

Kullanıcı kararları: otomatik garson atama; restoranın seçtiği doğrudan mutfak veya personel onaylı sipariş akışı; dokunmatik kullanım; turuncu-beyaz açık ve turuncu-gri koyu tema.

Prototipte uygulanan geçici atama: aktif garsonlar arasında en az aktif masası olanı seçmek, eşitlikte liste sırasını kullanmak ve mevcut masa atamasını korumak. Uygun garson yoksa sipariş atama bekler; garson aktif olduğunda atanır. Masadaki bütün siparişler servis edilince masa boşalır. Bunlar nihai işletme politikası olarak ayrıca kesinleştirilmeli.

Prototipte varsayılan doğrudan mutfak akışı; ayar değişiklikleri yalnızca yeni siparişleri etkiliyor. Durumlar: isteğe bağlı personel onayı → sipariş alındı → hazırlanıyor → servise hazır → servis edildi. İlk yerel demoda hesap yoktu; bağlantı sürümünde Supabase personel girişi ve restoran üyeliği var. Ayrı onay/yönetici/mutfak rolleri henüz uygulanmadı.

Dokuz mantık testi, üretim derlemesi ve masaüstü/paket testleri geçti. Temalar görsel olarak incelendi, dokunmatik hedefler büyütüldü; 1024 pikselde yatay taşma kontrol edildi. Ayrıntılar uygulama planının doğrulama kaydında. Geliştirme modu için ek kontrol sonucu alınamadı; bu durum paket testlerinden ayrıdır.

## 2. QR müşteri web sitesi ve ortak sunucu

**Durum: Test Supabase projesi kuruldu ve temel gerçek akış doğrulandı.** Migration; restoran üyeliği, masa/QR, menü, sunucuda fiyat hesaplama, tekrar gönderim koruması, sipariş aşamaları ve garson çağrılarını kapsar. Sekiz SQL testi PGlite üzerinde geçti; bunlar Supabase Auth/PostgREST veya gerçek çoklu bağlantı testi değildir.

Next.js ile tek sitede masanın tokenine göre açılan `/t/[token]` menüsü uygulandı. Menü, kategori/sepet, sipariş, son sipariş durumu ve garson çağırma mevcut. `/preview` gerçek sipariş göndermeyen örnek menüdür. İlk denemelerde QR erişimi açık; kamera doğrulaması yok.

Uygulanan teknoloji **Next.js + TypeScript ve Supabase/PostgreSQL**. Test hesabı ve gerçek servis kuruldu; web dağıtımı henüz yapılmadı. Ortak veri yapısı, restoran üyeliği ve işletme ayrımı SQL'de tanımlandı; temel gerçek Auth/API doğrulandı; yetkisiz hesap/restoran ayrımı ve eşzamanlı yük testi bekliyor.

Bu aşamanın hedeflenen akışı:

1. QR kod ilgili restoran ve masanın menüsünü açar.
2. Müşteri ürünleri sepete ekleyip sipariş verir.
3. Sipariş ortak sunucu üzerinden doğru masa bilgisiyle Windows uygulamasına ulaşır.
4. Restoranın ayarına göre doğrudan mutfağa veya önce personel onayına gider.
5. Garson çağır isteği sisteme kaydedilir; telefona bildirim gönderilmesi Android aşamasında eklenir.

Ortak sunucu/veritabanı en geç bu aşamada bağlanır. Fiyat, masa, restoran ve sipariş kuralları sunucuda doğrulanmalıdır. Açık müşteri erişimi personel erişimini veya işletmelerin veri ayrımını kaldırmaz.

İnternet kesildiğinde yeni işlem yapılmayacak. Önerilen davranış: bağlantı uyarısı, işlem düğmelerini durdurma ve yeniden bağlanınca sunucudaki durumu okuma. Sonucu belirsiz bir isteğin başarılı veya başarısız olduğu varsayılmamalı; çift sipariş önlenmeli. Çevrimdışı işlem kuyruğu kapsamda değil.

## 3. Masaüstü ve web birlikte testi

**Durum: Yerel testin ardından gerçek Supabase ile temel akış ve fiziksel telefon denemesi yapıldı. Güncel EXE’de temel giriş/sipariş alımı doğrulandı; paket içi tam servis/çevrimdışı regresyonu ve ikinci restoran erişim ayrımı açık.** Önceki yerel otomatik testin taşıma katmanı taklitti; 20 Kasım’daki manuel arayüz kontrolleri gerçek Auth/API kullandı.

Mobil uygulamaya geçmeden QR → sipariş → restoran ayarı → mutfak akışı denenir. İki farklı masadan sipariş, doğrudan/onaylı mutfak akışı, otomatik atama, çift gönderim, bağlantı kaybı ve yeniden bağlanma kontrol edilir. Mobil teslim henüz uygulanmadıysa garson çağrıları bu aşamada yalnızca kaydedilmiş olarak gösterilir.

**Önerilen tamamlanma ölçütü:** Gerçek telefondan QR ile verilen sipariş doğru restoran ve masaya düşer; hem doğrudan hem personel onaylı yönlendirme denenir ve sipariş masaüstü–mutfak akışında servis edildi durumuna kadar tamamlanır. Bu akış doğrulandıktan sonra Android garson uygulamasına geçilir.

## 4. Android garson uygulaması

**Durum: başlanmadı.**

Atanmış masalar ve sipariş/çağrı bildirimleri gösterilir. Önerilen teknoloji React Native + Expo. Görüldü ve tamamlandı gibi görev durumları ayrıca seçilmeli.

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

1. İkinci restoran erişim ayrımı ve güncel EXE’nin kalan regresyon kontrolleri; ayrıntılı kullanım geri bildirimi.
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
