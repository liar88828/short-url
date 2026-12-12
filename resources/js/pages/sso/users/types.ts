export type RoleOrGroupOption = {
    id: number;
    name: string;
    slug: string;
};

export type RoleOption = RoleOrGroupOption & {
    application_name?: string | null;
};

export type SsoUserRow = {
    id: number;
    name: string;
    first_name: string | null;
    last_name: string | null;
    username: string | null;
    email: string;
    work_email: string | null;
    mobile_phone: string | null;
    birthdate: string | null;
    image_url: string | null;
    is_locked: boolean;
    active_tokens_count: number;
    created_at: string | null;
    roles: RoleOption[];
    groups: RoleOrGroupOption[];
};

export type PaginatedUsers = {
    data: SsoUserRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};
