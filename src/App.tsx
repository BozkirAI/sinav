import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { AppSettings, ThemeId } from './domain/types';
import { loadActiveDraftId, loadSettings, saveSettings } from './storage/db';
import { getThemeMeta } from './components/ThemeRegistry';
import { LandingPage } from './components/LandingPage';
import type { BuiltinTemplateId } from './components/BackupModal';

const loadStudioModule = () => import('./components/StudioWorkspace');
const StudioWorkspace = lazy(() =>
  loadStudioModule().then((m) => ({ default: m.StudioWorkspace })),
);

type AppView = 'landing' | 'studio';

function resolveInitialView(): AppView {
  if (typeof window === 'undefined') return 'landing';
  const hash = window.location.hash.toLowerCase();
  if (hash === '#studyo' || hash === '#studio') return 'studio';
  return 'landing';
}

export function App() {
  const [view, setView] = useState<AppView>(resolveInitialView);
  const [requestedTemplate, setRequestedTemplate] = useState<BuiltinTemplateId | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [hasSavedDraft] = useState<boolean>(() => Boolean(loadActiveDraftId()));
  const didMountRef = useRef(false);

  // Sync URL hash navigation (Back / Forward browser buttons)
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#studyo' || hash === '#studio') {
        setView('studio');
      } else if (hash === '' || hash === '#tanitim' || hash === '#ust') {
        setView('landing');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Update document title & move focus cleanly when switching views (better-accessibility)
  useEffect(() => {
    document.title =
      view === 'studio'
        ? 'Sınav Düzenleyici · BozkırEdu Sınav Stüdyosu'
        : 'BozkırEdu Sınav Stüdyosu | Ücretsiz A/B Yazılı, Rubrik ve Optik Form';

    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const main = document.querySelector('main');
      if (main instanceof HTMLElement) {
        main.focus({ preventScroll: true });
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [view]);

  // Apply theme, low-RAM flag, color-scheme, and theme-color meta cleanly without smear (better-motion)
  useEffect(() => {
    const root = document.documentElement;
    const prevTheme = root.dataset.theme;
    const themeChanged = Boolean(prevTheme && prevTheme !== settings.theme);

    if (themeChanged) {
      root.dataset.themeSwitching = 'true';
    }

    root.dataset.theme = settings.theme;
    root.dataset.lowRam = settings.lowRamMode ? 'true' : 'false';

    const meta = getThemeMeta(settings.theme);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', meta.metaColor);
    }

    if (themeChanged) {
      // Force single synchronous style flush, then re-enable transitions on next frame
      void root.offsetHeight;
      window.requestAnimationFrame(() => {
        delete root.dataset.themeSwitching;
      });
    }

    saveSettings(settings);
  }, [settings]);

  const handleOpenStudio = useCallback((templateId?: BuiltinTemplateId) => {
    if (templateId) {
      setRequestedTemplate(templateId);
    }
    setView('studio');
    if (window.location.hash !== '#studyo') {
      window.history.pushState(null, '', '#studyo');
    }
  }, []);

  const handleGoLanding = useCallback(() => {
    setView('landing');
    if (window.location.hash) {
      window.history.pushState(null, '', '#tanitim');
    }
  }, []);

  const handlePreloadStudio = useCallback(() => {
    void loadStudioModule();
  }, []);

  const handleChangeTheme = useCallback((theme: ThemeId) => {
    setSettings((s) => ({ ...s, theme }));
  }, []);

  const handleToggleLowRam = useCallback(() => {
    setSettings((s) => ({ ...s, lowRamMode: !s.lowRamMode }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  if (view === 'landing') {
    return (
      <LandingPage
        settings={settings}
        savedDraftCount={hasSavedDraft ? 1 : 0}
        onOpenStudio={handleOpenStudio}
        onPreloadStudio={handlePreloadStudio}
        onChangeTheme={handleChangeTheme}
        onToggleLowRam={handleToggleLowRam}
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div className="studio-loading" role="status" aria-live="polite">
          <img
            src="/bozkiredu-wordmark.png"
            alt="BozkırEdu"
            width={128}
            height={21}
            className="brand-wordmark"
          />
          <span>Sınav stüdyosu hazırlanıyor…</span>
        </div>
      }
    >
      <StudioWorkspace
        settings={settings}
        requestedTemplate={requestedTemplate}
        onConsumedTemplate={() => setRequestedTemplate(null)}
        onGoLanding={handleGoLanding}
        onChangeTheme={handleChangeTheme}
        onToggleLowRam={handleToggleLowRam}
        onUpdateSettings={handleUpdateSettings}
      />
    </Suspense>
  );
}
