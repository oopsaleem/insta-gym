import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, ApiError } from '../api/client';
import type { SessionResult } from '../api/types';

function formatDuration(sec: number | null): string {
  if (sec === null) return '—';
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export default function WorkoutResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [result, setResult] = useState<SessionResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) return;
    apiFetch<{ session: SessionResult }>('workout/result.php', { query: { id: sessionId } })
      .then((res) => setResult(res.session))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load result'));
  }, [sessionId]);

  if (!result) {
    return <main className="page"><p>{error || 'Loading…'}</p></main>;
  }

  return (
    <main className="page">
      <div className="section-header">
        <h1>{result.title || 'Workout complete'}</h1>
        <Link className="btn btn-ghost" to="/">
          Back to dashboard
        </Link>
      </div>

      <section className="stat-grid">
        <div className="stat-tile">
          <span className="stat-value">{result.set_count}</span>
          <span className="stat-label">Sets</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{Math.round(result.total_volume).toLocaleString()} kg</span>
          <span className="stat-label">Total volume</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{formatDuration(result.duration_sec)}</span>
          <span className="stat-label">Duration</span>
        </div>
      </section>

      {result.exercises.map((group) => (
        <section className="card session-exercise" key={group.exercise_id}>
          <h3>{group.exercise_name}</h3>
          <table className="sets-table">
            <thead>
              <tr>
                <th>Set</th>
                <th>Weight (kg)</th>
                <th>Reps</th>
                <th>RPE</th>
                <th>1RM</th>
                <th>PR</th>
              </tr>
            </thead>
            <tbody>
              {group.sets.map((set) => (
                <tr key={set.id}>
                  <td>{set.set_number}</td>
                  <td>{set.weight_kg ?? '—'}</td>
                  <td>{set.reps ?? '—'}</td>
                  <td>{set.rpe ?? '—'}</td>
                  <td>{set.one_rm ?? '—'}</td>
                  <td>
                    {set.prs.length > 0 ? (
                      <span className="pr-badge">🏆 {set.prs.join(', ')}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
