import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DirectionProvider } from '@/styles/base-nova/ui-rtl/direction';
import { RTL_LANGUAGES } from './index';

function dirFor(lang: string): 'rtl' | 'ltr' {
  return RTL_LANGUAGES.includes(lang) ? 'rtl' : 'ltr';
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

  return <DirectionProvider direction={dir}>{children}</DirectionProvider>;
}
