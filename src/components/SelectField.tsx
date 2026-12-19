import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * Custom RTL-friendly select element with appearance-none and positioned chevron on the left.
 */
export function SelectField({ className = '', wrapperClassName = '', children, ...rest }: SelectFieldProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        {...rest}
        className={`w-full appearance-none min-h-[46px] pl-9 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#166970] transition-colors cursor-pointer ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="w-4 h-4 text-slate-500 dark:text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
      />
    </div>
  );
}
