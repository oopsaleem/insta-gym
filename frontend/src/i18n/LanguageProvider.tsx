import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DirectionProvider } from '@/styles/base-nova/ui-rtl/direction';
import { RTL_LANGUAGES } from './index';

function dirFor(lang: string): 'rtl' | 'ltr' {
  return RTL_LANGUAGES.includes(lang) ? 'rtl' : 'ltr';
}

// Mirrors ThemeProvider's "press D to toggle theme" guard: ignore held-key
// repeats, modifier combos, and typing inside form fields.
function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const [dir, setDir] = useState<'rtl' | 'ltr'>(() => dirFor(i18n.language));

  useEffect(() => {
    const applyDirection = (lang: string) => {
      const next = dirFor(lang);
      document.documentElement.dir = next;
      document.documentElement.lang = lang;
      setDir(next);
    };

    applyDirection(i18n.language);
    i18n.on('languageChanged', applyDirection);
    return () => {
      i18n.off('languageChanged', applyDirection);
    };
  }, [i18n]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.key.toLowerCase() !== 't') {
        return;
      }

      const nextLang = i18n.language === 'ar' ? 'en' : 'ar';
      i18n.changeLanguage(nextLang);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [i18n]);

  return <DirectionProvider direction={dir}>{children}</DirectionProvider>;
}
