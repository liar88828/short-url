import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Tabs({ className, ...props }: ComponentProps<typeof BaseTabs.Root>) {
    return <BaseTabs.Root className={cn('eu-tabs', className)} {...props} />;
}

export function TabsList({ className, ...props }: ComponentProps<typeof BaseTabs.List>) {
    return <BaseTabs.List className={cn('eu-tablist', className)} {...props} />;
}

export function TabsTab({ className, ...props }: ComponentProps<typeof BaseTabs.Tab>) {
    return <BaseTabs.Tab className={cn('eu-tab', className)} {...props} />;
}

export function TabsPanel({ className, ...props }: ComponentProps<typeof BaseTabs.Panel>) {
    return <BaseTabs.Panel className={cn('eu-panel', className)} {...props} />;
}
