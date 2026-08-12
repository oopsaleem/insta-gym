import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RTL_LANGUAGES } from './index';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();

  useEffect(() => {
    const applyDirection = (lang: string) => {
      const dir = RTL_LANGUAGES.includes(lang) ? 'rtl' : 'ltr';
      document.documentElement.dir = dir;
      document.documentElement.lang = lang;
    };

    applyDirection(i18n.language);
    i18n.on('languageChanged', applyDirection);
    return () => {
      i18n.off('languageChanged', applyDirection);
    };
  }, [i18n]);

  return <>{children}</>;
}
