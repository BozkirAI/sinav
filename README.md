<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-white.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-black.png" />
    <img alt="BozkırEdu" src="./public/brand/bozkiredu-black.png" width="320" />
  </picture>
</p>
# BozkırEdu Sınav Stüdyosu

[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-111111?style=flat-square)](./LICENSE)
[![PWA: Çevrimdışı](https://img.shields.io/badge/PWA-%C3%87evrimd%C4%B1%C5%9F%C4%B1-111111?style=flat-square)](https://sinav.bozkiredu.org/)
[![Başlangıç JS: < 60 kB gzip](https://img.shields.io/badge/Ba%C5%9Flang%C4%B1%C3%A7%20JS-%3C%2060%20kB%20gzip-111111?style=flat-square)](./scripts/check-budget.mjs)
[![Testler: 21/21 Vitest](https://img.shields.io/badge/Testler-21%2F21%20Vitest-111111?style=flat-square)](./src/__tests__/App.test.tsx)

Ortaokul ve lise öğretmenleri (5-12. sınıf) için geliştirilmiş ücretsiz, reklamsız, sunucusuz ve çevrimdışı çalışan A/B gruplu yazılı sınav, değerlendirme rubriği ve A4 optik form hazırlayıcısı.

- **Adres:** https://sinav.bozkiredu.org/
- **Geliştirici:** Deniz Çınar Güven (BozkırAI / BozkırEdu)
- **Lisans:** MIT

![BozkırEdu Sınav Stüdyosu Demo (960x540)](./docs/assets/demo.gif)

## Neler yapar?

- **Tamamen çevrimdışı ve üyeliksiz çalışır.** Sınav taslakları ile kişisel soru havuzu yalnızca tarayıcının `IndexedDB` deposunda, arayüz tercihleri `localStorage` içinde saklanır. Tüm veriler tek bir `.json` dosyasıyla yedeklenir ve başka bilgisayara taşınır.
- **MEB yazılı başlık editörü.** Okul adı, 2026-2027 eğitim-öğretim yılı, dönem ve yazılı başlığı, ders, sınıf (5-12), tarih, süre, öğretmen veya zümre adı, sınav yönergesi ve öğrenci bilgi kutusu (Ad-Soyad, Sınıf, Okul No, Puan) tek panelden düzenlenir.
- **Dört soru türü ve 100 puan sayacı.** Çoktan seçmeli (4 veya 5 şık), açık uçlu (adım adım rubrik ölçütleri ve yazma çizgisi sayısı), doğru/yanlış ve boşluk doldurma soruları eklenir. Her soruya isteğe bağlı kazanım kodu yazılabilir. Toplam 100 puana ulaşıldığında üst çubuk yeşil onay verir; eksik veya fazla puan farkı açıkça gösterilir.
- **Metinden Hızlı İçe Aktar.** Word, PDF, WhatsApp veya dış bir yapay zekâ sohbetinden kopyalanan numaralı soruları, şıkları, puanları, kazanım kodlarını ve rubrik satırlarını deterministik ayrıştırıcıyla düzenlenebilir soru kartlarına dönüştürür.
- **Tek tıkla A ve B grubu karıştırıcı.** Deterministik tohum kodu (seed) ile B kitapçığında yalnızca şıkları veya hem soru sırasını hem şıkları karıştırır. A ve B gruplarının cevap anahtarlarını karşılaştırmalı olarak yeniden hesaplar.
- **Üç modlu saf A4 baskı ve PDF çıktısı.** Harici ağır PDF kütüphanesi kullanmadan tarayıcının `@media print` motoruyla keskin vektörel çıktı üretir:
  1. Sınav kâğıdı (A Grubu, B Grubu veya A + B ardışık, tek sütun veya iki sütun, `A GRUBU` / `B GRUBU` damgalı).
  2. Cevap anahtarı ve açık uçlu değerlendirme rubriği (A/B karşılaştırma tablosu ve kazanım dağılımı).
  3. A4 optik cevap formu (5 haneli okul numarası kodlama matrisi, kitapçık türü ve A-D / A-E cevap baloncukları).
- **Üç hazır 100 puanlık şablon.** İlk açılışta 9. Sınıf Matematik (Maarif Modeli) yazılısı gelir. Şablonlar penceresinden 10. Sınıf Fizik ve 11. Sınıf Türk Dili ve Edebiyatı şablonları tek tıkla yüklenebilir.
- **Altı monokrom tema ve Düşük RAM modu.** Saf Beyaz, Saf Siyah OLED, Sıcak Kâğıt, Arduvaz, Kara Tahta ve Yüksek Kontrast temaları desteklenir. Seçilen tema ne olursa olsun sağdaki A4 sınav kâğıdı ve baskı çıktısı her zaman saf beyaz (`#FFFFFF`) zemin ve siyah (`#111111`) mürekkeple görünür.
- **İsteğe bağlı ücretsiz OpenRouter BYOK asistanı.** API anahtarı yalnızca tarayıcıda tutulur ve doğrudan `openrouter.ai` uç noktasına istek gönderir. `openrouter/free` başta olmak üzere yerleşik ücretsiz modellerle veya canlı çekilen `:free` modellerle şema doğrulamalı soru ve rubrik üretilebilir. API anahtarı olmayan öğretmenler tek tıkla kopyalanabilir AI istemi alıp çıktıyı Hızlı İçe Aktar ile sınava ekleyebilir.

## Ekran düzeni

- **Üst çubuk:** Marka kimliği, kayıtlı taslak seçici, canlı 100 puan göstergesi, Hızlı İçe Aktar, Soru Havuzu, AI Asistan, Şablon/Yedek, Görünüm (tema + animasyonsuz/düşük RAM modu) ve Yazdır/PDF düğmesi.
- **Sol panel (Düzenleyici):** MEB yazılı başlık bilgileri, soru ekleme çubuğu ve soru kartları.
- **Sağ panel (A4 Önizleme):** Baskı modu seçici, tek/iki sütun ve Serif/Sans ayarları, A/B karıştırıcı tohum kontrolü ve gerçek A4 kâğıt önizlemesi.
- **Mobil görünüm:** 1024 px altında üstteki sekme çubuğuyla "Düzenle" ve "A4 Önizleme ve Baskı" arasında tek dokunuşla geçiş yapılır.

## Kullanım akışı

1. Başlık bilgilerini düzenleyin veya hazır bir 100 puanlık şablon seçin.
2. Soruları elle ekleyin, Hızlı İçe Aktar ile yapıştırın veya AI Asistan ile taslak oluşturun.
3. Toplam puanın 100 olduğunu üst çubuktan doğrulayın.
4. Sağ panelden **A + B Ardışık** veya **B Grubu** seçip karıştırma kodunu belirleyin.
5. **Yazdır / PDF** düğmesiyle tarayıcı yazdırma ekranından doğrudan yazıcıya gönderin veya PDF olarak kaydedin.
6. Ardından **Anahtar & Rubrik** ve gerekirse **Optik Form** moduna geçip onları da yazdırın.

## Geliştirme komutları

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run check:budget
```

## Lisans

Bu proje [MIT Lisansı](./LICENSE) altında sunulmaktadır.
