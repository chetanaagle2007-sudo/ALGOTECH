import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-emerald text-[var(--accent-emerald-ink)] font-semibold hover:bg-emerald-bright hover:-translate-y-px border border-emerald/90 shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset,0_10px_28px_-12px_rgba(16,185,129,0.5)]',
  secondary:
    'bg-navy/95 text-ink font-medium border border-line-strong hover:border-emerald/55 hover:bg-panel-elevated hover:-translate-y-px shadow-[0_1px_0_0_rgba(248,250,252,0.06)_inset]',
  outline:
    'bg-transparent text-ink font-medium border border-line-strong hover:border-emerald-bright/80 hover:text-emerald-bright hover:bg-emerald/[0.06] hover:-translate-y-px',
  ghost:
    'bg-transparent text-slate-muted font-medium hover:text-ink hover:bg-navy/80',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-sm rounded-xl',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-6 py-3 text-[15px] rounded-xl',
};

const baseClasses =
  'inline-flex max-w-full items-center justify-center gap-2 text-center transition-all duration-200 cursor-pointer active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:translate-y-0';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={cn(baseClasses, variantStyles[variant], sizeStyles[size], className)} {...props}>
      {children}
    </button>
  );
}

interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link className={cn(baseClasses, variantStyles[variant], sizeStyles[size], className)} {...props}>
      {children}
    </Link>
  );
}
