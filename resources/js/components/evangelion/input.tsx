import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import './styles';

export function EvaInput({ className, style, ...props }: ComponentProps<'input'>) {
    return (
        <input
            className={cn(
                'h-9 w-full rounded-none border px-3 text-xs placeholder:text-[var(--eu-muted)] focus-visible:border-[var(--eu-accent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40',
                className,
            )}
            style={{
                fontFamily: 'var(--eva-mono), monospace',
                borderColor: 'var(--eu-border, rgba(240, 135, 36, 0.5))',
                backgroundColor: 'var(--eu-bg, #060405)',
                color: 'var(--eu-ink, #f4e8dc)',
                ...style,
            }}
            {...props}
        />
    );
}

export function EvaInputSearch({
    className,
    containerClassName,
    ...props
}: ComponentProps<'input'> & {
    containerClassName?: string;
}) {
    return (
        <div className={cn('relative w-full', containerClassName)}>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
            <EvaInput type="search" className={cn('pr-3 pl-9', className)} {...props} />
        </div>
    );
}

export function EvaTextarea({ className, style, ...props }: ComponentProps<'textarea'>) {
    return (
        <textarea
            className={cn(
                'w-full rounded-none border px-3 py-2 text-xs placeholder:text-[var(--eu-muted)] focus-visible:border-[var(--eu-accent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40',
                className,
            )}
            style={{
                fontFamily: 'var(--eva-mono), monospace',
                borderColor: 'var(--eu-border, rgba(240, 135, 36, 0.5))',
                backgroundColor: 'var(--eu-bg, #060405)',
                color: 'var(--eu-ink, #f4e8dc)',
                ...style,
            }}
            {...props}
        />
    );
}
