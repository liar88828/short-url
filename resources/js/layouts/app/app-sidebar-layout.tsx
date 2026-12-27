import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { EvaShell } from '@/components/evangelion/shell';
import { useEvaTheme } from '@/hooks/use-eva-theme';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: AppLayoutProps) {
    const [evaTheme] = useEvaTheme();

    return (
        <EvaShell theme={evaTheme}>
            <AppShell variant="sidebar">
                <AppSidebar />
                <AppContent variant="sidebar" className="overflow-x-hidden">
                    <div style={{ viewTransitionName: 'app-header' }}>
                        <AppSidebarHeader breadcrumbs={breadcrumbs} />
                    </div>
                    <div className="flex flex-1 flex-col" style={{ viewTransitionName: 'app-content' }}>
                        {children}
                    </div>
                </AppContent>
            </AppShell>
        </EvaShell>
    );
}
