# Android Waiter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Android garson uygulaması, dar yetkili sipariş onayı/servis/çağrı işlemleri ve sunucudan push teslimi.

**Architecture:** Ayrı Expo paketi Supabase Auth ve garson RPC'lerini kullanır. İleri yönlü migration mevcut personel API'sini koruyarak rolleri ve transactional bildirim kuyruğunu ekler. Edge Function kuyruğu Expo Push Service üzerinden işler.

**Tech Stack:** React Native, Expo, TypeScript, Supabase PostgreSQL/Auth/Edge Functions, Vitest/PGlite.

**Spec:** docs/superpowers/specs/2026-11-21-android-waiter-design.md (kullanıcı 21 Kasım'da geliştirmeyi onayladı).

## Global Constraints

- Türkçe, turuncu-beyaz açık ve turuncu-gri koyu tema.
- Garson yalnız atanmış aktif görevlerini görür ve pending→queued, ready→served, çağrı kapatma işlemlerini yapar.
- İnternet kesilince işlemler durur. Geç gelen oturum yanıtları temizlenen veriyi geri getiremez.
- Eski migration yeniden uygulanmaz. Yeni migration mevcut staff hesaplarını korur.
- Gerçek push Firebase/Expo ayarları ve Android cihaz testiyle ayrıca doğrulanır.

## Review Focus

- Aynı masanın önceki siparişleri yeni garsona sızmamalı.
- Garson eski staff RPC'siyle geniş yetki alamamalı.
- Çağrı tek başına atama almalı ve son servis açık çağrının atamasını silmemeli.
- Cihazın hesap/restoran değişimi eski push teslimini geçersiz kılmalı.
- Çıkış veya bağlantı kaybı sırasında geç gelen yanıt işlem düğmelerini açmamalı.

### Task 1: Garson API ve atama yaşam döngüsü

**Files:** supabase/migrations/202611210001_mobile.sql; tests/mobile-database.test.ts.
**Interfaces:** waiter_profiles() → profiles; waiter_snapshot(p_restaurant uuid) → {restaurantId,restaurantName,waiter,tables,orders,calls}; waiter_command(p_restaurant uuid,p_command jsonb) → snapshot. Komutlar approve/serve/resolveCall ve id/expected alanları.

- [x] Üyelik/rol/atama/durum geçişi ve çağrı yaşam döngüsü testlerini yaz, eksik API nedeniyle başarısızlığı gör.
- [x] Yeni migration ile role/waiter_id, scoped RPC'ler ve güvenli staff erişim kontrolünü ekle.
- [x] Atamayı açık sipariş veya çağrı varken koru ve atanmamış çağrıları aktif garsona dağıt.
- [x] `npm test` komutunu çalıştır. Beklenen tüm mevcut ve mobil SQL testlerinin geçmesi.

### Task 2: Cihazlar ve kalıcı push teslimi

**Files:** aynı migration; supabase/functions/push-dispatch/index.ts; supabase/functions/push-dispatch/worker.ts; tests/push-worker.test.ts; supabase/mobile-schedule.sql.
**Interfaces:** register_waiter_device(p_restaurant,p_installation,p_token), unregister_waiter_device(p_installation), claim_push_jobs(p_limit), finish_push_job(...), claim_push_receipts(...). İşçi runPushWorker(client,fetcher) → işlem sayıları.

- [x] Cihaz sahipliği, eski atama iptali, kiralama, tekrar ve worker yanıt testlerini yazıp başarısızlığı gör.
- [x] Olayları transaction içinde kuyrukla. Üyelik, atama, cihaz sahipliği sürümü her claim'de doğrulansın.
- [x] Edge Function sunucu kimliğiyle işlesin. Expo ticket/receipt ve DeviceNotRegistered ele alınsın.
- [x] `npm test` ile SQL ve worker testlerinin geçtiğini doğrula.

### Task 3: Expo mobil istemci

**Files:** mobile/package.json, mobile/app.config.ts, mobile/App.tsx, mobile/src/{api,types,notifications,useWaiter,theme}.ts(x), mobile/.env.example, mobile/eas.json; tests/mobile-state.test.ts.
**Interfaces:** useWaiter oturum/profil/snapshot/online/busy/error ve login/logout/selectProfile/command döndürür. Mobil RPC biçimi Task 1'deki sözleşmedir.

- [x] Oturum nesli ve bağlantı durumunun geç yanıtları engellemesini test edip başarısızlığı gör.
- [x] Expo uyumlu paketleri kur. Giriş, profil, görevler, masalar ve hesap ekranlarını oluştur.
- [x] Bildirim izni/token kaydı/hesap değişimi ve bildirime dokununca yetkili yenilemeyi bağla.
- [x] `npm --prefix mobile run typecheck` ve Android JS export çalıştır. Beklenen tip hatası olmaması ve bundle oluşması.

### Task 4: Paket, doğrulama ve teslim

**Files:** mobile/README.md; proje bağlam/ilerleme/kontrol listesi.

- [x] `npm test`, `npm run build`, `npm run web:build` çalıştır ve sonuçları kaydet.
- [x] Yerel Android SDK/JDK ile APK oluşturmayı dene. Dış bağımlılıkları ve gerçek cihaz/push sınırlarını kaydet.
- [x] Tüm değişikliği bağımsız incelet, önemli bulguları düzelt ve ilgili testleri çalıştır.
- [x] Kaynak/derleme doğrulaması ile gerçek cihaz sonuçlarını ayrı kaydet. Kurulum adımlarını ve varsa APK yolunu teslim et.

## Uygulama kararları ve ilerleme

Mevcut özellik dalında çalışılacak. Önceki sohbetten kalan belge güncellemeleri korunacak. Kullanıcının geliştirmeye başlama talimatı planın bu sohbette uygulanması için yetkidir. Gerçek test ortamına migration ve push kurulumu, hazırlanmış kaynaklar doğrulandıktan sonra mevcut erişim imkanlarıyla değerlendirilecek.

### Doğrulama kaydı

63 test ve mobil tip kontrolü geçti. Worker tip kontrolü, Android JS export, masaüstü/web üretim derlemeleri ve Firebase yapılandırmalı APK derlemesi geçti. 0.1.1 (versionCode 2) test imzası doğrulandı. Altı önemli kod inceleme bulgusu regresyonlarla düzeltildi.

Canlı mobil migration uygulandı. Gerçek API'de anonim garson ve işçi çağrıları reddedildi. Mehmet hesabındaki invalid_credentials sonrasında kullanıcı ayrı Ahmet hesabı oluşturdu. Bu hesap yeni ahmet garson kaydına bağlandı ve kullanıcı fiziksel telefonda Ahmet profiliyle giriş yaptı.

FCM v1 anahtarının Expo'ya yüklenmesi ve Edge Function/secret/Vault/Cron kurulumu açık. Sonrasında fiziksel sipariş/onay/servis/çağrı ve arka plan push testi yapılacak. Kullanıcının talimatıyla belgeler ve kaynaklar Git'e gönderilip bu noktada durulacak.
