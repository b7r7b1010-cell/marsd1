import { useQuery } from '@tanstack/react-query';
import { Printer, ArrowRight, ShieldCheck } from 'lucide-react';
import { fetchSharedReportCloud } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';

export function SharedReportView({ token }: { token: string }) {
  const setRoute = useAppStore((s) => s.setRoute);
  const { data: report, isLoading } = useQuery({
    queryKey: ['shared-report', token],
    queryFn: () => fetchSharedReportCloud(token),
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-12 text-center text-slate-500">
        جارٍ تحميل تقرير الطالب المؤقت...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-10 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">انتهت صلاحية رابط التقرير أو غير موجود</h2>
        <p className="text-sm text-slate-500">
          الروابط المؤقتة صالحة لمدة 14 يوماً لحماية خصوصية الطالب.
        </p>
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="min-h-[48px] px-6 rounded-xl bg-[#166970] text-white font-bold text-sm inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          العودة للرئيسية
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>رابط تقرير مؤقت آمن (يعرض ملخص الطالب فقط)</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-4 rounded-xl bg-[#166970] text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          طباعة
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 sm:p-8 space-y-6 print-card">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="text-xs text-[#166970] dark:text-[#7fd4db] font-bold">
            مرصد القدرات والتحصيلي — ثانوية الأمير عبدالمجيد الأولى
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            تقرير الطالب: {report.student_name}
          </h1>
          <div className="text-sm text-slate-500 mt-1">
            {report.grade} {report.class_section ? `· شعبة ${report.class_section}` : ''} · الدرجة التشخيصية:{' '}
            <strong className="text-[#166970] tabular-nums">{report.score_num}%</strong>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-slate-900 dark:text-white mb-3">تحليل المهارات</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(report.skill_breakdown || {}).map(([skill, stat]) => (
              <div key={skill} className="rounded-xl bg-slate-50 dark:bg-[#0b1416] p-3 flex items-center justify-between text-sm">
                <span>{skill}</span>
                <span className="font-bold tabular-nums text-[#166970] dark:text-[#7fd4db]">{stat.percent}%</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-bold text-slate-900 dark:text-white mb-3">خطة الأيام السبعة</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {(report.seven_day_plan || []).map((s) => (
              <div key={s.day} className="py-2.5 flex gap-3">
                <span className="font-bold text-[#166970] w-16 shrink-0">{s.day}</span>
                <span className="text-slate-700 dark:text-slate-300">{s.task}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
