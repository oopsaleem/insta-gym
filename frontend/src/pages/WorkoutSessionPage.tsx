import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiFetch, ApiError } from '../api/client';
import type { Exercise, SessionDetail, WorkoutSet } from '../api/types';

export default function WorkoutSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, { weight: string; reps: string; rpe: string }>>({});

  async function load() {
    if (!sessionId) return;
    try {
      const res = await apiFetch<{ session: SessionDetail }>('workout/session.php', { query: { id: sessionId } });
      setSession(res.session);
      const nextDrafts: Record<number, { weight: string; reps: string; rpe: string }> = {};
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
      setError(err instanceof ApiError ? err.message : t('workout.loadError'));
    }
  }

  useEffect(() => {
    load();
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php')
      .then((res) => setExercises(res.exercises))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  function updateDraft(setId: number, patch: Partial<{ weight: string; reps: string; rpe: string }>) {
    setDrafts((prev) => ({ ...prev, [setId]: { ...prev[setId], ...patch } }));
  }

  async function logSet(set: WorkoutSet) {
    const d = drafts[set.id];
    if (!d) return;
    setBusy(true);
    setError('');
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
      setError(err instanceof ApiError ? err.message : t('workout.logError'));
    } finally {
      setBusy(false);
    }
  }

  async function addSet(exerciseId: string) {
    if (!session) return;
    setBusy(true);
    try {
      await apiFetch('workout/add-exercise.php', {
        method: 'POST',
        body: { session_id: session.id, exercise_id: exerciseId },
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('workout.addSetError'));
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
    setError('');
    try {
      await apiFetch('workout/finish-session.php', { method: 'POST', body: { session_id: session.id } });
      navigate(`/workout/${session.id}/result`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('workout.finishError'));
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return <main className="page"><p>{error || t('common.loading')}</p></main>;
  }

  return (
    <main className="page">
      <div className="section-header">
        <h1>{session.title || t('workout.workout')}</h1>
        <button className="btn btn-primary" disabled={busy} onClick={finishWorkout}>
          {t('workout.finishWorkout')}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {session.exercises.map((group) => (
        <section className="card session-exercise" key={group.exercise_id}>
          <h3>{group.exercise_name}</h3>
          <table className="sets-table">
            <thead>
              <tr>
                <th>{t('workout.set')}</th>
                <th>{t('workout.weightKg')}</th>
                <th>{t('workout.reps')}</th>
                <th>{t('workout.rpe')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {group.sets.map((set) => {
                const d = drafts[set.id] || { weight: '', reps: '', rpe: '' };
                return (
                  <tr key={set.id} className={set.is_logged ? 'set-logged' : ''}>
                    <td>{set.set_number}</td>
                    <td>
                      <input
                        type="number"
                        step="0.5"
                        className="form-control form-control-sm"
                        value={d.weight}
                        onChange={(e) => updateDraft(set.id, { weight: e.target.value })}
                        onBlur={() => logSet(set)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        value={d.reps}
                        onChange={(e) => updateDraft(set.id, { reps: e.target.value })}
                        onBlur={() => logSet(set)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.5"
                        className="form-control form-control-sm"
                        value={d.rpe}
                        onChange={(e) => updateDraft(set.id, { rpe: e.target.value })}
                        onBlur={() => logSet(set)}
                      />
                    </td>
                    <td>
                      <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => logSet(set)}>
                        {t('workout.log')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => addSet(group.exercise_id)}>
            {t('workout.addSet')}
          </button>
        </section>
      ))}

      <section className="card">
        <h3>{t('workout.addExercise')}</h3>
        <div className="picker-row">
          <select className="form-control" value={pickerExerciseId} onChange={(e) => setPickerExerciseId(e.target.value)}>
            <option value="">{t('workout.selectExercise')}</option>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.body_part})
              </option>
            ))}
          </select>
          <button className="btn btn-ghost" disabled={busy} onClick={addNewExercise}>
            {t('workout.add')}
          </button>
        </div>
      </section>
    </main>
  );
}
