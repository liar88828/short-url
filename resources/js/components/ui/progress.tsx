import { Progress as ProgressPrimitive } from '@base-ui/react/progress';

import { cn } from '@/lib/utils';

function Progress({ className, value, children, ...props }: ProgressPrimitive.Root.Props) {
    return (
        <ProgressPrimitive.Root
            value={value}
            data-slot="progress"
            className={cn('flex flex-wrap gap-3', className)}
            {...props}
        >
            {children}
            <ProgressPrimitive.Track
                data-slot="progress-track"
                className="relative flex h-2 w-full items-center overflow-hidden rounded-full bg-primary/20"
            >
                <ProgressPrimitive.Indicator
                    data-slot="progress-indicator"
                    className="h-full bg-primary transition-all"
                />
            </ProgressPrimitive.Track>
        </ProgressPrimitive.Root>
    );
}

export { Progress };
