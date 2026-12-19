import { create } from 'zustand';
import type {
  DiagnosticResult,
  LeitnerCard,
  RetryQueueItem,
  RouteId,
  StudentBadge,
  StudentSession,
  ToastItem,
  TrackId,
} from '../types';
import { stopAllActiveTimers, stopSpeech } from '../utils/runtime';

// ONLY theme and mute preferences are allowed in localStorage.
// ZERO student names, emails, scores, PINs, or settings are ever stored in localStorage.
const getPref = (key: string, fallback: boolean): boolean => {
  try {
    const val = window.localStorage.getItem(key);
    if (val === '1') return true;
    if (val === '0') return false;
  } catch {
    // ignore storage access issues
  }
  return fallback;
};

const setPref = (key: string, value: boolean) => {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // ignore
  }
};

export const INITIAL_BADGES: StudentBadge[] = [
  { id: 'comparison_sniper', title: 'قناص المقارنات', description: 'إتقان أسئلة المقارنة الكمية دون الوقوع في فخ المعطيات', xp: 120, earned: false },
  { id: 'trap_breaker', title: 'كاسر الفخاخ', description: 'إكمال 3 تمارين كسر فخاخ التسرع بنجاح', xp: 150, earned: false },
  { id: 'hundred_hero', title: 'بطل المئة', description: 'تحقيق 90% فأعلى في الاختبار التشخيصي', xp: 250, earned: false },
  { id: 'calm_nerves', title: 'ثابت الأعصاب', description: 'إنهاء محاكي الدقائق الخمس الأخيرة بثبات', xp: 140, earned: false },
  { id: 'mufakkir_master', title: 'متقن المفكر', description: 'إتمام مسار تجميعات ورقي المفكر (1446-1447هـ)', xp: 200, earned: false },
];

interface AppState {
  route: RouteId;
  diagnosticTrack: TrackId;
  trapFocus: string | null;
  darkMode: boolean;
  muted: boolean;
  kioskMode: boolean;
  largeFont: boolean;
  highContrast: boolean;
  student: StudentSession;
  lastDiagnostic: DiagnosticResult | null;
  leitnerDeck: LeitnerCard[];
  badges: StudentBadge[];
  xp: number;
  trapsBrokenCount: number;
  retryQueue: RetryQueueItem[];
  toasts: ToastItem[];
  scratchpadClearNonce: number;
  sharedReportToken: string | null;
  isAdminAuthed: boolean;
  adminEmail: string | null;
  demoMode: boolean;

  setRoute: (route: RouteId, opts?: { track?: TrackId; trap?: string | null }) => void;
  toggleDarkMode: () => void;
  toggleMuted: () => void;
  toggleKioskMode: () => void;
  toggleLargeFont: () => void;
  toggleHighContrast: () => void;
  updateStudent: (patch: Partial<StudentSession>) => void;
  setLastDiagnostic: (res: DiagnosticResult | null) => void;
  addLeitnerMistake: (card: Omit<LeitnerCard, 'box' | 'nextReviewAt' | 'reviewCount'>) => void;
  gradeLeitnerCard: (questionId: string, remembered: boolean) => void;
  awardBadge: (badgeId: string) => void;
  incrementTrapsBroken: () => void;
  enqueueRetry: (item: Omit<RetryQueueItem, 'id' | 'createdAt' | 'attempts'>) => void;
  removeRetry: (id: string) => void;
  clearRetryQueue: () => void;
  pushToast: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;
  setSharedReportToken: (token: string | null) => void;
  setAdminAuth: (authed: boolean, email?: string | null) => void;
  setDemoMode: (val: boolean) => void;
  resetKioskSession: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  route: 'home',
  diagnosticTrack: 'all',
  trapFocus: null,
  darkMode: typeof window !== 'undefined' ? getPref('obs_theme_dark', false) : false,
  muted: typeof window !== 'undefined' ? getPref('obs_audio_muted', false) : false,
  kioskMode: false,
  largeFont: false,
  highContrast: false,
  student: { name: '', code: '', grade: 'الثالث الثانوي', classSection: '3/1', email: '', pinHash: null },
  lastDiagnostic: null,
  leitnerDeck: [],
  badges: INITIAL_BADGES,
  xp: 0,
  trapsBrokenCount: 0,
  retryQueue: [],
  toasts: [],
  scratchpadClearNonce: 0,
  sharedReportToken: null,
  isAdminAuthed: false,
  adminEmail: null,
  demoMode: false,

  setRoute: (route, opts) => {
    stopAllActiveTimers();
    stopSpeech();
    set((s) => ({
      route,
      diagnosticTrack: opts?.track ?? s.diagnosticTrack,
      trapFocus: opts?.trap !== undefined ? opts.trap : s.trapFocus,
    }));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  toggleDarkMode: () => {
    const next = !get().darkMode;
    setPref('obs_theme_dark', next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next);
    }
    set({ darkMode: next });
  },

  toggleMuted: () => {
    const next = !get().muted;
    setPref('obs_audio_muted', next);
    set({ muted: next });
  },

  toggleKioskMode: () => set((s) => ({ kioskMode: !s.kioskMode })),

  toggleLargeFont: () => {
    const next = !get().largeFont;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('font-lg', next);
    }
    set({ largeFont: next });
  },

  toggleHighContrast: () => {
    const next = !get().highContrast;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('high-contrast', next);
    }
    set({ highContrast: next });
  },

  updateStudent: (patch) => set((s) => ({ student: { ...s.student, ...patch } })),

  setLastDiagnostic: (res) => set({ lastDiagnostic: res }),

  addLeitnerMistake: (card) =>
    set((s) => {
      if (s.leitnerDeck.some((c) => c.questionId === card.questionId)) return s;
      const nextDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      return {
        leitnerDeck: [
          { ...card, box: 1, nextReviewAt: nextDate, reviewCount: 0 },
          ...s.leitnerDeck,
        ],
      };
    }),

  gradeLeitnerCard: (questionId, remembered) =>
    set((s) => ({
      leitnerDeck: s.leitnerDeck.map((c) => {
        if (c.questionId !== questionId) return c;
        const nextBox = remembered ? (Math.min(3, c.box + 1) as 1 | 2 | 3) : 1;
        const days = nextBox === 1 ? 1 : nextBox === 2 ? 3 : 7;
        return {
          ...c,
          box: nextBox,
          reviewCount: c.reviewCount + 1,
          nextReviewAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
        };
      }),
      xp: remembered ? s.xp + 25 : s.xp,
    })),

  awardBadge: (badgeId) => {
    const target = get().badges.find((b) => b.id === badgeId);
    if (!target || target.earned) return;
    set((s) => ({
      badges: s.badges.map((b) => (b.id === badgeId ? { ...b, earned: true } : b)),
      xp: s.xp + target.xp,
    }));
    get().pushToast(`حصلت على وسام: ${target.title} (+${target.xp} نقطة تميّز)`, 'success');
  },

  incrementTrapsBroken: () => {
    const count = get().trapsBrokenCount + 1;
    set((s) => ({ trapsBrokenCount: count, xp: s.xp + 30 }));
    if (count >= 3) get().awardBadge('trap_breaker');
  },

  enqueueRetry: (item) =>
    set((s) => ({
      retryQueue: [
        ...s.retryQueue,
        {
          ...item,
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          createdAt: new Date().toISOString(),
          attempts: 1,
        },
      ],
    })),

  removeRetry: (id) =>
    set((s) => ({ retryQueue: s.retryQueue.filter((i) => i.id !== id) })),

  clearRetryQueue: () => set({ retryQueue: [] }),

  pushToast: (message, kind = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, kind }] }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setSharedReportToken: (token) => set({ sharedReportToken: token }),

  setAdminAuth: (authed, email = null) => set({ isAdminAuthed: authed, adminEmail: email }),

  setDemoMode: (val) => set({ demoMode: val }),

  resetKioskSession: () => {
    stopAllActiveTimers();
    stopSpeech();
    set((s) => ({
      route: 'home',
      trapFocus: null,
      student: { name: '', code: '', grade: 'الثالث الثانوي', classSection: '3/1', email: '', pinHash: null },
      lastDiagnostic: null,
      scratchpadClearNonce: s.scratchpadClearNonce + 1,
      isAdminAuthed: false,
      adminEmail: null,
    }));
  },
}));
