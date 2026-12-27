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
