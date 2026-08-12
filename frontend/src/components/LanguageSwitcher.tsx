import { LanguagesIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const LANGUAGES = [
  { code: 'en', labelKey: 'common.english' },
  { code: 'ar', labelKey: 'common.arabic' },
] as const;

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="icon" aria-label={t('common.language')}>
            <LanguagesIcon data-icon="inline-start" />
          </Button>
        }
      />
      <DropdownMenuContent>
        <DropdownMenuGroup>
          {LANGUAGES.map((lang) => (
            <DropdownMenuItem key={lang.code} onClick={() => i18n.changeLanguage(lang.code)}>
              {t(lang.labelKey)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
