import { Search } from 'lucide-react';
import { useState } from 'react';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import type { RoleOption } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    roles: RoleOption[];
    selectedRoleIds: number[];
    onToggleRole: (roleId: number) => void;
};

export function UserRolesModal({ open, onOpenChange, roles, selectedRoleIds, onToggleRole }: Props) {
    const [search, setSearch] = useState('');

    const filteredRoles = roles.filter((role) => {
        const query = search.trim().toLowerCase();

        if (!query) {
            return true;
        }

        return role.name.toLowerCase().includes(query) || role.slug.toLowerCase().includes(query) || (role.application_name ?? 'global').toLowerCase().includes(query);
    });

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            setSearch('');
        }

        onOpenChange(nextOpen);
    };

    return (
        <EvaDialog open={open} onOpenChange={handleOpenChange}>
            <EvaDialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                <EvaDialogHeader>
                    <EvaDialogTitle>Select Roles</EvaDialogTitle>
                    <EvaDialogDescription>Assign application-specific or global roles for this user.</EvaDialogDescription>
                </EvaDialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <EvaInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter roles or applications..." className="pl-8" />
                </div>

                {roles.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No roles created yet.</p>
                ) : (
                    <div className="flex max-h-72 flex-col gap-2 overflow-y-auto border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-2.5">
                        {filteredRoles.map((role) => (
                            <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                <EvaCheckbox checked={selectedRoleIds.includes(role.id)} onCheckedChange={() => onToggleRole(role.id)} />
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate font-medium">{role.name}</span>
                                    <span className="truncate text-[11px] text-muted-foreground">{role.application_name ?? 'Global'}</span>
                                </div>
                                <EvaBadge variant="blue" className="ml-auto shrink-0">
                                    {role.slug}
                                </EvaBadge>
                            </label>
                        ))}
                    </div>
                )}

                <EvaDialogFooter>
                    <EvaButton variant="primary" onClick={() => handleOpenChange(false)}>
                        Done
                    </EvaButton>
                </EvaDialogFooter>
            </EvaDialogContent>
        </EvaDialog>
    );
}
