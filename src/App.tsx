import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Home,
  ClipboardCheck,
  BookOpen,
  Trophy,
  Calculator,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Maximize2,
  WifiOff,
  RefreshCw,
  Contrast,
} from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { flushRetryQueueItem } from './services/supabase';
import { CLOUD_CONFIG } from './utils/config';
import { IdleWatchdog } from './components/IdleWatchdog';
import { ToastHost } from './components/ToastHost';
import { HomeView } from './features/HomeView';
import { DiagnosticView } from './features/DiagnosticView';
import { LearningHubView } from './features/LearningHubView';
import { CompetitionsHubView } from './features/CompetitionsHubView';
import { CalculatorView } from './features/CalculatorView';
import { AdminView } from './features/AdminView';
import { SharedReportView } from './features/SharedReportView';
import type { RouteId } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function AppShell() {
  const route = useAppStore((s) => s.route);
  const setRoute = useAppStore((s) => s.setRoute);
  const darkMode = useAppStore((s) => s.darkMode);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  const muted = useAppStore((s) => s.muted);
  const toggleMuted = useAppStore((s) => s.toggleMuted);
  const kioskMode = useAppStore((s) => s.kioskMode);
  const toggleKioskMode = useAppStore((s) => s.toggleKioskMode);
  const toggleLargeFont = useAppStore((s) => s.toggleLargeFont);
  const toggleHighContrast = useAppStore((s) => s.toggleHighContrast);
  const retryQueue = useAppStore((s) => s.retryQueue);
  const removeRetry = useAppStore((s) => s.removeRetry);
  const pushToast = useAppStore((s) => s.pushToast);
  const sharedReportToken = useAppStore((s) => s.sharedReportToken);
  const setSharedReportToken = useAppStore((s) => s.setSharedReportToken);

  const [logoFailed, setLogoFailed] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('report');
    if (token) {
      setSharedReportToken(token);
      setRoute('shared');
    }
  }, [setRoute, setSharedReportToken]);

  const syncNow = async () => {
    if (syncing || retryQueue.length === 0) return;
    setSyncing(true);
    let synced = 0;
    for (const item of retryQueue) {
      const ok = await flushRetryQueueItem(item);
      if (ok) {
        removeRetry(item.id);
        synced++;
      }
    }
    setSyncing(false);
    if (synced > 0) pushToast(`تمت مزامنة ${synced} عملية معلقة بنجاح.`, 'success');
  };

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      void syncNow();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryQueue.length]);

  const isLearnActive = route === 'learn' || route === 'traps' || route === 'bags';
  const isArenaActive = route === 'arena' || route === 'speed' || route === 'duel' || route === 'panic';

  const topNavItems: { id: RouteId; label: string; active: boolean }[] = [
    { id: 'home', label: 'الرئيسية', active: route === 'home' },
    { id: 'diagnostic', label: 'الاختبارات', active: route === 'diagnostic' },
    { id: 'learn', label: 'التعليمي', active: isLearnActive },
    { id: 'arena', label: 'المسابقات', active: isArenaActive },
    { id: 'calculator', label: 'التخطيط', active: route === 'calculator' },
  ];

  const bottomNavItems: { id: RouteId; label: string; icon: typeof Home; active: boolean }[] = [
    { id: 'home', label: 'الرئيسية', icon: Home, active: route === 'home' },
    { id: 'diagnostic', label: 'الاختبارات', icon: ClipboardCheck, active: route === 'diagnostic' },
    { id: 'learn', label: 'التعليمي', icon: BookOpen, active: isLearnActive },
    { id: 'arena', label: 'المسابقات', icon: Trophy, active: isArenaActive },
    { id: 'calculator', label: 'التخطيط', icon: Calculator, active: route === 'calculator' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f8] dark:bg-[#0b1416] text-[#1e293b] dark:text-slate-100">
      {/* Slim ~64px Top Header */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0e191c]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-right"
          >
            {!logoFailed ? (
              <img
                src={CLOUD_CONFIG.ministryLogoUrl}
                alt="شعار وزارة التعليم"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-8 w-auto object-contain dark:brightness-125"
              />
            ) : (
              <span className="text-xs font-extrabold text-[#166970] dark:text-[#7fd4db]">وزارة التعليم</span>
            )}
            <span className="font-display font-extrabold text-base sm:text-lg text-[#0f5257] dark:text-white whitespace-nowrap shrink-0">
              {CLOUD_CONFIG.platformName}
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-slate-600 dark:text-slate-300">
            {topNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  item.active
                    ? 'border-[#166970] text-[#0f5257] dark:border-[#d4af37] dark:text-white'
                    : 'border-transparent hover:text-[#166970] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="تبديل المظهر الفاتح والداكن"
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-[#166970]"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRoute('diagnostic', { track: 'all' })}
              className="hidden sm:inline-flex min-h-[40px] px-4 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold items-center whitespace-nowrap shrink-0 transition-colors"
            >
              ابدأ التشخيص
            </button>
          </div>
        </div>
      </header>

      {/* Offline / RAM Retry Queue Alert Bar */}
      {(!online || retryQueue.length > 0) && (
        <div className="bg-red-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-center gap-3 no-print">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            {!online
              ? 'الاتصال بالإنترنت منقطع — تعمل المنصة بوضع الأوفلاين والعمليات محفوظة مؤقتاً في الذاكرة.'
              : `توجد ${retryQueue.length} عملية بانتظار المزامنة السحابية.`}
          </span>
          {retryQueue.length > 0 && online && (
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={syncing}
              className="px-3 py-1 rounded-lg bg-white text-red-800 text-xs font-bold inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              مزامنة الآن
            </button>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 pb-24 md:pb-12">
        {route === 'home' && <HomeView />}
        {route === 'diagnostic' && <DiagnosticView />}
        {route === 'learn' && <LearningHubView key="learn-traps" initialSection="traps" />}
        {route === 'traps' && <LearningHubView key="learn-traps-direct" initialSection="traps" />}
        {route === 'bags' && <LearningHubView key="learn-bags-direct" initialSection="bags" />}
        {route === 'arena' && <CompetitionsHubView key="arena-speed" initialMode="speed" />}
        {route === 'speed' && <CompetitionsHubView key="arena-speed-direct" initialMode="speed" />}
        {route === 'duel' && <CompetitionsHubView key="arena-duel-direct" initialMode="duel" />}
        {route === 'panic' && <CompetitionsHubView key="arena-panic-direct" initialMode="panic" />}
        {route === 'calculator' && <CalculatorView />}
        {route === 'admin' && <AdminView />}
        {route === 'shared' && sharedReportToken && <SharedReportView token={sharedReportToken} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e191c] pb-20 md:pb-0 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            {CLOUD_CONFIG.platformName} · {CLOUD_CONFIG.schoolName} ({CLOUD_CONFIG.city})
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={toggleMuted}
              aria-label="كتم أو تفعيل الصوت"
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {muted ? 'مكتوم' : 'الصوت'}
            </button>
            <button
              type="button"
              onClick={toggleLargeFont}
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              تكبير الخط
            </button>
            <button
              type="button"
              onClick={toggleHighContrast}
              className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <Contrast className="w-3.5 h-3.5" />
              تباين عالٍ
            </button>
            <button
              type="button"
              onClick={toggleKioskMode}
              className={`px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 ${kioskMode ? 'bg-[#166970] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              وضع الكشك
            </button>
          </div>
        </div>
      </footer>

      {/* Fixed Mobile/Tablet Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0e191c]/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 no-print">
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                item.active ? 'text-[#166970] dark:text-[#e7c85c]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <IdleWatchdog />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
    </QueryClientProvider>
  );
}
