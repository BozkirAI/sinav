import type { AppSettings, ExamDraft, ThemeId } from '../domain/types';
import type { ScoreStatus } from '../domain/scoring';
import { ThemeMenu } from './ThemeMenu';
import {
  IconAlert,
  IconArchive,
  IconCheck,
  IconDownload,
  IconImport,
  IconPrint,
  IconSpark,
} from './Icons';

interface TopBarProps {
  drafts: ExamDraft[];
  activeDraftId: string;
  scoreStatus: ScoreStatus;
  settings: AppSettings;
  bankCount: number;
  onGoLanding: () => void;
  onSelectDraft: (id: string) => void;
  onOpenImport: () => void;
  onOpenBank: () => void;
  onOpenAi: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleLowRam: () => void;
}

export function TopBar({
  drafts,
  activeDraftId,
  scoreStatus,
  settings,
  bankCount,
  onGoLanding,
  onSelectDraft,
  onOpenImport,
  onOpenBank,
  onOpenAi,
  onOpenBackup,
  onPrint,
  onChangeTheme,
  onToggleLowRam,
}: TopBarProps) {
  return (
    <header className="app-topbar">
      <div className="brand-group">
        <a
          href="#tanitim"
          className="brand-link"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
              e.preventDefault();
              onGoLanding();
            }
          }}
          title="Tanıtım sayfasına dön"
        >
          <div className="brand-lockup">
            <div className="brand-logo-line">
              <img
                src="/bozkiredu-wordmark.png"
                alt=""
                aria-hidden="true"
                width={116}
                height={19}
                className="brand-wordmark"
                decoding="async"
              />
              <span className="brand-product-pill">Sınav</span>
            </div>
            <h1 className="sr-only" translate="no">BozkırEdu Sınav Stüdyosu</h1>
            <span className="brand-sub">Çevrimdışı A/B Yazılı, Rubrik ve Optik Form</span>
          </div>
        </a>
      </div>

      <div className="topbar-center">
        <label htmlFor="draft-select" className="sr-only">
          Aktif sınav taslağı
        </label>
        <select
          id="draft-select"
          name="active-draft"
          className="select select-inline"
          value={activeDraftId}
          onChange={(e) => onSelectDraft(e.target.value)}
          aria-label="Aktif sınav taslağı"
        >
          {drafts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.header.grade}. Sınıf {d.header.subject || 'Sınav'} ({d.questions.length} soru)
            </option>
          ))}
        </select>

        <div
          className={`score-pill tabular-nums ${scoreStatus.status}`}
          role="status"
          aria-live="polite"
          title={scoreStatus.detailLabel}
        >
          {scoreStatus.status === 'exact' ? <IconCheck /> : <IconAlert />}
          <span>{scoreStatus.shortLabel}</span>
        </div>
      </div>

      <nav className="topbar-actions" aria-label="Stüdyo araçları">
        <button type="button" className="btn btn-with-icon" onClick={onOpenImport}>
          <IconImport />
          <span>Hızlı İçe Aktar</span>
        </button>

        <button type="button" className="btn btn-with-icon tabular-nums" onClick={onOpenBank}>
          <IconArchive />
          <span>Havuz ({bankCount})</span>
        </button>

        <button type="button" className="btn btn-with-icon" onClick={onOpenAi}>
          <IconSpark />
          <span>AI Asistan</span>
        </button>

        <button type="button" className="btn btn-with-icon" onClick={onOpenBackup}>
          <IconDownload />
          <span>Şablon / Yedek</span>
        </button>

        <ThemeMenu
          theme={settings.theme}
          lowRamMode={settings.lowRamMode}
          onChangeTheme={onChangeTheme}
          onToggleLowRam={onToggleLowRam}
        />

        <button type="button" className="btn btn-primary btn-with-icon" onClick={onPrint}>
          <IconPrint />
          <span>Yazdır / PDF</span>
        </button>
      </nav>
    </header>
  );
}
