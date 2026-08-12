import { LanguagesIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const nextLang = i18n.language === 'ar' ? 'en' : 'ar';

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => i18n.changeLanguage(nextLang)}
      aria-label={t(nextLang === 'ar' ? 'common.arabic' : 'common.english')}
    >
      <LanguagesIcon data-icon="inline-start" />
    </Button>
  );
}
