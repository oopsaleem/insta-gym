export interface User {
  id: number;
  username: string;
  email: string;
}

export interface MeResponse {
  user: User | null;
  csrf_token: string;
}

export type LoggingMode = 'reps' | 'duration';

export interface Muscle {
  id: number;
  name: string;
  slug: string;
  hidden: boolean | number;
}

export interface Equipment {
  id: number;
  name: string;
}

export interface Exercise {
  id: number;
  name: string;
  slug: string;
  muscle_id: number;
  muscle_name: string;
  exercise_type: number;
  logging_mode: LoggingMode;
  gym_required: boolean | number;
  two_sides: boolean | number;
  thumbnail: string | null;
}

export interface ExerciseAlternative {
  id: number;
  name: string;
  logging_mode: LoggingMode;
  thumbnail: string | null;
  score: number;
}

export interface ExerciseDetail {
  id: number;
  name: string;
  slug: string;
  muscle_id: number;
  muscle_name: string;
  exercise_type: number;
  logging_mode: LoggingMode;
  experience: number;
  gym_required: boolean | number;
  two_sides: boolean | number;
  is_stretch: boolean | number;
  instructions: string | null;
  images: string[];
  equipment: Equipment[];
  alternatives: ExerciseAlternative[];
}

export interface ExerciseListResponse {
  exercises: Exercise[];
  total: number;
  page: number;
  limit: number;
}

// ── Explore / gallery ────────────────────────────────────────────────

export interface GalleryProgram {
  id: number;
  name: string;
  description: string | null;
  experience: number | null;
  avg_duration_min: number | null;
  times_per_week: number | null;
  color: number | null;
  sort_order: number;
  day_count: number;
  exercise_count: number;
}

export interface ProgramCollection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_sport: boolean | number;
  sort_order: number;
  programs: GalleryProgram[];
}

export interface ComboProgram {
  id: number;
  name: string;
  experience: number | null;
  avg_duration_min: number | null;
  times_per_week: number | null;
  color: number | null;
}

export interface ProgramCombo {
  id: number;
  avg_duration_min: number | null;
  times_per_week: number | null;
  program_a: ComboProgram;
  program_b: ComboProgram;
}

export interface GreatTogetherGroup {
  collection_id: number;
  collection_name: string;
  combos: ProgramCombo[];
}

export interface ExploreResponse {
  collections: ProgramCollection[];
  sports: ProgramCollection[];
  great_together: GreatTogetherGroup[];
}

// ── Programs ──────────────────────────────────────────────────────────

export interface Program {
  id: number;
  name: string;
  description: string | null;
  is_professional: boolean | number;
  saved_at: string | null;
  created_at: string;
  updated_at: string;
  day_count: number;
  exercise_count: number;
}

export interface ProgramExerciseSet {
  set_index: number;
  repeat_count: number;
  target_value: number | null;
  target_weight_kg: number | null;
}

export interface ProgramExercise {
  id: number;
  exercise_id: number;
  sort_order: number;
  rest_sec: number;
  notes: string | null;
  exercise_name: string;
  exercise_type: number;
  logging_mode: LoggingMode;
  muscle_id: number;
  muscle_name: string;
  thumbnail: string | null;
  sets: ProgramExerciseSet[];
}

export interface ProgramDay {
  id: number;
  day_index: number;
  name: string | null;
  note: string | null;
  /** RnD routine "days" verbatim (e.g. "2,4,6"), 1=Sunday..7=Saturday. NULL for user-built programs. */
  days_of_week: string | null;
  exercises: ProgramExercise[];
}

export interface ProgramDetail {
  id: number;
  name: string;
  description: string | null;
  name_en: string;
  name_ar: string | null;
  description_en: string | null;
  description_ar: string | null;
  experience: number | null;
  avg_duration_min: number | null;
  times_per_week: number | null;
  color: number | null;
  is_professional: boolean | number;
  is_saved: boolean | number;
  collection_id: number | null;
  collection_name: string | null;
  created_at: string;
  updated_at: string;
  days: ProgramDay[];
}

// ── Workout session ──────────────────────────────────────────────────

export interface WorkoutSet {
  id: number;
  set_number: number;
  is_warmup: boolean;
  is_logged: boolean;
  weight_kg: number | null;
  reps: number | null;
  duration_sec: number | null;
  rpe: number | null;
  one_rm: number | null;
  volume: number | null;
  rest_time_sec: number | null;
  notes: string | null;
}

export interface SessionExerciseGroup {
  exercise_id: number;
  exercise_name: string;
  exercise_type: number;
  logging_mode: LoggingMode;
  two_sides: boolean;
  muscle_name: string;
  sets: WorkoutSet[];
}

export interface SessionDetail {
  id: number;
  title: string | null;
  session_date: string;
  started_at: string | null;
  finished_at: string | null;
  notes: string | null;
  program_id: number | null;
  program_day_id: number | null;
  exercises: SessionExerciseGroup[];
}

export interface ResultSet {
  id: number;
  set_number: number;
  is_warmup: boolean;
  weight_kg: number | null;
  reps: number | null;
  duration_sec: number | null;
  rpe: number | null;
  one_rm: number | null;
  volume: number | null;
  prs: string[];
}

export interface ResultExerciseGroup {
  exercise_id: number;
  exercise_name: string;
  logging_mode: LoggingMode;
  muscle_name: string;
  sets: ResultSet[];
}

export interface SessionResult {
  id: number;
  title: string | null;
  session_date: string;
  started_at: string | null;
  finished_at: string | null;
  notes: string | null;
  duration_sec: number | null;
  total_volume: number;
  set_count: number;
  exercises: ResultExerciseGroup[];
}

export interface RecentWorkout {
  id: number;
  title: string | null;
  session_date: string;
  set_count: number;
  total_volume: number;
  duration_sec: number | null;
}

export interface ActiveSession {
  id: number;
  title: string | null;
  started_at: string | null;
  sets_completed: number;
}

export interface DashboardProgram {
  id: number;
  name: string;
  exercise_count: number;
}

export interface DashboardSummary {
  programCount: number;
  workoutCount: number;
  prCount: number;
  weekVolume: number;
  lastWeekVolume: number;
  recentWorkouts: RecentWorkout[];
  activeSession: ActiveSession | null;
  myPrograms: DashboardProgram[];
}
