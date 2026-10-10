export interface SchemaPayload {
    id: number;
    item_short_id: number;
    sub_path: string;
    http_method: string;
    response_schema: Record<string, any> | null;
    mock_response: any | null;
    mock_faker?: any | null;
    mock_status_code: number;
    mock_enabled: boolean;
    is_mock_enabled: boolean;
    use_faker?: boolean;
    is_cache?: boolean;
    faker_definition_id?: number | null;
    validated_by?: number | null;
    validated_at: string | null;
    label: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    item_short?: ItemShort;
    validator?: {
        id: number;
        name: string;
        email: string;
    } | null;
    access_logs_count?: number;
}

export interface ItemShort {
    id: number;
    master_url_id: number;
    short_name: string;
    short_url: string;
    short_token: string;
    allow_method: string[] | null;
    allow_endpoints: string[] | null;
    expired_at: string | null;
    created_at: string;
    updated_at: string;
    master_url?: MasterUrl;
    schema_payloads?: SchemaPayload[];
}

export interface MasterUrl {
    id: number;
    original_url: string;
    original_name: string;
    original_token?: string;
    created_at: string;
    updated_at: string;
    items_count?: number;
    item_shorts?: ItemShort[];
}

export interface UrlAccessLog {
    id: number;
    item_short_id: number | null;
    short_url: string;
    sub_path: string | null;
    http_method: string;
    target_url: string | null;
    request_path: string;
    query_string: string | null;
    ip_address: string | null;
    user_agent: string | null;
    response_status: number | null;
    request_headers: string | null;
    request_payload: string | null;
    response_payload: string | null;
    failure_reason: string | null;
    duration_ms: number | null;
    schema_payload_id: number | null;
    accessed_at: string;
    schema_payload?: SchemaPayload | null;
}
// export interface UrlAccessLogResponse
// {
//     id: number;
//     item_short_id: number | null;
//     short_url: string;
//     sub_path: string | null;
//     http_method: string;
//     target_url: string | null;
//     request_path: string;
//     query_string: string | null;
//     ip_address: string | null;
//     user_agent: string | null;
//     response_status: number | null;
//     request_headers: string | null;
//     response_payload: string | null;
//     failure_reason: string | null;
//     duration_ms: number | null;
//     schema_payload_id: number | null;
//     accessed_at: string;
//     schema_payload?: SchemaPayload | null;
// }
export type MasterUrlOption = {
    id: number;
    original_name: string;
    original_url: string;
    original_token: string;
};
