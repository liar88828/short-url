import { Head, router } from '@inertiajs/react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import SsoApiKeyController, { destroy, index } from '@/actions/App/Http/Controllers/SsoApiKeyController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInputSearch } from '@/components/evangelion/input';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
import { ApiKeyDetailModal } from './api-key-detail-modal';
import { ApiKeyDocsModal } from './api-key-docs-modal';
import { ApiKeyFormModal } from './api-key-form-modal';
import { formatDateTime } from '@/lib/formater';
import type { ApiKeyRow, PaginatedApiKeys, ProviderOption } from './types';

type Props = {
    apiKeys: PaginatedApiKeys;
    filters: {
        search: string;
        per_page: number;
    };
    providers: ProviderOption[];
    baseV1Url: string;
    internalResources: string[];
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

export default function SsoApiKeysIndex({ apiKeys, filters, providers, baseV1Url, internalResources }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [formDialogOpen, setFormDialogOpen] = useState(false);
    const [editingKey, setEditingKey] = useState<ApiKeyRow | null>(null);
    const [detailKey, setDetailKey] = useState<ApiKeyRow | null>(null);
    const [docsOpen, setDocsOpen] = useState(false);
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
        if (pageNumber < 1 || pageNumber > apiKeys.last_page || pageNumber === apiKeys.current_page) {
            return;
        }

        playSfx('select');
        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const openCreateDialog = () => {
        playSfx('click');
        setEditingKey(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (apiKey: ApiKeyRow) => {
        playSfx('click');
        setEditingKey(apiKey);
        setFormDialogOpen(true);
    };

    const handleDelete = (apiKey: ApiKeyRow) => {
        if (!window.confirm(`Delete API key "${apiKey.name}" (${apiKey.masked_key})?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroy(apiKey.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('API key deleted.'),
        });
    };

    // const pageNumbers = buildPageNumbers(apiKeys.current_page, apiKeys.last_page);

    return (
        <>
            <Head title="API Keys" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="API KEY VAULT" labelJp="鍵管理" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                X-API-KEY
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            API Keys
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Manage provider API keys, rate limits, and endpoint permissions for external integrations.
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

                        <EvaInputSearch containerClassName="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search API keys..." />

                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                                type="button"
                                className="eu-btn"
                                data-variant="nominal"
                                onClick={() => {
                                    playSfx('click');
                                    setDocsOpen(true);
                                }}
                            >
                                <BookOpen className="size-3.5" />
                                API Docs
                            </button>
                            <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateDialog}>
                                <Plus className="size-3.5" />
                                Add API key
                            </button>
                        </div>
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead className="pl-6">Key</EvaTableHead>
                                <EvaTableHead>Name</EvaTableHead>
                                <EvaTableHead>Provider</EvaTableHead>
                                <EvaTableHead>Usage</EvaTableHead>
                                <EvaTableHead>Last used</EvaTableHead>
                                <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {apiKeys.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={6} className="py-10 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                        No API keys found.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                apiKeys.data.map((apiKey) => (
                                    <EvaTableRow key={apiKey.id}>
                                        <EvaTableCell className="pl-6">
                                            <span className="eu-badge" data-variant="emergency">
                                                {apiKey.masked_key}
                                            </span>
                                        </EvaTableCell>
                                        <EvaTableCell className="font-medium">{apiKey.name}</EvaTableCell>
                                        <EvaTableCell>
                                            {apiKey.provider ? (
                                                <code className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                                    {apiKey.provider}
                                                </code>
                                            ) : (
                                                <span style={{ color: 'var(--eu-muted)' }}>-</span>
                                            )}
                                        </EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                            {apiKey.usage} / {apiKey.rate_limit}
                                        </EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatDateTime(apiKey.last_used_at)}
                                        </EvaTableCell>
                                        <EvaTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => setDetailKey(apiKey)} aria-label={`View details for ${apiKey.name}`}>
                                                                <Search className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>API key details</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => openEditDialog(apiKey)} aria-label={`Edit ${apiKey.name}`}>
                                                                <Pencil className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Edit API key</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" variant="emergency" sfx="alert" onClick={() => handleDelete(apiKey)} aria-label={`Delete ${apiKey.name}`}>
                                                                <Trash2 className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Delete API key</EvaTooltipContent>
                                                </EvaTooltip>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <EvaPagination from={apiKeys.from} to={apiKeys.to} total={apiKeys.total} currentPage={apiKeys.current_page} lastPage={apiKeys.last_page} onPageChange={goToPage} />
                </div>
            </div>

            <ApiKeyFormModal open={formDialogOpen} onOpenChange={setFormDialogOpen} editingKey={editingKey} providers={providers} internalResources={internalResources} />

            <ApiKeyDetailModal detailKey={detailKey} onClose={() => setDetailKey(null)} baseV1Url={baseV1Url} />

            <ApiKeyDocsModal open={docsOpen} onOpenChange={setDocsOpen} baseV1Url={baseV1Url} internalResources={internalResources} />
        </>
    );
}

SsoApiKeysIndex.layout = {
    breadcrumbs: [
        { title: 'SSO', href: '#' },
        { title: 'SSO API Keys', href: SsoApiKeyController.index().url },
    ],
};
