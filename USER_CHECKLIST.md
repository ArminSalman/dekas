# Dekas — kullanıcı kontrol listesi

Güncelleme: 22 Kasım 2026. İşaretli kontrollerde kullanıcı doğrulaması veya gözlenen arayüz testi belirtilir; diğerleri bekler.

## 1. Şimdi kontrol edilebilen QR menü önizlemesi

Proje klasöründe PowerShell aç:

```powershell
npm run web:dev
```

[Örnek menüyü aç](http://localhost:3000/preview). Ana karşılama sayfası: [localhost:3000](http://localhost:3000).

- [ ] `dekas` logosunun, `İyi ki geldiniz` başlığının ve ana sayfa başlığının sonunda dekoratif nokta yok.
- [ ] Turuncu-beyaz ve turuncu-gri temalarda yazılar rahat okunuyor.
- [ ] Telefon genişliğinde ürünler, kategori düğmeleri ve adet kontrolleri rahat kullanılıyor; yatay taşma yok.
- [ ] Kategori seçimi doğru ürünleri gösteriyor; adet artırma/azaltma ve sepet toplamı doğru.
- [ ] Sayfanın altındaki sepete ve sipariş düğmesine ulaşmak rahat. Gerekirse sabit sepet düğmesi için geri bildirim ver.
- [ ] Sipariş gönderme ve garson çağırma önizleme açıklamasını gösteriyor; gerçek istek gönderildiği izlenimi oluşmuyor.

Bu önizleme için Supabase hesabı gerekmez. Gerçek sipariş durumları bu sayfada oluşmaz.

## 2. Şimdi kontrol edilebilen Windows yerel demo

Ayrı bir PowerShell penceresinde:

```powershell
npm run desktop:dev
```

Supabase URL/anahtar/restoran değişkenleri tanımlı değilken yerel demo açılır. Eksik tanımlandıysa yapılandırma hatası; tam tanımlandıysa personel girişi beklenir. `release/Dekas-win32-x64/Dekas.exe` 21 Kasım’da güncel Supabase bağlantılı paketle yenilendi. Eski yerel demo anlatımını denemek için bağlantı değişkenleri olmadan kaynak sürümü çalıştır; mevcut EXE yetkili personel girişi ister.

- [ ] Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar arasında geçiş rahat.
- [ ] Logo noktasız; yazı büyüklükleri, masa kartları ve düğmeler uygun.
- [ ] Bir masaya deneme siparişi ekleniyor; garson otomatik atanıyor.
- [ ] Doğrudan mutfak modunda sipariş mutfağa geliyor ve hazırlanıyor → hazır → servis edildi akışı tamamlanıyor.
- [ ] Önce personel onayı modunda yeni sipariş onay bekliyor; onaylandıktan sonra mutfağa geliyor. Eski siparişlerin durumu ayar değişince değişmiyor.
- [ ] Masanın son siparişi servis edilince masa boşalıyor. Aktif masası olan garson pasife alınamıyor.
- [ ] Açık/koyu tema ve yeniden açınca yerel kayıtların korunması çalışıyor.
- [ ] Ayarlardaki bağlantı kesintisi simülasyonu işlemleri durduruyor; bağlantı açılınca işlemler devam ediyor.

## 3. Supabase kurulduktan sonra yapılacak gerçek bağlantı kontrolü

Önce [Supabase kurulum rehberini](SUPABASE_SETUP.md) uygula: proje, migration/seed, personel hesabı ve restoran üyeliği; ardından kök ve web klasöründeki ortam ayarları. İki uygulamayı yukarıdaki komutlarla ayrı terminallerde çalıştır.

- [x] Personel hesabıyla doğru restoran ve 12 masa geliyor (gerçek Auth/API arayüz testi).
- [x] Üyeliği olmayan gerçek hesabın restoran snapshot erişimi reddedildi; doğru yetki mesajı gözlendi.
- [x] İkinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımı (21 Kasım, kullanıcı doğrulaması).
- [ ] Masa seçip **Seçili masanın QR kodu** ile açılan bağlantı doğru masayı gösteriyor. İkinci masayı da ayrı test et.
- [x] Fiziksel telefonda menü/sipariş çalışıyor (kullanıcı doğrulaması); yeni Masa 1 burger siparişi 320 TL ile personel ekranında görüldü.
- [x] Doğrudan ve personel onaylı akışlar gerçek bağlantıda servis edildi durumuna ulaştı; müşteri durumu yenilendi (iki masa, tarayıcı testi).
- [x] Garson çağrısı personel arayüzünde göründü ve kapatıldı; kullanıcı telefondan çağrının çalıştığını da doğruladı. Android bildirimi henüz yok.
- [x] Kullanıcı telefon ve personel ekranında bağlantı kesintisi/geri dönüşün çalıştığını bildirdi; telefondan geri dönüş sonrası yeni sipariş ulaştı.
- [x] Gerçek API ile yanıt kaybı fetch sınırında enjekte edilerek aynı kimlikle tekrarın aynı kayda döndüğü doğrulandı; kalıcı istek kaydı da yeniden açılarak denendi. Tarayıcı/OS yanıt kaybı ayrıca otomatik denenmedi.
- [ ] Çıkış yapınca personel ekranı kapanıyor; yeni girişte sunucudaki veriler geliyor.

Telefon için QR adresinde `localhost` kullanma; aynı ağdaki bilgisayarın web adresi veya yayınlanmış HTTPS adresi gerekir. Ayrıntılar kurulum rehberinde. Fiziksel telefon ve temel gerçek Auth/API testi yapıldı. Güncel EXE’de gerçek giriş, masa QR görüntüleme ve telefondan doğru masaya sipariş alımı doğrulandı. Yeni EXE’de servis ve bağlantı kesintisi/geri dönüş kontrolleri kullanıcı tarafından doğrulandı. Kullanıcı ikinci gerçek restoranla oturum açmış hesapların okuma/yazma ayrımını da yaptığını doğruladı (21 Kasım).

## Önceki otomatik doğrulamalar

Son bağlantı geliştirmesinde 21 birim/SQL testi, masaüstü ve web üretim derlemeleri, Electron demo testi ve yerel QR–SQL–masaüstü testi geçti. Yerel entegrasyonda Auth/PostgREST taşıması taklit edildi. Makbuzun ilk hata sonrası kurtarılması, geciken eski yanıtın yeni siparişi ezmemesi, çift gönderim koruması ve bağlantı dönüşü kontrol edildi. 20 Kasım’daki LAN geliştirme ayarı düzeltmesinden sonra 21 test yeniden geçti.

Geri bildirimi ekran adı + yaptığın işlem + beklediğin sonuç + gördüğün sonuç şeklinde iletebilirsin. Anahtar veya parola paylaşman gerekmez.

21 Kasım doğrulaması: yetki/ağ hatası ayrımı için beş yeni test dahil 26 test geçti; masaüstü ön yüz derlemesi başarılı. Gerçek yetkisiz hesap ekranı da kontrol edildi. Ayrıntılı test kapsamı entegrasyon planında.

- [x] Kullanıcı yeni EXE’nin QR kodunu telefondan okuttu; gönderdiği siparişin EXE’de doğru masaya düştüğünü doğruladı (21 Kasım).
- [x] Yeni EXE’de servis akışı ve bağlantı kesintisi/geri dönüş (21 Kasım, kullanıcı doğrulaması).

## Android garson uygulaması

Kurulum bilgileri [mobil rehberde](mobile/README.md). Yerel SQL/bildirim/bağlantı testleri ve mobil tip kontrolü geçti. Aşağıdaki kontroller gerçek sunucu ve cihaz içindir.

- [x] Yeni mobil migration Supabase test projesine uygulandı (kullanıcı doğrulaması ve anonim API erişim kontrolü).
- [x] Ayrı test hesabı Mehmet garson profiline bağlandı; kullanıcı sorgu sonucunu paylaştı.
- [x] Fiziksel Android telefonda Ahmet hesabıyla giriş ve profilin açılması.
- [ ] Atanmış masa ve görevlerin fiziksel telefonda uçtan uca kontrolü.
- [ ] QR siparişi mobilde onaylanıp mutfağa ulaşıyor.
- [ ] Mutfakta hazır yapılan sipariş mobilde servis edildi olarak kapatılıyor.
- [ ] Garson çağrısı doğru garsona ulaşıyor ve kapatılıyor.
- [ ] İnternet kesilince işlemler duruyor, geri gelince güncel görevler geliyor.
- [ ] Bildirim izni reddi ve sonradan izin verme çalışıyor.
- [ ] Expo FCM v1 anahtarı, sunucu göndericisi ve zamanlayıcı kuruldu.
- [ ] Fiziksel Android'de uygulama arka plandayken/kapalıyken push geliyor.
- [ ] Çıkış/profil değişimi önceki görevleri temizliyor; eski bildirime dokunmak erişim açmıyor.
