import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dumbbell, TrendingUp, CalendarCheck } from 'lucide-react';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Card, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Separator } from '@/styles/base-nova/ui-rtl/separator';

export default function LandingPage() {
  const { t } = useTranslation();

  const features = [
    { icon: Dumbbell, title: t('landing.feature1Title'), description: t('landing.feature1Description') },
    { icon: TrendingUp, title: t('landing.feature2Title'), description: t('landing.feature2Description') },
    { icon: CalendarCheck, title: t('landing.feature3Title'), description: t('landing.feature3Description') },
  ];

  return (
    <main className="flex w-full flex-col gap-10 px-4 py-8 sm:gap-14 sm:px-6 sm:py-12">
      <section className="flex flex-col items-center gap-4 text-center">
        <Badge variant="secondary">{t('landing.badge')}</Badge>
        <h1 className="text-3xl font-semibold leading-tight sm:text-5xl">
          Insta<span className="text-primary dark:text-chart-3">Gym</span>
        </h1>
        <p className="max-w-md text-sm text-muted-foreground sm:max-w-lg sm:text-base">
          {t('landing.subtitle')}
        </p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button size="lg" className="w-full sm:w-auto" render={<Link to="/register" />}>
            {t('landing.getStarted')}
          </Button>
          <Button size="lg" variant="outline" className="w-full sm:w-auto" render={<Link to="/login" />}>
            {t('auth.signIn')}
          </Button>
        </div>
      </section>

      <Separator />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <feature.icon className="size-6 text-primary dark:text-chart-3" />
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </main>
  );
}
