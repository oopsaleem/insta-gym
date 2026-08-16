import { KeyboardEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Plus } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { Exercise, SessionDetail, WorkoutSet } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { NativeSelect, NativeSelectOption } from '@/styles/base-nova/ui-rtl/native-select';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';

type DraftSet = { weight: string; reps: string; rpe: string };

function blurOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter') {
    e.preventDefault();
    e.currentTarget.blur();
  }
}

function WorkoutSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-9 w-full rounded-lg" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

export default function WorkoutSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loggingId, setLoggingId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, DraftSet>>({});

  const load = useCallback(async () => {
    if (!sessionId) return;
    setLoadError('');
    try {
      const res = await apiFetch<{ session: SessionDetail }>('workout/session.php', { query: { id: sessionId } });
      setSession(res.session);
      const nextDrafts: Record<number, DraftSet> = {};
      res.session.exercises.forEach((group) => {
        group.sets.forEach((s) => {
          nextDrafts[s.id] = {
            weight: s.weight_kg !== null ? String(s.weight_kg) : '',
            reps: s.reps !== null ? String(s.reps) : '',
            rpe: s.rpe !== null ? String(s.rpe) : '',
          };
        });
      });
      setDrafts(nextDrafts);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : t('workout.loadError'));
    }
  }, [sessionId, t]);

  useEffect(() => {
    load();
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php')
      .then((res) => setExercises(res.exercises))
      .catch(() => {});
  }, [load]);

  function updateDraft(setId: number, patch: Partial<DraftSet>) {
    setDrafts((prev) => ({ ...prev, [setId]: { ...prev[setId], ...patch } }));
  }

  async function logSet(set: WorkoutSet) {
    const d = drafts[set.id];
    if (!d) return;
    setLoggingId(set.id);
    setActionError('');
    try {
      await apiFetch('workout/log-set.php', {
        method: 'POST',
        body: {
          set_id: set.id,
          weight: d.weight === '' ? null : Number(d.weight),
          reps: d.reps === '' ? null : Number(d.reps),
          rpe: d.rpe === '' ? null : Number(d.rpe),
        },
      });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('workout.logError'));
    } finally {
      setLoggingId(null);
    }
  }

  async function addSet(exerciseId: string) {
    if (!session) return;
    setBusy(true);
    setActionError('');
    try {
      await apiFetch('workout/add-exercise.php', {
        method: 'POST',
        body: { session_id: session.id, exercise_id: exerciseId },
      });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('workout.addSetError'));
    } finally {
      setBusy(false);
    }
  }

  async function addNewExercise() {
    if (!pickerExerciseId) return;
    await addSet(pickerExerciseId);
    setPickerExerciseId('');
  }

  async function finishWorkout() {
    if (!session) return;
    setBusy(true);
    setActionError('');
    try {
      await apiFetch('workout/finish-session.php', { method: 'POST', body: { session_id: session.id } });
      navigate(`/workout/${session.id}/result`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('workout.finishError'));
      setBusy(false);
    }
  }

  if (!session && loadError) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('workout.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{loadError}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!session) {
    return <WorkoutSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="cn-font-heading truncate text-lg font-medium">{session.title || t('workout.workout')}</h1>
        <Button disabled={busy} onClick={finishWorkout}>
          {busy ? <Spinner /> : null}
          {t('workout.finishWorkout')}
        </Button>
      </div>

      {actionError && (
        <Alert variant="destructive">
          <AlertTitle>{actionError}</AlertTitle>
        </Alert>
      )}

      {session.exercises.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyTitle>{t('workout.noExercisesTitle')}</EmptyTitle>
            <EmptyDescription>{t('workout.noExercisesDescription')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        session.exercises.map((group) => (
          <Card key={group.exercise_id} className="py-0">
            <CardHeader className="border-b pt-4 pb-4">
              <CardTitle className="truncate">{group.exercise_name}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{t('workout.set')}</TableHead>
                  <TableHead>{t('workout.weightKg')}</TableHead>
                  <TableHead>{t('workout.reps')}</TableHead>
                  <TableHead>{t('workout.rpe')}</TableHead>
                  <TableHead className="w-16" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.sets.map((set) => {
                  const d = drafts[set.id] || { weight: '', reps: '', rpe: '' };
                  return (
                    <TableRow key={set.id} className={set.is_logged ? 'bg-primary/5' : undefined}>
                      <TableCell className="tabular-nums">{set.set_number}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="0.5"
                          className="w-20"
                          value={d.weight}
                          onChange={(e) => updateDraft(set.id, { weight: e.target.value })}
                          onBlur={() => logSet(set)}
                          onKeyDown={blurOnEnter}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          className="w-16"
                          value={d.reps}
                          onChange={(e) => updateDraft(set.id, { reps: e.target.value })}
                          onBlur={() => logSet(set)}
                          onKeyDown={blurOnEnter}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={10}
                          step="0.5"
                          className="w-16"
                          value={d.rpe}
                          onChange={(e) => updateDraft(set.id, { rpe: e.target.value })}
                          onBlur={() => logSet(set)}
                          onKeyDown={blurOnEnter}
                        />
                      </TableCell>
                      <TableCell>
                        {set.is_logged ? (
                          <Badge className="gap-1">
                            <Check data-icon="inline-start" />
                            {t('workout.logged')}
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            disabled={loggingId === set.id}
                            onClick={() => logSet(set)}
                          >
                            {loggingId === set.id ? <Spinner /> : t('workout.log')}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <CardContent className="border-t bg-muted/50 py-3">
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => addSet(group.exercise_id)}>
                <Plus data-icon="inline-start" />
                {t('workout.addSet')}
              </Button>
            </CardContent>
          </Card>
        ))
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('workout.addExercise')}</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          <NativeSelect
            className="flex-1"
            value={pickerExerciseId}
            onChange={(e) => setPickerExerciseId(e.target.value)}
            disabled={exercises.length === 0}
          >
            <NativeSelectOption value="">{t('workout.selectExercise')}</NativeSelectOption>
            {exercises.map((ex) => (
              <NativeSelectOption key={ex.id} value={ex.id}>
                {ex.name} ({ex.body_part})
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button variant="outline" disabled={busy || !pickerExerciseId} onClick={addNewExercise}>
            {t('workout.add')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
