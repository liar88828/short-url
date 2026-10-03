import { Link } from '@inertiajs/react';
import type { PaginatedData, PaginationLink } from '@/types';

export interface PaginationProps {
    data?: PaginatedData<unknown> | null;
    links?: PaginationLink[];
    from?: number | null;
    to?: number | null;
    total?: number;
    itemName?: string;
    preserveState?: boolean;
    preserveScroll?: boolean;
    className?: string;
}

export function Pagination({
    data,
    links: rawLinks,
    from: rawFrom,
    to: rawTo,
    total: rawTotal,
    itemName = 'item',
    preserveState = true,
    preserveScroll = false,
    className = '',
}: PaginationProps) {
    const links = rawLinks ?? data?.links ?? [];
    const from = rawFrom !== undefined ? rawFrom : (data?.from ?? 0);
    const to = rawTo !== undefined ? rawTo : (data?.to ?? 0);
    const total = rawTotal !== undefined ? rawTotal : (data?.total ?? 0);
    const lastPage = data?.last_page ?? (links.length > 3 ? links.length - 2 : 1);

    if (!links || links.length <= 3 || lastPage <= 1) {
        return null;
    }

    return (
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 border-t px-4 py-3 bg-muted/20 ${className}`}>
            <div className="text-xs text-muted-foreground">
                Menampilkan <span className="font-medium text-foreground">{from ?? 0}</span> sampai{' '}
                <span className="font-medium text-foreground">{to ?? 0}</span> dari{' '}
                <span className="font-medium text-foreground">{total}</span> {itemName}
            </div>

            <div className="flex flex-wrap items-center gap-1">
                {links.map((link, idx) => {
                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="px-2.5 py-1 text-xs text-muted-foreground/50 select-none border border-transparent"
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveState={preserveState}
                            preserveScroll={preserveScroll}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
                                link.active
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'hover:bg-muted text-foreground border-transparent hover:border-border'
                            }`}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export default Pagination;
