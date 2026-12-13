import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

describe('BozkırEdu Sınav Stüdyosu Landing + Studio', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('renders the editorial landing page with interactive A/B/Optical specimen and opens Studio', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /İki sütunlu A\/B yazılıyı dakikalar içinde baskıya hazırlayın/i }),
    ).toBeInTheDocument();

    // Switch interactive specimen in hero to B Group & Optical Form
    await user.click(screen.getByRole('tab', { name: 'B Grubu' }));
    expect(screen.getByText(/B-2 Cevap: C/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Optik Form' }));
    expect(screen.getByText(/5 haneli okul no kodlama matrisi dahil/i)).toBeInTheDocument();

    // Launch Studio
    await user.click(screen.getAllByRole('button', { name: /Stüdyoyu Aç/i })[0]);
    await waitFor(
      () => {
        expect(screen.getByText('100 / 100 Puan')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(screen.getByLabelText('A Grubu Sınav Kâğıdı')).toBeInTheDocument();
  });

  it('opens directly in Studio when #studyo hash is present and updates score warning on add', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('100 / 100 Puan')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: '+ Çoktan Seçmeli' }));
    expect(screen.getByText('110 / 100 Puan (+10)')).toBeInTheDocument();
  });

  it('switches between B Group, Answer Key & Rubric, and Optical Form preview modes', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByLabelText('A Grubu Sınav Kâğıdı')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'B Grubu' }));
    expect(screen.getByLabelText('B Grubu Sınav Kâğıdı')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Anahtar & Rubrik' }));
    await waitFor(
      () => {
        expect(screen.getByLabelText('Cevap Anahtarı ve Rubrik Sayfası')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    await user.click(screen.getByRole('button', { name: 'Optik Form' }));
    await waitFor(
      () => {
        expect(screen.getByLabelText('A4 Optik Cevap Formu')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('switches theme to Pure Black OLED and toggles Low-RAM mode', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Görünüm/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Görünüm/i }));
    await user.click(screen.getByRole('button', { name: /Saf Siyah OLED/i }));
    expect(document.documentElement.dataset.theme).toBe('pure-black');

    const lowRamCheckbox = screen.getByLabelText(/Animasyonsuz \/ Düşük RAM modu/i);
    await user.click(lowRamCheckbox);
    expect(document.documentElement.dataset.lowRam).toBe('true');
  });

  it('imports questions via the Quick Text Import modal', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Hızlı İçe Aktar/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Hızlı İçe Aktar/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Örnek Metin Doldur/i }));
    await user.click(screen.getByRole('button', { name: /4 Soruyu Sınava Ekle/i }));

    expect(screen.getByText('140 / 100 Puan (+40)')).toBeInTheDocument();
  });

  it('validates OpenRouter form inline on submit and exposes built-in free models & copyable prompt', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /AI Asistan/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /AI Asistan/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const modelSelect = screen.getByLabelText(/Ücretsiz Model Seçimi/i) as HTMLSelectElement;
    expect(modelSelect.value).toBe('openrouter/free');

    // Submit without topic: should display inline alert and mark textarea invalid
    await user.click(screen.getByRole('button', { name: /Üret \(openrouter\/free\)/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/konu başlığını/i);

    await user.click(screen.getByRole('tab', { name: /API Anahtarsız Kopyalanabilir İstem/i }));
    const promptBox = screen.getByLabelText(/Kopyalanabilir AI İstemi/i) as HTMLTextAreaElement;
    expect(promptBox.value).toContain('Türkiye MEB müfredatına uygun');
  });

  it('adds an open-ended question with customizable blank/grid space and toggles A4 paper layout options', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /\+ Açık Uçlu/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /\+ Açık Uçlu/i }));
    expect(screen.getByLabelText('Cevap alanı (45 mm)')).toBeInTheDocument();

    // Switch to Kareli and resize to 75 mm
    const kareliBtns = screen.getAllByRole('button', { name: 'Kareli' });
    await user.click(kareliBtns[kareliBtns.length - 1]);
    await user.click(screen.getByRole('button', { name: 'Büyük (75 mm)' }));
    expect(screen.getByLabelText('Cevap alanı (75 mm)')).toBeInTheDocument();

    // Open Kâğıt Düzeni panel and hide A/B group stamp
    await user.click(screen.getByRole('button', { name: 'Kâğıt Düzeni' }));
    const stampCheckbox = screen.getByLabelText(/A\/B Grubu damgası/i);
    expect(screen.getByLabelText('A Grubu')).toBeInTheDocument();
    await user.click(stampCheckbox);
    expect(screen.queryByLabelText('A Grubu')).not.toBeInTheDocument();
  });

  it('opens A4 At & Düzenle canvas mode, adds an A4 page, and places whiteout, text, and answer space overlays', async () => {
    window.history.replaceState(null, '', '#studyo');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /A4 At & Düzenle/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /A4 At & Düzenle/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/Hazır A4 Sınav Kâğıdını Buraya Bırak/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    await user.click(screen.getByRole('button', { name: 'Boş A4 Sayfası Aç' }));
    expect(screen.getByLabelText('Sayfa 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Beyaz Kapatıcı (Silgi)' }));
    await user.click(screen.getByRole('button', { name: '+ Metin Kutusu' }));
    await user.click(screen.getAllByRole('button', { name: '+ Açık Uçlu Alan' })[0]);

    expect(screen.getByText('Yeni metin veya soru başlığı...')).toBeInTheDocument();
    expect(screen.getByText('Cevap:')).toBeInTheDocument();
  });
});
