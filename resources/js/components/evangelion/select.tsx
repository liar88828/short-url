import type { ComponentProps, CSSProperties } from 'react';
import { playSfx } from '@/components/evangelion/sfx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton, SelectScrollUpButton, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import './styles';

export function EvaSelect({ onValueChange, ...props }: Omit<ComponentProps<typeof Select<string>>, 'onValueChange'> & { onValueChange?: (value: string) => void }) {
    return (
        <Select<string>
            onValueChange={(value) => {
                playSfx('select');

                if (value !== null) {
                    onValueChange?.(value);
                }
            }}
            {...props}
        />
    );
}

export const EvaSelectGroup = SelectGroup;
export const EvaSelectValue = SelectValue;
export const EvaSelectLabel = SelectLabel;
export const EvaSelectSeparator = SelectSeparator;
export const EvaSelectScrollUpButton = SelectScrollUpButton;
export const EvaSelectScrollDownButton = SelectScrollDownButton;

export function EvaSelectTrigger({ className, style, ...props }: ComponentProps<typeof SelectTrigger>) {
    return (
        <SelectTrigger
            className={cn('w-full rounded-none text-xs shadow-none focus-visible:border-[var(--eu-accent)] focus-visible:ring-0 data-[placeholder]:text-[var(--eu-muted)]', className)}
            style={{
                fontFamily: 'var(--eva-mono), monospace',
                borderColor: 'var(--eu-border, rgba(240, 135, 36, 0.5))',
                backgroundColor: 'var(--eu-bg, #060405)',
                color: 'var(--eu-ink, #f4e8dc)',
                ...(typeof style === 'object' ? style : {}),
            }}
            {...props}
        />
    );
}

export function EvaSelectContent({ className, style, ...props }: ComponentProps<typeof SelectContent>) {
    return (
        <SelectContent
            data-theme="amber"
            className={cn('rounded-none shadow-none', className)}
            style={
                {
                    '--eu-bg': '#060405',
                    '--eu-surface': '#0b0607',
                    '--eu-accent': '#f08724',
                    '--eu-accent-ink': '#060405',
                    '--eu-border': 'rgba(240, 135, 36, 0.5)',
                    '--eu-ink': '#f4e8dc',
                    '--eu-muted': 'rgba(244, 232, 220, 0.62)',
                    '--eu-glow': '0 0 12px rgba(240, 135, 36, 0.42)',
                    backgroundColor: 'var(--eu-surface, #0b0607)',
                    borderColor: 'var(--eu-accent, #f08724)',
                    color: 'var(--eu-ink, #f4e8dc)',
                    boxShadow: 'var(--eu-glow, 0 0 12px rgba(240, 135, 36, 0.42))',
                    ...(typeof style === 'object' ? style : {}),
                } as CSSProperties
            }
            {...props}
        />
    );
}

export function EvaSelectItem({ className, style, ...props }: ComponentProps<typeof SelectItem>) {
    return (
        <SelectItem
            className={cn('cursor-pointer rounded-none text-xs focus:bg-[var(--eu-accent)] focus:text-[var(--eu-accent-ink)]', className)}
            style={{ fontFamily: 'var(--eva-mono), monospace', ...(typeof style === 'object' ? style : {}) }}
            {...props}
        />
    );
}
