import { useEffect, useId, useRef, useState } from 'react';
import type { ThemeId } from '../domain/types';
import { THEMES } from './ThemeRegistry';
import { IconTheme } from './Icons';

interface ThemeMenuProps {
  theme: ThemeId;
  lowRamMode: boolean;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleLowRam: () => void;
}

export function ThemeMenu({
  theme,
  lowRamMode,
  onChangeTheme,
  onToggleLowRam,
}: ThemeMenuProps) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointer = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="theme-popover" ref={popoverRef}>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-with-icon"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <IconTheme />
        <span>Görünüm</span>
      </button>

      {open && (
        <div
          id={panelId}
          className="popover-panel"
          role="region"
          aria-label="Tema ve performans ayarları"
        >
          <div className="field-label">Arayüz teması (A4 kâğıt daima beyaz kalır)</div>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="theme-option"
                aria-pressed={theme === t.id}
                onClick={() => onChangeTheme(t.id)}
              >
                <span className="theme-swatch" style={{ background: t.swatch }} aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              name="low-ram-mode"
              checked={lowRamMode}
              onChange={onToggleLowRam}
            />
            <span>Animasyonsuz / Düşük RAM modu</span>
          </label>
        </div>
      )}
    </div>
  );
}
