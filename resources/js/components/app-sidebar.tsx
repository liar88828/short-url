import { Link } from '@inertiajs/react';
import { BookOpen, FileCode, FlaskConical, FolderGit2, LayoutGrid, Link2, Settings } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { dashboard, sandbox, tutorial } from '@/routes';
import { index as globalSettingsIndex } from '@/actions/App/Http/Controllers/GlobalSettingController';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';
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
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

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
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
