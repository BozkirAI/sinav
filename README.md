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
[![Testler: 24/24 Vitest](https://img.shields.io/badge/Testler-24%2F24%20Vitest-111111?style=flat-square)](./src/__tests__/App.test.tsx)

Ortaokul ve lise öğretmenleri (5-12. sınıf) için geliştirilmiş ücretsiz, reklamsız, sunucusuz ve çevrimdışı çalışan açık uçlu / A-B gruplu yazılı sınav, değerlendirme rubriği, A4 kâğıt düzenleyici ve optik form hazırlayıcısı.

- **Adres:** https://sinav.bozkiredu.org/
- **Geliştirici:** Deniz Çınar Güven (BozkırAI / BozkırEdu)
- **Lisans:** MIT

![BozkırEdu Sınav Stüdyosu Demo (960x540)](./docs/assets/demo.gif)

![BozkırEdu Sınav Stüdyosu Ekran Görüntüsü (1440x900)](./docs/assets/preview.png)

## Neler yapar?

- **Tamamen çevrimdışı ve üyeliksiz çalışır.** Sınav taslakları, kişisel soru havuzu ve düzenlenen A4 kâğıtları yalnızca tarayıcının `IndexedDB` deposunda, arayüz tercihleri `localStorage` içinde saklanır. Tüm sınavlar tek bir `.json` dosyasıyla yedeklenir ve başka bilgisayara taşınır.
- **MEB yeni sistem açık uçlu yazılılar.** Her açık uçlu sorunun altında **Boş Alan**, **Kutulu**, **Çizgili** veya **5 mm Kareli** (sayısal/geometri çözümleri için) cevap alanı bırakılabilir. Alan yüksekliği **15–150 mm** arasında kaydırıcıyla veya hazır boyutlarla (**Küçük 25 mm**, **Orta 45 mm**, **Büyük 75 mm**, **Geniş 110 mm**) ayarlanır; adım adım rubrik ölçütleri eklenir.
- **A4 At & Düzenle (Hazır A4 Kâğıt Düzenleyici).** Bilgisayarınızdaki, tarayıcıdan taradığınız veya ekran görüntüsü aldığınız mevcut A4 sınav kâğıtlarını (PNG, JPG, WebP) sürükleyip bırakarak ya da `Ctrl+V` ile yapıştırarak doğrudan tuvale atabilirsiniz:
  - **Beyaz Kapatıcı (Silgi):** Eski okul adını, tarihi veya istemediğiniz soruları kapatın.
  - **Metin Kutusu:** Kâğıdın istediğiniz yerine yeni başlık, soru veya not ekleyin (yazı boyutu, kalınlık, hizalama, beyaz veya şeffaf zemin).
  - **Açık Uçlu Alan:** Mevcut kâğıdın üzerine sürüklenebilir boş, kutulu, çizgili veya kareli cevap alanı bırakın.
  - **Görsel / Logo:** Kâğıdın istediğiniz yerine ek şekil veya okul logosu yerleştirin; **Fotokopi siyah-beyaz temizliği** ile telefon fotoğraflarını baskıya uygun yüksek kontrastlı hale getirin.
  - Tüm katmanlar doğrudan A4 üzerinde sürüklenip köşeden boyutlandırılır ve çoklu sayfa olarak A4 yazdırılır.
- **Soru ve başlık için çevrimdışı fotoğraf / şekil ekleme.** Herhangi bir soruya dosya seçerek veya doğrudan `Ctrl+V` ile panodan yapıştırarak şekil, grafik veya tablo eklenebilir. Görselin konumu (**Üstte**, **Altta**, **Sağda**), genişliği (**%25–%100**) ve altyazısı ayarlanır; MEB yazılı başlığına isteğe bağlı okul logosu veya MEB arması yüklenebilir. Görseller tarayıcıda sıkıştırılır, sunucuya gönderilmez.
- **MEB yazılı başlık editörü ve A4 Kâğıt Düzeni.** Okul adı, 2026-2027 eğitim-öğretim yılı, dönem/yazılı başlığı, ders, sınıf (5–12), tarih, süre, öğretmen/zümre adı, sınav yönergesi ve öğrenci bilgi kutusu tek panelden düzenlenir. **Kâğıt Düzeni** panelinden yazı boyutu (**9–12 pt**), soru aralığı, sayfa kenar boşluğu, A/B damgası, kazanım kodları, soru puanı, sütun çizgisi ve özel alt bilgi notu (ör. *"Başarılar dilerim"*) özelleştirilir; her soruya manuel sayfa sonu verilebilir.
- **Dört soru türü ve 100 puan sayacı.** Açık uçlu, çoktan seçmeli (4 veya 5 şık), doğru/yanlış ve boşluk doldurma soruları eklenir. Her soruya isteğe bağlı kazanım kodu yazılabilir. Toplam 100 puana ulaşıldığında üst çubuk yeşil onay verir; eksik veya fazla puan farkı açıkça gösterilir.
- **Metinden Hızlı İçe Aktar.** Word, PDF, WhatsApp veya dış bir yapay zekâ sohbetinden kopyalanan numaralı soruları, şıkları, puanları, kazanım kodlarını ve rubrik satırlarını deterministik ayrıştırıcıyla düzenlenebilir soru kartlarına dönüştürür.
- **Tek tıkla A ve B grubu karıştırıcı.** Deterministik tohum kodu (seed) ile B kitapçığında yalnızca şıkları veya hem soru sırasını hem şıkları karıştırır. A ve B gruplarının cevap anahtarlarını karşılaştırmalı olarak yeniden hesaplar.
- **Üç modlu saf A4 baskı ve PDF çıktısı.** Harici ağır PDF kütüphanesi kullanmadan tarayıcının `@media print` motoruyla keskin vektörel çıktı üretir:
  1. Sınav kâğıdı (A Grubu, B Grubu veya A + B ardışık, tek sütun veya iki sütun).
  2. Cevap anahtarı ve açık uçlu değerlendirme rubriği (A/B karşılaştırma tablosu ve kazanım dağılımı).
  3. A4 optik cevap formu (5 haneli okul numarası kodlama matrisi, kitapçık türü ve A–D / A–E cevap baloncukları).
- **Dört hazır 100 puanlık şablon.** İlk açılışta 9. Sınıf Matematik (Maarif Modeli) yazılısı gelir. Şablonlar penceresinden **MEB Yeni Sistem %100 Açık Uçlu (9. Sınıf Mat)**, 10. Sınıf Fizik ve 11. Sınıf Türk Dili ve Edebiyatı şablonları tek tıkla yüklenebilir.
- **Altı monokrom tema ve Düşük RAM modu.** Saf Beyaz, Saf Siyah OLED, Sıcak Kâğıt, Arduvaz, Kara Tahta ve Yüksek Kontrast temaları desteklenir. Seçilen tema ne olursa olsun sağdaki A4 sınav kâğıdı ve baskı çıktısı her zaman saf beyaz (`#FFFFFF`) zemin ve siyah (`#111111`) mürekkeple görünür.
- **İsteğe bağlı ücretsiz OpenRouter BYOK asistanı.** API anahtarı yalnızca tarayıcıda tutulur ve doğrudan `openrouter.ai` uç noktasına istek gönderir. `openrouter/free` başta olmak üzere yerleşik ücretsiz modellerle veya canlı çekilen `:free` modellerle şema doğrulamalı soru ve rubrik üretilebilir. API anahtarı olmayan öğretmenler tek tıkla kopyalanabilir AI istemi alıp çıktıyı Hızlı İçe Aktar ile sınava ekleyebilir.

## Ekran düzeni

- **Üst çubuk:** Marka kimliği, kayıtlı taslak seçici, canlı 100 puan göstergesi, **A4 At & Düzenle** geçiş düğmesi, Hızlı İçe Aktar, Soru Havuzu, AI Asistan, Şablon/Yedek, Görünüm (tema + animasyonsuz/düşük RAM modu) ve Yazdır/PDF düğmesi.
- **Sol panel (Düzenleyici):** MEB yazılı başlık bilgileri, soru ekleme çubuğu ve daraltılabilir soru kartları (veya A4 At & Düzenle modunda sayfa ve katman araçları).
- **Sağ panel (A4 Önizleme / Tuval):** Baskı modu seçici, tek/iki sütun, Serif/Sans ve **Kâğıt Düzeni** ayarları, A/B karıştırıcı tohum kontrolü ve gerçek A4 kâğıt önizlemesi.
- **Mobil görünüm:** 1024 px altında üstteki sekme çubuğuyla düzenleyici ve A4 önizleme arasında tek dokunuşla geçiş yapılır.

## Kullanım akışı

1. **Sıfırdan yazılı hazırlamak için:** Başlık bilgilerini düzenleyin veya hazır bir 100 puanlık şablon seçin (MEB yeni sistem %100 açık uçlu şablonu dahil). Soruları ekleyin, açık uçlu alan boyutlarını ve görselleri ayarlayın, ardından **Yazdır / PDF** ile çıktı alın.
2. **Hazır A4 kâğıdı düzenlemek için:** Üst çubuktan **A4 At & Düzenle** düğmesine tıklayın, mevcut A4 kâğıdı görselini sürükleyip bırakın (`Ctrl+V` ile de yapıştırabilirsiniz), eski alanları beyaz kapatıcıyla silip yeni metin veya açık uçlu cevap alanı ekleyerek **A4 Yazdır / PDF** ile yazdırın.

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
