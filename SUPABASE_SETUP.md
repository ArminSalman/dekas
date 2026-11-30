# Dekas — Supabase test ortamı kurulumu

## Güncel özet ve devam noktası

**Duraklama noktası — 1 Aralık 2026:** Garson yönetiminin üç temel testi ve 0.1.1 ile dört gerçek push senaryosu kullanıcı tarafından başarıyla doğrulandı. FCM v1/Expo, Supabase Edge Function, secret/Vault ve Cron kurulu. Güncel Windows test paketi `release/brand-20261201/Dekas-win32-x64/Dekas.exe`; güncel Android test paketi `release/Dekas-Garson-0.1.3.apk`. Yeni paketlerde logo, otomatik LAN adresi ve bildirim durum göstergesi mevcut; fiziksel doğrulama henüz yapılmadı. 81 otomatik test, masaüstü/web üretim derlemeleri ve mobil tip kontrolü geçti. Paketler ve yerel gizli ayarlar Git dışında tutulur.

**Sonraki oturumda:**

- [ ] Yeni Windows paketini açıp giriş, logo ve otomatik QR adresini kontrol et; web sunucusunu yeniden başlatıp telefonda menüyü aç.
- [ ] Android 0.1.3’ü eski sürümün üzerine kur; logo, açılış ekranı ve yeşil bildirim durumunu kontrol et. Yeni sipariş, hazır sipariş, çağrı ve kapalı uygulama push testlerini tekrar et.
- [ ] QR → mobil onay → mutfak → hazır → mobil servis akışını, çağrı kapatmayı, bağlantı geri dönüşünü, izin değişimini ve profil/oturum değişimini doğrula. Garson devri/silme ayrıntılarını kontrol et.
- [ ] Kalıcı HTTPS müşteri sitesi yayın ortamını seç; basılı QR kodlarının yerel IP’ye bağımlılığını kaldır. Sonrasında kamera aşamasına geç; saha/pilot test daha sonra.

Aşağıdaki önceki tarihli kayıtlar tarihsel bağlamdır; güncel durum için bu özeti esas alın.

Güncelleme: 1 Aralık 2026. Bu rehber yeni bir geliştirme projesi içindir. Mevcut `dekas-dev` test projesinde migration/seed zaten uygulandı; başlangıç migration tekrar çalıştırılmamalı. QR menüsü ve masaüstü bağlantı kodu hazır. Bağlantı ayarı yoksa Windows uygulaması yerel demoda açılır; geçerli ayarlar sağlandığında personel girişi ister. Eksik ayar veya sunucu hatasında demoya dönmez. Gerçek Auth/API ile temel giriş, sipariş ve çağrı akışı doğrulandı. Fiziksel telefon denemesi kullanıcı tarafından onaylandı; kalan kontroller proje planında.

## 1. Test projesini oluştur

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinden hesabına gir ve yeni proje oluştur.
2. Proje adını örneğin `dekas-dev` seç. Bu ortamda gerçek müşteri verisi kullanma.
3. Veritabanı parolasını parola yöneticinde sakla. Parolayı veya gizli API anahtarını sohbete yazma.
4. Bölgeyi test kullanıcılarına yakın seç; hesabındaki plan ve koşulları kontrol ederek projeyi oluştur. Bu rehber ücretli plan satın almayı gerektirmez veya yetkilendirmez.
5. Veritabanı hazır olduğunda projenin **SQL Editor** bölümüne geç.

## 2. Şemayı ve örnek restoranı yükle

Boş projede, aşağıdaki dört dosyanın **tam içeriğini** ayrı sorgular olarak sırayla çalıştır:

1. [202611120001_core.sql](supabase/migrations/202611120001_core.sql): tablolar, erişim sınırları ve işlem fonksiyonları.
2. [seed.sql](supabase/seed.sql): bir örnek restoran, 12 masa, dört garson ve sekiz ürün.
3. [202611210001_mobile.sql](supabase/migrations/202611210001_mobile.sql): staff/waiter rolleri, mobil görevler, cihaz kaydı ve push kuyruğu.
4. [202611220001_waiter_management.sql](supabase/migrations/202611220001_waiter_management.sql): manuel atama, silmede otomatik dağıtım ve atama sürümü kontrolü.

Her migration yalnız bir kez uygulanır. Mevcut `dekas-dev` projesinde bu dört dosya zaten uygulandı; yeniden çalıştırma. `relation already exists` hatasında tabloları silme; önce önceki çalıştırmanın başarılı olup olmadığını kontrol et. Mevcut üretim veritabanına bu başlangıç şemasını uygulama. SQL Editor ile yapılan kurulumun CLI migration geçmişinde kaydı bulunmaz.

SQL Editor'de kontrol et:

```sql
select id, name, routing from public.restaurants;
select count(*) as masa_sayisi from public.dining_tables;
select count(*) as urun_sayisi from public.products;
select public.menu_for_table(token)
from public.dining_tables
where restaurant_id = '10000000-0000-4000-8000-000000000001'
  and number = 1;
```

Yeni projede bir restoran, 12 masa, sekiz ürün ve Masa 1 menüsü beklenir. Restoran kimliği:

```text
10000000-0000-4000-8000-000000000001
```

## 3. Personel hesabı ve restoran üyeliği

Dashboard'daki **Authentication → Users** bölümünden kendin için e-posta/parola ile bir test kullanıcısı oluştur. Kullanıcıyı onayla veya gönderilen doğrulama akışını tamamla. İleride masaüstünde bu hesap kullanılacak; müşterilerden hesap açması istenmeyecek.

Kullanıcının UUID değerini kopyala. Aşağıdaki yer tutucuyu gerçek kullanıcı UUID'siyle değiştirip SQL Editor'de çalıştır:

```sql
insert into public.memberships (restaurant_id, user_id)
values (
  '10000000-0000-4000-8000-000000000001',
  'BURAYA_AUTH_KULLANICI_UUID'
)
on conflict do nothing;
```

E-posta adresini `user_id` yerine yazma. Kullanıcı hesabı tek başına restoran erişimi sağlamaz; bu üyelik gerekir. Yukarıdaki kayıt varsayılan `staff` rolünü alır. Staff personeli sipariş ilerletme, akış ayarı, garson aktifliği, manuel atama, garson silme ve çağrı kapatma işlemlerini yapabilir. Mobil `waiter` rolü yalnız kendi atanmış görevlerine erişir; hesap eşleştirmesi [mobil rehberde](mobile/README.md). Yönetici ve mutfak için ayrı roller henüz yoktur.

## 4. Bağlantı bilgilerini yerelde hazırla

Projenin **Connect** panelinden proje URL'sini ve publishable key değerini al. Eski projelerde bunun karşılığı `anon` anahtarıdır. `sb_secret_...`, `service_role` ve veritabanı parolası istemci uygulamalarına konulmaz. Publishable key, erişim kontrolünün yerine geçmez; erişim şemadaki fonksiyon izinleri ve personel üyeliğiyle sınırlandırılır. [Supabase API anahtarları](https://supabase.com/docs/guides/getting-started/api-keys)

Proje kökünde PowerShell:

```powershell
Copy-Item .env.example .env.local
Copy-Item web/.env.example web/.env.local
```

Bu komutları dosyalar henüz yokken çalıştır; mevcut ayar dosyalarını üzerine yazarak değiştirme. İki dosyayı yerel editörde doldur:

| Dosya | Değer | Açıklama |
| --- | --- | --- |
| `.env.local` | `VITE_SUPABASE_URL` | `https://PROJE_REF.supabase.co` |
| `.env.local` | `VITE_SUPABASE_PUBLISHABLE_KEY` | Projenin publishable key değeri |
| `.env.local` | `VITE_RESTAURANT_ID` | Yukarıdaki örnek restoran UUID'si |
| `.env.local` | `VITE_CUSTOMER_BASE_URL` | QR web sitesinin adresi; yerelde `http://localhost:3000` |
| `web/.env.local` | `NEXT_PUBLIC_SUPABASE_URL` | Aynı Supabase proje URL'si |
| `web/.env.local` | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Aynı publishable key |

Masaüstü kökteki, Next.js ise web klasöründeki ortam dosyasını okur. Değerleri değiştirdikten sonra geliştirme sunucularını yeniden başlat; dağıtım için yeniden derle. VITE_RESTAURANT_ID girip bağlantıyı boş bırakmak yapılandırma hatası gösterir; demoya dönmek için masaüstünün üç Supabase/restoran değişkenini de kaldır. Örneklerde parola veya personel oturumu yoktur. `.env.local` dosyaları Git dışında tutulur; `.env.example` dosyaları yalnız boş şablondur. `VITE_` ve `NEXT_PUBLIC_` değerleri derlenen uygulamada görülebilir. [Next.js/Supabase başlangıç rehberi](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)

## 5. Veritabanı izinlerini kontrol et

SQL Editor'de bu sorgu, tablo erişimi için `false`, herkese açık menü için `true`, anonim personel işlemi için `false` döndürmeli:

```sql
select
  has_table_privilege('anon', 'public.orders', 'SELECT') as anonim_siparis_okuma,
  has_table_privilege('authenticated', 'public.orders', 'INSERT') as dogrudan_siparis_yazma,
  has_function_privilege('anon', 'public.menu_for_table(uuid)', 'EXECUTE') as anonim_menu,
  has_function_privilege('anon', 'public.staff_command(uuid,jsonb)', 'EXECUTE') as anonim_personel_islemi;
```

RLS bütün uygulama tablolarında açık; doğrudan istemci tablo erişimi kapalıdır. Müşteri menü, sipariş gönderme, makbuz ve garson çağırma fonksiyonlarını kullanır. Personel fonksiyonları oturumdaki kullanıcıyı ve restoran üyeliğini kontrol eder. SQL Editor yönetici yetkisiyle çalıştığından burada veri görebilmek anonim veya personel istemcisinin erişebildiğini kanıtlamaz. Fonksiyonlar için `security definer`, boş `search_path` ve açık izin listesi kullanılmıştır. [Supabase fonksiyon izinleri](https://supabase.com/docs/guides/database/functions)

## 6. Uygulamaları çalıştır

Supabase olmadan görsel önizleme:

```powershell
npm run web:dev
```

Tarayıcıda `http://localhost:3000/preview` aç. Menü ve sepet denenebilir; önizleme gerçek sipariş/çağrı göndermez.

Supabase kurulumundan ve iki ortam dosyasını doldurduktan sonra iki ayrı PowerShell penceresinde proje kökünden çalıştır:

```powershell
# Birinci pencere: müşteri web sitesi
npm run web:dev
```

```powershell
# İkinci pencere: Windows uygulaması
npm run desktop:dev
```

Masaüstünde personel hesabıyla giriş yap. Masalar ekranından bir masa seçip **Seçili masanın QR kodu** düğmesini kullan. QR adresinin kökü `VITE_CUSTOMER_BASE_URL` değeridir. Bilgisayarda test için `http://localhost:3000`; telefon denemesi için aynı ağdaki bilgisayarın adresini kullan (örneğin `http://192.168.1.20:3000`). Güvenlik duvarı/ağ erişimi kullanıcı tarafından uygun şekilde ayarlanmalı; bu çalışma bilgisayarın güvenlik duvarını değiştirmedi. Kamuya dağıtımda HTTPS gerekir.

Üretim derlemeleri:

```powershell
npm run build
npm run web:build
npm start
# Web üretim sunucusu ayrı terminalde:
npm run web:start
```

Windows EXE içine bağlantı ayarları derleme anında girer. `.env.local` değişikliği eski EXE'yi güncellemez; `npm run package:win` ile yeniden paketlemek gerekir. Personel parolası ortam dosyasına yazılmaz; uygulamanın giriş ekranında kullanılır.

## 7. Gerçek Supabase uçtan uca kontrol

20–21 Kasım’da temel giriş, iki masada doğrudan/onaylı servis, çağrı, bağlantı geri dönüşü ve restoran erişim ayrımı doğrulandı. Aşağıdaki liste yeni kurulumlarda tekrar kullanılabilecek bir referanstır. 1 Aralık temel garson yönetimi testleri başarılı bildirildi; ayrıntılar [kullanıcı kontrol listesinde](USER_CHECKLIST.md).

1. Masaüstünde test personeliyle giriş yap; doğru restoranın 12 masasını gör.
2. Masa 1 QR bağlantısını telefonda aç. Telefon için `localhost` kendi telefonudur; ortak ağdaki bilgisayar adresi veya yayınlanmış HTTPS adresi gerekir. Web dağıtımı henüz seçilmedi.
3. Sipariş ver; doğru masa ve fiyatla, tek kayıt olarak masaüstüne geldiğini doğrula.
4. Doğrudan mutfak ve personel onaylı akışı ayrı yeni siparişlerle dene.
5. Siparişi hazırlanıyor → hazır → servis edildi akışından geçir; son sipariş servis edilip açık çağrı kalmadığında atamanın kalktığını kontrol et.
6. Garson çağır; masaüstünde görünmesini ve kapatılmasını kontrol et. Android bildirimi bu aşamada yoktur.
7. Bağlantıyı kes; işlem yapılamadığını, geri geldiğinde verinin yenilendiğini ve sonucu belirsiz sipariş tekrarında çift kayıt oluşmadığını doğrula.
8. Üyeliği olmayan bir hesap ve başka restoranla erişim ayrımını gerçek API üzerinden dene.

## Yerelde yapılan doğrulamanın kapsamı

```powershell
npm ci
npm test
npm run build
```

`tests/database.test.ts`, PGlite PostgreSQL motorunda migration ve seed'i çalıştırır; test içinde Supabase Auth için küçük bir taklit şema oluşturur. Bu test şemasını Supabase'e yükleme. Testler SQL iş kurallarını doğrular; gerçek Auth, PostgREST, eşzamanlı bağlantılar, yük veya telefon–masaüstü entegrasyonunun kanıtı değildir. `npm run build` Windows ön yüzünü, `npm run web:build` QR web sitesini derler. `npm run test:connected` yüklü Chrome ile iki arayüzü ve gerçek SQL fonksiyonlarını birlikte sınar; barındırılan Supabase Auth/PostgREST yerine yalnız test süresince bellek içi bir taşıma katmanı kullanır. Bu test gerçek Supabase projesine veri yazmaz. Test sunucuları işlem sonunda kapatılır; Chrome yerine Edge için DEKAS_TEST_BROWSER=msedge kullanılabilir.

Kurulum sırasında paylaşılabilecek sonuç: projenin oluşturulduğu, migration/seed'in uygulanma durumu ve varsa gizli bilgi içermeyen hata mesajı. Anahtar veya parola paylaşman gerekmez.

22 Kasım’da kullanılan Wi-Fi adresi `192.168.1.169`. Telefonla geliştirme sunucusunu denerken `web/.env.local` dosyasında `DEKAS_DEV_HOST=192.168.1.169`, kökteki `.env.local` dosyasında `VITE_CUSTOMER_BASE_URL=http://192.168.1.169:3000` kullanıldı. IP değişirse iki değeri güncelle, geliştirme sunucularını yeniden başlat ve EXE’yi yeniden paketle. Next.js geliştirme kaynaklarını yalnız localhost ve belirtilen adresten kabul eder; aksi durumda “Menü yükleniyor” ekranında kalabilir. Bu tarihli adres kalıcı yayın adresi değildir.

21 Kasım test durumu: kullanıcı telefon/personel ekranı bağlantı geri dönüşünü doğruladı. Gerçek API üzerinde enjekte edilmiş yanıt kaybı ve anonim erişim kontrolleri geçti. Üyeliği olmayan hesap giriş yapabilir ancak restoran verilerini alamaz; ekranda “Bu restorana erişim yetkiniz yok.” görünmelidir. Kullanıcı yeni EXE’de hazırlanıyor → hazır → servis edildi akışını ve bilgisayarın interneti kesilip geri geldiğinde işlemlerin durup yeniden çalışmasını doğruladı (21 Kasım). Kullanıcı ikinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımını da yaptığını doğruladı (21 Kasım).

22 Kasım Windows paketi `release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe`; manuel atama/silme kontrollerini ve `http://192.168.1.169:3000` QR kökünü içerir. Ayrı test profiliyle giriş ekranının açılması doğrulandı. Web sunucusu ayrıca çalışmalıdır; paket klasörünü bütün dosyalarıyla birlikte tut.

21 Kasım’daki eski paket `release/Dekas-win32-x64/Dekas.exe` ve eski `http://192.168.1.107:3000` QR kökü tarihsel test kaydıdır. Gerçek personel girişi ve telefondan sipariş alımı o pakette doğrulanmıştı; 22 Kasım özelliklerini içermez.

## Android aşamasının güncel durumu

22 Kasım ek güncellemesi: `supabase/migrations/202611220001_waiter_management.sql` SQL Editor üzerinden `dekas-dev` projesine uygulandı. Bu dosyayı veya eski migration/seed dosyalarını yeniden çalıştırma. Yeni kurulumda core → seed → mobile → waiter_management sırası kullanılır. Mevcut projede başka manuel migration uygulama işi kalmadı. Bulut CLI migration geçmişine kayıt eklenmedi.

Yeni fonksiyonlar personel oturumuyla manuel masa atama ve garson kaldırmayı sağlar. Kaldırılan garson geçmiş siparişlerde tutulur; bu restoranın üyeliği ve bildirim cihazları kapatılır, Auth hesabı silinmez. Otomatik dağıtım için masası varsa başka aktif garson gerekir. Canlı SQL kontrolünde staff_snapshot 12 masa ve yeni atama/kaldırma alanlarını döndürdü; anonim staff_command yetkisi false görüldü. Gerçek kullanıcı verisi silme testi yapılmadı.

21 Kasım'da `202611210001_mobile.sql` gerçek test projesine SQL Editor üzerinden uygulandı. Başlangıç ve mobil migration’ların mevcut proje kurulumu tamamdır. Anonim waiter_profiles ve claim_push_jobs erişimi gerçek API'de reddedildi.

Kullanıcı fiziksel telefonda Ahmet hesabıyla giriş yaptı. Garson ve staff rolleri, atanmış görev erişimi ve mobil komutlar yeni migration’da tanımlıdır. Tam mobil uçtan uca testler sıradadır.

Bir sonraki kurulum adımı FCM v1 anahtarını Expo'ya eklemek, ardından push-dispatch Edge Function, sunucu secret/Vault ve `mobile-schedule.sql` ile Cron işini hazırlamaktır. Ayrıntılar [mobil rehberde](mobile/README.md). 1 Aralık 2026: kullanıcı üç temel testin başarılı olduğunu bildirdi: Ahmet’e manuel masa atama ve Android’de görüntüleme, başka garsona devir ve geri atama, deneme garsonunu silerek otomatik masa dağıtımı. Açık sipariş/çağrı devri, geçmiş kayıtlar, silinen profilin erişimi ve son aktif garson koruması ayrı ayrı fiziksel olarak doğrulanmadı. 22 Kasım Git teslimi yeni Windows kaynaklarını, ileri migration’ı, testleri ve güncel belgeleri aynı özellik dalında kapsar. EXE/APK ve yerel ayarlar Git dışında tutulur.

## 1 Aralık — canlı push ve yerel QR güncellemesi

1 Aralık 2026: Firebase FCM v1 anahtarı Expo’da `com.dekas.waiter` uygulamasına atandı; `push-dispatch` canlı `dekas-dev` projesine dağıtıldı, secret ve Vault kayıtları oluşturuldu, 10 saniyelik Cron (jobid 1) çalıştı ve HTTP 200 kullanıcı tarafından doğrulandı. Android bildirim cihazı etkin kaydedildi. Kullanıcı yeni sipariş, servise hazır, garson çağrısı ve uygulama kapalıyken push testlerinin tamamının çalıştığını bildirdi. Mobil onay/servis ve diğer ayrıntılı kontroller ayrıca doğrulanmayı bekler.

Yerel QR testi sırasında Wi-Fi adresi 192.168.1.169’dan 192.168.1.107’ye değişmişti. Yeni kaynakta masaüstü QR açarken güncel özel IPv4 adresini seçer (Wi-Fi öncelikli), Next.js başlatılırken yerel özel IPv4 adreslerini izin listesine alır. Adres değişince web geliştirme sunucusunu yeniden başlatıp QR’ı tekrar açmak gerekir; eski basılı QR ve kalıcı HTTPS yayın bu çözümün kapsamı dışındadır. Fiziksel yeni paket testi bekler.

1 Aralık 2026: Android Hesap ekranı bildirim durumu için `enabled`, `disabled`, `checking`, `error` ayrımı kaynakta eklendi. Android izni ve etkin cihaz kaydı doğrulanınca yeşil “✓ Bildirimler etkin” gösterilir; izin yoksa etkinleştirme, hata varsa tekrar deneme görünür. Profil/oturum değişimlerinde durum sıfırlanır ve eski kayıt yanıtı etkisiz kalır. 0.1.2 (versionCode 3) kaynak sürümü hazır, 81 test ve mobil tip kontrolü geçti. Asistan ortamında Gradle önbelleği erişimi engellendi; kullanıcı kendi PowerShell oturumunda derlemeyi başarıyla tamamladı. APK `release/Dekas-Garson-0.1.2.apk` (44.608.976 bayt), versionCode 3, paket adı `com.dekas.waiter`, önceki sürümle aynı test imzası doğrulandı. SHA256 `0CBD88CAAB12032E73FD006F1A68D8A63CE68B0DB3C68805D7271138DD5B3C9E`. 0.1.1 korunuyor; fiziksel ekran ve push regresyon testi bekliyor.
