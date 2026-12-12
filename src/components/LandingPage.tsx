import { useState, type ReactNode } from 'react';
import type { AppSettings, ThemeId } from '../domain/types';
import type { BuiltinTemplateId } from './BackupModal';
import { ThemeMenu } from './ThemeMenu';
import {
  IconCheck,
  IconChip,
  IconDownload,
  IconImport,
  IconLock,
  IconPrint,
  IconRubric,
  IconShuffle,
  IconSpark,
  IconTheme,
} from './Icons';

interface LandingPageProps {
  settings: AppSettings;
  savedDraftCount: number;
  onOpenStudio: (templateId?: BuiltinTemplateId) => void;
  onPreloadStudio: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleLowRam: () => void;
}

type SpecimenTab = 'a' | 'b' | 'optical';

interface FeatureItem {
  title: string;
  body: string;
  icon: ReactNode;
}

const FEATURES: FeatureItem[] = [
  {
    icon: <IconCheck size={16} />,
    title: 'MEB Başlık ve 100 Puan Sayacı',
    body: 'Okul adı, 2026-2027 eğitim yılı, sınıf (5-12), süre ve öğrenci bilgi kutusunu tek panelden ayarlayın. Toplam 100 puanda yeşil onay verir.',
  },
  {
    icon: <IconShuffle size={16} />,
    title: 'Tek Tıkla A/B Karıştırıcı',
    body: 'Deterministik tohum koduyla (seed) B grubunda şıkları veya hem soru sırasını hem şıkları karıştırın; A ve B cevap anahtarları hatasız eşlenir.',
  },
  {
    icon: <IconRubric size={16} />,
    title: 'Açık Uçlu Rubrik ve Kazanım',
    body: 'Klasik sorulara adım adım değerlendirme ölçütleri ve yazma çizgisi sayısı ekleyin. Kazanım dağılım tablosunu anahtarla birlikte bastırın.',
  },
  {
    icon: <IconImport size={16} />,
    title: 'Metinden Hızlı İçe Aktar',
    body: 'Word, PDF veya WhatsApp metinlerini yapıştırın. Ayrıştırıcı soruları, şıkları, puanları, kazanım kodlarını ve rubrik satırlarını kartlara dönüştürür.',
  },
  {
    icon: <IconPrint size={16} />,
    title: 'Saf A4 Baskı ve Optik Form',
    body: 'Ağır PDF aracı kurmadan tarayıcı yazdırma motoruyla iki sütunlu A+B kitapçık, cevap anahtarı ve 5 haneli okul no kodlamalı A4 optik form alın.',
  },
  {
    icon: <IconSpark size={16} />,
    title: 'Ücretsiz OpenRouter BYOK',
    body: 'Kendi API anahtarınızla openrouter/free ve ücretsiz modellerden şema doğrulamalı soru üretin ya da anahtarsız kopyalanabilir AI istemi alın.',
  },
];

const CONTROL_CARDS: FeatureItem[] = [
  {
    icon: <IconLock size={16} />,
    title: 'Verin Bilgisayarından Ayrılmaz',
    body: 'Sunucu, üyelik veya takip çerezi yok. Sınav taslakların ve kişisel soru havuzun yalnızca kendi tarayıcındaki IndexedDB deposunda saklanır.',
  },
  {
    icon: <IconDownload size={16} />,
    title: 'JSON İndir / İçeri Aktar',
    body: 'Tüm sınav taslaklarını ve kişisel soru havuzunu tek bir .json dosyasıyla indirip okul bilgisayarına veya başka cihaza saniyeler içinde taşı.',
  },
  {
    icon: <IconTheme size={16} />,
    title: '6 Özel Okuma Teması',
    body: 'Saf Beyaz, Saf Siyah OLED, Sıcak Kâğıt, Arduvaz, Kara Tahta ve Yüksek Kontrast. Hangi temayı seçersen seç A4 kâğıt her zaman saf beyaz kalır.',
  },
  {
    icon: <IconChip size={16} />,
    title: 'Düşük RAM & Hız Modu',
    body: 'Görünüm menüsünden animasyonları, gölgeleri ve cam efektlerini tek tıkla kapat; eski okul bilgisayarında bile sıfır kasma ile çalış.',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Şablon seçin veya metin yapıştırın',
    body: '9. Sınıf Matematik, 10. Sınıf Fizik veya 11. Sınıf Edebiyat yazılılarından biriyle başlayın ya da elinizdeki soruları Hızlı İçe Aktar penceresine yapıştırın.',
  },
  {
    num: '02',
    title: '100 puanı ve B grubunu doğrulayın',
    body: 'Puan sayacından toplamı kontrol edin, sağ panelde B grubu karıştırma kodunu belirleyip iki sütunlu yerleşimi canlı A4 kâğıt üzerinde görün.',
  },
  {
    num: '03',
    title: 'Yazılı, anahtar ve optik formu yazdırın',
    body: 'Tek tıkla tarayıcı yazdırma ekranını açın; A + B ardışık kitapçığı, rubrikli cevap anahtarını ve optik cevap formunu keskin PDF olarak kaydedin.',
  },
];

export function LandingPage({
  settings,
  savedDraftCount,
  onOpenStudio,
  onPreloadStudio,
  onChangeTheme,
  onToggleLowRam,
}: LandingPageProps) {
  const [specimenTab, setSpecimenTab] = useState<SpecimenTab>('a');
  const isDarkTheme =
    settings.theme === 'pure-black' ||
    settings.theme === 'slate-ink' ||
    settings.theme === 'chalkboard';

  const handleQuickContrastToggle = () => {
    onChangeTheme(isDarkTheme ? 'pure-white' : 'pure-black');
  };

  return (
    <div className="landing-shell">
      <a className="skip-link" href="#landing-main">
        Ana içeriğe atla
      </a>

      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <a href="#ust" className="brand-link" aria-label="BozkırEdu Sınav Stüdyosu ana sayfa">
            <img
              src="/bozkiredu-wordmark.png"
              alt="BozkırEdu"
              width={122}
              height={20}
              className="brand-wordmark"
              decoding="async"
            />
            <span className="brand-product-pill">Sınav</span>
          </a>

          <nav className="landing-links" aria-label="Sayfa bölümleri">
            <a href="#ozellikler" className="nav-anchor">Özellikler</a>
            <a href="#sablonlar" className="nav-anchor">Şablonlar</a>
            <a href="#nasil-calisir" className="nav-anchor">Nasıl çalışır</a>
            <a href="#gizlilik" className="nav-anchor">Yerel &amp; Gizlilik</a>
          </nav>

          <div className="landing-nav-actions">
            <ThemeMenu
              theme={settings.theme}
              lowRamMode={settings.lowRamMode}
              onChangeTheme={onChangeTheme}
              onToggleLowRam={onToggleLowRam}
            />
            <button
              type="button"
              className="btn btn-icon"
              onClick={handleQuickContrastToggle}
              aria-label={isDarkTheme ? 'Saf Beyaz temaya geç' : 'Saf Siyah OLED temaya geç'}
              title={isDarkTheme ? 'Saf Beyaz temaya geç' : 'Saf Siyah OLED temaya geç'}
            >
              <IconTheme size={16} />
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onMouseEnter={onPreloadStudio}
              onFocus={onPreloadStudio}
              onClick={() => onOpenStudio()}
            >
              Stüdyoyu Aç
            </button>
          </div>
        </div>
      </header>

      <main id="landing-main" tabIndex={-1}>
        <section id="ust" className="landing-hero dot-surface">
          <div className="landing-container landing-hero-grid">
            <div className="hero-copy">
              <div className="hero-chips">
                <span className="mono-chip" translate="no">IndexedDB · sunucusuz</span>
                <span className="mono-chip">5-12. sınıf öğretmenleri için</span>
                <span className="mono-chip" translate="no">MIT · %100 Ücretsiz</span>
              </div>

              <h1 className="hero-title">
                İki sütunlu A/B yazılıyı{' '}
                <em className="heading-em">dakikalar içinde</em>{' '}
                baskıya hazırlayın.
              </h1>

              <p className="hero-lead">
                Üyelik, reklam ve sunucu kaydı olmadan MEB yazılı kâğıdı, deterministik A/B kitapçık karıştırma, adım adım açık uçlu rubrik ve A4 optik form hazırlayın; tarayıcıdan cam gibi keskin PDF çıktısı alın.
              </p>

              <div className="hero-cta-row">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onMouseEnter={onPreloadStudio}
                  onFocus={onPreloadStudio}
                  onClick={() => onOpenStudio()}
                >
                  {savedDraftCount > 0 ? 'Kayıtlı Taslakla Devam Et' : 'Stüdyoyu Aç'}
                </button>
                <a href="#sablonlar" className="btn btn-lg">
                  100 Puanlık Şablonları İncele
                </a>
              </div>

              <dl className="hero-facts" aria-label="Temel teknik özellikler">
                <div className="hero-fact">
                  <dt>Kurulum ve üyelik</dt>
                  <dd>Sıfır kayıt · Yerel IndexedDB</dd>
                </div>
                <div className="hero-fact">
                  <dt>Baskı motoru</dt>
                  <dd>Saf A4 CSS · 3 çıktı modu</dd>
                </div>
                <div className="hero-fact">
                  <dt>Lisans ve görünüm</dt>
                  <dd>MIT · 6 tema + Düşük RAM</dd>
                </div>
              </dl>
            </div>

            <div className="hero-stage" aria-label="Canlı A4 sınav kâğıdı önizleme örneği">
              <div className="specimen-chrome">
                <div className="segmented" role="tablist" aria-label="Örnek çıktı görünümü">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={specimenTab === 'a'}
                    aria-pressed={specimenTab === 'a'}
                    onClick={() => setSpecimenTab('a')}
                  >
                    A Grubu
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={specimenTab === 'b'}
                    aria-pressed={specimenTab === 'b'}
                    onClick={() => setSpecimenTab('b')}
                  >
                    B Grubu
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={specimenTab === 'optical'}
                    aria-pressed={specimenTab === 'optical'}
                    onClick={() => setSpecimenTab('optical')}
                  >
                    Optik Form
                  </button>
                </div>
                <span className="mono-chip">Her temada saf beyaz A4</span>
              </div>

              <div className="specimen-paper" aria-live="polite">
                {specimenTab !== 'optical' ? (
                  <>
                    <div className="specimen-head">
                      <div>
                        <p className="specimen-school">ATATÜRK ANADOLU LİSESİ</p>
                        <p className="specimen-sub">2026-2027 · 9. SINIF MATEMATİK 1. DÖNEM 1. YAZILI</p>
                      </div>
                      <div className="specimen-stamp">
                        <strong>{specimenTab === 'a' ? 'A' : 'B'}</strong>
                        <span>GRUBU</span>
                      </div>
                    </div>

                    <div className="specimen-student">
                      <span>Adı Soyadı:</span>
                      <span>Sınıf:</span>
                      <span>No:</span>
                      <span>Puan:</span>
                    </div>

                    <div className="specimen-cols">
                      {specimenTab === 'a' ? (
                        <>
                          <div className="specimen-q">
                            <p>
                              <strong>1.</strong> A = [-3, 5) ve B = (1, 8] aralıklarının kesişimindeki tam sayıların toplamı kaçtır?{' '}
                              <span className="specimen-pts">(10p)</span>
                            </p>
                            <div className="specimen-opts">
                              <span><strong>A)</strong> 9</span>
                              <span><strong>B)</strong> 10</span>
                              <span><strong>C)</strong> 14</span>
                              <span><strong>D)</strong> 15</span>
                            </div>
                          </div>
                          <div className="specimen-q">
                            <p>
                              <strong>2.</strong> 3^(x+1) + 9^x = 108 eşitliğini sağlayan x değerini işlem adımlarıyla bulunuz.{' '}
                              <span className="specimen-pts">(20p)</span>
                            </p>
                            <div className="specimen-lines" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="specimen-q">
                            <p>
                              <strong>1.</strong> 3^(x+1) + 9^x = 108 eşitliğini sağlayan x değerini işlem adımlarıyla bulunuz.{' '}
                              <span className="specimen-pts">(20p)</span>
                            </p>
                            <div className="specimen-lines" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </div>
                          </div>
                          <div className="specimen-q">
                            <p>
                              <strong>2.</strong> A = [-3, 5) ve B = (1, 8] aralıklarının kesişimindeki tam sayıların toplamı kaçtır?{' '}
                              <span className="specimen-pts">(10p)</span>
                            </p>
                            <div className="specimen-opts">
                              <span><strong>A)</strong> 14</span>
                              <span><strong>B)</strong> 15</span>
                              <span><strong>C)</strong> 9</span>
                              <span><strong>D)</strong> 10</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="specimen-foot">
                      <span>
                        <IconShuffle size={12} /> Kod #202609 · {specimenTab === 'a' ? 'A-1 Cevap: A' : 'B-2 Cevap: C (A-1)'}
                      </span>
                      <span>
                        <IconCheck size={12} /> 100 / 100 Puan
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="specimen-optical">
                    <div className="specimen-head">
                      <div>
                        <p className="specimen-school">OPTİK CEVAP FORMU</p>
                        <p className="specimen-sub">9. SINIF MATEMATİK · KİTAPÇIK: A / B</p>
                      </div>
                      <div className="specimen-stamp">
                        <strong>A4</strong>
                        <span>OPTİK</span>
                      </div>
                    </div>
                    <div className="specimen-opt-grid">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <div key={n} className="specimen-opt-row">
                          <span className="specimen-opt-num">{n}.</span>
                          {['A', 'B', 'C', 'D', 'E'].map((l) => (
                            <span key={l} className="specimen-bubble">{l}</span>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="specimen-foot">
                      <span>
                        <IconPrint size={12} /> 5 haneli okul no kodlama matrisi dahil
                      </span>
                      <span>Vektörel baskı</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="ozellikler" className="landing-section">
          <div className="landing-container">
            <div className="section-intro">
              <h2>
                Öğretmenin işini çözen,{' '}
                <em className="heading-em">sade sınav stüdyosu</em>
              </h2>
              <p>
                Dağınık Word tabloları, kayan sütunlar ve elle yapılan B grubu anahtar hataları olmadan temiz baskı almanız için tasarlandı.
              </p>
            </div>

            <div className="feature-grid">
              {FEATURES.map((item) => (
                <article key={item.title} className="feature-card">
                  <div className="icon-tile" aria-hidden="true">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="sablonlar" className="landing-section landing-section-alt">
          <div className="landing-container">
            <div className="section-intro">
              <h2>
                Boş sayfa yerine,{' '}
                <em className="heading-em">100 puanlık şablonla başla</em>
              </h2>
              <p>
                Her şablon çoktan seçmeli, doğru/yanlış, boşluk doldurma ve rubrikli açık uçlu sorulardan oluşan özgün 100 puanlık bir yazılı örneğidir.
              </p>
            </div>

            <div className="starter-grid">
              <button
                type="button"
                className="starter-card"
                onMouseEnter={onPreloadStudio}
                onClick={() => onOpenStudio('math9')}
              >
                <span className="mono-chip">9. Sınıf · 100 Puan · 9 Soru</span>
                <strong>Matematik (Maarif Modeli)</strong>
                <p>Gerçek sayı aralıkları, üslü/köklü ifadeler, mutlak değer ve doğrusal fonksiyon rubrikleri.</p>
                <span className="starter-cta">Bu şablonla aç</span>
              </button>

              <button
                type="button"
                className="starter-card"
                onMouseEnter={onPreloadStudio}
                onClick={() => onOpenStudio('physics10')}
              >
                <span className="mono-chip">10. Sınıf · 100 Puan · 9 Soru</span>
                <strong>Fizik</strong>
                <p>Elektrik akımı, eşdeğer direnç, Ohm yasası, sıvı basıncı ve kaldırma kuvveti soruları.</p>
                <span className="starter-cta">Bu şablonla aç</span>
              </button>

              <button
                type="button"
                className="starter-card"
                onMouseEnter={onPreloadStudio}
                onClick={() => onOpenStudio('literature11')}
              >
                <span className="mono-chip">11. Sınıf · 100 Puan · 9 Soru</span>
                <strong>Türk Dili ve Edebiyatı</strong>
                <p>Cumhuriyet Dönemi hikâye, Tanzimat ve Servetifünun şiiri, cümlenin ögeleri ve puanlama rubriği.</p>
                <span className="starter-cta">Bu şablonla aç</span>
              </button>
            </div>
          </div>
        </section>

        <section id="nasil-calisir" className="landing-section">
          <div className="landing-container">
            <div className="section-intro">
              <h2>
                Üç adımda,{' '}
                <em className="heading-em">sınıfa hazır sınav kâğıdı</em>
              </h2>
            </div>

            <ol className="steps-grid">
              {WORKFLOW_STEPS.map((step) => (
                <li key={step.num} className="step-card">
                  <span className="step-index" aria-hidden="true">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="gizlilik" className="landing-section dot-surface">
          <div className="landing-container">
            <div className="section-intro">
              <h2>
                Senin cihazında,{' '}
                <em className="heading-em">senin kontrolünde</em>
              </h2>
              <p>
                Sınav taslaklarını yerel depoda tut, 6 temadan birini seç, düşük RAM moduyla eski okul bilgisayarında bile sıfır kasma ile çalış.
              </p>
            </div>

            <div className="control-grid">
              {CONTROL_CARDS.map((card) => (
                <article key={card.title} className="feature-card">
                  <div className="icon-tile" aria-hidden="true">{card.icon}</div>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </article>
              ))}
            </div>

            <div className="cta-banner">
              <div className="cta-banner-copy">
                <h2>Tamamen ücretsiz ve sınırsız, hemen başla</h2>
                <p>
                  Üyelik ve sunucu kaydı gerekmeden 100 puanlık şablonları, A/B karıştırıcıyı, rubrik tablosunu ve A4 optik formu hemen kullanmaya başla.
                </p>
              </div>
              <div className="cta-banner-actions">
                <button
                  type="button"
                  className="btn btn-inverted-primary btn-lg"
                  onMouseEnter={onPreloadStudio}
                  onClick={() => onOpenStudio()}
                >
                  Stüdyoyu Aç
                </button>
                <a href="#sablonlar" className="btn btn-inverted-outline btn-lg">
                  Şablonları Gör
                </a>
              </div>
            </div>

            <div className="ecosystem-bar">
              <span>
                Bu platform{' '}
                <a href="https://bozkiredu.org" target="_blank" rel="noreferrer" className="ecosystem-link" translate="no">
                  bozkiredu.org
                </a>{' '}
                ekosistemi için geliştirildi.
              </span>
              <span className="mono-meta" translate="no">MIT · %100 Yerel &amp; Çevrimdışı</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <div className="footer-brand-row">
            <img
              src="/bozkiredu-wordmark.png"
              alt="BozkırEdu"
              width={97}
              height={16}
              className="brand-wordmark brand-wordmark-sm"
              loading="lazy"
              decoding="async"
            />
            <span className="footer-meta-sep">5-12. Sınıf · A/B Yazılı · Rubrik · Optik Form</span>
          </div>

          <nav className="footer-links" aria-label="Alt bilgi bağlantıları">
            <a href="#ust">Tanıtım</a>
            <a href="#ozellikler">Özellikler</a>
            <a href="#sablonlar">Hazır Şablonlar</a>
            <a href="#nasil-calisir">Nasıl Çalışır</a>
            <a href="#gizlilik">Gizlilik &amp; JSON Yedek</a>
            <button type="button" className="footer-link-btn" onClick={() => onOpenStudio()}>
              Sınav Stüdyosu
            </button>
          </nav>

          <p className="footer-disclaimer">
            BozkırEdu Sınav Stüdyosu, MEB veya herhangi bir resmî kurumla bağlantılı değildir; öğretmenler için hazırlanan bağımsız ve açık kaynaklı bir çalışmadır. Veriler yalnızca kendi tarayıcınızda saklanır.
          </p>
          <p className="footer-credit">
            Geliştirici: Deniz Çınar Güven · <span translate="no">BozkırEdu / BozkırAI</span> · <span translate="no">sinav.bozkiredu.org</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
