import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Trophy } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { SessionResult } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';

const PR_LABEL_KEYS: Record<string, string> = {
  weight: 'result.prWeight',
  reps: 'result.prReps',
  '1rm': 'result.prOneRm',
  volume: 'result.prVolume',
  duration: 'result.prDuration',
};

function formatDuration(sec: number | null, t: TFunction): string {
  if (sec === null) return t('common.dash');
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return t('common.minutesShort', { count: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t('common.hoursMinutesShort', { h, m }) : t('common.hoursShort', { h });
}

function prLabel(prType: string, t: TFunction): string {
  const key = PR_LABEL_KEYS[prType];
  return key ? t(key) : prType;
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export default function WorkoutResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { t, i18n } = useTranslation();
  const [result, setResult] = useState<SessionResult | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!sessionId) return;
    setError('');
    try {
      const res = await apiFetch<{ session: SessionResult }>('workout/result.php', { query: { id: sessionId } });
      setResult(res.session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('result.loadError'));
    }
  }, [sessionId, t, i18n.language]);

  useEffect(() => {
    load();
  }, [load]);

  if (!result && error) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('result.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!result) {
    return <ResultSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="cn-font-heading truncate text-lg font-medium">
          {result.title || t('result.workoutComplete')}
        </h1>
        <Button variant="outline" render={<Link to="/" />}>
          {t('result.backToDashboard')}
        </Button>
      </div>

      <section className="grid grid-cols-3 gap-3">
        <Card size="sm">
          <CardHeader className="gap-1">
            <span className="text-2xl font-medium tabular-nums">{result.set_count}</span>
            <span className="text-sm text-muted-foreground">{t('result.sets')}</span>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader className="gap-1">
            <span className="text-2xl font-medium tabular-nums">
              {Math.round(result.total_volume).toLocaleString()} kg
            </span>
            <span className="text-sm text-muted-foreground">{t('result.totalVolume')}</span>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader className="gap-1">
            <span className="text-2xl font-medium tabular-nums">{formatDuration(result.duration_sec, t)}</span>
            <span className="text-sm text-muted-foreground">{t('result.duration')}</span>
          </CardHeader>
        </Card>
      </section>

      {result.exercises.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyTitle>{t('result.noSetsTitle')}</EmptyTitle>
            <EmptyDescription>{t('result.noSetsDescription')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        result.exercises.map((group) => (
          <Card key={group.exercise_id} className="py-0">
            <CardHeader className="border-b py-4">
              <CardTitle className="truncate">{group.exercise_name}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{t('result.set')}</TableHead>
                  {group.logging_mode === 'duration' ? (
                    <TableHead>{t('workout.seconds')}</TableHead>
                  ) : (
                    <>
                      <TableHead>{t('result.weightKg')}</TableHead>
                      <TableHead>{t('result.reps')}</TableHead>
                      <TableHead>{t('result.oneRm')}</TableHead>
                    </>
                  )}
                  <TableHead>{t('result.rpe')}</TableHead>
                  <TableHead>{t('result.pr')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.sets.map((set) => (
                  <TableRow key={set.id} className={set.prs.length > 0 ? 'bg-primary/5' : undefined}>
                    <TableCell className="tabular-nums">{set.set_number}</TableCell>
                    {group.logging_mode === 'duration' ? (
                      <TableCell className="tabular-nums">{set.duration_sec ?? t('common.dash')}</TableCell>
                    ) : (
                      <>
                        <TableCell className="tabular-nums">{set.weight_kg ?? t('common.dash')}</TableCell>
                        <TableCell className="tabular-nums">{set.reps ?? t('common.dash')}</TableCell>
                        <TableCell className="tabular-nums">{set.one_rm ?? t('common.dash')}</TableCell>
                      </>
                    )}
                    <TableCell className="tabular-nums">{set.rpe ?? t('common.dash')}</TableCell>
                    <TableCell>
                      {set.prs.length > 0 ? (
                        <div className="flex flex-nowrap items-center gap-1">
                          <Trophy
                            className="size-3.5 shrink-0 text-primary dark:text-chart-3"
                            aria-hidden="true"
                          />
                          {set.prs.map((pr) => (
                            <Badge key={pr} variant="secondary">
                              {prLabel(pr, t)}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">{t('common.dash')}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ))
      )}
    </div>
  );
}
