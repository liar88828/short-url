import { Link } from '@inertiajs/react';
import { Activity, AppWindow, BookOpen, Boxes, FileCode, Flame, FlaskConical, GitFork, Key, KeyRound, LayoutGrid, Link2, ScrollText, Settings, ShieldCheck, Users } from 'lucide-react';
import AppLogo from '@/components/app-logo';
// import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { dashboard, sandbox, tutorial } from '@/routes';
import { index as globalSettingsIndex } from '@/actions/App/Http/Controllers/GlobalSettingController';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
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
    {
        title: 'Global Settings',
        href: globalSettingsIndex().url,
        icon: Settings,
    },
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

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} label="Platform" />
                <NavMain items={observabilityNavItems} label="Observability" />
            </SidebarContent>

            <SidebarFooter>
                {/* <NavFooter items={footerNavItems} className="mt-auto" /> */}
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
