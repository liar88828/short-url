import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';
import { playSfx } from '@/components/evangelion/sfx';
import { cn } from '@/lib/utils';
import './styles';

export function EvaCheckbox({ className, onCheckedChange, ...props }: CheckboxPrimitive.Root.Props) {
    return (
        <CheckboxPrimitive.Root
            className={cn(
                'peer inline-flex size-4 shrink-0 items-center justify-center border border-[var(--eu-border)] bg-[var(--eu-bg)] text-[var(--eu-accent-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--eu-accent)] data-checked:border-[var(--eu-accent)] data-checked:bg-[var(--eu-accent)] data-disabled:cursor-not-allowed data-disabled:opacity-40',
                className,
            )}
            onCheckedChange={(checked, eventDetails) => {
                playSfx('click');
                onCheckedChange?.(checked, eventDetails);
            }}
            {...props}
        >
            <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
                <Check className="size-3 stroke-[3]" />
            </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
    );
}
