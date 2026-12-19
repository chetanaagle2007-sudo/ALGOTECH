import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  as?: 'h1' | 'h2';
  className?: string;
  children?: ReactNode;
}

/**
 * Consistent editorial heading block for page headers and homepage sections.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  as = 'h2',
  className,
  children,
}: SectionHeadingProps) {
  const HeadingTag = as;
  const centered = align === 'center';

  return (
    <div className={cn('max-w-3xl', centered && 'mx-auto text-center', className)}>
      {eyebrow && (
        <div
          className={cn(
            'mb-4 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-bright',
          )}
        >
          <span className="h-px w-6 bg-emerald" aria-hidden="true" />
          {eyebrow}
        </div>
      )}
      <HeadingTag
        className={cn(
          'text-balance font-display font-semibold text-ink',
          as === 'h1'
            ? 'text-3xl leading-[1.12] sm:text-4xl lg:text-5xl'
            : 'text-2xl leading-[1.18] sm:text-3xl lg:text-4xl',
        )}
      >
        {title}
      </HeadingTag>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-[#94A3B8] sm:text-lg">{description}</p>
      )}
      {children}
    </div>
  );
}
