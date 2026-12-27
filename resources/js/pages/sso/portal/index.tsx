import { Head, router, usePage } from '@inertiajs/react';
import { AppWindow, ExternalLink, Info, LayoutGrid, MoreHorizontal, Pencil, Plus, Sparkles, Star } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { regenerateSecret } from '@/actions/App/Http/Controllers/SsoClientController';
import SsoPortalController, { index, toggleFavorite } from '@/actions/App/Http/Controllers/SsoPortalController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInputSearch } from '@/components/evangelion/input';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ApplicationDetailModal } from '@/pages/sso/clients/application-detail-modal';
import { getInitials } from '@/lib/formater';
import { ApplicationFormModal } from '@/pages/sso/clients/application-form-modal';
import type { SsoClientItem } from '@/pages/sso/clients/types';

type PortalAppItem = SsoClientItem & {
    launch_url: string | null;
    is_favorite: boolean;
};

type Props = {
    favoriteApps: PortalAppItem[];
    applications: PortalAppItem[];
    filters: {
        search: string;
    };
    baseUrl: string;
};

function AppPortalCard({
    app,
    transitionName,
    onEdit,
    onDetail,
    onToggleFavorite,
}: {
    app: PortalAppItem;
    transitionName: string;
    onEdit: (app: PortalAppItem) => void;
    onDetail: (app: PortalAppItem) => void;
    onToggleFavorite: (app: PortalAppItem) => void;
}) {
    const notifyMissingUrl = () => {
        toast.error('Application launch URL is not configured.');
    };

    return (
        <li className="portal-card-item" style={{ viewTransitionName: transitionName }}>
            <article
                className="relative flex h-full flex-col justify-between p-4 transition-[border-color,background-color,transform] duration-150 ease-out hover:border-[var(--eu-accent)] active:scale-[0.99] has-[[data-card-primary]:focus-visible]:ring-2 has-[[data-card-primary]:focus-visible]:ring-ring motion-reduce:transition-none motion-reduce:active:scale-100"
                style={{
                    border: '1px solid var(--eu-border)',
                    background: 'var(--eu-surface)',
                }}
            >
                <div className="flex flex-1 flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <Avatar className="size-20 shrink-0 rounded-none border" style={{ borderColor: 'var(--eu-border)', background: 'var(--eu-surface-2)' }}>
                                {app.logo_url && <AvatarImage src={app.logo_url} alt="" className="object-contain p-1" />}
                                <AvatarFallback
                                    className="rounded-none text-lg font-bold"
                                    style={{ background: 'var(--eu-surface-2)', color: 'var(--eu-accent)', fontFamily: 'var(--eva-mono), monospace' }}
                                >
                                    {getInitials(app.name, 'AP', /[\s_-]+/)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                                <h3 className="min-w-0 truncate text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                    {app.launch_url ? (
                                        <a href={app.launch_url} target="_blank" rel="noopener noreferrer" data-card-primary="" className="after:absolute after:inset-0 focus-visible:outline-none">
                                            {app.name}
                                        </a>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={notifyMissingUrl}
                                            data-card-primary=""
                                            className="w-full truncate text-left after:absolute after:inset-0 focus-visible:outline-none"
                                        >
                                            {app.name}
                                        </button>
                                    )}
                                </h3>
                                <div className="mt-0.5 flex items-center gap-1.5">
                                    <span className="eu-badge" data-variant={app.launch_url ? 'mint' : undefined}>
                                        {app.launch_url ? 'ONLINE' : 'NO URL'}
                                    </span>
                                    {app.is_favorite && (
                                        <span className="eu-badge" data-variant="blue">
                                            PINNED
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <EvaButton size="icon" className="relative z-10 shrink-0" aria-label={`Actions for ${app.name}`}>
                                    <MoreHorizontal className="size-4" aria-hidden="true" />
                                </EvaButton>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuGroup>
                                    {app.launch_url ? (
                                        <DropdownMenuItem asChild>
                                            <a href={app.launch_url} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="size-4" aria-hidden="true" />
                                                Go
                                            </a>
                                        </DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuItem onSelect={notifyMissingUrl}>
                                            <ExternalLink className="size-4" aria-hidden="true" />
                                            Go
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onSelect={() => onDetail(app)}>
                                        <Info className="size-4" aria-hidden="true" />
                                        Detail
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => onEdit(app)}>
                                        <Pencil className="size-4" aria-hidden="true" />
                                        Edit
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem onSelect={() => onToggleFavorite(app)}>
                                        <Star className="size-4" aria-hidden="true" />
                                        {app.is_favorite ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <p className="line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                        {app.description || '-'}
                    </p>
                </div>
            </article>
        </li>
    );
}

export default function SsoPortalIndex({ favoriteApps, applications, filters, baseUrl }: Props) {
    const page = usePage<{ flash?: { success?: string | null; error?: string | null } }>();
    const [search, setSearch] = useState(filters.search);
    const [addModalOpen, setAddModalOpen] = useState(false);
    const [editingApp, setEditingApp] = useState<PortalAppItem | null>(null);
    const [detailApp, setDetailApp] = useState<PortalAppItem | null>(null);
    const [confirmRegenerateClient, setConfirmRegenerateClient] = useState<SsoClientItem | null>(null);
    const isInitialMount = useRef(true);
    const searchInputId = useId();
    const favoriteHeadingId = useId();
    const allAppsHeadingId = useId();

    useEffect(() => {
        if (page.props.flash?.error) {
            toast.error(page.props.flash.error);
        }
    }, [page.props.flash?.error]);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            router.get(index().url, { search: search || undefined }, { preserveState: true, preserveScroll: true, replace: true, viewTransition: true });
        }, 250);

        return () => window.clearTimeout(timer);
    }, [search]);

    const handleToggleFavorite = (app: PortalAppItem) => {
        router.post(
            toggleFavorite(app.id).url,
            {},
            {
                preserveScroll: true,
                viewTransition: true,
                onSuccess: () => {
                    toast.success(app.is_favorite ? `${app.name} dihapus dari favorit.` : `${app.name} ditambahkan ke favorit.`);
                },
            },
        );
    };

    const confirmRegenerateSecret = () => {
        if (!confirmRegenerateClient) {
            return;
        }

        router.post(
            regenerateSecret(confirmRegenerateClient.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirmRegenerateClient(null);
                    setDetailApp(null);
                    toast.success('Client secret regenerated.');
                },
            },
        );
    };

    return (
        <>
            <Head title="App Portal" />

            <div className="flex h-full flex-1 flex-col gap-8 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                <header className="flex flex-col gap-4 p-5" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="APP LAUNCHER" labelJp="起動端末" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                SSO PORTAL
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            App Portal
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Launch registered SSO applications, inspect integration details, or pin favorites.
                        </p>
                    </div>

                    {/* Search Bar */}
                    <div className="relative w-full">
                        <label htmlFor={searchInputId} className="sr-only">
                            Cari aplikasi
                        </label>
                        <EvaInputSearch
                            id={searchInputId}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari Aplikasi ..."
                            autoComplete="off"
                            className="h-11 pr-4 text-sm"
                        />
                    </div>
                </header>

                {/* Favorite */}
                {favoriteApps.length > 0 && (
                    <section aria-labelledby={favoriteHeadingId} className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                            <h2
                                id={favoriteHeadingId}
                                className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase"
                                style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}
                            >
                                <Sparkles className="size-4" aria-hidden="true" />
                                <span>FAVORITE // PINNED</span>
                            </h2>
                            <span className="eu-badge" data-variant="blue">
                                {favoriteApps.length}
                            </span>
                        </div>

                        <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
                            {favoriteApps.map((app) => (
                                <AppPortalCard
                                    key={`fav-${app.id}`}
                                    app={app}
                                    transitionName={`portal-fav-${app.id.replace(/[^a-zA-Z0-9_-]/g, '')}`}
                                    onEdit={setEditingApp}
                                    onDetail={setDetailApp}
                                    onToggleFavorite={handleToggleFavorite}
                                />
                            ))}
                        </ul>
                    </section>
                )}

                {/* All Applications */}
                <section aria-labelledby={allAppsHeadingId} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                        <h2
                            id={allAppsHeadingId}
                            className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase"
                            style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}
                        >
                            <LayoutGrid className="size-4" aria-hidden="true" />
                            <span>ALL APPLICATIONS // REGISTRY</span>
                        </h2>
                        <div className="flex items-center gap-2">
                            <span className="eu-badge">{applications.length}</span>
                            <EvaButton type="button" variant="primary" size="sm" onClick={() => setAddModalOpen(true)}>
                                <Plus className="size-3.5" />
                                Add Website
                            </EvaButton>
                        </div>
                    </div>

                    {applications.length === 0 ? (
                        <div
                            className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm"
                            style={{ border: '1px dashed var(--eu-border)', background: 'var(--eu-surface)', color: 'var(--eu-muted)' }}
                        >
                            <AppWindow className="size-8 opacity-50" style={{ color: 'var(--eu-accent)' }} aria-hidden="true" />
                            <span>Tidak ada aplikasi yang tersedia.</span>
                        </div>
                    ) : (
                        <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
                            {applications.map((app) => (
                                <AppPortalCard
                                    key={app.id}
                                    app={app}
                                    transitionName={`portal-app-${app.id.replace(/[^a-zA-Z0-9_-]/g, '')}`}
                                    onEdit={setEditingApp}
                                    onDetail={setDetailApp}
                                    onToggleFavorite={handleToggleFavorite}
                                />
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            <ApplicationFormModal
                open={addModalOpen || editingApp !== null}
                client={editingApp}
                allowBasicMode={editingApp === null}
                fromPortal
                onClose={() => {
                    setAddModalOpen(false);
                    setEditingApp(null);
                }}
            />

            <ApplicationDetailModal client={detailApp} baseUrl={baseUrl} onClose={() => setDetailApp(null)} onRegenerateSecret={(client) => setConfirmRegenerateClient(client)} />

            <EvaDialog open={confirmRegenerateClient !== null} onOpenChange={(open) => !open && setConfirmRegenerateClient(null)}>
                <EvaDialogContent className="sm:max-w-md">
                    <EvaDialogHeader>
                        <EvaDialogTitle>Regenerate Client Secret</EvaDialogTitle>
                        <EvaDialogDescription>
                            Are you sure you want to regenerate the client secret for &ldquo;{confirmRegenerateClient?.name}&rdquo;? The existing secret will stop working immediately.
                        </EvaDialogDescription>
                    </EvaDialogHeader>
                    <EvaDialogFooter>
                        <EvaButton onClick={() => setConfirmRegenerateClient(null)}>Cancel</EvaButton>
                        <EvaButton variant="emergency" sfx="alert" onClick={confirmRegenerateSecret}>
                            Regenerate Secret
                        </EvaButton>
                    </EvaDialogFooter>
                </EvaDialogContent>
            </EvaDialog>
        </>
    );
}

SsoPortalIndex.layout = {
    breadcrumbs: [
        { title: 'SSO', href: '#' },
        { title: 'App Portal', href: SsoPortalController.index().url },
    ],
};
