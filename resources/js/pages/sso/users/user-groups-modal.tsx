import { useState } from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Select Groups</DialogTitle>
                    <DialogDescription>Assign group memberships for this user.</DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter groups..." className="pl-8" />
                </div>

                {groups.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No groups created yet.</p>
                ) : (
                    <div className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-md border p-2.5">
                        {filteredGroups.map((group) => (
                            <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                <Checkbox checked={selectedGroupIds.includes(group.id)} onCheckedChange={() => onToggleGroup(group.id)} />
                                <span className="truncate">{group.name}</span>
                                <Badge variant="outline" className="ml-auto shrink-0 font-mono text-[10px]">
                                    {group.slug}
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
