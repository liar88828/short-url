import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { Check } from 'lucide-react';
import type { ComponentProps } from 'react';
import { playSfx } from '@/components/evangelion/sfx';
import { cn } from '@/lib/utils';
import './styles';

export function EvaCheckbox({ className, onCheckedChange, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
    return (
        <CheckboxPrimitive.Root
            className={cn(
                'peer inline-flex size-4 shrink-0 items-center justify-center border border-[var(--eu-border)] bg-[var(--eu-bg)] text-[var(--eu-accent-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--eu-accent)] disabled:cursor-not-allowed disabled:opacity-40 data-[state=checked]:border-[var(--eu-accent)] data-[state=checked]:bg-[var(--eu-accent)]',
                className,
            )}
            onCheckedChange={(checked) => {
                playSfx('click');
                onCheckedChange?.(checked);
            }}
            {...props}
        >
            <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
                <Check className="size-3 stroke-[3]" />
            </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
    );
}
