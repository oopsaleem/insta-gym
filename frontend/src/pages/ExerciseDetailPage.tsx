import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { apiFetch, exerciseImageUrl, ApiError } from '../api/client';
import type { ExerciseDetail } from '../api/types';
import { ExerciseFadeCarousel } from '@/components/ExerciseFadeCarousel';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';

export default function ExerciseDetailPage() {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const { t, i18n } = useTranslation();
  const [exercise, setExercise] = useState<ExerciseDetail | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!exerciseId) return;
    setError('');
    try {
      const res = await apiFetch<{ exercise: ExerciseDetail }>('exercises/get.php', { query: { id: exerciseId } });
      setExercise(res.exercise);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('exercises.loadError'));
    }
  }, [exerciseId, i18n.language, t]);

  useEffect(() => {
    setExercise(null);
    load();
  }, [load]);

  if (!exercise && error) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('exercises.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!exercise) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  const steps = (exercise.instructions || '').split('\n\n').filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <Button variant="ghost" className="w-fit" render={<Link to="/exercises" />}>
        <ChevronLeft data-icon="inline-start" />
        {t('exercises.backToLibrary')}
      </Button>

      <ExerciseFadeCarousel images={exercise.images} alt={exercise.name} className="max-h-96" />

      <div className="flex flex-col gap-2">
        <h1 className="cn-font-heading text-lg font-medium">{exercise.name}</h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{exercise.muscle_name}</Badge>
          <Badge variant="outline">
            {exercise.logging_mode === 'duration' ? t('exercises.duration') : t('exercises.reps')}
          </Badge>
          {!!exercise.two_sides && <Badge variant="outline">{t('exercises.perSide')}</Badge>}
          {exercise.equipment.map((eq) => (
            <Badge key={eq.id} variant="outline">
              {eq.name}
            </Badge>
          ))}
        </div>
      </div>

      {steps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t('exercises.instructions')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-2 ps-4 text-sm text-foreground marker:text-muted-foreground [&>li]:list-decimal">
              {steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {exercise.alternatives.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="cn-font-heading text-base font-medium">{t('exercises.alternatives')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {exercise.alternatives.map((alt) => (
              <Link key={alt.id} to={`/exercises/${alt.id}`} className="block">
                <Card className="overflow-hidden py-0 transition-colors hover:bg-muted/50">
                  <div className="aspect-square w-full overflow-hidden bg-muted">
                    {alt.thumbnail ? (
                      <img
                        src={exerciseImageUrl(alt.thumbnail)}
                        alt={alt.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : null}
                  </div>
                  <CardContent className="py-2.5">
                    <span className="line-clamp-2 text-sm font-medium">{alt.name}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
