import { KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Play, Plus, Square } from 'lucide-react';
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

type DraftSet = { weight: string; reps: string; rpe: string; duration: string };

function blurOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter') {
    e.preventDefault();
    e.currentTarget.blur();
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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

/** A single duration-mode set row: a target pill, a running stopwatch, and a manual override. */
function DurationSetRow({
  set,
  onLog,
  logging,
}: {
  set: WorkoutSet;
  onLog: (setId: number, durationSec: number) => void;
  logging: boolean;
}) {
  const { t } = useTranslation();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [manual, setManual] = useState(set.duration_sec !== null ? String(set.duration_sec) : '');
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  function toggleTimer() {
    if (running) {
      setRunning(false);
      setManual(String(elapsed));
      onLog(set.id, elapsed);
    } else {
      setElapsed(0);
      setRunning(true);
    }
  }

  return (
    <div className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${set.is_logged ? 'bg-primary/5' : 'bg-muted/40'}`}>
      <span className="w-6 shrink-0 text-sm tabular-nums text-muted-foreground">{set.set_number}</span>
      <Input
        type="number"
        inputMode="numeric"
        min={0}
        className="w-20"
        value={manual}
        disabled={running}
        onChange={(e) => setManual(e.target.value)}
        onBlur={() => manual !== '' && onLog(set.id, Number(manual))}
        onKeyDown={blurOnEnter}
      />
      <span className="text-xs text-muted-foreground">{t('workout.seconds')}</span>
      <div className="flex flex-1 items-center justify-end gap-2">
        {running && <span className="tabular-nums text-sm font-medium text-primary dark:text-chart-3">{formatClock(elapsed)}</span>}
        <Button type="button" size="icon-sm" variant={running ? 'destructive' : 'outline'} onClick={toggleTimer} aria-label={running ? t('workout.stop') : t('workout.startTimer')}>
          {running ? <Square /> : <Play />}
        </Button>
        {set.is_logged && !running ? (
          <Badge className="gap-1">
            <Check data-icon="inline-start" />
            {t('workout.logged')}
          </Badge>
        ) : null}
        {logging && <Spinner />}
      </div>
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
            duration: s.duration_sec !== null ? String(s.duration_sec) : '',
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
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php', { query: { limit: 100 } })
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

  async function logDurationSet(setId: number, durationSec: number) {
    setLoggingId(setId);
    setActionError('');
    try {
      await apiFetch('workout/log-set.php', {
        method: 'POST',
        body: { set_id: setId, duration_sec: durationSec },
      });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('workout.logError'));
    } finally {
      setLoggingId(null);
    }
  }

  async function addSet(exerciseId: number) {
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
    await addSet(Number(pickerExerciseId));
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
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="truncate">{group.exercise_name}</CardTitle>
                {group.two_sides && <Badge variant="outline">{t('exercises.perSide')}</Badge>}
              </div>
            </CardHeader>

            {group.logging_mode === 'duration' ? (
              <CardContent className="flex flex-col gap-1.5 py-3">
                {group.sets.map((set) => (
                  <DurationSetRow key={set.id} set={set} onLog={logDurationSet} logging={loggingId === set.id} />
                ))}
              </CardContent>
            ) : (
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
                    const d = drafts[set.id] || { weight: '', reps: '', rpe: '', duration: '' };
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
                            <Button size="sm" disabled={loggingId === set.id} onClick={() => logSet(set)}>
                              {loggingId === set.id ? <Spinner /> : t('workout.log')}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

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
              <NativeSelectOption key={ex.id} value={String(ex.id)}>
                {ex.name} ({ex.muscle_name})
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
