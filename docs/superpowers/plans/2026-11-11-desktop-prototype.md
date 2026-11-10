# Dekas Desktop Implementation Plan

**Goal:** Beğenilen görsel üzerinden beş ekranlı çalışan Windows prototipi.
**Architecture:** React arayüzü, saf TypeScript sipariş motoru ve yerel demo saklama. Electron güvenli pencere kabuğu. Gerçek sunucu, QR, push ve kamera bu aşamada yok.
**Tech Stack:** Electron, React, TypeScript, Vite; Vitest ve Playwright/Electron ile doğrulama.
**Spec:** PROJECT_CONTEXT.md ve kullanıcının onayladığı açık/koyu arayüz görseli.

## Global Constraints
- Türkçe, dokunmatik, turuncu-beyaz ve turuncu-antrasit; Windows.
- Demo verileri açıkça etiketlenir; gerçek bağlantı veya bildirim iddiası yok.
- İşlem yönlendirme ayarı gelecekteki siparişleri etkiler.
- Bağlantı kesintisi simülasyonunda iş akışı değişiklikleri engellenir.

## Implementation rulings
- Uygulama başlangıcında taban commit bulunmadığından kullanıcı klasöründe çalışıldı; ayrı worktree oluşturulmadı. Sonraki açık GitHub talebiyle kaynaklar ve belgeler commit edilip private depoya gönderildi.
- Kullanıcının teknoloji, görsel ve başlama onayı uygulanır; tekrar plan onayı istenmez.
- Geçici atama: en az aktif masası olan aktif garson, eşitlikte listedeki sıra. Aktif masa ataması korunur; tüm siparişler servis edilince masa boşalır.
- Demo verileri yerelde saklanır. Sunucu bağlantısı yerine açıkça belirtilmiş kesinti simülasyonu bulunur; işletim sisteminin çevrimdışı sinyali de yazmayı engeller.

## Review Focus
Onay bekleyen siparişin mutfağa erken gitmesi; aynı masaya ikinci siparişte atamanın değişmesi; çevrimdışı değişiklik; bozuk yerel veri; geçersiz durum geçişi.

## Tasks
- [x] 1. `src/domain.ts`, `tests/domain.test.ts`: createOrder(state, tableId, items, id, now), transitionOrder(state,id), setWaiterActive. Önce testler: yönlendirme, atama, boş sepet, müsait garson yok, geçiş ve offline; sonra uygulama. `npm test` yeşil.
- [x] 2. `src/App.tsx`, `src/styles.css`, `src/storage.ts`: masalar, siparişler, mutfak, garsonlar, ayarlar; sepet dialogu, tema, filtre, kayıt kurtarma. Ekran sözleşmesi domain State.
- [x] 3. `electron/main.cjs`, `tests/desktop-smoke.cjs`: paketlenmiş içerik, gezinme engeli, sandbox, Electron üzerinden tam kullanıcı akışı ve tema ekran görüntüleri. `npm run build`, `npm run test:desktop` başarılı.
- [x] 4. Windows taşınabilir paket, README ve karar kayıtları; bağımsız kod incelemesi ve bulguların giderilmesi.


## Doğrulama kaydı

- Dokuz mantık testi geçti; üretim derlemesi başarılı.
- Kaynaktan Electron ve paketlenmiş Dekas.exe testleri geçti: iki tema, ikinci örnek koruması, sipariş oluşturma/onay/mutfak/servis, çevrimdışı engeli, kalıcılık, garson ekranı ve 1024 piksel düzen.
- Bağımsız incelemedeki ikinci örneğin veri ezmesi bulgusu testle yeniden üretildi; tek örnek kilidiyle giderildi ve tekrar test edildi.
- Ek geliştirme modu kontrolünün sonucu oturum kesintisi nedeniyle alınamadı. Bu, test edilmiş paketlenmiş uygulamadan ayrı bir kontroldür.
- Kullanıcının GitHub talebiyle [ArminSalman/dekas](https://github.com/ArminSalman/dekas) private deposu oluşturuldu; `807cafd` ilk commit'i `master` dalına Git ile push edildi. Yerel ve uzak commit eşleşmesi doğrulandı.
- GitHub gönderimi öncesi dokuz mantık testi ve üretim derlemesi yeniden başarılı çalıştı. Yalnız kaynaklar ve belgeler gönderildi; Windows paketi ve bağımlılıklar yerelde kaldı.
