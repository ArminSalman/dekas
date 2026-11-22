# Garson atama ve silme

## Kapsam ve kararlar

Kullanıcı masaüstüne manuel garson atama ve garson silme istedi. Silme sırasında masaların otomatik dağıtılmasını seçti.

- Masa detayında aktif bir garson seçilerek boş veya görevli masa atanır/devredilir. Açık siparişler ve çağrılar aynı masa atamasını izler. Tamamlanmış siparişlerin garsonu korunur. Son görev bitince mevcut masa bırakma kuralı sürer.
- Garsonlar ekranında silme onayı gösterilir. Silinen garson listeden çıkar, yeniden aktifleştirilemez ve bu restorandaki garson üyeliği/cihaz bildirim kaydı kapatılır. Auth hesabı ve diğer restoran üyelikleri korunur.
- Masalar numara sırasıyla kalan aktif garsonlar arasında en az masalı kişiye dağıtılır. Eşitlikte sunucu kimlik, demo mevcut liste sırasını kullanır. Masası varken başka aktif garson yoksa işlem atomik olarak reddedilir. Bu son güvenlik kuralı uygulayıcı kararıdır.
- Geçmiş siparişleri korumak için silme veritabanında tarihli kaldırma olarak uygulanır. Ekipten gizlenen kayıt, eski siparişlerde adını korur. Demo da aynı davranışı saklar; eski yerel kayıtlar okunabilir.
- İşlemler yalnız yetkili restoran personelince, bağlantı açıkken yapılır. Manuel devir eski atamayla çakışırsa yenileme istenir. Sunucu restoran kilidi altında tek işlem uygular.
- Devir yeni görev bildirimlerini üretir. Bir masa A → B → A dönerse yeni bildirim kaydı üretilir ve eski atamanın işleri yeniden geçerli olmaz. Gerçek push kurulumu ayrı, bekleyen iştir.

## Yaklaşımlar

Masaları önce elle devretmek ve silmede otomatik dağıtmak değerlendirildi. Kullanıcı otomatik dağıtmayı seçti. Geçmişe bağlı fiziksel satır silmek yerine kaldırma kaydı kullanılması uygulayıcı kararıdır; sipariş geçmişi ve ilişkiler korunur.

## Sınırlar ve teslim

Mevcut React/TypeScript, demo ve Supabase RPC yapısı kullanılır. Yeni ileri migration hazırlanır; uygulanmış SQL dosyaları değiştirilmez. Garson ekleme, Auth hesabını tümden silme ve kalıcı bölge/vardiya dağıtımı bu değişikliğin kapsamı dışındadır. Testler, masaüstü derlemesi ve bağımsız inceleme tamamlanır. Bulut migration ve yeni Windows paketinin durumu ayrıca açıkça bildirilir.
