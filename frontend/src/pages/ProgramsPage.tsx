import { FormEvent, useEffect, useState } from 'react';
import { apiFetch, ApiError } from '../api/client';
import type { Exercise, Program } from '../api/types';

interface DraftExercise {
  exercise_id: string;
  target_sets: number;
  target_reps: number | '';
  target_weight_kg: number | '';
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [draft, setDraft] = useState<DraftExercise[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  async function loadPrograms() {
    try {
      const res = await apiFetch<{ programs: Program[] }>('programs/list.php');
      setPrograms(res.programs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load programs');
    }
  }

  useEffect(() => {
    loadPrograms();
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php')
      .then((res) => setExercises(res.exercises))
      .catch(() => {});
  }, []);

  function addExerciseToDraft() {
    if (!pickerExerciseId) return;
    if (draft.some((d) => d.exercise_id === pickerExerciseId)) return;
    setDraft([...draft, { exercise_id: pickerExerciseId, target_sets: 3, target_reps: '', target_weight_kg: '' }]);
    setPickerExerciseId('');
  }

  function updateDraft(id: string, patch: Partial<DraftExercise>) {
    setDraft(draft.map((d) => (d.exercise_id === id ? { ...d, ...patch } : d)));
  }

  function removeDraft(id: string) {
    setDraft(draft.filter((d) => d.exercise_id !== id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (draft.length === 0) {
      setError('Add at least one exercise');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('programs/create.php', {
        method: 'POST',
        body: {
          name,
          description,
          exercises: draft.map((d) => ({
            exercise_id: d.exercise_id,
            target_sets: d.target_sets,
            target_reps: d.target_reps === '' ? null : d.target_reps,
            target_weight_kg: d.target_weight_kg === '' ? null : d.target_weight_kg,
          })),
        },
      });
      setName('');
      setDescription('');
      setDraft([]);
      setShowForm(false);
      await loadPrograms();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create program');
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteProgram(id: number) {
    try {
      await apiFetch('programs/delete.php', { method: 'DELETE', body: { id } });
      await loadPrograms();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete program');
    }
  }

  function exerciseName(id: string): string {
    return exercises.find((e) => e.id === id)?.name || id;
  }

  return (
    <main className="page">
      <div className="section-header">
        <h1>Programs</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New program'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <form className="card form-card" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="prog-name">Name</label>
            <input
              id="prog-name"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={120}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prog-desc">Description</label>
            <textarea
              id="prog-desc"
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="ex-picker">Add exercise</label>
            <div className="picker-row">
              <select id="ex-picker" className="form-control" value={pickerExerciseId} onChange={(e) => setPickerExerciseId(e.target.value)}>
                <option value="">Select an exercise…</option>
                {exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.body_part})
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost" onClick={addExerciseToDraft}>
                Add
              </button>
            </div>
          </div>

          {draft.length > 0 && (
            <table className="draft-table">
              <thead>
                <tr>
                  <th>Exercise</th>
                  <th>Sets</th>
                  <th>Reps</th>
                  <th>Weight (kg)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {draft.map((d) => (
                  <tr key={d.exercise_id}>
                    <td>{exerciseName(d.exercise_id)}</td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="form-control form-control-sm"
                        value={d.target_sets}
                        onChange={(e) => updateDraft(d.exercise_id, { target_sets: Number(e.target.value) })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="form-control form-control-sm"
                        value={d.target_reps}
                        onChange={(e) =>
                          updateDraft(d.exercise_id, { target_reps: e.target.value === '' ? '' : Number(e.target.value) })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        className="form-control form-control-sm"
                        value={d.target_weight_kg}
                        onChange={(e) =>
                          updateDraft(d.exercise_id, {
                            target_weight_kg: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeDraft(d.exercise_id)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save program'}
          </button>
        </form>
      )}

      <div className="card-grid">
        {programs.map((p) => (
          <div className="card" key={p.id}>
            <h3>{p.name}</h3>
            {p.description && <p className="muted">{p.description}</p>}
            <p className="muted">{p.exercise_count} exercises</p>
            <button className="btn btn-ghost" onClick={() => deleteProgram(p.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
