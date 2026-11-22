# Dekas Android garson uygulaması

21 Kasım 2026. Kullanıcı tasarımı onaylayıp geliştirmeye başlama talimatı verdi. Uygulama durumu proje planında tutulur.

22 Kasım kapsam notu: Bu belgede ilk Android aşaması için kapsam dışında bırakılan manuel masa devri, kullanıcının sonraki isteğiyle Windows personel ekranına eklendi. Garson silmede otomatik dağıtım da aynı değişikliktedir. Ek kararlar ve davranışlar [garson yönetimi tasarımında](2026-11-22-waiter-management-design.md) kayıtlıdır; Android’de yönetim ekranı eklenmedi, mevcut profil/görev ekranı sunucudaki atamayı izler.

## Amaç ve kabul edilmiş kapsam

Windows ve QR sistemiyle aynı Supabase verisini kullanan Android garson uygulaması hazırlanacak. Garson atanmış masalarını, siparişlerini ve çağrılarını takip edecek. Siparişler ve çağrılar ilgili garsonun telefonuna bildirim olarak ulaşacak. Kullanıcı Android aşamasına geçilmesini ve garsonun telefondan bekleyen siparişleri de onaylayabilmesini istedi.

Windows EXE servis/bağlantı testleri ve ikinci restoran erişim ayrımı kullanıcı tarafından doğrulandı. Bu tasarımdaki mobil yetki ve bildirim testleri yeni eklenecek davranışları kapsar.

Turuncu-beyaz açık tema, turuncu-gri koyu tema, Türkçe metinler ve dokunmatik kullanım korunur. İnternet kesilince işlemler durur. Kamera sonraki aşamadadır.

## Yaklaşım

Proje planındaki React Native + Expo yaklaşımı öneriliyor. Mevcut React/TypeScript bilgisi, Supabase istemcisi ve veri temsilleri bu yaklaşımı destekliyor. Android uygulaması `mobile/` altında bağımsız paket ve kilit dosyasıyla tutulacak. Masaüstü ve Next.js bağımlılıkları mobil pakete taşınmayacak. Uygun saf TypeScript tipleri ve hata sınıflandırması paylaşılabilir.

Bildirimler `expo-notifications`, Expo Push Service ve Android FCM üzerinden gönderilecek. Sunucuda Supabase Edge Function ve kalıcı gönderim kuyruğu kullanılacak. Mobil ön yüz açıkken mevcut sistemle uyumlu üç saniyelik sorgulama yapılacak. Uygulama yeniden öne geldiğinde sunucudaki durum hemen okunacak.

Android'e özel Kotlin uygulaması ayrı bir arayüz ve istemci katmanı gerektirir. Projedeki React/TypeScript yapısını sürdürmek bu sürüm için önerilen uygulama kararıdır. Teknoloji ve aşağıdaki ayrıntılar tasarım onayına sunulan asistan tercihleridir.

## Mevcut koddan çıkan gereksinimler

- `memberships` yalnız restoran ile Auth hesabını eşleştiriyor. `waiters` tablosunda Auth hesabı bağlantısı bulunmuyor.
- `staff_snapshot` bütün restoranın verilerini, `staff_command` bütün personel işlemlerini restoran üyelerine açıyor.
- `waiter_calls` masaya bağlı. Sipariş oluşmadan yapılan çağrı sırasında masaya garson atanmayabiliyor.
- Masa ataması bütün siparişler servis edilince temizleniyor. Açık çağrılar için yeni yaşam döngüsü tanımlanmalı.
- Canlı şemaya başlangıç migration'ı SQL Editor üzerinden uygulanmış. Mobil değişiklikleri ayrı, ileri yönlü migration ile eklenecek.

## Hesaplar ve sunucu yetkileri

`memberships` içine varsayılanı `staff` olan `role` ve nullable `waiter_id` eklenecek. `waiter` rolünde `waiter_id` zorunlu olacak ve aynı restorandaki garsona foreign key ile bağlanacak. Bir restoran/garson için bir hesap bağlanabilecek. Mevcut hesaplar migration sonrasında `staff` olarak çalışmaya devam edecek.

Garson hesabı ve üyelik eşleştirmesi ilk sürümde Supabase üzerinden örnek SQL ile hazırlanacak. Kendi kendine kayıt ve hesaptan garson seçerek yetki edinme akışı eklenmeyecek. Kullanıcı birden fazla restorana bağlıysa yalnız bağlı olduğu garson profillerinden birini seçebilecek. Mobil için uygun profil yoksa açıklama gösterilecek.

Garson uç noktaları kullanıcı kimliğini `auth.uid()` üzerinden alacak. İstemciden gönderilen garson kimliği yetki kaynağı olmayacak. Yeni profil/snapshot/komut RPC'leri yalnız eşleşen restoran, aktif garson ve atanmış masa verilerini döndürecek. QR tokenleri mobil snapshot'a alınmayacak.

Mobil snapshot aktif görevleri gösterecek. Sipariş hem mevcut masa ataması hem siparişin garson kimliği ile eşleşecek. Önceki masa kullanımına ait servis edilmiş siparişler gösterilmeyecek. Servis işlemi başarılı olunca kullanıcıya sonuç bildirilecek ve görev aktif listeden kalkacak. Bu ilk sürümde sipariş geçmişi ekranı planlanmıyor.

Garson rolündeki hesap eski `staff_snapshot` ve `staff_command` üzerinden geniş yetki alamayacak. Bu fonksiyonlar ilgili restoran için `staff` rolünü kontrol edecek. Personel hesabı diğer restoranlarda bağımsız bir role sahip olabilecek. Yönetim ve mutfak personelinin mevcut API yanıt biçimleri korunacak.

Mobil işlemler aşağıdaki şekilde öneriliyor.

- Kendi masasındaki `pending` siparişi onaylayıp `queued` durumuna getirmek.
- Kendi masasındaki `ready` siparişi `served` durumuna getirmek.
- Kendi masasındaki açık garson çağrısını kapatmak.

Hazırlama aşamaları mevcut mutfak ekranından yürütülecek. Restoran yönlendirmesi ve diğer garsonların aktifliği mevcut personel ekranından yönetilecek. Her mobil işlem sunucuda üyelik, aktiflik, atama ve beklenen sipariş durumuyla doğrulanacak. Başka bir istemcinin değiştirdiği sipariş için uygulama güncel durumu okuyacak.

## Masa ve çağrı ataması

Yeni sipariş veya ilk açık garson çağrısı sırasında masa atanmamışsa mevcut en az aktif masalı garson kuralı kullanılacak. Eşitlikte garson kimliği sırası korunacak. Atama ve değişiklikler mevcut restoran satırı kilidi altında yapılacak.

Masanın ataması hem aktif sipariş hem açık çağrı kalmadığında kaldırılacak. Böylece son sipariş servis edildiğinde açık çağrı ilgili garsonda kalabilecek. Çağrı kapandıktan sonra aktif siparişler varsa masa ataması sürecek.

Aktif garson yoksa sipariş ve çağrı mevcut personel ekranında atama bekleyecek. Garson aktif edildiğinde aktif siparişi veya açık çağrısı bulunan atanmamış masalar değerlendirilecek. Geçici atama politikası bu değişiklik dışında korunacak. Elle devir arayüzü bu sürümün kapsamına eklenmiyor.

## Mobil ekranlar ve bağlantı

- Giriş ekranında e-posta ve parola, gerektiğinde yetkili restoran seçimi bulunacak.
- Ana ekranda garsonun masaları ve açık görevleri gösterilecek. Sipariş detayında ürünler, adetler, durum ve izin verilen işlem bulunacak.
- Çağrılar masaya ve geçen süreye göre gösterilecek. Garson çağrıyı tamamlayabilecek.
- Hesap bölümünde tema, bildirim izni durumu ve çıkış bulunacak.

Sunucudan başarılı okuma gelene kadar işlem düğmeleri açılmayacak. Bağlantı hatasında son görüntü yalnız uygulama belleğinde salt okunur tutulacak. Yetki reddinde, restoran değişiminde veya çıkışta önceki veriler temizlenecek. Bağlantı geri geldiğinde yeniden okunacak.

Komut yanıtı kaybolursa başarı varsayılmayacak, komut otomatik tekrar edilmeyecek ve güncel durum sorgulanacak. Eski oturum veya geç gelen yanıt yeni oturumun verilerini ezemeyecek. Çevrimdışı işlem kuyruğu eklenmeyecek.

Supabase oturumu mobil için uygun kalıcı depolamayla saklanacak. Auth yenilemesi uygulamanın öne/arkaya geçişiyle yönetilecek. Parola depolanmayacak. İlk kurulumda oturum için resmi Supabase React Native yaklaşımı esas alınacak.

## Bildirim teslimi

Bildirim olayları yeni sipariş, yeni çağrı ve siparişin servise hazır olmasıdır. Sunucu işlemiyle aynı transaction içinde olay kaydı oluşturulacak. Atama sonradan oluşursa ilgili güncel görev için bildirim olayı üretilecek. Bir olay, hedef kullanıcı ve cihaz için benzersiz teslim kaydıyla izlenecek.

Mobil uygulama Android bildirim kanalını ve iznini hazırlayacak. Bildirim izni verilmezse uygulama içindeki görevler kullanılabilecek ve izin durumu görülebilecek. Expo proje kimliği ve FCM ayarlarıyla alınan push tokeni oturum açmış kullanıcıya ve kuruluma bağlanacak. Kullanıcı çıkışında cihaz kaydı devre dışı bırakılacak. Aynı kurulum başka hesapla giriş yaptığında eski kullanıcı bağlantısı kaldırılacak.

Cihaz yalnız seçili restoran profili için bildirim alacak. Profil veya hesap değişimi eski bildirim aboneliğini ve bekleyen teslimleri geçersiz kılacak. Cihaz sahipliği sürümü her yeniden bağlamada değişecek. Önceki profile geri dönünce mevcut görevler snapshot ile okunacak, eski bildirimler topluca yeniden gönderilmeyecek. Bu davranış asistanın ilk sürüm tercihidir.

Sunucu çalışanı Supabase Cron üzerinden 10 saniyede bir çağrılan Edge Function olacak. Ücret/limit uygunluğu kurulumda doğrulanacak. Zamanlayıcı ve gizli bilgiler sunucu tarafında hazırlanacak. İşçi kiralama süresiyle kayıtları sahiplenerek eşzamanlı çalışmayı destekleyecek. Her gönderim ve tekrar öncesinde güncel üyelik, garson eşleşmesi, cihaz sahipliği ve görevin ataması kontrol edilecek. Güncelliğini kaybetmiş görevler elenecek.

Geçici ağ/servis hatalarında sınırlı ve gecikmeli tekrar yapılacak. Expo kabul yanıtı ve push receipt durumu ayrı saklanacak. `DeviceNotRegistered` sonucunda token devre dışı bırakılacak. Gönderim yanıtı kaybında tekrar bildirim ihtimali bulunur. Olay kimliği uygulama içindeki tekrarları birleştirmek için kullanılacak. Bildirimin kabul edilmesi veya telefona gösterilmesi görevin görüldüğü ya da tamamlandığı olarak kaydedilmeyecek.

Kilit ekranında genel görev mesajı gösterilecek. Payload görev kimliği ve restoran bağlamını taşıyacak. Bildirime dokununca oturum, restoran profili ve görev yetkisi sunucudan yeniden okunacak. Tamamlanmış veya başka garsona geçmiş görev güncel durumuyla gösterilecek. Bildirim gönderimi telefonun arka planda sorgulama yapmasına bağlı olmayacak.

Atama veya erişim sona ermişse eski bildirime dokunmak sipariş ayrıntılarını açmayacak. Uygulama görevin artık aktif listede olmadığını belirten genel bir mesaj gösterecek ve yetkili güncel listeye dönecek. Eski görev kimliği ayrıntı okuma yetkisi sağlamayacak.

## Teslim ve doğrulama

Kaynak teslimi mobil uygulama, ayrı migration, dar yetkili RPC'ler, bildirim çalışanı ve kurulumu içerecek. Android paket kimliği ilk test için `com.dekas.waiter` öneriliyor. Uygulama adı Dekas Garson olacak.

APK derlemesi için yerel Android SDK/JDK araç zinciri incelenecek. EAS bulut derlemesi gerektiğinde somut derleme yapılandırması hazırlanacak. Google Play yayını bu test teslimine dahil edilmeyecek. Gerçek push testi için Expo proje kimliği, Firebase yapılandırması ve FCM sunucu kimlik bilgilerinin hazırlanması gerekecek. Sunucu gizli anahtarları uygulamaya veya Git'e konulmayacak.

Yeni SQL testleri garsonlar/restoranlar arası erişimi, eski personel API'si üzerinden yetki aşımını, onay/servis geçişlerini, açık çağrı ile masa atamasını, cihaz sahipliğini ve bildirim kuyruğu tekrarlarını kapsayacak. Mevcut 26 test ve ilgili üretim derlemeleri çalıştırılacak. Mobil tip kontrolü ve Android paket derlemesi ayrı doğrulanacak.

Fiziksel Android kabul senaryosu giriş → atanmış masa → QR siparişi → mobil onay → mutfakta hazırlanma → hazır bildirimi → servis edildi akışıdır. Garson çağrısı, kapalı/arka plandaki uygulamaya push, izin reddi, hesap değişimi ve bağlantı geri dönüşü ayrıca sınanacak. Kaynak/yerel test sonuçları ile gerçek cihazda alınan sonuçlar ayrı kaydedilecek.

## Uygulayıcının tamamlayacağı ayrıntılar

Paket sürümleri Expo'nun kurulum anındaki desteklenen sürüm kümesinden seçilecek. Dosya adları, bileşen ayrımı ve işçi yeniden deneme sayıları bu davranış sözleşmesini koruyacak şekilde uygulayıcı tarafından belirlenecek. Varsayılan olarak görevler ilk ekranda, masalar ayrı sekmede gösterilecek. Bu yerleşim asistan önerisidir.

## Resmi kaynaklar

21 Kasım 2026 tarihinde kontrol edildi.

- [Expo push kurulumu ve geliştirme sürümü](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Expo gönderim, hata ve receipt davranışı](https://docs.expo.dev/push-notifications/sending-notifications/)
- [Supabase React Native Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native)
- [Supabase Edge Function zamanlama](https://supabase.com/docs/guides/functions/schedule-functions)
- [Supabase saniye aralıklı Cron işleri](https://supabase.com/docs/guides/cron)
