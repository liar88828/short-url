export type RoleOption = {
    id: number;
    name: string;
    slug: string;
};

export type ApplicationRolesGroup = {
    client_id: string | null;
    client_name: string;
    roles: RoleOption[];
};

export type ApplicationWithRoles = {
    id: string;
    name: string;
    roles: RoleOption[];
};

export type SsoGroupRow = {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    description: string | null;
    users_count: number;
    role_ids: number[];
    application_roles: ApplicationRolesGroup[];
    created_at: string | null;
};

export type PaginatedGroups = {
    data: SsoGroupRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};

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
