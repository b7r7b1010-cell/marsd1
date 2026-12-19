import { useEffect, useState } from 'react';
import { Lock, UserCheck, X, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { GRADES, getSectionsForGrade } from '../utils/config';
import { generateStudentCode, hashPin } from '../utils/logic';
import { SelectField } from './SelectField';

interface StudentModalProps {
  open: boolean;
  onClose: () => void;
}

export function StudentModal({ open, onClose }: StudentModalProps) {
  const student = useAppStore((s) => s.student);
  const updateStudent = useAppStore((s) => s.updateStudent);
  const pushToast = useAppStore((s) => s.pushToast);

  const [name, setName] = useState(student.name);
  const [grade, setGrade] = useState(student.grade);
  const [classSection, setClassSection] = useState(student.classSection);
  const [pin, setPin] = useState('');

  const availableSections = getSectionsForGrade(grade);

  useEffect(() => {
    if (open) {
      const secs = getSectionsForGrade(student.grade);
      setName(student.name);
      setGrade(student.grade);
      setClassSection(secs.includes(student.classSection) ? student.classSection : secs[0]);
      setPin('');
    }
  }, [open, student.name, student.grade, student.classSection]);

  const handleGradeChange = (nextGrade: string) => {
    const nextSections = getSectionsForGrade(nextGrade);
    setGrade(nextGrade);
    if (!nextSections.includes(classSection)) {
      setClassSection(nextSections[0]);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const pinHash = pin.length === 4 ? await hashPin(pin) : student.pinHash;
    updateStudent({
      name: trimmed,
      grade,
      classSection,
      code: trimmed ? generateStudentCode(trimmed, grade, classSection) : '',
      pinHash: pin.length === 4 ? pinHash : student.pinHash,
    });
    pushToast(trimmed ? `تم تحديث جلسة الطالب: ${trimmed}` : 'تم مسح بيانات الجلسة.', 'success');
    onClose();
  };

  const handleClear = () => {
    updateStudent({
      name: '',
      code: '',
      grade: 'الثالث الثانوي',
      classSection: '3/1',
      email: '',
      pinHash: null,
    });
    setName('');
    setPin('');
    pushToast('تم مسح بيانات الطالب من الجلسة الحالية.', 'info');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101d21] shadow-xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="student-modal-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
                بيانات الطالب للجلسة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تُستخدم للتقارير وحفظ قائمتك وتُمسح تلقائياً عند الخمول.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">الاسم أو اللقب</span>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: عبدالله الغامدي"
              maxLength={40}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#166970]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">الصف الدراسي</span>
              <SelectField
                value={grade}
                onChange={(e) => handleGradeChange(e.target.value)}
                aria-label="الصف الدراسي"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </SelectField>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">الشعبة</span>
              <SelectField
                value={availableSections.includes(classSection) ? classSection : availableSections[0]}
                onChange={(e) => setClassSection(e.target.value)}
                aria-label="الفصل أو الشعبة"
              >
                {availableSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {`شعبة ${sec}`}
                  </option>
                ))}
              </SelectField>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              رمز سري اختياري (4 أرقام لحفظ قائمة الطوارئ)
            </span>
            <input
              type="password"
              inputMode="numeric"
              lang="en"
              dir="ltr"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={student.pinHash ? '•••• (محفوظ مسبقاً)' : 'مثال: 1234'}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#166970] tabular-nums"
            />
          </label>

          <div className="flex items-center justify-between gap-2 pt-2">
            {student.name ? (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                مسح
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold transition-colors"
              >
                حفظ الجلسة
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
