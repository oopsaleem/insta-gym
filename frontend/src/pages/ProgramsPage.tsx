import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dumbbell, Plus, X } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { Program } from '../api/types';
import { ProgramForm } from '../components/ProgramForm';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';

export default function ProgramsPage() {
  const { t, i18n } = useTranslation();
  const [programs, setPrograms] = useState<Program[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const loadPrograms = useCallback(async () => {
    setLoadError('');
    try {
      const res = await apiFetch<{ programs: Program[] }>('programs/list.php');
      setPrograms(res.programs);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : t('programs.loadError'));
    }
  }, [t, i18n.language]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  async function handleCreated() {
    setShowForm(false);
    await loadPrograms();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="cn-font-heading text-lg font-medium">{t('programs.title')}</h1>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? (
            <>
              <X data-icon="inline-start" />
              {t('programs.cancel')}
            </>
          ) : (
            <>
              <Plus data-icon="inline-start" />
              {t('programs.newProgram')}
            </>
          )}
        </Button>
      </div>

      {loadError && (
        <Alert variant="destructive">
          <AlertTitle>{loadError}</AlertTitle>
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{t('programs.newProgram')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ProgramForm mode="create" onSuccess={handleCreated} onCancel={() => setShowForm(false)} />
          </CardContent>
        </Card>
      )}

      {programs === null ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : programs.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dumbbell />
            </EmptyMedia>
            <EmptyTitle>{t('programs.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('programs.emptyDescription')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setShowForm(true)}>{t('programs.newProgram')}</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {programs.map((p) => (
            <Link key={p.id} to={`/programs/${p.id}`} className="block">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="truncate">{p.name}</CardTitle>
                  {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{t('programs.exercisesCount', { count: p.exercise_count })}</Badge>
                  {(p.is_professional === true || p.is_professional === 1) && (
                    <Badge variant="outline">{t('programs.savedTag')}</Badge>
                  )}
                </CardContent>
                <CardFooter className="pb-4">
                  <span className="text-xs text-muted-foreground">{t('programDetail.viewProgram')}</span>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
