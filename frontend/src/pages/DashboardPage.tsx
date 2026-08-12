import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { apiFetch, ApiError } from '../api/client';
import type { DashboardSummary } from '../api/types';

function formatDuration(sec: number | null, t: TFunction): string {
  if (sec === null) return t('common.dash');
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return t('common.minutesShort', { count: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t('common.hoursMinutesShort', { h, m }) : t('common.hoursShort', { h });
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function load() {
    try {
      const res = await apiFetch<DashboardSummary>('dashboard/summary.php');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('dashboard.loadError'));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setError(err instanceof ApiError ? err.message : t('dashboard.startError'));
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
      setError(err instanceof ApiError ? err.message : t('dashboard.discardError'));
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <main className="page"><p>{error || t('common.loading')}</p></main>;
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
            <strong>{data.activeSession.title || t('dashboard.activeWorkout')}</strong>
            <span className="muted"> · {t('dashboard.setsLogged', { count: data.activeSession.sets_completed })}</span>
          </div>
          <div className="banner-actions">
            <Link className="btn btn-primary" to={`/workout/${data.activeSession.id}`}>
              {t('dashboard.resume')}
            </Link>
            <button className="btn btn-ghost" disabled={busy} onClick={() => discardActive(data.activeSession!.id)}>
              {t('dashboard.discard')}
            </button>
          </div>
        </div>
      )}

      <section className="stat-grid">
        <div className="stat-tile">
          <span className="stat-value">{data.programCount}</span>
          <span className="stat-label">{t('dashboard.programs')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{data.workoutCount}</span>
          <span className="stat-label">{t('dashboard.workouts')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{data.prCount}</span>
          <span className="stat-label">{t('dashboard.personalRecords')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{Math.round(data.weekVolume).toLocaleString()} kg</span>
          <span className="stat-label">
            {t('dashboard.thisWeek')}
            {trend !== null && (trend >= 0 ? ` ▲${trend}%` : ` ▼${Math.abs(trend)}%`)}
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>{t('dashboard.myPrograms')}</h2>
          <Link to="/programs">{t('dashboard.managePrograms')}</Link>
        </div>
        {data.myPrograms.length === 0 ? (
          <p className="muted">{t('dashboard.noPrograms')}</p>
        ) : (
          <div className="card-grid">
            {data.myPrograms.map((p) => (
              <div className="card" key={p.id}>
                <h3>{p.name}</h3>
                <p className="muted">{t('dashboard.exercisesCount', { count: p.exercise_count })}</p>
                <button
                  className="btn btn-primary"
                  disabled={busy || !!data.activeSession}
                  onClick={() => startWorkout(p.id)}
                >
                  {t('dashboard.start')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <h2>{t('dashboard.recentWorkouts')}</h2>
        </div>
        {data.recentWorkouts.length === 0 ? (
          <p className="muted">{t('dashboard.noWorkouts')}</p>
        ) : (
          <ul className="list">
            {data.recentWorkouts.map((w) => (
              <li className="list-row" key={w.id}>
                <Link to={`/workout/${w.id}/result`}>
                  <strong>{w.title || t('dashboard.workout')}</strong>
                </Link>
                <span className="muted">{w.session_date}</span>
                <span>{t('dashboard.setsCount', { count: w.set_count })}</span>
                <span>{Math.round(w.total_volume).toLocaleString()} kg</span>
                <span>{formatDuration(w.duration_sec, t)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
