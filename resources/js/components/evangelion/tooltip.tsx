import { Tooltip as TooltipPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import './styles';

export function EvaTooltip({ ...props }: ComponentProps<typeof TooltipPrimitive.Root>) {
    return <TooltipPrimitive.Root {...props} />;
}

export const EvaTooltipTrigger = TooltipPrimitive.Trigger;

export function EvaTooltipContent({ className, style, sideOffset = 4, children, ...props }: ComponentProps<typeof TooltipPrimitive.Content>) {
    return (
        <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
                data-theme="amber"
                sideOffset={sideOffset}
                className={cn('eu-tooltip z-50 border px-2.5 py-1.5 text-[11px]', className)}
                style={{
                    fontFamily: 'var(--eva-mono), monospace',
                    backgroundColor: 'var(--eu-bg, #060405)',
                    borderColor: 'var(--eu-accent, #f08724)',
                    color: 'var(--eu-ink, #f4e8dc)',
                    boxShadow: 'var(--eu-glow, 0 0 24px rgba(240, 135, 36, 0.2))',
                    ...style,
                }}
                {...props}
            >
                {children}
            </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
    );
}
