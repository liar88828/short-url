import { useState } from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Select Roles</DialogTitle>
                    <DialogDescription>Assign application-specific or global roles for this user.</DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter roles or applications..." className="pl-8" />
                </div>

                {roles.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No roles created yet.</p>
                ) : (
                    <div className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-md border p-2.5">
                        {filteredRoles.map((role) => (
                            <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                <Checkbox checked={selectedRoleIds.includes(role.id)} onCheckedChange={() => onToggleRole(role.id)} />
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate font-medium">{role.name}</span>
                                    <span className="truncate text-[11px] text-muted-foreground">{role.application_name ?? 'Global'}</span>
                                </div>
                                <Badge variant="outline" className="ml-auto shrink-0 font-mono text-[10px]">
                                    {role.slug}
                                </Badge>
                            </label>
                        ))}
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" onClick={() => handleOpenChange(false)}>
                        Done
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
