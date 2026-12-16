import { EvaButton } from '@/components/evangelion/button';

export interface EvaPaginationProps {
    from: number | null;
    to: number | null;
    total: number;
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
    itemLabel?: string;
    pluralLabel?: string;
}

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
}

export function EvaPagination({ from, to, total, currentPage, lastPage, onPageChange, itemLabel = 'entry', pluralLabel = 'entries' }: EvaPaginationProps) {
    const pageNumbers = buildPageNumbers(currentPage, lastPage);

    const handlePageChange = (page: number) => {
        if (page < 1 || page > lastPage || page === currentPage) {
            return;
        }

        onPageChange(page);
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4" style={{ borderTop: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
            <p className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                Showing {from ?? 0} to {to ?? 0} of {total} {total === 1 ? itemLabel : pluralLabel}
            </p>

            <div className="flex items-center gap-1.5">
                <EvaButton size="sm" sfx="select" disabled={currentPage <= 1} onClick={() => handlePageChange(currentPage - 1)}>
                    &laquo; Previous
                </EvaButton>

                {pageNumbers.map((pageNumber) => (
                    <EvaButton key={pageNumber} size="sm" sfx="select" variant={pageNumber === currentPage ? 'primary' : 'default'} onClick={() => handlePageChange(pageNumber)}>
                        {pageNumber}
                    </EvaButton>
                ))}

                <EvaButton size="sm" sfx="select" disabled={currentPage >= lastPage} onClick={() => handlePageChange(currentPage + 1)}>
                    Next &raquo;
                </EvaButton>
            </div>
        </div>
    );
}
