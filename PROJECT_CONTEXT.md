# Restoran ve kafe sistemi — proje bağlamı

Son güncelleme: 11 Kasım 2026.

Bu belge kullanıcı kararlarını kaydeder; tamamlanmış uygulamanın kanıtı değildir. Öneriler ile açık kararlar ayrı tutulmalıdır.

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

Sunucu sağlayıcısının gerçek kurulumu; kalıcı otomatik atama kuralları; onay rolü; kullanıcı hesapları ve işletme ayrımı; bildirim altyapısı; gerçek sunucuda yeniden bağlanma davranışı; kamera, model, veri ve donanım ayrıntıları.

## Plan ve çalışma durumu

[PROJECT_PLAN.md](PROJECT_PLAN.md) güncel sıra, teknoloji alternatifleri ve önerilen kontrolleri içerir. Teknoloji önerileri seçilmiş gereksinim sayılmaz.

İlk görüşmeler yalnızca fikir ve not kapsamındaydı. Kullanıcı daha sonra önerilen teknoloji setini denemeyi kabul etti, oluşturulan açık/koyu arayüz görselini beğendi ve ilk prototipin geliştirilmesini açıkça istedi. Güncel yetki ilk Windows masaüstü prototipini kapsar; sonraki QR, mobil ve kamera aşamalarının tamamlandığı anlamına gelmez.

## İlk masaüstü prototipi — 11 Kasım 2026

Electron + React + TypeScript + Vite ile yerel demo geliştirildi. Masalar, Siparişler, Mutfak, Garsonlar ve Ayarlar ekranları; örnek sipariş ekleme; açık/koyu tema; sipariş yönlendirme ayarı; yerel veri saklama bulunuyor. Gerçek sunucu, QR web sitesi, mobil uygulama, push bildirim ve kamera henüz bağlı değil.

Prototip için asistanın geçici uygulama kararları: en az aktif masası olan garsona atama, eşitlikte liste sırası; aktif masa atamasını koruma; bütün siparişleri servis edilince masayı boşaltma; varsayılan doğrudan mutfak akışı; ayar değişikliğini yalnızca yeni siparişlere uygulama. Bu kurallar nihai işletme politikası sayılmaz.

Deneme bağlantısı ve işletim sisteminin çevrimdışı sinyali işlem yapmayı engeller; gerçek sunucu sağlığı ölçülmez. Yerel veriyi korumak için uygulama tek örnek çalışır. Çalıştırma ve test bilgileri README.md içindedir. Mevcut durum sonraki çalışmalarda dosyalardan doğrulanmalı.
