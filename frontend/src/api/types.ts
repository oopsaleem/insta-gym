export interface User {
  id: number;
  username: string;
  email: string;
}

export interface MeResponse {
  user: User | null;
  csrf_token: string;
}

export interface Exercise {
  id: string;
  name: string;
  body_part: string | null;
  weight_type: string;
  category_id: number;
  category_name: string;
}

export interface Program {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  exercise_count: number;
}

export interface ProgramExercise {
  id: number;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  target_reps: number | null;
  target_weight_kg: number | null;
  rest_time_sec: number | null;
  notes: string | null;
  exercise_name: string;
  body_part: string | null;
  weight_type: string;
}

export interface ProgramDetail extends Program {
  exercises: ProgramExercise[];
}

export interface WorkoutSet {
  id: number;
  set_number: number;
  is_warmup: boolean;
  is_logged: boolean;
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  one_rm: number | null;
  volume: number | null;
  rest_time_sec: number | null;
  notes: string | null;
}

export interface SessionExerciseGroup {
  exercise_id: string;
  exercise_name: string;
  body_part: string | null;
  weight_type: string;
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
  exercises: SessionExerciseGroup[];
}

export interface ResultSet {
  id: number;
  set_number: number;
  is_warmup: boolean;
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  one_rm: number | null;
  volume: number | null;
  prs: string[];
}

export interface ResultExerciseGroup {
  exercise_id: string;
  exercise_name: string;
  body_part: string | null;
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
