import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dumbbell, Plus, Trash2, X } from 'lucide-react';
import { apiFetch, ApiError } from '../api/client';
import type { Exercise, Program } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Field, FieldGroup, FieldLabel } from '@/styles/base-nova/ui-rtl/field';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { Textarea } from '@/styles/base-nova/ui-rtl/textarea';
import { NativeSelect, NativeSelectOption } from '@/styles/base-nova/ui-rtl/native-select';
import { Badge } from '@/styles/base-nova/ui-rtl/badge';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/styles/base-nova/ui-rtl/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/styles/base-nova/ui-rtl/alert-dialog';

interface DraftExercise {
  exercise_id: string;
  target_sets: number;
  target_reps: number | '';
  target_weight_kg: number | '';
}

export default function ProgramsPage() {
  const { t } = useTranslation();
  const [programs, setPrograms] = useState<Program[] | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [draft, setDraft] = useState<DraftExercise[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');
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
    apiFetch<{ exercises: Exercise[] }>('exercises/list.php')
      .then((res) => setExercises(res.exercises))
      .catch(() => {});
  }, [loadPrograms]);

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
      setFormError(err instanceof ApiError ? err.message : t('programs.createError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteProgram(id: number) {
    setLoadError('');
    try {
      await apiFetch('programs/delete.php', { method: 'DELETE', body: { id } });
      await loadPrograms();
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : t('programs.deleteError'));
    }
  }

  function exerciseName(id: string): string {
    return exercises.find((e) => e.id === id)?.name || id;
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
                  <Input
                    id="prog-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={120}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="prog-desc">{t('programs.description')}</FieldLabel>
                  <Textarea
                    id="prog-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={500}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="ex-picker">{t('programs.addExercise')}</FieldLabel>
                  <div className="flex gap-2">
                    <NativeSelect
                      id="ex-picker"
                      className="flex-1"
                      value={pickerExerciseId}
                      onChange={(e) => setPickerExerciseId(e.target.value)}
                      disabled={exercises.length === 0}
                    >
                      <NativeSelectOption value="">{t('programs.selectExercise')}</NativeSelectOption>
                      {exercises.map((ex) => (
                        <NativeSelectOption key={ex.id} value={ex.id}>
                          {ex.name} ({ex.body_part})
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                    <Button type="button" variant="outline" onClick={addExerciseToDraft} disabled={!pickerExerciseId}>
                      {t('programs.add')}
                    </Button>
                  </div>
                </Field>

                {draft.length > 0 && (
                  <Card size="sm" className="py-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('programs.exercise')}</TableHead>
                          <TableHead>{t('programs.sets')}</TableHead>
                          <TableHead>{t('programs.reps')}</TableHead>
                          <TableHead>{t('programs.weightKg')}</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {draft.map((d) => (
                          <TableRow key={d.exercise_id}>
                            <TableCell className="max-w-32 truncate whitespace-normal font-medium">
                              {exerciseName(d.exercise_id)}
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                className="w-16"
                                value={d.target_sets}
                                onChange={(e) =>
                                  updateDraft(d.exercise_id, { target_sets: Number(e.target.value) })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                className="w-16"
                                value={d.target_reps}
                                onChange={(e) =>
                                  updateDraft(d.exercise_id, {
                                    target_reps: e.target.value === '' ? '' : Number(e.target.value),
                                  })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="0.5"
                                className="w-20"
                                value={d.target_weight_kg}
                                onChange={(e) =>
                                  updateDraft(d.exercise_id, {
                                    target_weight_kg: e.target.value === '' ? '' : Number(e.target.value),
                                  })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t('programs.remove')}
                                onClick={() => removeDraft(d.exercise_id)}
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
            <Card key={p.id}>
              <CardHeader>
                <CardTitle className="truncate">{p.name}</CardTitle>
                {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                <Badge variant="secondary">{t('programs.exercisesCount', { count: p.exercise_count })}</Badge>
              </CardContent>
              <CardFooter>
                <AlertDialog>
                  <AlertDialogTrigger render={<Button variant="ghost" className="w-full" />}>
                    <Trash2 data-icon="inline-start" />
                    {t('programs.delete')}
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('programs.deleteConfirmTitle', { name: p.name })}</AlertDialogTitle>
                      <AlertDialogDescription>{t('programs.deleteConfirmDescription')}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => deleteProgram(p.id)}>
                        {t('programs.deleteConfirmAction')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
