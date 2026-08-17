import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dumbbell, Plus, Trash2, X } from 'lucide-react';
import { apiFetch, exerciseImageUrl, ApiError } from '../api/client';
import type { Exercise, Program } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Field, FieldGroup, FieldLabel } from '@/styles/base-nova/ui-rtl/field';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { Textarea } from '@/styles/base-nova/ui-rtl/textarea';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';

interface DraftExercise {
  exercise: Exercise;
  target_sets: number;
  target_value: number | '';
  target_weight_kg: number | '';
}

export default function ProgramsPage() {
  const { t } = useTranslation();
  const [programs, setPrograms] = useState<Program[] | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [draft, setDraft] = useState<DraftExercise[]>([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Exercise[]>([]);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const loadPrograms = useCallback(async () => {
    setLoadError('');
    try {
      const res = await apiFetch<{ programs: Program[] }>('programs/list.php');
      setPrograms(res.programs);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : t('programs.loadError'));
    }
  }, [t]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  useEffect(() => {
    if (search.trim() === '') {
      setSearchResults([]);
      return;
    }
    const id = window.setTimeout(() => {
      apiFetch<{ exercises: Exercise[] }>('exercises/list.php', { query: { q: search, limit: 8 } })
        .then((res) => setSearchResults(res.exercises))
        .catch(() => {});
    }, 250);
    return () => window.clearTimeout(id);
  }, [search]);

  function addExerciseToDraft(exercise: Exercise) {
    if (draft.some((d) => d.exercise.id === exercise.id)) return;
    setDraft([...draft, { exercise, target_sets: 3, target_value: exercise.logging_mode === 'duration' ? 30 : 10, target_weight_kg: '' }]);
    setSearch('');
    setSearchResults([]);
  }

  function updateDraft(id: number, patch: Partial<DraftExercise>) {
    setDraft(draft.map((d) => (d.exercise.id === id ? { ...d, ...patch } : d)));
  }

  function removeDraft(id: number) {
    setDraft(draft.filter((d) => d.exercise.id !== id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (draft.length === 0) {
      setFormError(t('programs.addAtLeastOne'));
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('programs/create.php', {
        method: 'POST',
        body: {
          name,
          description,
          days: [
            {
              exercises: draft.map((d) => ({
                exercise_id: d.exercise.id,
                target_sets: d.target_sets,
                target_value: d.target_value === '' ? null : d.target_value,
                target_weight_kg: d.target_weight_kg === '' ? null : d.target_weight_kg,
              })),
            },
          ],
        },
      });
      setName('');
      setDescription('');
      setDraft([]);
      setShowForm(false);
      await loadPrograms();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t('programs.createError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="cn-font-heading text-lg font-medium">{t('programs.title')}</h1>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? (
            <>
              <X data-icon="inline-start" />
              {t('programs.cancel')}
            </>
          ) : (
            <>
              <Plus data-icon="inline-start" />
              {t('programs.newProgram')}
            </>
          )}
        </Button>
      </div>

      {loadError && (
        <Alert variant="destructive">
          <AlertTitle>{loadError}</AlertTitle>
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{t('programs.newProgram')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                {formError && (
                  <Alert variant="destructive">
                    <AlertTitle>{formError}</AlertTitle>
                  </Alert>
                )}

                <Field>
                  <FieldLabel htmlFor="prog-name">{t('programs.name')}</FieldLabel>
                  <Input id="prog-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} />
                </Field>

                <Field>
                  <FieldLabel htmlFor="prog-desc">{t('programs.description')}</FieldLabel>
                  <Textarea id="prog-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
                </Field>

                <Field>
                  <FieldLabel htmlFor="ex-search">{t('programs.addExercise')}</FieldLabel>
                  <Input
                    id="ex-search"
                    placeholder={t('exercises.searchPlaceholder')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {searchResults.length > 0 && (
                    <div className="flex flex-col overflow-hidden rounded-lg ring-1 ring-border">
                      {searchResults.map((ex) => (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => addExerciseToDraft(ex)}
                          className="flex items-center gap-2 px-2.5 py-2 text-start text-sm hover:bg-muted"
                        >
                          <span className="size-8 shrink-0 overflow-hidden rounded-md bg-muted">
                            {ex.thumbnail && (
                              <img src={exerciseImageUrl(ex.thumbnail)} alt="" className="h-full w-full object-cover" />
                            )}
                          </span>
                          <span className="flex-1 truncate">{ex.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{ex.muscle_name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </Field>

                {draft.length > 0 && (
                  <Card size="sm" className="py-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('programs.exercise')}</TableHead>
                          <TableHead>{t('programs.sets')}</TableHead>
                          <TableHead>{t('programDetail.reps')}</TableHead>
                          <TableHead>{t('programs.weightKg')}</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {draft.map((d) => (
                          <TableRow key={d.exercise.id}>
                            <TableCell className="max-w-32 truncate whitespace-normal font-medium">
                              {d.exercise.name}
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                className="w-16"
                                value={d.target_sets}
                                onChange={(e) => updateDraft(d.exercise.id, { target_sets: Number(e.target.value) })}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                className="w-16"
                                value={d.target_value}
                                onChange={(e) =>
                                  updateDraft(d.exercise.id, {
                                    target_value: e.target.value === '' ? '' : Number(e.target.value),
                                  })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              {d.exercise.logging_mode === 'reps' ? (
                                <Input
                                  type="number"
                                  inputMode="decimal"
                                  min={0}
                                  step="0.5"
                                  className="w-20"
                                  value={d.target_weight_kg}
                                  onChange={(e) =>
                                    updateDraft(d.exercise.id, {
                                      target_weight_kg: e.target.value === '' ? '' : Number(e.target.value),
                                    })
                                  }
                                />
                              ) : (
                                <span className="text-muted-foreground">{t('common.dash')}</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t('programs.remove')}
                                onClick={() => removeDraft(d.exercise.id)}
                              >
                                <Trash2 />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                )}

                <Button type="submit" disabled={submitting}>
                  {submitting ? <Spinner /> : null}
                  {submitting ? t('programs.saving') : t('programs.saveProgram')}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      )}

      {programs === null ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : programs.length === 0 ? (
        <Empty className="border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dumbbell />
            </EmptyMedia>
            <EmptyTitle>{t('programs.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('programs.emptyDescription')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setShowForm(true)}>{t('programs.newProgram')}</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {programs.map((p) => (
            <Link key={p.id} to={`/programs/${p.id}`} className="block">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="truncate">{p.name}</CardTitle>
                  {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{t('programs.exercisesCount', { count: p.exercise_count })}</Badge>
                  {(p.is_professional === true || p.is_professional === 1) && (
                    <Badge variant="outline">{t('programs.savedTag')}</Badge>
                  )}
                </CardContent>
                <CardFooter className="pb-4">
                  <span className="text-xs text-muted-foreground">{t('programDetail.viewProgram')}</span>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
