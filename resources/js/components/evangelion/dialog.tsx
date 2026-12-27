import type { ComponentProps, CSSProperties } from 'react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import './styles';

export const EvaDialog = Dialog;
export const EvaDialogTrigger = DialogTrigger;
export const EvaDialogClose = DialogClose;

export function EvaDialogContent({ className, style, ...props }: ComponentProps<typeof DialogContent>) {
    return (
        <DialogContent
            data-theme="amber"
            className={cn('rounded-none border-[1.5px] shadow-none', className)}
            style={
                {
                    '--eu-bg': '#060405',
                    '--eu-surface': '#0b0607',
                    '--eu-surface-2': '#12090a',
                    '--eu-accent': '#f08724',
                    '--eu-accent-ink': '#060405',
                    '--eu-border': 'rgba(240, 135, 36, 0.5)',
                    '--eu-border-soft': 'rgba(240, 135, 36, 0.24)',
                    '--eu-ink': '#f4e8dc',
                    '--eu-muted': 'rgba(244, 232, 220, 0.62)',
                    '--eu-mint': '#5ee39b',
                    '--eu-alert': '#e31c18',
                    '--eu-blue': '#4c96ff',
                    '--eu-glow': '0 0 12px rgba(240, 135, 36, 0.42)',
                    backgroundColor: 'var(--eu-surface, #0b0607)',
                    borderColor: 'var(--eu-accent, #f08724)',
                    color: 'var(--eu-ink, #f4e8dc)',
                    boxShadow: 'var(--eu-glow, 0 0 24px rgba(240, 135, 36, 0.2))',
                    ...(typeof style === 'object' ? style : {}),
                } as CSSProperties
            }
            {...props}
        />
    );
}

export function EvaDialogHeader({ className, ...props }: ComponentProps<typeof DialogHeader>) {
    return <DialogHeader className={cn('text-left', className)} {...props} />;
}

export function EvaDialogTitle({ className, style, ...props }: ComponentProps<typeof DialogTitle>) {
    return (
        <DialogTitle
            className={cn('text-lg font-bold tracking-wide uppercase', className)}
            style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent, #f08724)', ...(typeof style === 'object' ? style : {}) }}
            {...props}
        />
    );
}

export function EvaDialogDescription({ className, style, ...props }: ComponentProps<typeof DialogDescription>) {
    return (
        <DialogDescription
            className={cn('text-xs leading-relaxed', className)}
            style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted, rgba(244, 232, 220, 0.62))', ...(typeof style === 'object' ? style : {}) }}
            {...props}
        />
    );
}

export function EvaDialogFooter({ className, ...props }: ComponentProps<typeof DialogFooter>) {
    return <DialogFooter className={cn('pt-2', className)} {...props} />;
}
