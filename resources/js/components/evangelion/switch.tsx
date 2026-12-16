import type { ButtonHTMLAttributes } from 'react';
import { playSfx } from '@/components/evangelion/sfx';
import { cn } from '@/lib/utils';
import './styles';

export interface EvaSwitchProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
}

export function EvaSwitch({ checked = false, onCheckedChange, className, style, disabled, ...props }: EvaSwitchProps) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => {
                if (disabled) {
                    return;
                }

                playSfx('click');
                onCheckedChange?.(!checked);
            }}
            className={cn(
                'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center border p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--eu-mint)] disabled:cursor-not-allowed disabled:opacity-40',
                className,
            )}
            style={{
                borderColor: checked ? 'var(--eu-mint, #5ee39b)' : 'var(--eu-border, rgba(240, 135, 36, 0.5))',
                backgroundColor: checked ? 'var(--eu-mint, #5ee39b)' : 'var(--eu-bg, #060405)',
                ...style,
            }}
            {...props}
        >
            <span
                className={cn('pointer-events-none block size-3.5 transition-transform', checked ? 'translate-x-4' : 'translate-x-0')}
                style={{
                    backgroundColor: checked ? 'var(--eu-accent-ink, #060405)' : 'var(--eu-muted, rgba(244, 232, 220, 0.62))',
                }}
            />
        </button>
    );
}

export default EvaSwitch;
