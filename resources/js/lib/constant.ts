import { Activity, FileCode2, KeyRound, Link2, ShieldCheck, Users } from 'lucide-react';
import type { EvaSystemMapData } from '@/components/evangelion/system-map';

export const ALL_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const API_KEY_HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', '*'] as const;

export const POPULAR_APPS_DAY_OPTIONS = [
    { value: 7, label: '7 Hari' },
    { value: 14, label: '14 Hari' },
    { value: 30, label: '30 Hari' },
];

export const DEFAULT_SCHEMA_SAMPLE = {
    status: 'success',
    data: [
        {
            id: '664d3c5d-0049-463b-844c-54af2825bf7a',
            kode: '55201',
            nama_program_studi: 'Teknik Informatika',
            jenjang: 'S1',
            is_active: 1,
        },
    ],
};

export const WELCOME_CAPABILITIES = [
    {
        code: 'MOD-01',
        icon: ShieldCheck,
        badge: 'OAuth2 + OIDC',
        title: 'SSO Identity Provider',
        description:
            'Centralized authentication via Laravel Passport & OpenID Connect (RS256 id_token, JWKS, discovery) with multi-origin redirect URIs, per-application roles, groups, and an App Launcher portal.',
    },
    {
        code: 'MOD-02',
        icon: Link2,
        badge: 'Reverse Proxy',
        title: 'API Gateway & Short URLs',
        description: 'Map upstream Master URLs to short gateway codes with token translation, allowed HTTP methods/endpoints, configurable response caching, and one-click .env export.',
    },
    {
        code: 'MOD-03',
        icon: KeyRound,
        badge: 'API v1 Security',
        title: 'API Keys, Rate Limits & Error Blocking',
        description: 'Verify external services with scoped API keys, IP/CIDR allowlists, per-minute rate limiting, automatic 2xx schema recording, and temporary 4xx/5xx error blocking.',
    },
    {
        code: 'MOD-04',
        icon: Activity,
        badge: 'Logs · Metrics · Traces',
        title: 'Built-in Observability',
        description: 'Inspect Monolog events & stack traces, monitor host CPU/RAM & P50/P95/P99 latency over time, and trace requests across controllers, SQL queries, and upstream HTTP calls.',
    },
    {
        code: 'MOD-05',
        icon: FileCode2,
        badge: 'Schema & Sandbox',
        title: 'Endpoint Schemas & Live Tester',
        description: 'Auto-capture JSON response schemas from live traffic and test gateway or API v1 endpoints directly in the built-in Sandbox with cURL preview.',
    },
    {
        code: 'MOD-06',
        icon: Users,
        badge: 'Access Control',
        title: 'Users, Roles, Groups & Impersonation',
        description: 'Manage SSO user profiles, lock accounts, assign application roles and group memberships, audit login history, and switch user sessions for verification.',
    },
];

export const WELCOME_SYSTEM_TOPOLOGY: EvaSystemMapData = {
    layout: 'triad',
    center: 'gateauth',
    plate: {
        code: 'SYS : 01',
        title: '統括',
        result: { label: 'NOMINAL', tone: 'ok' },
        lines: ['GATEAUTH CONTROL PLANE', 'OAUTH2 · PROXY · TRACE'],
    },
    nodes: [
        {
            id: 'gateauth',
            label: 'GATEAUTH',
            code: 'CORE·01',
            kind: 'control-plane',
            status: 'ok',
            value: 'ONLINE',
            meta: ['Unified SSO & Gateway', 'Laravel 13 + Passport'],
        },
        {
            id: 'sso',
            label: 'SSO / OIDC',
            code: 'MAGI·01',
            kind: 'identity',
            status: 'ok',
            verdict: 'approve',
            value: 'RS256',
            meta: ['OAuth2 + OpenID Connect', 'JWKS & Multi-Origin URIs'],
        },
        {
            id: 'gateway',
            label: 'GATEWAY',
            code: 'MAGI·02',
            kind: 'proxy',
            status: 'ok',
            verdict: 'approve',
            value: 'PROXY',
            meta: ['Short URL Forwarding', '2xx Cache & 4xx/5xx Block'],
        },
        {
            id: 'telemetry',
            label: 'TELEMETRY',
            code: 'MAGI·03',
            kind: 'observability',
            status: 'ok',
            verdict: 'approve',
            value: 'TRACE',
            meta: ['Logs, Metrics & Traces', 'SQL & HTTP Span Capture'],
        },
    ],
    links: [
        { from: 'gateauth', to: 'sso', status: 'ok', weight: 2 },
        { from: 'gateauth', to: 'gateway', status: 'ok', weight: 2 },
        { from: 'gateauth', to: 'telemetry', status: 'ok', weight: 2 },
    ],
};

export const WELCOME_TELEMETRY_BARS = [
    { key: 'sso', label: 'SSO', value: 98, tone: 'mint' as const },
    { key: 'gw', label: 'GW', value: 94, tone: 'amber' as const },
    { key: 'cache', label: 'CACHE', value: 86, tone: 'mint' as const },
    { key: 'guard', label: 'GUARD', value: 100, tone: 'mint' as const },
    { key: 'trace', label: 'TRACE', value: 91, tone: 'amber' as const },
];

export const WELCOME_EXPOSED_ENDPOINTS = [
    { label: 'OIDC Discovery', path: '/.well-known/openid-configuration', protocol: 'OIDC' },
    { label: 'JWKS Signing Keys', path: '/.well-known/jwks.json', protocol: 'RS256' },
    { label: 'Gateway Forwarding', path: '/api/{shortCode}/{subPath}', protocol: 'PROXY' },
    { label: 'Internal Provider API', path: '/api/v1/* (X-API-Key)', protocol: 'API v1' },
];
