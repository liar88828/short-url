import { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { BookOpen, Key, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { destroy, index } from '@/actions/App/Http/Controllers/SsoApiKeyController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ApiKeyDetailModal } from './api-key-detail-modal';
import { ApiKeyDocsModal } from './api-key-docs-modal';
import { ApiKeyFormModal } from './api-key-form-modal';
import type { ApiKeyRow, PaginatedApiKeys, ProviderOption } from './types';
import { formatDateTime } from './types';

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

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
}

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

        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const openCreateDialog = () => {
        setEditingKey(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (apiKey: ApiKeyRow) => {
        setEditingKey(apiKey);
        setFormDialogOpen(true);
    };

    const handleDelete = (apiKey: ApiKeyRow) => {
        if (!window.confirm(`Delete API key "${apiKey.name}" (${apiKey.masked_key})?`)) {
            return;
        }

        router.delete(destroy(apiKey.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('API key deleted.'),
        });
    };

    const pageNumbers = buildPageNumbers(apiKeys.current_page, apiKeys.last_page);

    return (
        <>
            <Head title="API Keys" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <Key className="size-6 text-primary" />
                            <h1 className="text-xl font-bold tracking-tight uppercase">API Keys</h1>
                        </div>
                        <p className="text-sm text-muted-foreground">Manage provider API keys, rate limits, and endpoint permissions for external integrations.</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Home &gt; API Keys</p>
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
                                <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search API keys..." className="pl-9" />
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2">
                                <Button type="button" variant="secondary" onClick={() => setDocsOpen(true)}>
                                    <BookOpen data-icon="inline-start" />
                                    API Docs
                                </Button>
                                <Button type="button" onClick={openCreateDialog}>
                                    <Plus data-icon="inline-start" />
                                    Add API key
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="pl-6">Key</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Provider</TableHead>
                                    <TableHead>Usage</TableHead>
                                    <TableHead>Last used</TableHead>
                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {apiKeys.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                                            No API keys found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    apiKeys.data.map((apiKey) => (
                                        <TableRow key={apiKey.id}>
                                            <TableCell className="pl-6">
                                                <Badge variant="outline" className="font-mono text-xs text-destructive">
                                                    {apiKey.masked_key}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-medium">{apiKey.name}</TableCell>
                                            <TableCell>{apiKey.provider ? <code className="font-mono text-xs">{apiKey.provider}</code> : <span className="text-muted-foreground">-</span>}</TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {apiKey.usage} / {apiKey.rate_limit}
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{formatDateTime(apiKey.last_used_at)}</TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => setDetailKey(apiKey)} aria-label={`View details for ${apiKey.name}`}>
                                                                <Search />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>API key details</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditDialog(apiKey)} aria-label={`Edit ${apiKey.name}`}>
                                                                <Pencil />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit API key</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDelete(apiKey)}
                                                                aria-label={`Delete ${apiKey.name}`}
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Delete API key</TooltipContent>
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
                            Showing {apiKeys.from} to {apiKeys.to} of {apiKeys.total} {apiKeys.total === 1 ? 'entry' : 'entries'}
                        </p>

                        <div className="flex items-center gap-1">
                            <Button type="button" size="sm" variant="outline" disabled={apiKeys.current_page <= 1} onClick={() => goToPage(apiKeys.current_page - 1)}>
                                &laquo; Previous
                            </Button>

                            {pageNumbers.map((pageNumber) => (
                                <Button key={pageNumber} type="button" size="sm" variant={pageNumber === apiKeys.current_page ? 'default' : 'outline'} onClick={() => goToPage(pageNumber)}>
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button type="button" size="sm" variant="outline" disabled={apiKeys.current_page >= apiKeys.last_page} onClick={() => goToPage(apiKeys.current_page + 1)}>
                                Next &raquo;
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>

            <ApiKeyFormModal open={formDialogOpen} onOpenChange={setFormDialogOpen} editingKey={editingKey} providers={providers} internalResources={internalResources} />

            <ApiKeyDetailModal detailKey={detailKey} onClose={() => setDetailKey(null)} baseV1Url={baseV1Url} />

            <ApiKeyDocsModal open={docsOpen} onOpenChange={setDocsOpen} baseV1Url={baseV1Url} internalResources={internalResources} />
        </>
    );
}
