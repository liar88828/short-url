import { Search } from 'lucide-react';
import { useState } from 'react';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import type { RoleOrGroupOption } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: RoleOrGroupOption[];
    selectedGroupIds: number[];
    onToggleGroup: (groupId: number) => void;
};

export function UserGroupsModal({ open, onOpenChange, groups, selectedGroupIds, onToggleGroup }: Props) {
    const [search, setSearch] = useState('');

    const filteredGroups = groups.filter((group) => {
        const query = search.trim().toLowerCase();

        if (!query) {
            return true;
        }

        return group.name.toLowerCase().includes(query) || group.slug.toLowerCase().includes(query);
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
                    <EvaDialogTitle>Select Groups</EvaDialogTitle>
                    <EvaDialogDescription>Assign group memberships for this user.</EvaDialogDescription>
                </EvaDialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <EvaInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter groups..." className="pl-8" />
                </div>

                {groups.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No groups created yet.</p>
                ) : (
                    <div className="flex max-h-72 flex-col gap-2 overflow-y-auto border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-2.5">
                        {filteredGroups.map((group) => (
                            <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                <EvaCheckbox checked={selectedGroupIds.includes(group.id)} onCheckedChange={() => onToggleGroup(group.id)} />
                                <span className="truncate">{group.name}</span>
                                <EvaBadge variant="mint" className="ml-auto shrink-0">
                                    {group.slug}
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
