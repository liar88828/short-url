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
