import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import SsoGroupController, { destroy, index } from '@/actions/App/Http/Controllers/SsoGroupController';
import { index as ssoUsersIndex } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInputSearch } from '@/components/evangelion/input';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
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

// function buildPageNumbers(current: number, last: number): number[] {
//     const start = Math.max(1, current - 2);
//     const end = Math.min(last, current + 2);
//     const pages: number[] = [];

//     for (let page = start; page <= end; page += 1) {
//         pages.push(page);
//     }

//     return pages;
// }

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

        playSfx('select');
        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const openCreateDialog = () => {
        playSfx('click');
        setEditingGroup(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (group: SsoGroupRow) => {
        playSfx('click');
        setEditingGroup(group);
        setFormDialogOpen(true);
    };

    const handleDelete = (group: SsoGroupRow) => {
        if (!window.confirm(`Delete group "${group.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroy(group.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group deleted.'),
        });
    };

    // const pageNumbers = buildPageNumbers(groups.current_page, groups.last_page);

    return (
        <>
            <Head title="Groups" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="GROUP MATRIX" labelJp="集団管理" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                SSO GROUPS
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Groups
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Organize users into groups and assign inherited application roles.
                        </p>
                    </div>
                </div>

                {/* Table Panel */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                        <div className="flex items-center gap-2 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                            <span>Show</span>
                            <EvaSelect value={String(filters.per_page)} onValueChange={handlePerPageChange}>
                                <EvaSelectTrigger className="w-20">
                                    <EvaSelectValue />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        <EvaSelectItem value="10">10</EvaSelectItem>
                                        <EvaSelectItem value="25">25</EvaSelectItem>
                                        <EvaSelectItem value="50">50</EvaSelectItem>
                                        <EvaSelectItem value="100">100</EvaSelectItem>
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>
                            <span>entries</span>
                        </div>

                        <EvaInputSearch containerClassName="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search groups..." />

                        <div className="flex justify-end">
                            <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateDialog}>
                                <Plus className="size-3.5" />
                                Add group
                            </button>
                        </div>
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead className="pl-6">Name</EvaTableHead>
                                <EvaTableHead>Id</EvaTableHead>
                                <EvaTableHead className="w-24">Users</EvaTableHead>
                                <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {groups.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={4} className="py-10 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                        No groups found.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                groups.data.map((group) => (
                                    <EvaTableRow key={group.id}>
                                        <EvaTableCell className="pl-6 font-medium">{group.name}</EvaTableCell>
                                        <EvaTableCell>
                                            <code className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                {group.uuid}
                                            </code>
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <Link href={ssoUsersIndex().url} className="eu-badge" data-variant="mint">
                                                {group.users_count}
                                            </Link>
                                        </EvaTableCell>
                                        <EvaTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => setDetailGroup(group)} aria-label={`View details for ${group.name}`}>
                                                                <Search className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Group details</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => openEditDialog(group)} aria-label={`Edit ${group.name}`}>
                                                                <Pencil className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Edit group</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" variant="emergency" sfx="alert" onClick={() => handleDelete(group)} aria-label={`Delete ${group.name}`}>
                                                                <Trash2 className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Delete group</EvaTooltipContent>
                                                </EvaTooltip>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <EvaPagination from={groups.from} to={groups.to} total={groups.total} currentPage={groups.current_page} lastPage={groups.last_page} onPageChange={goToPage} />
                </div>
            </div>

            <GroupFormModal open={formDialogOpen} onOpenChange={setFormDialogOpen} editingGroup={editingGroup} applications={applications} />

            <GroupDetailModal detailGroup={detailGroup} onClose={() => setDetailGroup(null)} />
        </>
    );
}

SsoGroupsIndex.layout = {
    breadcrumbs: [
        { title: 'SSO', href: '#' },
        { title: 'SSO Groups', href: SsoGroupController.index().url },
    ],
};
