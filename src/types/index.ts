export type RouteId =
  | 'home'
  | 'diagnostic'
  | 'learn'
  | 'arena'
  | 'traps'
  | 'speed'
  | 'duel'
  | 'panic'
  | 'bags'
  | 'calculator'
  | 'admin'
  | 'shared';

export type TrackId = 'all' | 'qudurat' | 'quant' | 'verbal' | 'tahsili';
export type QuestionCategory = 'quant' | 'verbal' | 'math' | 'physics' | 'chemistry' | 'biology';
export type DifficultyLevel = 'سهل' | 'متوسط' | 'متقدم';

export type DiagramId =
  | 'tangent_circles'
  | 'shaded_square_circle'
  | 'right_triangle_345'
  | 'right_triangle_60'
  | 'parallel_lines_transversal'
  | 'pie_chart_budget'
  | 'bar_chart_scores'
  | 'circle_sector_90'
  | 'isosceles_angles'
  | 'nested_triangles';

export interface QuestionItem {
  id: string;
  track: 'mufakkir' | 'qudurat' | 'tahsili';
  category: QuestionCategory;
  skill: string;
  difficulty: DifficultyLevel;
  source?: string;
  prompt: string;
  options: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  trap: string;
  explanation: string;
  wrongReasons?: string[];
  lockOrder?: boolean;
  standardTimeSec?: number;
  passage?: string;
  contextualSentence?: string;
  contextualWords?: string[];
  contextualErrorWord?: string;
  diagramId?: DiagramId;
}

export interface ShuffledQuestion extends QuestionItem {
  displayOptions: string[];
  displayCorrect: number;
  originalIndices: number[];
}

export interface SpeedQuestion {
  id: string;
  category: 'كمي' | 'لفظي' | 'تحصيلي';
  prompt: string;
  options: string[];
  correct: number;
  trap?: string;
}

export interface DuelCard {
  id: string;
  track: 'المفكر' | 'القدرات' | 'التحصيلي';
  difficulty: DifficultyLevel;
  prompt: string;
  answer: string;
  shortcut: string;
}

export interface BagFolder {
  id: string;
  key: 'bag_quant' | 'bag_verbal' | 'bag_tahsili' | 'bag_collections';
  title: string;
  subtitle: string;
  driveUrl: string;
  highlights: string[];
}

export interface StudentSession {
  name: string;
  code: string;
  grade: string;
  classSection: string;
  email: string;
  pinHash: string | null;
}

export interface DiagnosticResult {
  id: string;
  track: TrackId;
  total: number;
  correctCount: number;
  scorePercent: number;
  skillBreakdown: Record<string, { correct: number; total: number; percent: number }>;
  weakestSkills: string[];
  trapsHit: string[];
  sevenDayPlan: { day: string; focus: string; task: string }[];
  recommendedBags: string[];
  createdAt: string;
  shareToken?: string;
}

export interface ObservatoryKpis {
  total_visits: number;
  diag_count: number;
  avg_score: number;
  early_alerts: number;
  histogram: number[];
  grades: Record<string, number>;
  class_sections?: Record<string, { avg: number; count: number }>;
  peak_hours: Record<string, number>;
  pre_post_delta: number;
  repeat_students?: number;
}

export interface VisitRecord {
  id: string;
  student_name: string;
  student_code: string;
  grade: string;
  class_section?: string;
  service: string;
  score_num: number | null;
  score_label: string;
  traps: string;
  is_demo: boolean;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  grade: string;
  class_section?: string;
  score: number;
  avg_sec: number;
  is_demo?: boolean;
  created_at: string;
}

export interface TrapStat {
  trap_name: string;
  hit_count: number;
}

export interface EmailLogEntry {
  id: string;
  student_name: string;
  grade: string;
  to_email: string;
  folders: string;
  status: 'delivered' | 'queued_unverified' | 'failed';
  detail: string;
  retry_count?: number;
  created_at: string;
}

export interface ObservatorySettings {
  id: string;
  drive_webhook_url?: string;
  verified_mailer_url?: string;
  emailjs_service_id?: string;
  emailjs_template_id?: string;
  emailjs_public_key?: string;
  prod_qr_url?: string;
  demo_mode?: boolean;
  bags_json?: BagFolder[];
}

export interface RetryQueueItem {
  id: string;
  type: 'visit' | 'speed' | 'trap' | 'email_log' | 'checklist';
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

export interface LeitnerCard {
  questionId: string;
  trap: string;
  skill: string;
  prompt: string;
  box: 1 | 2 | 3; // 1 -> 1 day, 2 -> 3 days, 3 -> 7 days
  nextReviewAt: string;
  reviewCount: number;
}

export interface StudentBadge {
  id: string;
  title: string;
  description: string;
  xp: number;
  earned: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

export interface AiTrapTutorResponse {
  easyExplanation: string;
  tenSecondShortcut: string;
  trapWarning: string;
  similarQuestion: {
    prompt: string;
    options: string[];
    correct: number;
    explanation: string;
  };
}
