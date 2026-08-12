import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { apiFetch, ApiError } from '../api/client';
import type { SessionResult } from '../api/types';

function formatDuration(sec: number | null, t: TFunction): string {
  if (sec === null) return t('common.dash');
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return t('common.minutesShort', { count: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t('common.hoursMinutesShort', { h, m }) : t('common.hoursShort', { h });
}

export default function WorkoutResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { t } = useTranslation();
  const [result, setResult] = useState<SessionResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) return;
    apiFetch<{ session: SessionResult }>('workout/result.php', { query: { id: sessionId } })
      .then((res) => setResult(res.session))
      .catch((err) => setError(err instanceof ApiError ? err.message : t('result.loadError')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  if (!result) {
    return <main className="page"><p>{error || t('common.loading')}</p></main>;
  }

  return (
    <main className="page">
      <div className="section-header">
        <h1>{result.title || t('result.workoutComplete')}</h1>
        <Link className="btn btn-ghost" to="/">
          {t('result.backToDashboard')}
        </Link>
      </div>

      <section className="stat-grid">
        <div className="stat-tile">
          <span className="stat-value">{result.set_count}</span>
          <span className="stat-label">{t('result.sets')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{Math.round(result.total_volume).toLocaleString()} kg</span>
          <span className="stat-label">{t('result.totalVolume')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-value">{formatDuration(result.duration_sec, t)}</span>
          <span className="stat-label">{t('result.duration')}</span>
        </div>
      </section>

      {result.exercises.map((group) => (
        <section className="card session-exercise" key={group.exercise_id}>
          <h3>{group.exercise_name}</h3>
          <table className="sets-table">
            <thead>
              <tr>
                <th>{t('result.set')}</th>
                <th>{t('result.weightKg')}</th>
                <th>{t('result.reps')}</th>
                <th>{t('result.rpe')}</th>
                <th>{t('result.oneRm')}</th>
                <th>{t('result.pr')}</th>
              </tr>
            </thead>
            <tbody>
              {group.sets.map((set) => (
                <tr key={set.id}>
                  <td>{set.set_number}</td>
                  <td>{set.weight_kg ?? t('common.dash')}</td>
                  <td>{set.reps ?? t('common.dash')}</td>
                  <td>{set.rpe ?? t('common.dash')}</td>
                  <td>{set.one_rm ?? t('common.dash')}</td>
                  <td>
                    {set.prs.length > 0 ? (
                      <span className="pr-badge">🏆 {set.prs.join(', ')}</span>
                    ) : (
                      t('common.dash')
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
