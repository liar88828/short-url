import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import './styles';

export function EvaCard({ className, style, ...props }: ComponentProps<'div'>) {
    return (
        <div
            className={cn('flex flex-col', className)}
            style={{
                border: '1px solid var(--eu-border)',
                background: 'var(--eu-surface)',
                color: 'var(--eu-ink)',
                ...style,
            }}
            {...props}
        />
    );
}

export function EvaCardHeader({ className, style, ...props }: ComponentProps<'div'>) {
    return <div className={cn('flex flex-col gap-1 p-5', className)} style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', ...style }} {...props} />;
}

export function EvaCardTitle({ className, style, ...props }: ComponentProps<'h3'>) {
    return <h3 className={cn('text-base font-bold tracking-wide uppercase', className)} style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)', ...style }} {...props} />;
}

export function EvaCardDescription({ className, style, ...props }: ComponentProps<'p'>) {
    return <p className={cn('text-xs', className)} style={{ color: 'var(--eu-muted)', ...style }} {...props} />;
}

export function EvaCardContent({ className, ...props }: ComponentProps<'div'>) {
    return <div className={cn('p-5', className)} {...props} />;
}

export function EvaCardFooter({ className, style, ...props }: ComponentProps<'div'>) {
    return (
        <div
            className={cn('flex items-center justify-between gap-3 px-5 py-4', className)}
            style={{ borderTop: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', ...style }}
            {...props}
        />
    );
}
