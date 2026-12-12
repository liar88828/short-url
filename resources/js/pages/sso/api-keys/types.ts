export type ApiKeyRow = {
    id: number;
    uuid: string;
    name: string;
    masked_key: string;
    plain_key: string;
    provider: string | null;
    rate_limit: number;
    usage: number;
    allowed_ips: string[];
    permissions: string[];
    last_used_at: string | null;
    created_at: string | null;
};

export type PaginatedApiKeys = {
    data: ApiKeyRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};

export type ProviderOption = {
    id: string;
    name: string;
};

export function formatDateTime(iso: string | null): string {
    if (!iso) {
        return '-';
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    return new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(date);
}
