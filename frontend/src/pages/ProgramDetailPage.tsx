import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Bookmark, BookmarkCheck, CalendarDays, ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { apiFetch, exerciseImageUrl, ApiError } from '../api/client';
import type { ProgramDay, ProgramDetail } from '../api/types';
import { experienceBadge } from '../lib/experience';
import { weekdayLabelKeys } from '../lib/weekdays';
import { ProgramForm } from '../components/ProgramForm';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/styles/base-nova/ui-rtl/tabs';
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

function setsSummary(day: ProgramDay['exercises'][number], t: TFunction): string {
  if (day.sets.length === 0) return '';
  return day.sets
    .map((s) => {
      const unit = day.logging_mode === 'duration' ? t('programDetail.seconds') : t('programDetail.reps');
      return `${s.repeat_count} × ${s.target_value ?? '—'} ${unit}`;
    })
    .join(', ');
}

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [program, setProgram] = useState<ProgramDetail | null>(null);
  const [activeDay, setActiveDay] = useState<string>('');
  const [error, setError] = useState('');
  const [startError, setStartError] = useState('');
  const [starting, setStarting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    if (!programId) return;
    setError('');
    try {
      const res = await apiFetch<{ program: ProgramDetail }>('programs/get.php', { query: { id: programId } });
      setProgram(res.program);
      setActiveDay(String(res.program.days[0]?.id ?? ''));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('programDetail.loadError'));
    }
  }, [programId, t, i18n.language]);

  useEffect(() => {
    load();
  }, [load]);

  async function start() {
    if (!program) return;
    setStarting(true);
    setStartError('');
    try {
      const res = await apiFetch<{ session_id: number }>('workout/start-session.php', {
        method: 'POST',
        body: { program_id: program.id, program_day_id: activeDay ? Number(activeDay) : undefined },
      });
      navigate(`/workout/${res.session_id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setStartError(t('programDetail.activeSessionExists'));
      } else {
        setStartError(err instanceof ApiError ? err.message : t('programDetail.startError'));
      }
      setStarting(false);
    }
  }

  async function toggleSave() {
    if (!program) return;
    setSaving(true);
    setSaveError('');
    try {
      if (program.is_saved) {
        await apiFetch('programs/unsave.php', { method: 'POST', body: { program_id: program.id } });
        setProgram({ ...program, is_saved: false });
      } else {
        await apiFetch('programs/save.php', { method: 'POST', body: { program_ids: [program.id] } });
        setProgram({ ...program, is_saved: true });
      }
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : program.is_saved
            ? t('programDetail.removeWorkoutError')
            : t('programDetail.addWorkoutError')
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!program) return;
    try {
      await apiFetch('programs/delete.php', { method: 'DELETE', body: { id: program.id } });
      navigate('/programs');
    } catch {
      setError(t('programDetail.deleteError'));
    }
  }

  if (!program && error) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('programDetail.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!program) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  const backTo = program.is_professional ? '/explore' : '/programs';

  if (editing) {
    return (
      <div className="flex flex-col gap-6">
        <Button variant="ghost" className="w-fit" onClick={() => setEditing(false)}>
          <ChevronLeft data-icon="inline-start" />
          {t('common.back')}
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>{t('programs.editProgram')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ProgramForm
              mode="edit"
              program={program}
              onCancel={() => setEditing(false)}
              onSuccess={async () => {
                setEditing(false);
                await load();
              }}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Button variant="ghost" className="w-fit" render={<Link to={backTo} />}>
        <ChevronLeft data-icon="inline-start" />
        {t('common.back')}
      </Button>

      <div className="flex flex-col gap-2">
        <h1 className="cn-font-heading text-lg font-medium">{program.name}</h1>
        {program.description && <p className="text-sm text-muted-foreground">{program.description}</p>}
        <div className="flex flex-wrap items-center gap-1.5">
          {program.collection_name && <Badge variant="secondary">{program.collection_name}</Badge>}
          {experienceBadge(program.experience) && (
            <Badge variant="outline">{t(experienceBadge(program.experience)!.labelKey)}</Badge>
          )}
          {program.avg_duration_min && (
            <Badge variant="outline">{t('explore.minPerDay', { count: program.avg_duration_min })}</Badge>
          )}
          {program.times_per_week && (
            <Badge variant="outline">{t('explore.timesPerWeek', { count: program.times_per_week })}</Badge>
          )}
        </div>
      </div>

      {startError && (
        <Alert variant="destructive">
          <AlertTitle>{startError}</AlertTitle>
        </Alert>
      )}
      {saveError && (
        <Alert variant="destructive">
          <AlertTitle>{saveError}</AlertTitle>
        </Alert>
      )}

      {program.days.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyTitle>{t('programDetail.noDaysTitle')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <Tabs value={activeDay} onValueChange={(v) => setActiveDay(String(v))}>
          {program.days.length > 1 && (
            <TabsList>
              {program.days.map((d) => (
                <TabsTrigger key={d.id} value={String(d.id)}>
                  {d.name || t('programDetail.dayN', { n: d.day_index + 1 })}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
          {program.days.map((d) => (
            <TabsContent key={d.id} value={String(d.id)} className="flex flex-col gap-3">
              {d.days_of_week && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CalendarDays className="size-4 shrink-0" />
                  <span>
                    {t('programDetail.suggestedDays', {
                      days: weekdayLabelKeys(d.days_of_week)
                        .map((key) => t(key))
                        .join(t('programDetail.daysSeparator')),
                    })}
                  </span>
                </div>
              )}
              {d.exercises.map((ex) => (
                <Card key={ex.id} className="flex-row items-center gap-3 py-2.5">
                  <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {ex.thumbnail && (
                      <img src={exerciseImageUrl(ex.thumbnail)} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <CardContent className="flex flex-1 flex-col gap-0.5 py-0">
                    <span className="truncate text-sm font-medium">{ex.exercise_name}</span>
                    <span className="text-xs text-muted-foreground">{setsSummary(ex, t)}</span>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      )}

      <div className="flex gap-2">
        <Button className="flex-1" disabled={starting || program.days.length === 0} onClick={start}>
          {starting ? <Spinner /> : null}
          {t('programDetail.start')}
        </Button>
        {program.is_professional === true || program.is_professional === 1 ? (
          <Button variant="outline" disabled={saving} onClick={toggleSave}>
            {saving ? (
              <Spinner />
            ) : program.is_saved ? (
              <BookmarkCheck data-icon="inline-start" />
            ) : (
              <Bookmark data-icon="inline-start" />
            )}
            {program.is_saved ? t('programDetail.removeWorkout') : t('programDetail.addWorkout')}
          </Button>
        ) : null}
        {!program.is_professional && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil data-icon="inline-start" />
            {t('programs.editProgram')}
          </Button>
        )}
        {!program.is_professional && (
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="outline" />}>
              <Trash2 data-icon="inline-start" />
              {t('programs.delete')}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('programs.deleteConfirmTitle', { name: program.name })}</AlertDialogTitle>
                <AlertDialogDescription>{t('programs.deleteConfirmDescription')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={remove}>
                  {t('programs.deleteConfirmAction')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
