import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Dumbbell, TrendingDown, TrendingUp } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { DashboardSummary } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/styles/base-nova/ui-rtl/item';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/styles/base-nova/ui-rtl/alert-dialog';

function formatDuration(sec: number | null, t: TFunction): string {
  if (sec === null) return t('common.dash');
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return t('common.minutesShort', { count: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t('common.hoursMinutesShort', { h, m }) : t('common.hoursShort', { h });
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-20 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const res = await apiFetch<DashboardSummary>('dashboard/summary.php');
      setData(res);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : t('dashboard.loadError'));
    }
  }, [t, i18n.language]);

  useEffect(() => {
    load();
  }, [load]);

  async function startWorkout(programId: number) {
    setBusy(true);
    setActionError('');
    try {
      const res = await apiFetch<{ session_id: number }>('workout/start-session.php', {
        method: 'POST',
        body: { program_id: programId },
      });
      navigate(`/workout/${res.session_id}`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('dashboard.startError'));
      setBusy(false);
    }
  }

  async function discardActive(sessionId: number) {
    setBusy(true);
    setActionError('');
    try {
      await apiFetch('workout/discard-session.php', { method: 'POST', body: { session_id: sessionId } });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('dashboard.discardError'));
    } finally {
      setBusy(false);
    }
  }

  if (!data && loadError) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('dashboard.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{loadError}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!data) {
    return <DashboardSkeleton />;
  }

  const trend =
    data.lastWeekVolume > 0
      ? Math.round(((data.weekVolume - data.lastWeekVolume) / data.lastWeekVolume) * 100)
      : null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="cn-font-heading text-lg font-medium">{t('nav.dashboard')}</h1>

      {actionError && (
        <Alert variant="destructive">
          <AlertTitle>{actionError}</AlertTitle>
        </Alert>
      )}

      {data.activeSession && (
        <Item variant="outline" className="bg-card">
          <ItemMedia variant="icon">
            <Dumbbell />
          </ItemMedia>
          <ItemContent>
            <ItemTitle className="truncate">{data.activeSession.title || t('dashboard.activeWorkout')}</ItemTitle>
            <ItemDescription>
              {t('dashboard.setsLogged', { count: data.activeSession.sets_completed })}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button disabled={busy} render={<Link to={`/workout/${data.activeSession.id}`} />}>
              {t('dashboard.resume')}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="ghost" disabled={busy} />}>
                {t('dashboard.discard')}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('dashboard.discardConfirmTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>{t('dashboard.discardConfirmDescription')}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => discardActive(data.activeSession!.id)}
                  >
                    {t('dashboard.discardConfirmAction')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </ItemActions>
        </Item>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card size="sm">
          <CardContent className="flex flex-col gap-1">
            <span className="text-2xl font-medium tabular-nums">{data.programCount}</span>
            <span className="text-sm text-muted-foreground">{t('dashboard.programs')}</span>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col gap-1">
            <span className="text-2xl font-medium tabular-nums">{data.workoutCount}</span>
            <span className="text-sm text-muted-foreground">{t('dashboard.workouts')}</span>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col gap-1">
            <span className="text-2xl font-medium tabular-nums">{data.prCount}</span>
            <span className="text-sm text-muted-foreground">{t('dashboard.personalRecords')}</span>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col gap-1">
            <span className="text-2xl font-medium tabular-nums">
              {Math.round(data.weekVolume).toLocaleString()} kg
            </span>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              {t('dashboard.thisWeek')}
              {trend !== null && (
                <Badge variant={trend >= 0 ? 'default' : 'outline'} className="gap-0.5">
                  {trend >= 0 ? <TrendingUp data-icon="inline-start" /> : <TrendingDown data-icon="inline-start" />}
                  {Math.abs(trend)}%
                </Badge>
              )}
            </span>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="cn-font-heading text-base font-medium">{t('dashboard.myPrograms')}</h2>
          <Button variant="link" render={<Link to="/programs" />}>
            {t('dashboard.managePrograms')}
          </Button>
        </div>
        {data.myPrograms.length === 0 ? (
          <Empty className="border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Dumbbell />
              </EmptyMedia>
              <EmptyTitle>{t('dashboard.noProgramsTitle')}</EmptyTitle>
              <EmptyDescription>{t('dashboard.noPrograms')}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button render={<Link to="/programs" />}>{t('dashboard.createProgram')}</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.myPrograms.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle className="truncate">{p.name}</CardTitle>
                  <CardDescription>{t('dashboard.exercisesCount', { count: p.exercise_count })}</CardDescription>
                </CardHeader>
                <CardFooter>
                  <Button
                    className="w-full"
                    disabled={busy || !!data.activeSession}
                    onClick={() => startWorkout(p.id)}
                  >
                    {busy ? <Spinner /> : null}
                    {t('dashboard.start')}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="cn-font-heading text-base font-medium">{t('dashboard.recentWorkouts')}</h2>
        {data.recentWorkouts.length === 0 ? (
          <Empty className="border border-dashed border-border">
            <EmptyHeader>
              <EmptyTitle>{t('dashboard.noWorkoutsTitle')}</EmptyTitle>
              <EmptyDescription>{t('dashboard.noWorkouts')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dashboard.workout')}</TableHead>
                  <TableHead>{t('dashboard.setsColumn')}</TableHead>
                  <TableHead>{t('common.volume')}</TableHead>
                  <TableHead>{t('common.duration')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentWorkouts.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="max-w-40 truncate whitespace-normal">
                      <Link className="font-medium hover:underline" to={`/workout/${w.id}/result`}>
                        {w.title || t('dashboard.workout')}
                      </Link>
                      <div className="text-xs text-muted-foreground">{w.session_date}</div>
                    </TableCell>
                    <TableCell className="tabular-nums">{w.set_count}</TableCell>
                    <TableCell className="tabular-nums">{Math.round(w.total_volume).toLocaleString()} kg</TableCell>
                    <TableCell className="tabular-nums">{formatDuration(w.duration_sec, t)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </section>
    </div>
  );
}
