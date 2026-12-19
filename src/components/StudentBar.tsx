import { UserCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { CLASS_SECTIONS, GRADES } from '../utils/config';
import { generateStudentCode } from '../utils/logic';

/**
 * Unified Student Session bar: enter name, grade, and class section once
 * to prefill diagnostic reports, email dispatch, and 48-hour emergency checklist.
 */
export function StudentBar({ compact = false }: { compact?: boolean }) {
  const student = useAppStore((s) => s.student);
  const updateStudent = useAppStore((s) => s.updateStudent);

  const handleUpdate = (name: string, grade: string, classSection: string) => {
    updateStudent({
      name,
      grade,
      classSection,
      code: generateStudentCode(name, grade, classSection),
    });
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] ${
        compact ? 'p-3' : 'p-4'
      } no-print`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0f5257] dark:text-[#7fd4db]">
          <UserCheck className="w-4 h-4" />
          <span>جلسة الطالب الموحدة</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          تُحفظ مؤقتاً في الذاكرة فقط وتُمسح تلقائياً عند الخمول
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={student.name}
          onChange={(e) => handleUpdate(e.target.value, student.grade, student.classSection)}
          placeholder="الاسم الثلاثي أو اللقب"
          className="min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#166970]"
        />
        <select
          value={student.grade}
          onChange={(e) => handleUpdate(student.name, e.target.value, student.classSection)}
          aria-label="الصف الدراسي"
          className="min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#166970]"
        >
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <select
          value={student.classSection}
          onChange={(e) => handleUpdate(student.name, student.grade, e.target.value)}
          aria-label="الفصل أو الشعبة"
          className="min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#166970]"
        >
          {CLASS_SECTIONS.map((sec) => (
            <option key={sec} value={sec}>
              شعبة {sec}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
