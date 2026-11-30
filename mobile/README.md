# Dekas Garson

## Güncel özet ve devam noktası

**Duraklama noktası — 1 Aralık 2026:** Garson yönetiminin üç temel testi ve 0.1.1 ile dört gerçek push senaryosu kullanıcı tarafından başarıyla doğrulandı. FCM v1/Expo, Supabase Edge Function, secret/Vault ve Cron kurulu. Güncel Windows test paketi `release/brand-20261201/Dekas-win32-x64/Dekas.exe`; güncel Android test paketi `release/Dekas-Garson-0.1.3.apk`. Yeni paketlerde logo, otomatik LAN adresi ve bildirim durum göstergesi mevcut; fiziksel doğrulama henüz yapılmadı. 81 otomatik test, masaüstü/web üretim derlemeleri ve mobil tip kontrolü geçti. Paketler ve yerel gizli ayarlar Git dışında tutulur.

**Sonraki oturumda:**

- [ ] Yeni Windows paketini açıp giriş, logo ve otomatik QR adresini kontrol et; web sunucusunu yeniden başlatıp telefonda menüyü aç.
- [ ] Android 0.1.3’ü eski sürümün üzerine kur; logo, açılış ekranı ve yeşil bildirim durumunu kontrol et. Yeni sipariş, hazır sipariş, çağrı ve kapalı uygulama push testlerini tekrar et.
- [ ] QR → mobil onay → mutfak → hazır → mobil servis akışını, çağrı kapatmayı, bağlantı geri dönüşünü, izin değişimini ve profil/oturum değişimini doğrula. Garson devri/silme ayrıntılarını kontrol et.
- [ ] Kalıcı HTTPS müşteri sitesi yayın ortamını seç; basılı QR kodlarının yerel IP’ye bağımlılığını kaldır. Sonrasında kamera aşamasına geç; saha/pilot test daha sonra.

Aşağıdaki önceki tarihli kayıtlar tarihsel bağlamdır; güncel durum için bu özeti esas alın.

React Native + Expo Android uygulaması. Supabase garson hesabıyla giriş, atanmış masalar, sipariş onayı, servis edildi işlemi ve garson çağrısı kapatma içerir. Açık/koyu tema ve bağlantı kesintisinde işlem engeli vardır.

## 22 Kasım 2026 — tarihsel durum

Android test paketi 0.1.1 olarak kaldı; Ahmet hesabıyla fiziksel giriş doğrulandı. Masaüstüne manuel masa atama ve garson silmede otomatik dağıtım eklendi. `202611220001_waiter_management.sql` canlı `dekas-dev` projesine uygulandı. Devirde açık görevler yeni garsonun profiline geçer; silinen garsonun bu restorandaki erişimi kapanır, Auth hesabı ve diğer restoran üyelikleri korunur. Bu değişiklik için yeni APK gerekmez.

Son otomatik doğrulamada kökte 75 test, mobil tip kontrolü ve Chrome/PGlite masaüstü arayüz testi geçti. Yeni EXE ayrı profille açıldı. Fiziksel Android’de masa devri/silme ve tam sipariş/onay/servis akışı henüz doğrulanmadı. Test adımları [kontrol listesinde](../USER_CHECKLIST.md).

Sıradaki altyapı işi FCM v1 anahtarını Expo’ya bağlamak, ardından `push-dispatch`, secret/Vault ve Cron kurulumudur. Gerçek push henüz kurulmadı/doğrulanmadı. 22 Kasım Git teslimi garson yönetimi kaynaklarını, ileri migration’ı, testleri ve güncel belgeleri `codex/qr-web-integration` dalında kapsar; mevcut Android kaynakları bu dalda korunur. APK ve yerel ayarlar Git dışında tutulur.

## Yerel çalıştırma

`mobile/` klasöründe çalıştırın.

```powershell
npm ci
Copy-Item .env.example .env.local
npm start
```

`.env.local` içine mevcut Supabase proje adresi ve publishable anahtarını girin. Garson için aşağıdaki migration ve hesap eşleştirmesi gerekir. Sunucu anahtarı ve personel parolası bu dosyaya yazılmaz.

Expo projesi 21 Kasım'da oluşturuldu. Proje kimliği `737eae3a-6750-4228-bf2e-168953643526`. Firebase projesi `dekas-dev`, Android paket adı `com.dekas.waiter`, uygulama adı Dekas Garson.

## Supabase mobil şeması

Mevcut `dekas-dev` projesine mobil ve garson yönetimi migration’ları SQL Editor üzerinden uygulandı; tekrar çalıştırılmaz. Yeni örnek ortamda sıra core → seed → `202611210001_mobile.sql` → `202611220001_waiter_management.sql` şeklindedir. Dosyalar kökteki `supabase/` altındadır; tam bağlantılar [kurulum rehberinde](../SUPABASE_SETUP.md). Mobil migration mevcut personel hesaplarını `staff` rolünde tutar ve eski açık çağrılar için atama yapar.

Supabase Authentication üzerinden ayrı bir garson hesabı oluşturun. Mevcut masaüstü personel hesabını garson rolüne çevirmek, o hesabın masaüstü erişimini kaldırır. Aşağıdaki örnekte gerçek Auth kullanıcı UUID'sini kullanın.

```sql
insert into public.memberships(restaurant_id,user_id,role,waiter_id)
values (
  '10000000-0000-4000-8000-000000000001',
  '<GARSON_AUTH_USER_UUID>'::uuid,
  'waiter',
  'ali'
);
```

Başlangıç seed garsonları `ali`, `can`, `ece`, `mehmet`. Canlı test ortamına ayrıca `ahmet` profili eklendi. Bir garsona bir hesap bağlanabilir. Mobil uygulama kimliği sunucudan alır ve yalnız atanmış aktif görevleri gösterir. Garson `pending` siparişi onaylar, `ready` siparişi servis edildi olarak işaretler ve kendi masasının çağrısını kapatır.

## Android APK

Node/Expo paket sürümleri kilit dosyasında tutulur. Yerel üretim için Android SDK ve JDK 21 kullanıldı.

```powershell
npm run prebuild:android
Set-Content -Encoding ASCII android/local.properties 'sdk.dir=C:/Users/armin/AppData/Local/Android/Sdk'
Set-Location android
.\gradlew.bat :app:assembleRelease '-Dorg.gradle.java.home=C:/Program Files/Android/Android Studio/jbr' '-PreactNativeArchitectures=arm64-v8a,x86_64' '-Pandroid.enableMinifyInReleaseBuilds=false' '-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=1024m' --max-workers=4
```

Çıktı `android/app/build/outputs/apk/release/app-release.apk`. Expo'nun yerel test imzasını kullanır. Telefon kurulumu ve Google Play için kalıcı imzalı yayın ayrı doğrulanır. Windows'ta C++ nesne yolları `plugins/withShortCmakePaths.js` ile 250 karakter sınırına göre kısaltılır. `android/` üretilen dosyaları Git dışında tutulur.

## Firebase ve Expo push kurulumu

Firebase konsolunda `dekas-dev` projesine `com.dekas.waiter` Android uygulaması kaydedildi. Android yapılandırmasını indirip `mobile/google-services.json` olarak kaydedin ve yerel ortam dosyasına aşağıdaki satırı ekleyin.

```dotenv
GOOGLE_SERVICES_JSON=./google-services.json
```

Bu değişiklikten sonra Android projesini yeniden üretip APK'yi tekrar derleyin. Push için Firebase FCM v1 hizmet hesabı anahtarının Expo projesinin Android push credentials bölümüne eklenmesi gerekir. Bu sunucu anahtarı Git'e ve APK içine konulmaz. EAS bulut derlemesinde Android istemci yapılandırması bir dosya ortam değişkeniyle sağlanabilir.

Uygulamada Hesap → Bildirimleri etkinleştir ile Android bildirim iznini verin. Uygulama, seçili restoran profili için push tokeni kaydeder. Profil değişince cihaz aboneliği değişir. Çıkış verileri ve işlem yetkisini hemen temizler. Çevrimdışı çıkışta sunucu cihaz kaydı kapatılamazsa kullanıcıya durum gösterilir ve sonraki girişte cihaz yeniden bağlanır. Bu arada eski bildirim metni genel görev bilgisidir, sipariş ayrıntılarına erişim oturum ve sunucu yetkisiyle doğrulanır.

## Sunucu göndericisi

`supabase/functions/push-dispatch` yalnız sunucuda çalışır. Rastgele güçlü bir `PUSH_DISPATCH_SECRET` hazırlayıp Supabase Edge Function secret olarak ekleyin. Expo push erişim koruması etkinse `EXPO_ACCESS_TOKEN` da gerekir. Supabase'in sunucu anahtarı yalnız Edge Function ortamında kullanılır.

```powershell
npx supabase functions deploy push-dispatch --project-ref <SUPABASE_PROJECT_REF>
```

`supabase/config.toml` içindeki `verify_jwt=false` ayarı özel Bearer secret kontrolüyle birlikte kullanılır. Fonksiyon yanlış veya eksik secret için 401 döndürür.

Supabase Vault içinde `dekas_push_url` ve `dekas_push_secret` değerlerini oluşturun. URL, dağıtılan `push-dispatch` fonksiyonunun adresidir. Secret fonksiyon ortamındaki değerle aynı olmalı. Ardından `supabase/mobile-schedule.sql` ile 10 saniyelik Cron işi hazırlanır. Cron kullanımının proje limitleri kurulumda kontrol edilir.

Gönderici aynı veritabanı işlemiyle oluşturulan olayları işler. Expo ticket ve daha sonra receipt ayrı takip edilir. Tamamlanan görevlerin receipt kontrolü sürer. Eski cihaza ait hata, yeni kullanıcıya bağlanmış tokeni kapatamaz. Gönderim yanıtının kaybında tekrar bildirim gelebilir. Bir bildirimin kabulü görevin görüldüğü olarak kaydedilmez.

## Doğrulama

Kök klasörde `npm test`, mobil klasörde `npm run typecheck` ve `npm run export:android` çalıştırılır. SQL testleri gerçek PostgreSQL motorlu PGlite üzerinde çalışır. Expo HTTP uçları testte kontrollü yanıtlarla sınanır.

Fiziksel telefonda denenecek akış QR siparişi → mobil onay → mutfakta hazırlanma → hazır bildirimi → servis edildi. Çağrı bildirimi, arka plandaki/kapalı uygulamaya teslim, izin reddi, hesap/profil değişimi ve bağlantı geri dönüşü ayrıca kontrol edilir. Yeni mobil migration, canlı bildirim göndericisi ve fiziksel Android sonuçları tamamlanınca proje kontrol listesine kaydedilir.

## Kaynaklar

- [Expo push kurulumu](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Expo FCM v1 kimlik bilgileri](https://docs.expo.dev/push-notifications/fcm-credentials/)
- [Expo ticket ve receipt davranışı](https://docs.expo.dev/push-notifications/sending-notifications/)
- [Supabase React Native Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native)

## 21 Kasım APK ve fiziksel giriş kaydı

Güncel paket `release/Dekas-Garson-0.1.1.apk`, versionCode 2, 44.607.640 bayt. arm64-v8a ve x86_64 içerir. Önceki paketle aynı Android test imzası apksigner ile doğrulandı. R8 küçültme yerel test derlemesinde kapalıdır.

SHA256 `1F4FCA7139A0B87B021C9F66C06E893F1281C09E06D91231D4A62EF8A6A3123E`.

63 test, mobil/worker tip kontrolü, Android JavaScript export, APK derlemesi, masaüstü ve müşteri web üretim derlemeleri geçti. Mobil migration gerçek test projesine uygulandı ve anonim mobil/işçi API erişimi reddedildi.

Mehmet hesabında invalid_credentials görüldü. Kullanıcının yeni Ahmet Auth hesabı, ahmet garson kaydına bağlandı. Kullanıcı fiziksel Android telefonda 0.1.1 uygulamasına Ahmet hesabıyla başarıyla giriş yaptı. Mobil sipariş/onay/servis ve push akışları fiziksel telefonda henüz tamamlanmadı.

Sıradaki adım FCM v1 hizmet hesabı anahtarını Expo Android credentials bölümüne eklemek. Sonra push-dispatch fonksiyonu, server secret, Vault ve Cron kurulacak. Ardından Ahmet hesabıyla gerçek sipariş ve arka plan/kapalı uygulama bildirimleri test edilecek.

21 Kasım’da kullanıcı belgelerin güncellenmesini, kaynakların pushlanmasını ve durulmasını istedi; bu gönderim tamamlandı. 22 Kasım’da manuel atama/silme isteğiyle geliştirmeye devam edildi. Geçici APK indirme sunucusu kapatılmıştı; yeniden açıldığı varsayılmamalı. Yerel ortam dosyaları, Firebase Android yapılandırması, APK ve üretilen Android dizini Git dışında tutulur. Yeni klonda bu yerel ayarlar hazırlanıp paket tekrar derlenir. Expo fingerprint/minimatch üzerinden kaydedilen üç orta düzey bağımlılık uyarısı için bu belge güncellemesinde yeniden tarama yapılmadı.

## 1 Aralık 2026 — kullanıcı testleri

1 Aralık 2026: kullanıcı üç temel testin başarılı olduğunu bildirdi: Ahmet’e manuel masa atama ve Android’de görüntüleme, başka garsona devir ve geri atama, deneme garsonunu silerek otomatik masa dağıtımı. Açık sipariş/çağrı devri, geçmiş kayıtlar, silinen profilin erişimi ve son aktif garson koruması ayrı ayrı fiziksel olarak doğrulanmadı. FCM v1/Expo ve Supabase push altyapısı henüz tamamlanmadı.

## 1 Aralık — canlı push ve yerel QR güncellemesi

1 Aralık 2026: Firebase FCM v1 anahtarı Expo’da `com.dekas.waiter` uygulamasına atandı; `push-dispatch` canlı `dekas-dev` projesine dağıtıldı, secret ve Vault kayıtları oluşturuldu, 10 saniyelik Cron (jobid 1) çalıştı ve HTTP 200 kullanıcı tarafından doğrulandı. Android bildirim cihazı etkin kaydedildi. Kullanıcı yeni sipariş, servise hazır, garson çağrısı ve uygulama kapalıyken push testlerinin tamamının çalıştığını bildirdi. Mobil onay/servis ve diğer ayrıntılı kontroller ayrıca doğrulanmayı bekler.

Yerel QR testi sırasında Wi-Fi adresi 192.168.1.169’dan 192.168.1.107’ye değişmişti. Yeni kaynakta masaüstü QR açarken güncel özel IPv4 adresini seçer (Wi-Fi öncelikli), Next.js başlatılırken yerel özel IPv4 adreslerini izin listesine alır. Adres değişince web geliştirme sunucusunu yeniden başlatıp QR’ı tekrar açmak gerekir; eski basılı QR ve kalıcı HTTPS yayın bu çözümün kapsamı dışındadır. Fiziksel yeni paket testi bekler.

1 Aralık 2026: Android Hesap ekranı bildirim durumu için `enabled`, `disabled`, `checking`, `error` ayrımı kaynakta eklendi. Android izni ve etkin cihaz kaydı doğrulanınca yeşil “✓ Bildirimler etkin” gösterilir; izin yoksa etkinleştirme, hata varsa tekrar deneme görünür. Profil/oturum değişimlerinde durum sıfırlanır ve eski kayıt yanıtı etkisiz kalır. 0.1.2 (versionCode 3) kaynak sürümü hazır, 81 test ve mobil tip kontrolü geçti. Asistan ortamında Gradle önbelleği erişimi engellendi; kullanıcı kendi PowerShell oturumunda derlemeyi başarıyla tamamladı. APK `release/Dekas-Garson-0.1.2.apk` (44.608.976 bayt), versionCode 3, paket adı `com.dekas.waiter`, önceki sürümle aynı test imzası doğrulandı. SHA256 `0CBD88CAAB12032E73FD006F1A68D8A63CE68B0DB3C68805D7271138DD5B3C9E`. 0.1.1 korunuyor; fiziksel ekran ve push regresyon testi bekliyor.

## 1 Aralık — onaylanan marka kimliği

1 Aralık 2026: Kullanıcı turuncu d monogramı, servis kapağı ve onay işaretinden oluşan Dekas logosunu onayladı. Vektör ana simge `assets/brand/mark.svg`, Windows ICO ve web/Android türevleri eklendi; masaüstü giriş/kenar menüsü, QR müşteri ana sayfası/menü başlığı, favicon, Android giriş/profil/başlık ve launcher/adaptive/splash/bildirim simgeleri güncellendi. Android kaynak sürümü 0.1.3 (versionCode 4); native prebuild tamamlandı. Kullanıcı kendi PowerShell oturumunda derlemeyi başarıyla tamamladı; `release/Dekas-Garson-0.1.3.apk` (44.628.898 bayt), versionCode 4, `com.dekas.waiter` ve 0.1.2 ile aynı test imzası doğrulandı. SHA256 `E938EA24722F7A0B7B90A03D26D0EFFFA86B6B6207597AEAF2D77E338FB30CBA`. Fiziksel logo/bildirim durum ekranı ve push regresyon testi bekler. Windows logo test paketi `release/brand-20261201/Dekas-win32-x64/Dekas.exe` önceki Electron ikilileri ve yeni arşivle oluşturuldu; EXE içindeki ikon kaynakları doğrulandı, fiziksel açılış bekliyor. 81 test, masaüstü/web üretim derlemeleri ve mobil tip kontrolü geçti. Önceki EXE/APK korundu.
