import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-emerald text-[#05130E] font-semibold hover:bg-emerald-bright border border-emerald',
  secondary:
    'bg-[#101827] text-[#F8FAFC] font-medium border border-[#1E293B] hover:border-[#10B981]/50 hover:bg-[#152033]',
  outline:
    'bg-transparent text-[#F8FAFC] font-medium border border-[#334155] hover:border-[#34D399] hover:text-[#34D399]',
  ghost: 'bg-transparent text-[#94A3B8] font-medium hover:text-[#F8FAFC] hover:bg-[#101827]/70',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-sm rounded-lg',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-lg',
  lg: 'min-h-[48px] px-6 py-3 text-base rounded-xl',
};

const baseClasses =
  'inline-flex max-w-full items-center justify-center gap-2 text-center transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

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
