# KOÇ 101 — ilk çalışan sürüm

Bu proje, tarayıcıdan açılan ve Socket.IO ile aynı odaya bağlanan 4 kişilik online 101 Okey prototipidir.

## Windows 10'da çalıştırma
1. Node.js LTS kur: https://nodejs.org/
2. Bu klasörü çıkar.
3. Klasör içinde adres çubuğuna `cmd` yazıp Enter'a bas.
4. Şunları sırayla çalıştır:

```bash
npm install
npm start
```

5. Bilgisayarda `http://localhost:3000` adresini aç.
6. Aynı bilgisayardaki test için farklı tarayıcı profilleri kullanabilirsin. Arkadaşların internetten bağlansın diye bu sunucuyu ayrıca bir Node.js hosting hizmetine dağıtman gerekir.

## Önemli kapsam notu
Bu, bağlantı/oda/taş dağıtımı/sıra/çek-at akışını içeren ilk prototiptir; tamamlanmış ve kuralları doğrulanmış 101 Okey ürünü değildir. Açma, çift, işleme, joker/sahte okey doğrulaması, el bitişi, ceza puanları, eşli mod, yeniden bağlanma ve kötüye kullanım korumaları henüz tamamlanmamıştır. Bu özellikler test edilerek eklenmelidir. Gerçek oyuncularla internete açmadan önce sunucu tarafında tüm hamlelerin ve taşların doğrulanması gerekir.
