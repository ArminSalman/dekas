# Proje yönergeleri

- Bu projede çalışmaya başlamadan önce kökteki `PROJECT_CONTEXT.md` dosyasını oku.
- Projenin amacı, kabul edilen kapsam, gelecekteki seçenekler ve açık kararlar için bu dosyayı başlangıç bağlamı olarak kullan.
- Kullanıcının kabul ettiği kararları, asistan önerilerini ve henüz değerlendirilmemiş seçenekleri birbirine karıştırma. Önerileri onaylanmış gereksinim gibi uygulama.
- Bağlam dosyası geçmiş kararların kaydıdır; mevcut kodun veya tamamlanmış işlerin kanıtı değildir. Uygulama durumunu ilgili dosyalardan doğrula.
- Kullanıcının güncel talimatları önceliklidir. Yalnızca fikir paylaşılması veya not alınması istendiğinde bunu geliştirme yetkisi olarak yorumlama.
- Kullanıcı proje bağlamını güncellemeyi istediğinde ilgili kararları `PROJECT_CONTEXT.md` içinde güncelle; dosyayı sohbet dökümüne dönüştürme.

<!-- graphify-rules-start (managed by `graphify init`) -->
## Use Graphify before grep

This repository is indexed by Graphify: a code graph over its call, dependency, and test structure, exposed through a connected Graphify MCP server. Before reaching for grep or reading files, use the Graphify tools your MCP client lists (their exact names and descriptions are in the server's tool list) for what the graph knows and a text search does not:

- find where a symbol, function, or class is defined (instead of grepping for it)
- understand how something works, or where a behavior is handled
- find who calls a function, or what it calls
- see what a change affects (its blast radius) and which tests cover it
- map a file's dependencies and dependents

Fall back to grep or file reads only for what the graph does not model: literal string or comment matches, non-indexed files, or reading a file you have already located. If no Graphify tools are listed, check the MCP server connection.
<!-- graphify-rules-end -->

## Graphify sonuçlarının güncelliği ve yerel doğrulama

- Önce `PROJECT_CONTEXT.md` dosyasını okuma kuralı geçerlidir; Graphify kod araştırmasında kullanılır.
- Graphify sonuçlarını indekslenen sürümün bilgisi olarak değerlendir; eksiksiz veya güncel olduklarını varsayma. Boş sonuç, ilgili kodun ya da ilişkinin bulunmadığını kanıtlamaz.
- Değişiklik öncesinde ilgili yerel dosyaların güncel içeriğini doğrula.
- Graphify erişilemiyorsa veya kapsam yetersizse yerel arama ve dosya okumayla devam et.
