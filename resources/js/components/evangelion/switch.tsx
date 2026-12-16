import type { ButtonHTMLAttributes } from 'react';
import { playSfx } from '@/components/evangelion/sfx';
import { cn } from '@/lib/utils';
import './styles';

export interface EvaSwitchProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
}

export function EvaSwitch({ checked = false, onCheckedChange, className, disabled, ...props }: EvaSwitchProps) {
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
                'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center border p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--eu-accent)] disabled:cursor-not-allowed disabled:opacity-40',
                checked ? 'border-[var(--eu-accent)] bg-[var(--eu-accent)]' : 'border-[var(--eu-border)] bg-[var(--eu-bg)]',
                className,
            )}
            {...props}
        >
            <span className={cn('pointer-events-none block size-3.5 transition-transform', checked ? 'translate-x-4 bg-[var(--eu-accent-ink)]' : 'translate-x-0 bg-[var(--eu-fg-dim)]')} />
        </button>
    );
}

export default EvaSwitch;
