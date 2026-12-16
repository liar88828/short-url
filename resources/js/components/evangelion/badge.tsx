import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import './styles';

export type EvaBadgeVariant = 'default' | 'blue' | 'mint' | 'emergency' | 'red-plate' | 'monolith';

export interface EvaBadgeProps extends ComponentProps<'span'> {
    variant?: EvaBadgeVariant;
}

export function EvaBadge({ variant = 'default', className, ...props }: EvaBadgeProps) {
    return <span data-variant={variant === 'default' ? undefined : variant} className={cn('eu-badge', className)} {...props} />;
}
