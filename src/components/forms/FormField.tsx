import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  required = false,
  optional = false,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-[#F8FAFC]">
          {label}
          {required && (
            <span className="ml-1 text-[#34D399]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optional && <span className="text-xs text-[#94A3B8]">Optional</span>}
      </div>

      {children}

      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-[#94A3B8]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
