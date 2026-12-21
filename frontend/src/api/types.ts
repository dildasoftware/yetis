// Sunucunun Pydantic şemalarının (backend/app/schemas) birebir karşılığı.
// Alan adları sözleşmedir (AGENTS.md 7.8): değiştirmeden önce Dilara ve İlayda'ya sor.

export type Subject = 'MATH' | 'SCI';
export type Day = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';
export type Mode = 'LIVE' | 'DEMO';
/** Kalite raporunun denetim biçimi; RULES: yapay zekâ kontrolleri çalışmadı, yalnız kurallar. */
export type QualityMode = Mode | 'RULES';
export type PackageStatus = 'draft' | 'review' | 'approved' | 'rejected';
export type ProgressState = 'not_started' | 'in_progress' | 'done' | 'stuck';
export type Channel = 'app' | 'school_device' | 'paper';
export type Verdict = 'PASS' | 'REVIEW' | 'REJECT';
export type CheckId = 'ANSWER' | 'OUTCOME' | 'ACCESS' | 'LANGUAGE' | 'VISUAL';
export type CheckStatus = 'PASS' | 'FAIL' | 'UNKNOWN';
export type Confidence = 'high' | 'medium' | 'low';
export type ReadingLevel = 'simple' | 'very_simple';

export type ErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'CONFLICT' | 'AI_UNAVAILABLE' | 'AI_BAD_OUTPUT';

export interface ErrorEnvelope {
  error: { code: ErrorCode | string; message: string; details: Record<string, unknown> };
}

export interface HealthResponse {
  status: 'ok';
  mode: Mode;
  ai_ready: boolean;
  features: Record<string, boolean>;
}

export interface Student {
  id: string;
  display_name: string;
  class_id: string;
}

export interface LessonSlot {
  slot_id: string;
  day: Day;
  period: number;
  subject: Subject;
  grade: number;
  teacher_id: string;
}

export interface ClassResponse {
  id: string;
  grade: number;
  school_name: string;
  students: Student[];
  timetable: LessonSlot[];
}

export interface Attendance {
  date: string;
  slot_id: string;
  absent_student_ids: string[];
  source: 'seed' | 'manual';
}

export interface AbsenceRange {
  student_id: string;
  from_date: string;
  to_date: string;
  created_by: string;
}

export interface WeeklyPlan {
  grade: number;
  subject: Subject;
  week: string;
  topic: string;
  outcome_ids: string[];
}

export interface Outcome {
  id: string;
  grade: number;
  subject: Subject;
  theme: string;
  order: number;
  text: string;
  components: string[];
  keywords: string[];
  prerequisite_ids: string[];
  source_url: string;
  source_page: number | null;
  verified_by: string | null;
  verified_on: string | null;
  is_demo?: boolean;
}

export interface ContentLink {
  id: string;
  outcome_ids: string[];
  kind: 'eba_link' | 'mebi_link' | 'video_embed' | 'video_link' | 'simulation_embed';
  provider: string;
  title: string;
  url: string;
  embed_url: string | null;
  locale: string;
  requires_login: boolean;
  needs_internet: boolean;
  attribution: string | null;
  verified_by: string | null;
  verified_on: string | null;
  notes?: string | null;
}

export interface LessonNote {
  slot_id: string;
  date: string;
  text: string;
  author_id: string;
}

export interface NoteRequest {
  slot_id: string;
  date: string;
  text: string;
}

export interface MatchResult {
  outcome_id: string | null;
  confidence: Confidence;
  evidence_quote: string | null;
  is_estimated: boolean;
}

export interface Question {
  id: string;
  type: 'choice';
  text: string;
  choices: string[];
  answer_index: number;
  hint: string;
  steps: string[];
}

export interface Finding {
  message: string;
  evidence: string;
}

export interface CheckResult {
  id: CheckId;
  status: CheckStatus;
  findings: Finding[];
}

export interface QualityReport {
  verdict: Verdict;
  mode: QualityMode;
  checks: CheckResult[];
  checked_at: string;
}

export interface Package {
  id: string;
  slot_id: string;
  date: string;
  subject: Subject;
  grade: number;
  match: MatchResult;
  reading_level: ReadingLevel;
  summary: string;
  questions: Question[];
  content_link_ids: string[];
  status: PackageStatus;
  version: number;
  quality: QualityReport | null;
}

export interface GenerateRequest {
  slot_id: string;
  date: string;
}

export interface ApproveRequest {
  acknowledged_warnings: boolean;
}

export interface RejectRequest {
  reason: string;
}

export interface PackageRef {
  id: string;
  status: PackageStatus;
  verdict: Verdict | null;
}

export interface AbsentStudent {
  id: string;
  display_name: string;
  absent_streak: number;
  over_threshold: boolean;
}

export interface MissedSlot {
  slot_id: string;
  day: Day;
  period: number;
  subject: Subject;
  teacher_id: string;
  absent_students: AbsentStudent[];
  note: LessonNote | null;
  package: PackageRef | null;
}

export interface MissedResponse {
  class_id: string;
  date: string;
  slots: MissedSlot[];
}

export interface StudentPackageCard {
  question_states?: Record<string, ProgressState>;
  solved_question_ids?: string[];
  package_id: string;
  slot_id: string;
  date: string;
  subject: Subject;
  outcome_id: string | null;
  topic: string;
  state: ProgressState;
}

export interface ProgressRequest {
  submission_id?: string;
  student_id: string;
  package_id: string;
  question_id: string;
  choice_index: number;
  channel: Channel;
}

export interface ProgressResponse {
  correct: boolean;
  hint: string | null;
  steps: string[] | null;
  state: ProgressState;
}

export interface Progress {
  student_id: string;
  package_id: string;
  state: ProgressState;
  attempts: Record<string, number>;
  stuck_on: string[];
  channel: Channel | null;
  opened_at: string | null;
  updated_at: string | null;
}

export interface GuidanceAlert {
  student_id: string;
  absent_days: number;
  threshold: number;
  created_at: string;
}

export interface ParentMessage {
  acknowledged_at?: number | null;
  student_id: string;
  package_id: string;
  text: string;
  char_count: number;
  absent_days_this_month: number | null;
}

export interface LadderItem {
  student_id: string;
  package_id: string;
  level: 1 | 2 | 3;
  reason: 'not_started_2_days' | 'stuck' | 'beyond_return_plan' | 'threshold';
}

export interface DashboardCounts {
  not_started: number;
  in_progress: number;
  done: number;
  stuck: number;
}

export interface DashboardRow {
  question_states?: Record<string, ProgressState>;
  student_id: string;
  display_name: string;
  package_id: string;
  slot_id: string;
  subject: Subject;
  topic: string;
  state: ProgressState;
  stuck_on: string[];
  stuck_on_text: string[];
  channel: Channel | null;
}

export interface DashboardResponse {
  class_id: string;
  date: string;
  counts: DashboardCounts;
  rows: DashboardRow[];
  guidance_alerts: GuidanceAlert[];
  school_catchup?: LadderItem[] | null;
}

/** GET /eval/summary: ölçüm yoksa yalnız `available: false`; varsa results.json'un kendisi. */
export type EvalSummary = { available: false } | ({ available?: true } & Record<string, unknown>);

export interface ChatSource {
  page: string;
  excerpt: string;
}

export interface ChatRequest {
  question: string;
}

export interface ChatResponse {
  answer: string;
  sources: ChatSource[];
  mode: 'LIVE' | 'RAG_LOCAL';
}

export interface ReturnPlanItem {
  outcome_id: string;
  text: string;
  subject: Subject;
  order: number;
  level: 1 | 2;
  package_id: string | null;
  is_estimated: boolean;
}

export type FamilyAttendanceState = ProgressState | 'preparing' | 'guidance';
export type FamilyMessageRole = 'parent' | 'teacher';

export interface FamilyAttendanceStats {
  absent_days: number;
  missed_lessons: number;
  caught_up_lessons: number;
  caught_up_days: number;
  pending_lessons: number;
  completion_percent: number;
  caught_up_dates: string[];
}

export interface FamilyAttendanceEntry {
  date: string;
  slot_id: string;
  period: number;
  subject: Subject;
  topic: string;
  package_id: string | null;
  state: FamilyAttendanceState;
  caught_up_at: string | null;
}

export interface SubjectCurriculumProgress {
  subject: Subject;
  current_outcome_id: string | null;
  current_theme: string | null;
  current_topic: string | null;
  current_outcome_text: string | null;
  latest_note: string | null;
  latest_lesson_date: string | null;
  completed_outcomes: number;
  total_outcomes: number;
  progress_percent: number;
  next_outcome_id: string | null;
  next_outcome_text: string | null;
}

export interface FamilyOverview {
  student_id: string;
  display_name: string;
  class_id: string;
  grade: number;
  stats: FamilyAttendanceStats;
  attendance: FamilyAttendanceEntry[];
  curriculum: SubjectCurriculumProgress[];
}

export interface FamilyMessageItem {
  id: number;
  student_id: string;
  student_name: string;
  package_id: string | null;
  sender_role: FamilyMessageRole;
  body: string;
  created: number;
}
