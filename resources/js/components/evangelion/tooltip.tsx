import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { cn } from '@/lib/utils';
import './styles';

export function EvaTooltip({ ...props }: TooltipPrimitive.Root.Props) {
    return <TooltipPrimitive.Root {...props} />;
}

export const EvaTooltipTrigger = TooltipPrimitive.Trigger;

export function EvaTooltipContent({
    className,
    style,
    side = 'top',
    sideOffset = 4,
    align = 'center',
    alignOffset = 0,
    children,
    ...props
}: TooltipPrimitive.Popup.Props & Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'>) {
    return (
        <TooltipPrimitive.Portal>
            <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} className="isolate z-50">
                <TooltipPrimitive.Popup
                    data-theme="amber"
                    className={cn('eu-tooltip z-50 border px-2.5 py-1.5 text-[11px]', className)}
                    style={{
                        fontFamily: 'var(--eva-mono), monospace',
                        backgroundColor: 'var(--eu-bg, #060405)',
                        borderColor: 'var(--eu-accent, #f08724)',
                        color: 'var(--eu-ink, #f4e8dc)',
                        boxShadow: 'var(--eu-glow, 0 0 24px rgba(240, 135, 36, 0.2))',
                        ...(typeof style === 'object' ? style : {}),
                    }}
                    {...props}
                >
                    {children}
                </TooltipPrimitive.Popup>
            </TooltipPrimitive.Positioner>
        </TooltipPrimitive.Portal>
    );
}
