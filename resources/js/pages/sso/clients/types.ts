export type SecondaryUrlItem = {
    url: string;
    redirect_url: string;
    active: boolean;
};

export type SsoClientItem = {
    id: string;
    name: string;
    description: string | null;
    client_secret: string | null;
    redirect_uris: string[];
    origin_url: string | null;
    secondary_urls?: SecondaryUrlItem[];
    logout_url: string | null;
    redirect_path: string | null;
    logo_url: string | null;
    grant_types: string[];
    confidential: boolean;
    require_registration: boolean;
    skip_authorization: boolean;
    revoked: boolean;
    roles_count: number;
    users_count: number;
    active_tokens_count: number;
    created_at: string | null;
};

export type CreatedClientFlash = {
    id: string;
    name: string;
    secret: string | null;
    redirect_uri: string;
};

export function buildEnvSnippet(baseUrl: string, id: string, secret: string | null, redirectUri: string): string {
    return [
        `UAUTH_BASE_URL="${baseUrl}"`,
        `UAUTH_CLIENT_ID="${id}"`,
        `UAUTH_CLIENT_SECRET="${secret ?? ''}"`,
        `UAUTH_REDIRECT_URI="${redirectUri}"`,
        `UAUTH_SCOPES="roles groups"`,
        `UAUTH_ROUTES_ENABLED=false`,
    ].join('\n');
}

export function formatCreatedAt(iso: string | null): string {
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
