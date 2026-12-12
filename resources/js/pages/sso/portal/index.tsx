import { useEffect, useId, useRef, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { AppWindow, ExternalLink, Info, LayoutGrid, MoreHorizontal, Pencil, Search, Sparkles, Star } from 'lucide-react';
import { toast } from 'sonner';
import { regenerateSecret } from '@/actions/App/Http/Controllers/SsoClientController';
import { index, toggleFavorite } from '@/actions/App/Http/Controllers/SsoPortalController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ApplicationDetailModal } from '@/pages/sso/clients/application-detail-modal';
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

function appInitials(name: string): string {
    return (
        name
            .replace(/^@/, '')
            .split(/[\s_-]+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || 'AP'
    );
}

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
            <Card className="relative h-full transition-[border-color,background-color,box-shadow,transform] duration-150 ease-out hover:border-primary/60 hover:bg-accent/30 hover:shadow-sm active:scale-[0.99] has-[[data-card-primary]:focus-visible]:ring-2 has-[[data-card-primary]:focus-visible]:ring-ring has-[[data-card-primary]:focus-visible]:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100">
                <article className="flex h-full flex-col">
                    <CardContent className="flex flex-1 flex-col gap-3 pt-5">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <Avatar className="size-11 shrink-0 rounded-lg border bg-primary/5">
                                    {app.logo_url && <AvatarImage src={app.logo_url} alt="" />}
                                    <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-bold text-primary">{appInitials(app.name)}</AvatarFallback>
                                </Avatar>
                                <h3 className="min-w-0 truncate text-sm font-semibold">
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
                            </div>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" size="icon" variant="ghost" className="relative z-10 size-8 shrink-0" aria-label={`Actions for ${app.name}`}>
                                        <MoreHorizontal aria-hidden="true" />
                                    </Button>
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

                        <p className="line-clamp-2 min-h-[2.25rem] text-xs text-muted-foreground">{app.description || '-'}</p>
                    </CardContent>
                </article>
            </Card>
        </li>
    );
}

export default function SsoPortalIndex({ favoriteApps, applications, filters, baseUrl }: Props) {
    const page = usePage<{ flash?: { success?: string | null; error?: string | null } }>();
    const [search, setSearch] = useState(filters.search);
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

            <div className="flex h-full flex-1 flex-col gap-8 p-6">
                <header className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-xl font-bold tracking-tight uppercase">App Portal</h1>
                        <p className="text-sm text-muted-foreground">Launch registered SSO applications, inspect integration details, or pin favorites.</p>
                    </div>

                    {/* Search Bar */}
                    <div className="relative w-full">
                        <label htmlFor={searchInputId} className="sr-only">
                            Cari aplikasi
                        </label>
                        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <Input
                            id={searchInputId}
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari Aplikasi ..."
                            autoComplete="off"
                            className="h-11 rounded-full pl-11"
                        />
                    </div>
                </header>

                {/* Favorite */}
                <section aria-labelledby={favoriteHeadingId} className="flex flex-col gap-3">
                    <h2 id={favoriteHeadingId} className="flex items-center gap-2 text-sm font-medium">
                        <Sparkles className="size-4 text-primary" aria-hidden="true" />
                        <span>Favorite</span>
                    </h2>

                    {favoriteApps.length === 0 ? (
                        <Card className="border-dashed">
                            <CardContent className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                                <Star className="size-4 shrink-0" aria-hidden="true" />
                                <span>Belum ada aplikasi favorit. Klik menu titik tiga pada kartu aplikasi untuk menambahkan.</span>
                            </CardContent>
                        </Card>
                    ) : (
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
                    )}
                </section>

                {/* All Applications */}
                <section aria-labelledby={allAppsHeadingId} className="flex flex-col gap-3">
                    <h2 id={allAppsHeadingId} className="flex items-center gap-2 text-sm font-medium">
                        <LayoutGrid className="size-4 text-primary" aria-hidden="true" />
                        <span>All Applications</span>
                    </h2>

                    {applications.length === 0 ? (
                        <Card className="border-dashed">
                            <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                                <AppWindow className="size-8 opacity-50" aria-hidden="true" />
                                <span>Tidak ada aplikasi yang tersedia.</span>
                            </CardContent>
                        </Card>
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

            <ApplicationFormModal open={editingApp !== null} client={editingApp} onClose={() => setEditingApp(null)} />

            <ApplicationDetailModal client={detailApp} baseUrl={baseUrl} onClose={() => setDetailApp(null)} onRegenerateSecret={(client) => setConfirmRegenerateClient(client)} />

            <Dialog open={confirmRegenerateClient !== null} onOpenChange={(open) => !open && setConfirmRegenerateClient(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Regenerate Client Secret</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to regenerate the client secret for &ldquo;{confirmRegenerateClient?.name}&rdquo;? The existing secret will stop working immediately.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setConfirmRegenerateClient(null)}>
                            Cancel
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmRegenerateSecret}>
                            Regenerate Secret
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
