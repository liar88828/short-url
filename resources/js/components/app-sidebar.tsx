import { Link } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    AppWindow,
    BookOpen,
    Boxes,
    FileCode,
    Flame,
    FlaskConical,
    GitFork,
    Key,
    KeyRound,
    LayoutGrid,
    Link2,
    ScrollText,
    Settings,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import AppLogo from '@/components/app-logo';
import '@/components/evangelion/styles';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
// import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { dashboard, sandbox, tutorial } from '@/routes';
import { portalDebug } from '@/routes/observability';
import { index as globalSettingsIndex } from '@/actions/App/Http/Controllers/GlobalSettingController';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { index as observabilityErrorsIndex } from '@/actions/App/Http/Controllers/ObservabilityErrorLogsController';
import { index as observabilityLogsIndex } from '@/actions/App/Http/Controllers/ObservabilityLogsController';
import { index as observabilityMetricsIndex } from '@/actions/App/Http/Controllers/ObservabilityMetricsController';
import { index as observabilityTracesIndex } from '@/actions/App/Http/Controllers/ObservabilityTracesController';
import { index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { index as ssoAccessControlIndex } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import { index as ssoApiKeysIndex } from '@/actions/App/Http/Controllers/SsoApiKeyController';
import { index as ssoClientsIndex } from '@/actions/App/Http/Controllers/SsoClientController';
import { index as ssoGroupsIndex } from '@/actions/App/Http/Controllers/SsoGroupController';
import { index as ssoPopularAppsIndex } from '@/actions/App/Http/Controllers/SsoPopularAppsController';
import { index as ssoPortalIndex } from '@/actions/App/Http/Controllers/SsoPortalController';
import { index as ssoUsersIndex } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Master & Short URLs',
        href: masterUrlsIndex().url,
        icon: Link2,
    },
    {
        title: 'Endpoint Schemas',
        href: schemasIndex().url,
        icon: FileCode,
    },
    {
        title: 'Sandbox',
        href: sandbox().url,
        icon: FlaskConical,
    },
    {
        title: 'Tutorial',
        href: tutorial().url,
        icon: BookOpen,
    },
];

const ssoNavItems: NavItem[] = [
    {
        title: 'App Portal',
        href: ssoPortalIndex().url,
        icon: AppWindow,
    },
    {
        title: 'SSO Users',
        href: ssoUsersIndex().url,
        icon: Users,
    },
    {
        title: 'SSO Applications',
        href: ssoClientsIndex().url,
        icon: KeyRound,
    },
    {
        title: 'SSO Groups',
        href: ssoGroupsIndex().url,
        icon: Boxes,
    },
    {
        title: 'SSO API Keys',
        href: ssoApiKeysIndex().url,
        icon: Key,
    },
    {
        title: 'Popular Apps',
        href: ssoPopularAppsIndex().url,
        icon: Flame,
    },
    {
        title: 'Roles & Groups',
        href: ssoAccessControlIndex().url,
        icon: ShieldCheck,
    },
];

const observabilityNavItems: NavItem[] = [
    {
        title: 'Logs',
        href: observabilityLogsIndex().url,
        icon: ScrollText,
    },
    {
        title: 'Metrics',
        href: observabilityMetricsIndex().url,
        icon: Activity,
    },
    {
        title: 'Traces',
        href: observabilityTracesIndex().url,
        icon: GitFork,
    },
    {
        title: 'Error Logs',
        href: observabilityErrorsIndex().url,
        icon: AlertTriangle,
    },
];

const settingAppNavItems: NavItem[] = [
    {
        title: 'Portal Debug',
        href: portalDebug(),
        icon: Sparkles,
    },
    {
        title: 'Global Settings',
        href: globalSettingsIndex().url,
        icon: Settings,
    },
];

// const _footerNavItems: NavItem[] = [
//     {
//         title: 'Repository',
//         href: 'https://github.com/laravel/react-starter-kit',
//         icon: FolderGit2,
//     },
//     {
//         title: 'Documentation',
//         href: 'https://laravel.com/docs/starter-kits#react',
//         icon: BookOpen,
//     },
// ];

const EVA_SIDEBAR_STYLE = {
    fontFamily: 'var(--eva-telop), "Barlow Condensed", sans-serif',
    background: 'var(--eu-surface)',
    borderColor: 'var(--eu-border)',
    color: 'var(--eu-ink)',
    viewTransitionName: 'app-sidebar',
} as CSSProperties;

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="sidebar" data-theme="amber" style={EVA_SIDEBAR_STYLE} className="border-r">
            <SidebarHeader
                className="gap-2 p-2.5"
                style={{
                    borderBottom: '1px solid var(--eu-border)',
                    background: 'var(--eu-surface-2)',
                }}
            >
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            render={
                                <Link
                                    href={dashboard()}
                                    prefetch
                                    viewTransition={(transition) => {
                                        transition.types.add('brand-nav');
                                    }}
                                />
                            }
                            className="rounded-none transition-colors hover:bg-[var(--eu-accent-soft)]"
                        >
                            <AppLogo />
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>

                <div className="flex items-center justify-between px-1.5 pt-2 group-data-[collapsible=icon]:hidden" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                    <span className="text-[10px] font-semibold tracking-[0.18em] uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                        MAGI // NAV
                    </span>
                    <EvaStatusPlate tone="ok" label="ONLINE" live={false} />
                </div>
            </SidebarHeader>

            <SidebarContent className="gap-1 py-2" style={{ background: 'var(--eu-surface)' }}>
                <NavMain items={mainNavItems} label="URL Secure // 制御" />
                <div className="mx-3 my-1 group-data-[collapsible=icon]:mx-1.5" style={{ borderTop: '1px solid var(--eu-border-soft)' }} />
                <NavMain items={ssoNavItems} label="SSO // 認証基盤" />
                <div className="mx-3 my-1 group-data-[collapsible=icon]:mx-1.5" style={{ borderTop: '1px solid var(--eu-border-soft)' }} />
                <NavMain items={observabilityNavItems} label="Observability // 監視" />
                <div className="mx-3 my-1 group-data-[collapsible=icon]:mx-1.5" style={{ borderTop: '1px solid var(--eu-border-soft)' }} />
                <NavMain items={settingAppNavItems} label="Setting App // 設定" />
            </SidebarContent>

            <SidebarFooter
                className="p-2"
                style={{
                    borderTop: '1px solid var(--eu-border)',
                    background: 'var(--eu-surface-2)',
                }}
            >
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
