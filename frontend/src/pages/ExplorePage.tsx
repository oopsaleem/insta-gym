import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { ExploreResponse, GalleryProgram, ProgramCollection } from '../api/types';
import { experienceBadge } from '../lib/experience';
import { Card, CardContent, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';

function ProgramCard({ program }: { program: GalleryProgram }) {
  const { t } = useTranslation();
  const badge = experienceBadge(program.experience);
  return (
    <Link to={`/explore/programs/${program.id}`} className="block w-56 shrink-0 snap-start sm:w-64">
      <Card className="h-full">
        <CardHeader className="gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="truncate">{program.name}</CardTitle>
            {badge && (
              <Badge variant={badge.variant} className="shrink-0">
                {t(badge.labelKey)}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-1 text-sm text-muted-foreground">
          {program.description && <p className="line-clamp-2">{program.description}</p>}
          <span className="tabular-nums">
            {program.avg_duration_min ? t('explore.minPerDay', { count: program.avg_duration_min }) : null}
            {program.avg_duration_min && program.times_per_week ? ' · ' : ''}
            {program.times_per_week ? t('explore.timesPerWeek', { count: program.times_per_week }) : null}
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

function CollectionRow({ collection }: { collection: ProgramCollection }) {
  if (collection.programs.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="cn-font-heading text-base font-medium">{collection.name}</h2>
      {collection.description && <p className="text-sm text-muted-foreground">{collection.description}</p>}
      <div className="scroll-fade-x flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {collection.programs.map((p) => (
          <ProgramCard key={p.id} program={p} />
        ))}
      </div>
    </section>
  );
}

export default function ExplorePage() {
  const { t } = useTranslation();
  const [data, setData] = useState<ExploreResponse | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await apiFetch<ExploreResponse>('explore/collections.php');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('explore.loadError'));
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data && error) {
    return (
      <Empty className="border border-dashed border-border">
        <EmptyHeader>
          <EmptyTitle>{t('explore.loadErrorTitle')}</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={load}>{t('common.retry')}</Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-9 w-full rounded-lg" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const allEmpty = [...data.collections, ...data.sports].every((c) => c.programs.length === 0);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="cn-font-heading text-lg font-medium">{t('explore.title')}</h1>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {allEmpty ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Compass />
            </EmptyMedia>
            <EmptyTitle>{t('explore.emptyTitle')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {data.collections.map((c) => (
            <CollectionRow key={c.id} collection={c} />
          ))}
          {data.sports.length > 0 && (
            <div className="flex flex-col gap-6">
              <h2 className="cn-font-heading text-lg font-medium">{t('explore.sports')}</h2>
              {data.sports.map((c) => (
                <CollectionRow key={c.id} collection={c} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
