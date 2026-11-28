import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface HoverTooltipProps {
  title: string;
  description: string;
  children: ReactNode;
  align?: 'left' | 'center' | 'right';
  position?: 'top' | 'bottom';
  className?: string;
}

export function HoverTooltip({
  title,
  description,
  children,
  align = 'center',
  position = 'bottom',
  className,
}: HoverTooltipProps) {
  const alignClasses =
    align === 'left'
      ? 'left-0'
      : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';

  const positionClasses =
    position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div className={cn('relative inline-flex group/tooltip', className)}>
      {children}
      <div
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-50 w-64 rounded-lg border border-borderSubtle bg-surface p-2.5 shadow-xl opacity-0 scale-95 transition-all duration-150 group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:scale-100',
          alignClasses,
          positionClasses
        )}
      >
        <p className="text-[11px] font-semibold text-[#0D7A78] dark:text-teal-400">
          {title}
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 font-normal">
          {description}
        </p>
      </div>
    </div>
  );
}
