import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import './styles';

export function EvaTable({ className, ...props }: ComponentProps<'table'>) {
    return (
        <div className="w-full overflow-x-auto">
            <table className={cn('w-full caption-bottom border-collapse text-left text-sm', className)} {...props} />
        </div>
    );
}

export function EvaTableHeader({ className, style, ...props }: ComponentProps<'thead'>) {
    return (
        <thead
            className={cn('font-mono text-[10px] tracking-wider uppercase', className)}
            style={{
                borderBottom: '1px solid var(--eu-border)',
                background: 'var(--eu-surface-2)',
                color: 'var(--eu-muted)',
                ...style,
            }}
            {...props}
        />
    );
}

export function EvaTableBody({ className, ...props }: ComponentProps<'tbody'>) {
    return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

export function EvaTableRow({ className, style, ...props }: ComponentProps<'tr'>) {
    return <tr className={cn('transition-colors hover:bg-[var(--eu-surface-2)]', className)} style={{ borderBottom: '1px solid var(--eu-border-soft)', ...style }} {...props} />;
}

export function EvaTableHead({ className, ...props }: ComponentProps<'th'>) {
    return <th className={cn('h-10 px-3 align-middle font-semibold whitespace-nowrap', className)} {...props} />;
}

export function EvaTableCell({ className, ...props }: ComponentProps<'td'>) {
    return <td className={cn('p-3 align-middle', className)} {...props} />;
}
