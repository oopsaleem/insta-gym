import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { apiFetch, exerciseImageUrl, ApiError } from '../api/client';
import type { Exercise, ExerciseListResponse, Muscle, Equipment } from '../api/types';
import { Card, CardContent } from '@/styles/base-nova/ui-rtl/card';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { NativeSelect, NativeSelectOption } from '@/styles/base-nova/ui-rtl/native-select';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';

const LIMIT = 30;

export default function ExerciseLibraryPage() {
  const { t, i18n } = useTranslation();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [muscles, setMuscles] = useState<Muscle[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [q, setQ] = useState('');
  const [muscleId, setMuscleId] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    apiFetch<{ muscles: Muscle[] }>('muscles/list.php').then((res) => setMuscles(res.muscles)).catch(() => {});
    apiFetch<{ equipment: Equipment[] }>('equipment/list.php').then((res) => setEquipment(res.equipment)).catch(() => {});
  }, [i18n.language]);

  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await apiFetch<ExerciseListResponse>('exercises/list.php', {
          query: {
            q: q || undefined,
            muscle_id: muscleId || undefined,
            equipment_id: equipmentId || undefined,
            page: nextPage,
            limit: LIMIT,
          },
        });
        setExercises((prev) => (append ? [...prev, ...res.exercises] : res.exercises));
        setTotal(res.total);
        setPage(nextPage);
      } catch (err) {
        setLoadError(err instanceof ApiError ? err.message : t('exercises.loadError'));
      } finally {
        setLoading(false);
      }
    },
    [q, muscleId, equipmentId, t]
  );

  useEffect(() => {
    const id = window.setTimeout(() => load(1, false), 250);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, muscleId, equipmentId, i18n.language]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="cn-font-heading text-lg font-medium">{t('exercises.title')}</h1>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-8"
            placeholder={t('exercises.searchPlaceholder')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <NativeSelect value={muscleId} onChange={(e) => setMuscleId(e.target.value)} className="sm:w-44">
          <NativeSelectOption value="">{t('exercises.allMuscles')}</NativeSelectOption>
          {muscles
            .filter((m) => !m.hidden)
            .map((m) => (
              <NativeSelectOption key={m.id} value={String(m.id)}>
                {m.name}
              </NativeSelectOption>
            ))}
        </NativeSelect>
        <NativeSelect value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)} className="sm:w-44">
          <NativeSelectOption value="">{t('exercises.allEquipment')}</NativeSelectOption>
          {equipment.map((eq) => (
            <NativeSelectOption key={eq.id} value={String(eq.id)}>
              {eq.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {loadError && (
        <Alert variant="destructive">
          <AlertTitle>{loadError}</AlertTitle>
        </Alert>
      )}

      {exercises.length === 0 && loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-xl" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>{t('exercises.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('exercises.emptyDescription')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {exercises.map((ex) => (
              <Link key={ex.id} to={`/exercises/${ex.id}`} className="block">
                <Card className="overflow-hidden py-0 transition-colors hover:bg-muted/50">
                  <div className="aspect-square w-full overflow-hidden bg-muted">
                    {ex.thumbnail ? (
                      <img
                        src={exerciseImageUrl(ex.thumbnail)}
                        alt={ex.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : null}
                  </div>
                  <CardContent className="flex flex-col gap-1 py-2.5">
                    <span className="truncate text-sm font-medium">{ex.name}</span>
                    <div className="flex items-center gap-1">
                      <Badge variant="secondary" className="truncate">
                        {ex.muscle_name}
                      </Badge>
                      {ex.logging_mode === 'duration' && (
                        <Badge variant="outline">{t('exercises.duration')}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
          {exercises.length < total && (
            <Button variant="outline" disabled={loading} onClick={() => load(page + 1, true)}>
              {loading ? <Spinner /> : null}
              {t('exercises.loadMore')}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
