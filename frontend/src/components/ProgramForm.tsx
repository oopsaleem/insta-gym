import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { apiFetch, exerciseImageUrl, ApiError } from '../api/client';
import type { Exercise, ProgramDetail } from '../api/types';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card } from '@/styles/base-nova/ui-rtl/card';
import { Field, FieldGroup, FieldLabel, FieldDescription } from '@/styles/base-nova/ui-rtl/field';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { Textarea } from '@/styles/base-nova/ui-rtl/textarea';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';
import { Spinner } from '@/styles/base-nova/ui-rtl/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/styles/base-nova/ui-rtl/table';

interface DraftExercise {
  exercise: Exercise;
  target_sets: number;
  target_value: number | '';
  target_weight_kg: number | '';
}

// exercise_type: 0 external-load reps, 1 bodyweight timed interval, 2
// isometric hold, 4 cardio machine (see sql/schema.sql — only type 0 logs
// reps). Weight only applies to type 0; a cardio-machine set is one
// continuous duration, not a set count.
const isCardio = (exerciseType: number) => exerciseType === 4;
const hasWeight = (exerciseType: number) => exerciseType === 0;

// The create/edit form only ever produces a single-day plan (one flat
// exercise list, see handleSubmit below), so every editable custom program
// has exactly one program_days row — safe to pre-fill straight from days[0].
function draftFromProgram(program: ProgramDetail): DraftExercise[] {
  const day = program.days[0];
  if (!day) return [];
  return day.exercises.map((ex) => {
    const set = ex.sets[0];
    return {
      exercise: {
        id: ex.exercise_id,
        name: ex.exercise_name,
        slug: '',
        muscle_id: ex.muscle_id,
        muscle_name: ex.muscle_name,
        exercise_type: ex.exercise_type,
        logging_mode: ex.logging_mode,
        gym_required: false,
        two_sides: false,
        thumbnail: ex.thumbnail,
      },
      target_sets: set?.repeat_count ?? 3,
      target_value: set?.target_value ?? (ex.logging_mode === 'duration' ? 30 : 10),
      target_weight_kg: hasWeight(ex.exercise_type) ? (set?.target_weight_kg ?? '') : '',
    };
  });
}

export interface ProgramFormProps {
  mode: 'create' | 'edit';
  /** Required when mode === 'edit' — the program being edited. */
  program?: ProgramDetail;
  onSuccess: (id: number) => void;
  onCancel: () => void;
}

export function ProgramForm({ mode, program, onSuccess, onCancel }: ProgramFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(program?.name_en ?? '');
  const [nameAr, setNameAr] = useState(program?.name_ar ?? '');
  const [description, setDescription] = useState(program?.description_en ?? '');
  const [descriptionAr, setDescriptionAr] = useState(program?.description_ar ?? '');
  const [draft, setDraft] = useState<DraftExercise[]>(() => (program ? draftFromProgram(program) : []));
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Exercise[]>([]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    setDraft([
      ...draft,
      {
        exercise,
        target_sets: isCardio(exercise.exercise_type) ? 1 : 3,
        target_value: exercise.logging_mode === 'duration' ? 30 : 10,
        target_weight_kg: '',
      },
    ]);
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
      const res = await apiFetch<{ id: number }>(mode === 'edit' ? 'programs/update.php' : 'programs/create.php', {
        method: 'POST',
        body: {
          ...(mode === 'edit' && program ? { id: program.id } : {}),
          name,
          name_ar: nameAr,
          description,
          description_ar: descriptionAr,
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
      onSuccess(res.id);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : t(mode === 'edit' ? 'programs.updateError' : 'programs.createError')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
          <FieldLabel htmlFor="prog-name-ar">{t('programs.nameAr')}</FieldLabel>
          <Input id="prog-name-ar" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} maxLength={160} />
          <FieldDescription>{t('programs.bilingualHint')}</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="prog-desc">{t('programs.description')}</FieldLabel>
          <Textarea id="prog-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
        </Field>

        <Field>
          <FieldLabel htmlFor="prog-desc-ar">{t('programs.descriptionAr')}</FieldLabel>
          <Textarea
            id="prog-desc-ar"
            dir="rtl"
            value={descriptionAr}
            onChange={(e) => setDescriptionAr(e.target.value)}
            maxLength={500}
          />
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
                  <TableHead>{t('programs.repsOrDuration')}</TableHead>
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
                      {isCardio(d.exercise.exercise_type) ? (
                        <span className="text-muted-foreground">{t('programs.continuous')}</span>
                      ) : (
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          className="w-16"
                          value={d.target_sets}
                          onChange={(e) => updateDraft(d.exercise.id, { target_sets: Number(e.target.value) })}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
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
                        <span className="text-xs text-muted-foreground">
                          {d.exercise.logging_mode === 'duration' ? t('programDetail.seconds') : t('programDetail.reps')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {hasWeight(d.exercise.exercise_type) ? (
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

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? <Spinner /> : null}
            {submitting ? t('programs.saving') : mode === 'edit' ? t('programs.saveChanges') : t('programs.saveProgram')}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('programs.cancel')}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
