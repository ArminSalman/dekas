# Restoran ve kafe sistemi — prototip planı

Güncelleme: 11 Kasım 2026. Kullanıcı kararları: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

Aşama sırası kullanıcı kararıdır. Aşağıdaki ekran ayrıntıları, teknik yaklaşım ve kontrol senaryoları asistan önerisidir. Kullanıcı önerilen teknoloji setini denemeyi kabul etti. İlk Windows yerel prototipi geliştirildi; sonraki aşamalar henüz uygulanmadı. Çalıştırma bilgileri README.md içindedir.

## 1. Windows masaüstü uygulaması

Aynı uygulama restoran ve mutfakta çalışacak. Önerilen görünümler: masalar, siparişler, mutfak, garsonlar ve ayarlar. Önce açıkça deneme olarak etiketlenen örnek siparişlerle ekranlar denenebilir; bu canlı QR entegrasyonu olarak sunulmamalı.

Kullanıcı kararları: otomatik garson atama; restoranın seçtiği doğrudan mutfak veya personel onaylı sipariş akışı; dokunmatik kullanım; turuncu-beyaz açık ve turuncu-gri koyu tema.

Atama önerisi: aktif garsonlar arasında en az aktif masası olanı seçmek, eşitlikte sırayla dağıtmak ve mevcut masa atamasını korumak. Uygun garson yoksa atama beklediğini göstermek. Bu algoritma ve masa sorumluluğunun bitiş kuralı henüz onaylanmadı.

Sipariş yönlendirme ayarındaki değişikliklerin yalnızca yeni siparişlere uygulanması önerilir. Varsayılan mod, onay rolü ve sipariş durumları açık.

Kontroller: tema okunabilirliği, dokunmatik hedefler, iki yönlendirme modu, atama ve mutfak görünümü.

## 2. QR müşteri web sitesi ve ortak sunucu

Next.js muhtemel tercih. Tek sitede işletme ve masaya göre ortak menü/sipariş sayfası önerilir. Menü, sepet, sipariş ve garson çağırma akışları hazırlanır. İlk denemelerde QR erişimi açık; kamera doğrulaması yok.

Ortak sunucu/veritabanı en geç bu aşamada bağlanır. Fiyat, masa, restoran ve sipariş kuralları sunucuda doğrulanmalıdır. Açık müşteri erişimi personel erişimini veya işletmelerin veri ayrımını kaldırmaz.

İnternet kesildiğinde yeni işlem yapılmayacak. Önerilen davranış: bağlantı uyarısı, işlem düğmelerini durdurma ve yeniden bağlanınca sunucudaki durumu okuma. Sonucu belirsiz bir isteğin başarılı veya başarısız olduğu varsayılmamalı; çift sipariş önlenmeli. Çevrimdışı işlem kuyruğu kapsamda değil.

## 3. Masaüstü ve web birlikte testi

Mobil uygulamaya geçmeden QR → sipariş → restoran ayarı → mutfak akışı denenir. İki farklı masadan sipariş, doğrudan/onaylı mutfak akışı, otomatik atama, çift gönderim, bağlantı kaybı ve yeniden bağlanma kontrol edilir. Mobil teslim henüz uygulanmadıysa garson çağrıları bu aşamada yalnızca kaydedilmiş olarak gösterilir.

## 4. Android garson uygulaması

Atanmış masalar ve sipariş/çağrı bildirimleri gösterilir. Önerilen teknoloji React Native + Expo. Görüldü ve tamamlandı gibi görev durumları ayrıca seçilmeli.

Kontroller: doğru garsona teslim, garson değişimi, bildirim izni reddi, uygulama kapalıyken bildirim, bağlantı sonrası güncelleme. Bildirimin gönderilmesi görüldüğü anlamına gelmez.

## 5. Kamera entegrasyonu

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

Öneriler: koyuda antrasit yüzeyler, büyük masa kartları ve düğmeler, durumları renk yanında metin/simgeyle gösterme, mutfakta uzaktan okunabilir sipariş kartları. Kesin tonlar, font, logo, ekran düzeni ve varsayılan tema açık.

## Sıradaki kararlar

1. İlk çalışan masaüstü prototipinin kullanıcı tarafından denenmesi ve geri bildirim.
2. Otomatik atama algoritması ve masa sorumluluğunun süresi.
3. Varsayılan sipariş yönlendirme modu, onay rolü ve sipariş durumları.
4. Ekran taslağı ve kesin renk tonları.
5. Ortak sunucu ve test ortamı; gerçek entegrasyon öncesinde seçilmeli.

Ödeme/kasa kapsamı açık; bileklik gelecekteki seçenek; müşteri var ama sipariş yok uyarısı kapsam dışı.

## İncelenen resmî kaynaklar

- [Electron](https://www.electronjs.org/docs/latest)
- [Tauri ön yüz yaklaşımı](https://v2.tauri.app/start/frontend/)
- [Next.js](https://nextjs.org/docs)
- [Supabase canlı veritabanı olayları](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
- [Expo push bildirimleri](https://docs.expo.dev/push-notifications/overview/)

Kaynaklar 11 Kasım 2026 tarihinde incelendi. Öneriler projeye yönelik değerlendirmedir; uygulanmış veya test edilmiş entegrasyon iddiası değildir.
