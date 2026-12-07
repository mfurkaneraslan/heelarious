# Heelarious

Tek parmakla oynanan, tarayıcıda çalışan mobil zamanlama oyunu. Bir ayakkabı ustasısın: müşterinin topuğundaki gri blokları çekiçle tek tek çıkar, ayağa vurma, müşteriyi düşürme.

**Oyna:** https://mfurkaneraslan.github.io/heelarious/

## Nasıl oynanır
- Parlak blok hedeftir. Yanındaki çubukta imleç gider gelir; ekrana dokununca çekiç o yüksekliğe vurur.
- Yeşil = kusursuz, sarı = iyi, turuncu = blok yarım kalır.
- Bloğun üstüne vurursan çekiç ayağa çarpar (1 hak). Altına vurursan boşa gider (−1 sn).
- Hatalar dengeyi düşürür ve ayağı sallar; denge biterse müşteri düşer.

## İçerik (MVP)
- 2 bölüm, 20 seviye (her 10. seviye patron müşteri), yıldız ve bölüm kilidi
- Normal, ince ve kalın blok; yarım kalan blok, eğri kırılma, kombo
- Yay-sönümleyici ile sallanma, hitstop, parçacıklar, ekran sarsıntısı, titreşim
- WebAudio ile üretilen sesler (dosya yok), sessiz modda da oynanır
- Uygulama arka plana atılınca otomatik mola, ilerleme cihazda saklanır

Bağımlılık ve derleme adımı yok: `index.html` dosyasını açman yeterli.

Tasarım dokümanındaki Kakato Otoshi / Daruma Otoshi mekaniğinden ilham alındı; tüm çizim, karakter ve sesler bu proje için sıfırdan üretildi.
