export type Subject = "MATH" | "SCI";
export type Day = "MON" | "TUE" | "WED" | "THU" | "FRI";
export type Mode = "LIVE" | "DEMO";
export type PackageStatus = "draft" | "review" | "approved" | "rejected";
export type ProgressState = "not_started" | "in_progress" | "done" | "stuck";
export type Channel = "app" | "school_device" | "paper";
export type Verdict = "PASS" | "REVIEW" | "REJECT";
export type CheckId = "ANSWER" | "OUTCOME" | "ACCESS" | "LANGUAGE" | "VISUAL";
export type CheckStatus = "PASS" | "FAIL" | "UNKNOWN";

export type ReadingLevel = "simple" | "very_simple";
export type MatchConfidence = "high" | "medium" | "low";
export type AttendanceSource = "seed" | "manual";
export type ContentLinkKind =
  | "eba_link"
  | "mebi_link"
  | "video_embed"
  | "video_link"
  | "simulation_embed";

export type LadderLevel = 1 | 2 | 3;
export type LadderReason =
  | "not_started_2_days"
  | "stuck"
  | "beyond_return_plan"
  | "threshold";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "AI_UNAVAILABLE"
  | "AI_BAD_OUTPUT";

export interface LessonNote {
  slot_id: string;
  date: string;
  text: string;
  author_id: string;
}

export interface MatchResult {
  outcome_id: string | null;
  confidence: MatchConfidence;
  evidence_quote: string | null;
  is_estimated: boolean;
}

export interface Question {
  id: string;
  type: "choice";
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
  mode: Mode;
  checks: CheckResult[];
  checked_at: string;
}

export interface PackageDraft {
  slot_id: string;
  date: string;
  subject: Subject;
  grade: number;
  match: MatchResult;
  reading_level: ReadingLevel;
  summary: string;
  questions: Question[];
  content_link_ids: string[];
}

export interface Package extends PackageDraft {
  id: string;
  status: PackageStatus;
  version: number;
  quality: QualityReport | null;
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
  is_demo: boolean;
}

export interface ContentLink {
  id: string;
  outcome_ids: string[];
  kind: ContentLinkKind;
  provider: string;
  title: string;
  url: string;
  embed_url: string | null;
  locale: string | null;
  requires_login: boolean;
  needs_internet: boolean;
  attribution: string | null;
  verified_by: string | null;
  verified_on: string | null;
  notes?: string | null;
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

export interface Attendance {
  date: string;
  slot_id: string;
  absent_student_ids: string[];
  source: AttendanceSource;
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

export interface SchoolClass {
  id: string;
  grade: number;
  school_name: string;
  students: Student[];
}

export interface Timetable {
  class_id: string;
  slots: LessonSlot[];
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
  student_id: string;
  package_id: string;
  text: string;
  char_count: number;
  absent_days_this_month: number | null;
}

export interface LadderItem {
  student_id: string;
  package_id: string;
  level: LadderLevel;
  reason: LadderReason;
}

export interface StudentPackageCard {
  package_id: string;
  slot_id: string;
  date: string;
  subject: Subject;
  outcome_id: string | null;
  topic: string;
  state: ProgressState;
}

export interface ProgressRequest {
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

export interface HealthResponse {
  status: "ok";
  mode: Mode;
  ai_ready: boolean;
  features: Record<string, boolean>;
}

export interface ClassResponse {
  id: string;
  grade: number;
  school_name: string;
  students: Student[];
  timetable: LessonSlot[];
}

export interface AbsentStudent {
  id: string;
  display_name: string;
  absent_streak: number;
  over_threshold: boolean;
}

export interface PackageRef {
  id: string;
  status: PackageStatus;
  verdict: Verdict | null;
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

export interface NoteRequest {
  slot_id: string;
  date: string;
  text: string;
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

export interface DashboardCounts {
  not_started: number;
  in_progress: number;
  done: number;
  stuck: number;
}

export interface DashboardRow {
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

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  details: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  error: ApiErrorPayload;
}
