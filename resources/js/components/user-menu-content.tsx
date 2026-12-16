import { Link, router, usePage } from '@inertiajs/react';
import { LogOut, Moon, Settings, Sun, Undo2 } from 'lucide-react';
import { stopImpersonating } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useAppearance } from '@/hooks/use-appearance';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const { auth } = usePage().props;
    const cleanup = useMobileNavigation();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    const handleStopImpersonating = () => {
        cleanup();
        router.post(stopImpersonating().url, {}, { onSuccess: () => router.flushAll() });
    };

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                    <Link className="block w-full cursor-pointer" href={edit()} prefetch onClick={cleanup}>
                        <Settings className="mr-2" />
                        Settings
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={(e) => {
                        e.preventDefault();
                        updateAppearance(isDark ? 'light' : 'dark');
                    }}
                    data-test="theme-toggle-button"
                >
                    {isDark ? <Sun className="mr-2" /> : <Moon className="mr-2" />}
                    {isDark ? 'Light mode' : 'Dark mode'}
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {auth.impersonating && (
                <>
                    <DropdownMenuItem className="cursor-pointer text-amber-600 dark:text-amber-400" onSelect={handleStopImpersonating}>
                        <Undo2 className="mr-2" />
                        Return to Admin
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                </>
            )}
            <DropdownMenuItem asChild>
                <Link className="block w-full cursor-pointer" href={logout()} as="button" onClick={handleLogout} data-test="logout-button">
                    <LogOut className="mr-2" />
                    Log out
                </Link>
            </DropdownMenuItem>
        </>
    );
}
