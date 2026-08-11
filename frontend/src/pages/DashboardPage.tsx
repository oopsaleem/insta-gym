import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, ApiError } from '../api/client';
import type { DashboardSummary } from '../api/types';

function formatDuration(sec: number | null): string {
  if (sec === null) return '—';
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function load() {
    try {
      const res = await apiFetch<DashboardSummary>('dashboard/summary.php');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function startWorkout(programId: number) {
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ session_id: number }>('workout/start-session.php', {
        method: 'POST',
        body: { program_id: programId },
      });
      navigate(`/workout/${res.session_id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start workout');
    } finally {
      setBusy(false);
    }
  }

  async function discardActive(sessionId: number) {
    setBusy(true);
    try {
      await apiFetch('workout/discard-session.php', { method: 'POST', body: { session_id: sessionId } });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not discard session');
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <main className="page"><p>{error || 'Loading…'}</p></main>;
  }

  const trend =
    data.lastWeekVolume > 0
      ? Math.round(((data.weekVolume - data.lastWeekVolume) / data.lastWeekVolume) * 100)
      : null;

  return (
    <main className="page">
      {error && <div className="alert alert-error">{error}</div>}

      {data.activeSession && (
        <div className="banner banner-active">
          <div>
            <strong>{data.activeSession.title || 'Active workout'}</strong>
            <span className="muted"> · {data.activeSession.sets_completed} sets logged</span>
          </div>
          <div className="banner-actions">
            <Link className="btn btn-primary" to={`/workout/${data.activeSession.id}`}>
              Resume
            </Link>
            <button className="btn btn-ghost" disabled={busy} onClick={() => discardActive(data.activeSession!.id)}>
              Discard
            </button>
          </div>
        </div>
      )}

      <section className="stat-grid">
        <div className="stat-tile">
          <span className="stat-value">{data.programCount}</span>
          <span className="stat-label">Programs</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{data.workoutCount}</span>
          <span className="stat-label">Workouts</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{data.prCount}</span>
          <span className="stat-label">Personal Records</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{Math.round(data.weekVolume).toLocaleString()} kg</span>
          <span className="stat-label">
            This week{trend !== null && (trend >= 0 ? ` ▲${trend}%` : ` ▼${Math.abs(trend)}%`)}
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>My Programs</h2>
          <Link to="/programs">Manage programs</Link>
        </div>
        {data.myPrograms.length === 0 ? (
          <p className="muted">No programs yet — create one to get started.</p>
        ) : (
          <div className="card-grid">
            {data.myPrograms.map((p) => (
              <div className="card" key={p.id}>
                <h3>{p.name}</h3>
                <p className="muted">{p.exercise_count} exercises</p>
                <button
                  className="btn btn-primary"
                  disabled={busy || !!data.activeSession}
                  onClick={() => startWorkout(p.id)}
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <h2>Recent Workouts</h2>
        </div>
        {data.recentWorkouts.length === 0 ? (
          <p className="muted">No finished workouts yet.</p>
        ) : (
          <ul className="list">
            {data.recentWorkouts.map((w) => (
              <li className="list-row" key={w.id}>
                <Link to={`/workout/${w.id}/result`}>
                  <strong>{w.title || 'Workout'}</strong>
                </Link>
                <span className="muted">{w.session_date}</span>
                <span>{w.set_count} sets</span>
                <span>{Math.round(w.total_volume).toLocaleString()} kg</span>
                <span>{formatDuration(w.duration_sec)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
