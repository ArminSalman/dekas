# Dekas — kullanıcı kontrol listesi

Güncelleme: 12 Kasım 2026. Kutular kullanıcının henüz kaydedilmemiş kontrolleridir; otomatik testlerin sonuçları değildir.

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

Supabase URL/anahtar/restoran değişkenleri tanımlı değilken yerel demo açılır. Eksik tanımlandıysa yapılandırma hatası; tam tanımlandıysa personel girişi beklenir. Eski `release/Dekas-win32-x64/Dekas.exe` ilk demo paketidir; son QR bağlantı kodu ve nokta düzenlemeleri için kaynak komutunu kullan.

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

- [ ] Personel hesabıyla giriş yapılınca doğru restoran ve masalar geliyor. Yetkisiz hesap restoran verisini göremiyor.
- [ ] Masa seçip **Seçili masanın QR kodu** ile açılan bağlantı doğru masayı gösteriyor. İkinci masayı da ayrı test et.
- [ ] Telefondan gönderilen sipariş doğru ürün, adet ve fiyatla doğru masada görünüyor; yaklaşık üç saniyelik sorgulama aralığına izin ver.
- [ ] Hem doğrudan mutfak hem personel onaylı akış gerçek bağlantıda tamamlanıyor; müşterinin son sipariş durumu yenileniyor.
- [ ] Garson çağrısı masaüstünde doğru masayla görünüyor; tamamlayınca listeden kalkıyor. Android bildirimi henüz yok.
- [ ] Bağlantı kesilince işlemler kapanıyor; geri gelince sunucu durumu yeniden okunuyor. Masaüstü örnek verilere dönmüyor.
- [ ] Sipariş gönderiminin yanıtı kaybolursa aynı sekmede yeniden deneme tek sipariş oluşturuyor. Bekleyen isteği çözmeden sekmeyi kapatma veya tarayıcı verisini silme; tekrar kimliği sekmede tutulur.
- [ ] Çıkış yapınca personel ekranı kapanıyor; yeni girişte sunucudaki veriler geliyor.

Telefon için QR adresinde `localhost` kullanma; aynı ağdaki bilgisayarın web adresi veya yayınlanmış HTTPS adresi gerekir. Ayrıntılar kurulum rehberinde. Fiziksel telefon, gerçek Supabase Auth/API ve paketlenmiş EXE ile bulut testi henüz yapılmadı.

## Önceki otomatik doğrulamalar

Son bağlantı geliştirmesinde 21 birim/SQL testi, masaüstü ve web üretim derlemeleri, Electron demo testi ve yerel QR–SQL–masaüstü testi geçti. Yerel entegrasyonda Auth/PostgREST taşıması taklit edildi. Makbuzun ilk hata sonrası kurtarılması, geciken eski yanıtın yeni siparişi ezmemesi, çift gönderim koruması ve bağlantı dönüşü kontrol edildi. Son nokta kaldırma değişikliği metin düzenlemesidir; ardından tam test paketi yeniden çalıştırılmadı.

Geri bildirimi ekran adı + yaptığın işlem + beklediğin sonuç + gördüğün sonuç şeklinde iletebilirsin. Anahtar veya parola paylaşman gerekmez.
