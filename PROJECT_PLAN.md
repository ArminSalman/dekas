# Restoran ve kafe sistemi — prototip planı

Güncelleme: 12 Kasım 2026. Kullanıcı kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

Aşama sırası kullanıcı kararıdır. Aşağıdaki ekran ayrıntıları, teknik yaklaşım ve kontrol senaryoları asistan önerisidir. Kullanıcı önerilen teknoloji setini denemeyi kabul etti. İlk Windows yerel prototipi geliştirildi; QR/ortak veri istemcileri ve SQL hazır; canlı Supabase doğrulaması bekliyor. Çalıştırma bilgileri README.md içindedir.

## İlerleme özeti ve sıradaki işler

Bu dosya projenin ana ilerleme kaydıdır. İlk prototipin ayrıntılı görev ve test kaydı [uygulama planında](docs/superpowers/plans/2026-11-11-desktop-prototype.md) tutulur.

- [x] İlk Windows masaüstü prototipi, paketleme ve yerel testler.
- [x] Kaynak kodunun private GitHub deposuna gönderilmesi.
- [x] Kullanıcının yapılanları beğendiğini belirtmesi ve sonraki aşamaya başlama talimatı.
- [ ] Ayrıntılı kullanım geri bildirimi ve gerekirse düzeltmeler.
- [x] Ortak veritabanı başlangıç şeması, örnek veriler ve Supabase kurulum rehberi.
- [ ] Supabase projesinin oluşturulması ve şemanın gerçek serviste doğrulanması.
- [x] QR müşteri web sitesi ve masaüstü ortak veri bağlantı kodu.
- [x] Kullanıcı geri bildirimiyle logo ve karşılama başlıklarındaki dekoratif noktaların kaldırılması.
- [x] Önizleme, yerel demo ve gerçek bağlantı için [kullanıcı kontrol listesi](USER_CHECKLIST.md).
- [ ] Gerçek Supabase Auth/API üzerinden entegrasyonun doğrulanması.
- [ ] Telefondan verilen siparişin masaüstü ve mutfakta uçtan uca denenmesi.
- [ ] Android garson uygulaması ve mobil bildirimler.
- [ ] Kamera entegrasyonu ve olay bazında doğrulama.

**Hemen sıradaki adım:** [Supabase kurulum rehberi](SUPABASE_SETUP.md) ile test projesi ve personel hesabı hazırlanacak. Kod tarafında Next.js müşteri ekranı ve masaüstü uzak veri bağlantısı uygulandı. Ortam ayarları sağlandıktan sonra gerçek telefon–masaüstü denemesi yapılacak.

**Bu güncellemenin kapsamı:** Kullanıcı geliştirmeye başlamayı istedi; Supabase hesabı olmadığı için kurulum adımları hazırlandı. SQL migration/seed ve yerel testler eklendi. QR arayüzü ve masaüstü bağlantı kodu eklendi; canlı sunucu kurulumu ve gerçek Supabase doğrulaması bekliyor. Ayrıntılı görevler [entegrasyon planında](docs/superpowers/plans/2026-11-12-qr-integration.md).

## 1. Windows masaüstü uygulaması

**Durum: ilk yerel prototip tamamlandı ve Windows paketi test edildi.** Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar aynı uygulamada bulunuyor. Örnek siparişler yerelde oluşturuluyor; canlı QR entegrasyonu yok.

Kullanıcı kararları: otomatik garson atama; restoranın seçtiği doğrudan mutfak veya personel onaylı sipariş akışı; dokunmatik kullanım; turuncu-beyaz açık ve turuncu-gri koyu tema.

Prototipte uygulanan geçici atama: aktif garsonlar arasında en az aktif masası olanı seçmek, eşitlikte liste sırasını kullanmak ve mevcut masa atamasını korumak. Uygun garson yoksa sipariş atama bekler; garson aktif olduğunda atanır. Masadaki bütün siparişler servis edilince masa boşalır. Bunlar nihai işletme politikası olarak ayrıca kesinleştirilmeli.

Prototipte varsayılan doğrudan mutfak akışı; ayar değişiklikleri yalnızca yeni siparişleri etkiliyor. Durumlar: isteğe bağlı personel onayı → sipariş alındı → hazırlanıyor → servise hazır → servis edildi. İlk yerel demoda hesap yoktu; bağlantı sürümünde Supabase personel girişi ve restoran üyeliği var. Ayrı onay/yönetici/mutfak rolleri henüz uygulanmadı.

Dokuz mantık testi, üretim derlemesi ve masaüstü/paket testleri geçti. Temalar görsel olarak incelendi, dokunmatik hedefler büyütüldü; 1024 pikselde yatay taşma kontrol edildi. Ayrıntılar uygulama planının doğrulama kaydında. Geliştirme modu için ek kontrol sonucu alınamadı; bu durum paket testlerinden ayrıdır.

## 2. QR müşteri web sitesi ve ortak sunucu

**Durum: SQL ve iki istemcinin bağlantı kodu hazır; canlı doğrulama bekliyor.** Migration; restoran üyeliği, masa/QR, menü, sunucuda fiyat hesaplama, tekrar gönderim koruması, sipariş aşamaları ve garson çağrılarını kapsar. Sekiz SQL testi PGlite üzerinde geçti; bunlar Supabase Auth/PostgREST veya gerçek çoklu bağlantı testi değildir.

Next.js ile tek sitede masanın tokenine göre açılan `/t/[token]` menüsü uygulandı. Menü, kategori/sepet, sipariş, son sipariş durumu ve garson çağırma mevcut. `/preview` gerçek sipariş göndermeyen örnek menüdür. İlk denemelerde QR erişimi açık; kamera doğrulaması yok.

Uygulanan teknoloji **Next.js + TypeScript ve Supabase/PostgreSQL**. Hesap, dağıtım ortamı ve gerçek servis kurulumu henüz yapılmadı. Ortak veri yapısı, restoran üyeliği ve işletme ayrımı SQL'de tanımlandı; gerçek Auth/API ve eşzamanlı istemci doğrulaması bekliyor.

Bu aşamanın hedeflenen akışı:

1. QR kod ilgili restoran ve masanın menüsünü açar.
2. Müşteri ürünleri sepete ekleyip sipariş verir.
3. Sipariş ortak sunucu üzerinden doğru masa bilgisiyle Windows uygulamasına ulaşır.
4. Restoranın ayarına göre doğrudan mutfağa veya önce personel onayına gider.
5. Garson çağır isteği sisteme kaydedilir; telefona bildirim gönderilmesi Android aşamasında eklenir.

Ortak sunucu/veritabanı en geç bu aşamada bağlanır. Fiyat, masa, restoran ve sipariş kuralları sunucuda doğrulanmalıdır. Açık müşteri erişimi personel erişimini veya işletmelerin veri ayrımını kaldırmaz.

İnternet kesildiğinde yeni işlem yapılmayacak. Önerilen davranış: bağlantı uyarısı, işlem düğmelerini durdurma ve yeniden bağlanınca sunucudaki durumu okuma. Sonucu belirsiz bir isteğin başarılı veya başarısız olduğu varsayılmamalı; çift sipariş önlenmeli. Çevrimdışı işlem kuyruğu kapsamda değil.

## 3. Masaüstü ve web birlikte testi

**Durum: yerel tarayıcı/SQL entegrasyon testi geçti; gerçek Supabase ve telefon denemesi bekleniyor.** Testin taşıma katmanı Auth/PostgREST yerine geçici test kodu kullanır; bulut ortamının doğrulandığı anlamına gelmez.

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

1. Supabase test projesinin kurulması; ayrıntılı masaüstü kullanım geri bildiriminin toplanması.
2. Otomatik atama algoritması ve masa sorumluluğunun süresi.
3. Varsayılan sipariş yönlendirme modu, onay rolü ve sipariş durumları.
4. Çalışan ekranlar üzerinde kullanım ve görsel geri bildirim.
5. Ortak sunucu ve test ortamı; gerçek entegrasyon öncesinde seçilmeli.

Ödeme/kasa kapsamı açık; bileklik gelecekteki seçenek; müşteri var ama sipariş yok uyarısı kapsam dışı.

## İncelenen resmî kaynaklar

- [Electron](https://www.electronjs.org/docs/latest)
- [Tauri ön yüz yaklaşımı](https://v2.tauri.app/start/frontend/)
- [Next.js](https://nextjs.org/docs)
- [Supabase canlı veritabanı olayları](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
- [Expo push bildirimleri](https://docs.expo.dev/push-notifications/overview/)

Kaynaklar ilk kez 11 Kasım 2026 tarihinde incelendi; kurulum rehberindeki Supabase kaynakları 12 Kasım'da tekrar kontrol edildi. Electron, Next.js ve SQL bağlantı kodu mevcut; gerçek Supabase üzerinde web–sunucu–masaüstü doğrulaması, mobil ve kamera henüz tamamlanmadı.

## Kaynak kodunun teslimi

[ArminSalman/dekas](https://github.com/ArminSalman/dekas) private deposu oluşturuldu. İlk prototip `master` dalına `807cafd` commit'iyle Git üzerinden gönderildi. Windows paketi yerelde bulunur; derleme çıktıları ve bağımlılıklar kaynak deposuna dahil edilmedi.
