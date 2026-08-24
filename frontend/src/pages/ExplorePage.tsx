import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Compass, Plus } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { ComboProgram, ExploreResponse, GalleryProgram, ProgramCollection, ProgramCombo } from '../api/types';
import { experienceBadge } from '../lib/experience';
import { routineColorHex } from '../lib/routineColor';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/styles/base-nova/ui-rtl/card';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';

function ProgramCard({ program }: { program: GalleryProgram }) {
  const { t } = useTranslation();
  const badge = experienceBadge(program.experience);
  const color = routineColorHex(program.color);
  return (
    <Link
      to={`/explore/programs/${program.id}`}
      className="block w-56 shrink-0 snap-start rounded-xl outline-none sm:w-64 focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <Card
        className={cn(
          'h-full transition-all',
          color ? 'ring-black/10 hover:ring-black/25' : 'hover:bg-muted/70 hover:ring-foreground/20'
        )}
        style={color ? { backgroundColor: color } : undefined}
      >
        <CardHeader className="gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className={cn('truncate', color && 'text-black')}>{program.name}</CardTitle>
            {badge && (
              <Badge
                variant={badge.variant}
                className={cn('shrink-0', color && 'border-transparent bg-black/15 text-black')}
              >
                {t(badge.labelKey)}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className={cn('flex flex-col gap-1 text-sm', color ? 'text-black' : 'text-muted-foreground')}>
          {/* {program.description && <p className="line-clamp-2">{program.description}</p>} */}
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

function ComboMini({ program }: { program: ComboProgram }) {
  const color = routineColorHex(program.color);
  return (
    <Link
      to={`/explore/programs/${program.id}`}
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-1 rounded-lg px-3 py-2 outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring/50',
        color ? 'hover:brightness-95' : 'bg-muted hover:bg-muted/70'
      )}
      style={color ? { backgroundColor: color } : undefined}
    >
      <span className={cn('text-sm font-medium', color && 'text-black')}>{program.name}</span>
    </Link>
  );
}

function ComboCard({ combo }: { combo: ProgramCombo }) {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const badge = experienceBadge(combo.program_b.experience ?? combo.program_a.experience);
  const color = routineColorHex(combo.program_b.color ?? combo.program_a.color);

  async function addBoth() {
    setState('saving');
    try {
      await apiFetch('programs/save.php', {
        method: 'POST',
        body: { program_ids: [combo.program_a.id, combo.program_b.id] },
      });
      setState('saved');
    } catch {
      setState('error');
    }
  }

  return (
    <Card className={cn('flex flex-col gap-3 p-3', state === 'saved' && 'combo-confirm-ring')}>
      <div className="flex items-stretch gap-2 flex-col">
        <ComboMini program={combo.program_a} />
        <Plus className="size-4 shrink-0 self-center text-muted-foreground" />
        <ComboMini program={combo.program_b} />
      </div>
      
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          {combo.avg_duration_min ? t('explore.minPerDay', { count: combo.avg_duration_min }) : null}
          {combo.avg_duration_min && combo.times_per_week ? ' · ' : ''}
          {combo.times_per_week ? t('explore.timesPerWeek', { count: combo.times_per_week }) : null}
        </span>
        {badge && (
          <Badge
            variant={badge.variant}
            className={cn('shrink-0', color && 'border-transparent text-black')}
            style={color ? { backgroundColor: color } : undefined}
          >
            {t(badge.labelKey)}
          </Badge>
        )}
      </div>
      <Button
        size="sm"
        variant={state === 'saved' ? 'outline' : 'default'}
        disabled={state === 'saving' || state === 'saved'}
        onClick={addBoth}
        className={state === 'saved' ? 'border-primary/30 bg-primary/10 text-primary disabled:opacity-100' : undefined}
      >
        {state === 'saving' && <Spinner />}
        {state === 'saved' ? (
          <>
            <Check data-icon="inline-start" />
            {t('explore.addedWorkouts')}
          </>
        ) : (
          t('explore.addBothWorkouts')
        )}
      </Button>
      {state === 'error' && (
        <span className="animate-in fade-in-0 slide-in-from-top-1 text-xs text-destructive duration-200">
          {t('explore.addWorkoutsError')}
        </span>
      )}
    </Card>
  );
}

export default function ExplorePage() {
  const { t, i18n } = useTranslation();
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
  }, [t, i18n.language]);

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
    <div className="flex flex-col gap-8 animate-in fade-in-0 duration-300">
      <h1 className="cn-font-heading text-lg font-medium">{t('explore.title')}</h1>

      {error && (
        <Alert variant="destructive" className="animate-in fade-in-0 slide-in-from-top-1 duration-200">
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
          {data.great_together.length > 0 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h2 className="cn-font-heading text-lg font-medium">{t('explore.greatTogether')}</h2>
                <p className="text-sm text-muted-foreground">{t('explore.greatTogetherHint')}</p>
              </div>
              {data.great_together.map((g) => (
                <section key={g.collection_id} className="flex flex-col gap-3">
                  <h3 className="cn-font-heading text-base font-medium">{g.collection_name}</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {g.combos.map((c) => (
                      <ComboCard key={c.id} combo={c} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
