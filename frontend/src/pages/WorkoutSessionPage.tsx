import { KeyboardEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Pause, Play, Plus, Trash2, X } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { Exercise, ExerciseDetail, SessionDetail, WorkoutSet } from '../api/types';
import { CountdownRing } from '../components/CountdownRing';
import { ExerciseFadeCarousel } from '../components/ExerciseFadeCarousel';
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

type DraftSet = { weight: string; reps: string; rpe: string; duration: string };

type ActiveTimer = {
  setId: number;
  exerciseId: number;
  target: number;
  remaining: number;
  status: 'running' | 'paused';
};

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

/**
 * A single duration-mode set row. Idle: a target-seconds input plus a start
 * button (or a manual override — typing a value and blurring logs it
 * directly, bypassing the timer). Active: swaps to a countdown ring that
 * runs down from the target to 0, auto-logging on natural completion.
 */
function DurationSetRow({
  set,
  activeTimer,
  disabled,
  onStart,
  onPauseResume,
  onCancel,
  onManualLog,
  logging,
}: {
  set: WorkoutSet;
  activeTimer: ActiveTimer | null;
  disabled: boolean;
  onStart: (set: WorkoutSet, targetSeconds: number) => void;
  onPauseResume: () => void;
  onCancel: () => void;
  onManualLog: (setId: number, durationSec: number) => void;
  logging: boolean;
}) {
  const { t } = useTranslation();
  const [manual, setManual] = useState(set.duration_sec !== null ? String(set.duration_sec) : '');

  if (activeTimer) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-muted/40 px-3 py-4">
        <span className="text-xs font-medium text-muted-foreground">{t('workout.setN', { n: set.set_number })}</span>
        <CountdownRing remaining={activeTimer.remaining} total={activeTimer.target} />
        <div className="flex gap-2">
          <Button type="button" size="icon-sm" variant="outline" onClick={onCancel} aria-label={t('common.cancel')}>
            <X />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant={activeTimer.status === 'running' ? 'secondary' : 'default'}
            onClick={onPauseResume}
            aria-label={activeTimer.status === 'running' ? t('workout.pause') : t('workout.resume')}
          >
            {activeTimer.status === 'running' ? <Pause /> : <Play />}
          </Button>
        </div>
      </div>
    );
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
        onChange={(e) => setManual(e.target.value)}
        onBlur={() => manual !== '' && onManualLog(set.id, Number(manual))}
        onKeyDown={blurOnEnter}
      />
      <span className="text-xs text-muted-foreground">{t('workout.seconds')}</span>
      <div className="flex flex-1 items-center justify-end gap-2">
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          disabled={disabled || manual === '' || Number(manual) <= 0}
          onClick={() => onStart(set, Number(manual))}
          aria-label={t('workout.startTimer')}
        >
          <Play />
        </Button>
        {set.is_logged && (
          <Badge className="gap-1">
            <Check data-icon="inline-start" />
            {t('workout.logged')}
          </Badge>
        )}
        {logging && <Spinner />}
      </div>
    </div>
  );
}

export default function WorkoutSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loggingId, setLoggingId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, DraftSet>>({});
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [exerciseImages, setExerciseImages] = useState<Record<number, string[]>>({});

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
  }, [sessionId, t, i18n.language]);

  useEffect(() => {
    load();
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php', { query: { limit: 100 } })
      .then((res) => setExercises(res.exercises))
      .catch(() => {});
  }, [load, i18n.language]);

  function updateDraft(setId: number, patch: Partial<DraftSet>) {
    setDrafts((prev) => ({ ...prev, [setId]: { ...prev[setId], ...patch } }));
  }

  // Ticks the active countdown down by one second while running.
  useEffect(() => {
    if (!activeTimer || activeTimer.status !== 'running') return;
    const id = window.setInterval(() => {
      setActiveTimer((prev) => (prev && prev.status === 'running' ? { ...prev, remaining: Math.max(0, prev.remaining - 1) } : prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer?.status, activeTimer?.setId]);

  // Reaching 0 while running auto-logs the set at its full target duration — no extra tap.
  useEffect(() => {
    if (activeTimer && activeTimer.status === 'running' && activeTimer.remaining === 0) {
      const { setId, target } = activeTimer;
      setActiveTimer(null);
      logDurationSet(setId, target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTimer]);

  function startDurationTimer(set: WorkoutSet, exerciseId: number, targetSeconds: number) {
    if (!targetSeconds || targetSeconds <= 0) return;
    setActiveTimer({ setId: set.id, exerciseId, target: targetSeconds, remaining: targetSeconds, status: 'running' });
    if (!exerciseImages[exerciseId]) {
      apiFetch<{ exercise: ExerciseDetail }>('exercises/get.php', { query: { id: exerciseId } })
        .then((res) => setExerciseImages((prev) => ({ ...prev, [exerciseId]: res.exercise.images })))
        .catch(() => {});
    }
  }

  function pauseResumeTimer() {
    setActiveTimer((prev) => (prev ? { ...prev, status: prev.status === 'running' ? 'paused' : 'running' } : prev));
  }

  function cancelTimer() {
    setActiveTimer(null);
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

  async function discardWorkout() {
    if (!session) return;
    setBusy(true);
    setActionError('');
    try {
      await apiFetch('workout/discard-session.php', { method: 'POST', body: { session_id: session.id } });
      navigate('/');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('workout.discardError'));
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
        <div className="flex shrink-0 gap-2">
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" disabled={busy} />}>
              <Trash2 data-icon="inline-start" />
              {t('workout.discard')}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('workout.discardConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>{t('workout.discardConfirmDescription')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={discardWorkout}>
                  {t('workout.discardConfirmAction')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button disabled={busy} onClick={finishWorkout}>
            {busy ? <Spinner /> : null}
            {t('workout.finishWorkout')}
          </Button>
        </div>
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
        session.exercises.map((group) => {
          const exerciseHasActiveTimer = activeTimer?.exerciseId === group.exercise_id;
          return (
          <Card key={group.exercise_id} className="py-0">
            {exerciseHasActiveTimer && (
              <ExerciseFadeCarousel
                images={exerciseImages[group.exercise_id] ?? []}
                alt={group.exercise_name}
                className="aspect-video w-full rounded-none rounded-t-xl"
              />
            )}
            <CardHeader className="border-b pt-4 pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="truncate">{group.exercise_name}</CardTitle>
                {group.two_sides && <Badge variant="outline">{t('exercises.perSide')}</Badge>}
              </div>
            </CardHeader>

            {group.logging_mode === 'duration' ? (
              <CardContent className="flex flex-col gap-1.5 py-3">
                {group.sets.map((set) => (
                  <DurationSetRow
                    key={set.id}
                    set={set}
                    activeTimer={activeTimer?.setId === set.id ? activeTimer : null}
                    disabled={activeTimer !== null && activeTimer.setId !== set.id}
                    onStart={(s, targetSeconds) => startDurationTimer(s, group.exercise_id, targetSeconds)}
                    onPauseResume={pauseResumeTimer}
                    onCancel={cancelTimer}
                    onManualLog={logDurationSet}
                    logging={loggingId === set.id}
                  />
                ))}
              </CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">{t('workout.set')}</TableHead>
                    {/* exercise_type 0 (external-load reps) is the only type this
                        table renders for (logging_mode 'reps') that also takes a
                        weight — 1/2/4 all go through the duration branch above,
                        but a custom exercise could still combine reps logging
                        with a non-weighted type, so check exercise_type directly
                        rather than assume every row here is external-load. */}
                    {group.exercise_type === 0 && <TableHead>{t('workout.weightKg')}</TableHead>}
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
                        {group.exercise_type === 0 && (
                          <TableCell>
                            <Input
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="0.5"
                              className="w-16"
                              value={d.weight}
                              onChange={(e) => updateDraft(set.id, { weight: e.target.value })}
                              onBlur={() => logSet(set)}
                              onKeyDown={blurOnEnter}
                            />
                          </TableCell>
                        )}
                        <TableCell>
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            className="w-14"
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
                            className="w-10"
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
          );
        })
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
