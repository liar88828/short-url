export type RoleItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    users_count: number;
};

export type GroupItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    users_count: number;
};

export type UserAccessItem = {
    id: number;
    name: string;
    email: string;
    roles: { id: number; name: string; slug: string }[];
    groups: { id: number; name: string; slug: string }[];
};
