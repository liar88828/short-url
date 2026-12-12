import { useEffect, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Boxes, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { destroy, index } from '@/actions/App/Http/Controllers/SsoGroupController';
import { index as ssoUsersIndex } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { GroupDetailModal } from './group-detail-modal';
import { GroupFormModal } from './group-form-modal';
import type { ApplicationWithRoles, PaginatedGroups, SsoGroupRow } from './types';

type Props = {
    groups: PaginatedGroups;
    filters: {
        search: string;
        per_page: number;
    };
    applications: ApplicationWithRoles[];
};

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
}

export default function SsoGroupsIndex({ groups, filters, applications }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [formDialogOpen, setFormDialogOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<SsoGroupRow | null>(null);
    const [detailGroup, setDetailGroup] = useState<SsoGroupRow | null>(null);
    const isInitialMount = useRef(true);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            router.get(index().url, { search: search || undefined, per_page: filters.per_page }, { preserveState: true, preserveScroll: true, replace: true });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [search, filters.per_page]);

    const handlePerPageChange = (value: string) => {
        router.get(index().url, { search: search || undefined, per_page: Number.parseInt(value, 10) }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToPage = (pageNumber: number) => {
        if (pageNumber < 1 || pageNumber > groups.last_page || pageNumber === groups.current_page) {
            return;
        }

        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const openCreateDialog = () => {
        setEditingGroup(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (group: SsoGroupRow) => {
        setEditingGroup(group);
        setFormDialogOpen(true);
    };

    const handleDelete = (group: SsoGroupRow) => {
        if (!window.confirm(`Delete group "${group.name}"?`)) {
            return;
        }

        router.delete(destroy(group.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group deleted.'),
        });
    };

    const pageNumbers = buildPageNumbers(groups.current_page, groups.last_page);

    return (
        <>
            <Head title="Groups" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <Boxes className="size-6 text-primary" />
                            <h1 className="text-xl font-bold tracking-tight uppercase">Groups</h1>
                        </div>
                        <p className="text-sm text-muted-foreground">Organize users into groups and assign inherited application roles.</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Home &gt; Groups</p>
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-4 pb-4">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span>Show</span>
                                <Select value={String(filters.per_page)} onValueChange={handlePerPageChange}>
                                    <SelectTrigger className="w-20">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="10">10</SelectItem>
                                            <SelectItem value="25">25</SelectItem>
                                            <SelectItem value="50">50</SelectItem>
                                            <SelectItem value="100">100</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <span>entries</span>
                            </div>

                            <div className="relative w-full max-w-xs">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search groups..." className="pl-9" />
                            </div>
                            <div className="flex justify-end">
                                <Button onClick={openCreateDialog}>
                                    <Plus data-icon="inline-start" />
                                    Add group
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="pl-6">Name</TableHead>
                                    <TableHead>Id</TableHead>
                                    <TableHead className="w-24">Users</TableHead>
                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {groups.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                                            No groups found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    groups.data.map((group) => (
                                        <TableRow key={group.id}>
                                            <TableCell className="pl-6 font-medium">{group.name}</TableCell>
                                            <TableCell>
                                                <code className="font-mono text-xs">{group.uuid}</code>
                                            </TableCell>
                                            <TableCell>
                                                <Link href={ssoUsersIndex().url} className="font-medium text-primary hover:underline">
                                                    {group.users_count}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => setDetailGroup(group)} aria-label={`View details for ${group.name}`}>
                                                                <Search />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Group details</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditDialog(group)} aria-label={`Edit ${group.name}`}>
                                                                <Pencil />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit group</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDelete(group)}
                                                                aria-label={`Delete ${group.name}`}
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Delete group</TooltipContent>
                                                    </Tooltip>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>

                    <CardFooter className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                        <p className="text-sm text-muted-foreground">
                            Showing {groups.from} to {groups.to} of {groups.total} {groups.total === 1 ? 'entry' : 'entries'}
                        </p>

                        <div className="flex items-center gap-1">
                            <Button type="button" size="sm" variant="outline" disabled={groups.current_page <= 1} onClick={() => goToPage(groups.current_page - 1)}>
                                &laquo; Previous
                            </Button>

                            {pageNumbers.map((pageNumber) => (
                                <Button key={pageNumber} type="button" size="sm" variant={pageNumber === groups.current_page ? 'default' : 'outline'} onClick={() => goToPage(pageNumber)}>
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button type="button" size="sm" variant="outline" disabled={groups.current_page >= groups.last_page} onClick={() => goToPage(groups.current_page + 1)}>
                                Next &raquo;
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>

            <GroupFormModal open={formDialogOpen} onOpenChange={setFormDialogOpen} editingGroup={editingGroup} applications={applications} />

            <GroupDetailModal detailGroup={detailGroup} onClose={() => setDetailGroup(null)} />
        </>
    );
}
