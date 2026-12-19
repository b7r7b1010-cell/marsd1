import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FolderOpen, Send, CheckCircle2, AlertTriangle, XCircle, Loader2, ExternalLink } from 'lucide-react';
import { DEFAULT_BAGS } from '../data/duelCards';
import { fetchPublicSettings, recordVisitCloud } from '../services/supabase';
import { dispatchBagEmail, type DispatchEmailResult } from '../services/mailer';
import { useAppStore } from '../store/useAppStore';
import { sanitizeUrl } from '../utils/math';
import { StudentBar } from '../components/StudentBar';

const QUICK_DOMAINS = ['@gmail.com', '@stu.moe.gov.sa', '@outlook.sa'];

export function BagsView() {
  const student = useAppStore((s) => s.student);
  const demoMode = useAppStore((s) => s.demoMode);
  const updateStudent = useAppStore((s) => s.updateStudent);
  const pushToast = useAppStore((s) => s.pushToast);

  const [selected, setSelected] = useState<string[]>(['bag_collections', 'bag_quant']);
  const [email, setEmail] = useState(student.email || '');
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<DispatchEmailResult | null>(null);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 120_000,
  });

  const bags = (settings?.bags_json && settings.bags_json.length > 0 ? settings.bags_json : DEFAULT_BAGS);

  const toggleBag = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyDomain = (domain: string) => {
    const local = email.split('@')[0].trim();
    setEmail(`${local}${domain}`);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) {
      pushToast('اختر حقيبة واحدة على الأقل قبل الإرسال.', 'warning');
      return;
    }
    setSending(true);
    setReceipt(null);
    updateStudent({ email });

    const titles = bags.filter((b) => selected.includes(b.id)).map((b) => b.title);
    const res = await dispatchBagEmail({
      studentName: student.name || 'طالب المرصد',
      grade: student.grade,
      classSection: student.classSection,
      toEmail: email,
      folders: titles,
      settings,
    });

    await recordVisitCloud({
      name: student.name || 'طالب المرصد',
      code: student.code,
      grade: student.grade,
      classSection: student.classSection,
      service: 'طلب حقائب تدريبية',
      scoreLabel: `${titles.length} حقائب`,
      isDemo: demoMode,
    });

    setSending(false);
    setReceipt(res);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          مكتبة الحقائب التدريبية وإرسال البريد
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          اختر الحقائب المناسبة لإرسالها إلى بريدك مع إيصال حالة تسليم صادق وشفاف.
        </p>
      </div>

      <StudentBar compact />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bags.map((bag) => {
          const active = selected.includes(bag.id);
          return (
            <div
              key={bag.id}
              className={`rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                active
                  ? 'border-[#166970] bg-[#eef7f8]/70 dark:bg-[#132c30]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleBag(bag.id)}
                    className="flex items-start gap-3 text-right flex-1"
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => {}}
                      className="w-5 h-5 mt-0.5 accent-[#166970] rounded"
                    />
                    <div>
                      <div className="text-base font-bold text-slate-900 dark:text-white">{bag.title}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{bag.subtitle}</div>
                    </div>
                  </button>
                  <FolderOpen className="w-5 h-5 text-[#166970] dark:text-[#7fd4db] shrink-0" />
                </div>
                <ul className="pr-8 space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc">
                  {bag.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
              <a
                href={sanitizeUrl(bag.driveUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#0f5257] dark:text-[#e7c85c] inline-flex items-center gap-1 self-end hover:underline"
              >
                <span>فتح المجلد في Google Drive</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          );
        })}
      </div>

      {/* Email Dispatch Form */}
      <form
        onSubmit={handleSend}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-4"
      >
        <div className="text-base font-bold text-slate-900 dark:text-white">
          إرسال الحقائب المحددة ({selected.length}) عبر البريد الإلكتروني
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@stu.moe.gov.sa"
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
          />
          <button
            type="submit"
            disabled={sending}
            className="min-h-[48px] px-6 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            إرسال الآن
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-slate-500 self-center">إكمال سريع للنطاق:</span>
          {QUICK_DOMAINS.map((d) => (
            <button
              key={d}
              type="button"
              dir="ltr"
              onClick={() => applyDomain(d)}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-[#166970] text-slate-700 dark:text-slate-200"
            >
              {d}
            </button>
          ))}
        </div>

        {/* Honest 3-state Receipt */}
        {receipt && (
          <div
            className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
              receipt.status === 'delivered'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
                : receipt.status === 'queued_unverified'
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100'
                  : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/30 dark:text-red-100'
            }`}
          >
            {receipt.status === 'delivered' && <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />}
            {receipt.status === 'queued_unverified' && <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
            {receipt.status === 'failed' && <XCircle className="w-5 h-5 shrink-0 mt-0.5" />}
            <div>
              <div className="font-bold">
                {receipt.status === 'delivered'
                  ? 'حالة التسليم: تم التسليم المؤكد (delivered)'
                  : receipt.status === 'queued_unverified'
                    ? 'حالة التسليم: في قائمة الانتظار — غير مؤكد (queued_unverified)'
                    : 'حالة التسليم: فشل الإرسال (failed)'}
              </div>
              <div className="text-xs mt-1 leading-relaxed">{receipt.detail}</div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
