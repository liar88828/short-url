import { Head, Link, usePage } from '@inertiajs/react';
import { Activity, AppWindow, ArrowRight, FileCode2, FlaskConical, GitFork, KeyRound, Link2, ScrollText, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { EvaLevelBars } from '@/components/evangelion/level-bars';
import { EvaShell } from '@/components/evangelion/shell';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaSystemMap } from '@/components/evangelion/system-map';
import type { EvaSystemMapData } from '@/components/evangelion/system-map';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
import { EVA_THEMES } from '@/components/evangelion/theme';
import type { EvaTheme } from '@/components/evangelion/theme';
import { dashboard, login, register, sandbox, tutorial } from '@/routes';
import { index as ssoPortalIndex } from '@/actions/App/Http/Controllers/SsoPortalController';

const CAPABILITIES = [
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

const SYSTEM_TOPOLOGY: EvaSystemMapData = {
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

const TELEMETRY_BARS = [
    { key: 'sso', label: 'SSO', value: 98, tone: 'mint' as const },
    { key: 'gw', label: 'GW', value: 94, tone: 'amber' as const },
    { key: 'cache', label: 'CACHE', value: 86, tone: 'mint' as const },
    { key: 'guard', label: 'GUARD', value: 100, tone: 'mint' as const },
    { key: 'trace', label: 'TRACE', value: 91, tone: 'amber' as const },
];

const EXPOSED_ENDPOINTS = [
    { label: 'OIDC Discovery', path: '/.well-known/openid-configuration', protocol: 'OIDC' },
    { label: 'JWKS Signing Keys', path: '/.well-known/jwks.json', protocol: 'RS256' },
    { label: 'Gateway Forwarding', path: '/api/{shortCode}/{subPath}', protocol: 'PROXY' },
    { label: 'Internal Provider API', path: '/api/v1/* (X-API-Key)', protocol: 'API v1' },
];

export default function Welcome() {
    const { auth } = usePage().props;
    const [evaTheme, setEvaTheme] = useState<EvaTheme>('original');

    return (
        <>
            <Head title="GateAuth — SSO & API Gateway" />

            <EvaShell theme={evaTheme}>
                <div className="min-h-screen" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                    {/* Top Command Bar */}
                    <header
                        className="sticky top-0 z-20 backdrop-blur"
                        style={{
                            borderBottom: '1px solid var(--eu-border)',
                            background: 'color-mix(in srgb, var(--eu-bg) 88%, transparent)',
                        }}
                    >
                        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
                            <div className="flex items-center gap-3">
                                <div
                                    className="flex size-9 items-center justify-center"
                                    style={{
                                        border: '1.5px solid var(--eu-accent)',
                                        background: 'var(--eu-surface-2)',
                                        color: 'var(--eu-accent)',
                                        boxShadow: 'var(--eu-glow)',
                                    }}
                                >
                                    <ShieldCheck className="size-5" />
                                </div>
                                <div className="leading-tight">
                                    <div className="text-base font-bold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                        GATEAUTH // CONTROL PLANE
                                    </div>
                                    <div className="text-[11px] tracking-wider uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                        SSO IDENTITY PROVIDER &amp; API GATEWAY
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                {/* EVA Theme Selector */}
                                <div className="eu-seg" role="group" aria-label="Evangelion UI Theme">
                                    {EVA_THEMES.map((item) => (
                                        <button key={item.id} type="button" className="eu-seg-item" data-selected={evaTheme === item.id ? '' : undefined} onClick={() => setEvaTheme(item.id)}>
                                            {item.label}
                                        </button>
                                    ))}
                                </div>

                                <nav className="flex items-center gap-2">
                                    {auth.user ? (
                                        <>
                                            <Link href={ssoPortalIndex().url} className="eu-btn">
                                                <AppWindow className="size-3.5" />
                                                App Portal
                                            </Link>
                                            <Link href={dashboard()} className="eu-btn" data-variant="primary">
                                                Dashboard
                                                <ArrowRight className="size-3.5" />
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <Link href={login()} className="eu-btn">
                                                Log in
                                            </Link>
                                            <Link href={register()} className="eu-btn" data-variant="primary">
                                                Register
                                            </Link>
                                        </>
                                    )}
                                </nav>
                            </div>
                        </div>
                    </header>

                    {/* Main Viewport */}
                    <main className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-10 lg:py-14">
                        {/* Hero + Topology Section */}
                        <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
                            <div className="flex flex-col gap-5 lg:col-span-6">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <EvaStatusPlate tone="ok" label="OPERATIONAL" labelJp="正常稼働" live={false} />
                                    <span className="eu-badge" data-variant="blue">
                                        OIDC · OAuth2
                                    </span>
                                    <span className="eu-badge" data-variant="mint">
                                        API GATEWAY
                                    </span>
                                </div>

                                <h1
                                    className="text-3xl leading-[1.06] font-extrabold tracking-tight uppercase sm:text-4xl lg:text-5xl"
                                    style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}
                                >
                                    Unified Single Sign-On &amp; API Gateway Control Plane
                                </h1>

                                <p className="max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    <strong style={{ color: 'var(--eu-accent)' }}>GateAuth</strong> is a centralized identity provider and API reverse proxy. Connect client applications via
                                    OAuth2/OIDC with fine-grained roles and groups, forward upstream APIs through short URLs with caching and schema capture, and inspect system health with built-in
                                    Logs, Metrics, and Distributed Traces.
                                </p>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    {auth.user ? (
                                        <>
                                            <Link href={dashboard()} className="eu-btn" data-variant="primary">
                                                Open Dashboard
                                                <ArrowRight className="size-4" />
                                            </Link>
                                            <Link href={sandbox().url} className="eu-btn" data-variant="nominal">
                                                <FlaskConical className="size-4" />
                                                API Sandbox
                                            </Link>
                                            <Link href={tutorial().url} className="eu-btn">
                                                Read Tutorial
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <Link href={login()} className="eu-btn" data-variant="primary">
                                                Sign in to GateAuth
                                                <ArrowRight className="size-4" />
                                            </Link>
                                            <Link href={register()} className="eu-btn">
                                                Create Account
                                            </Link>
                                        </>
                                    )}
                                </div>

                                {/* Key Telemetry Strip */}
                                <div className="grid grid-cols-3 gap-3 pt-2">
                                    <EvaStatTile label="AUTH SPEC" labelJp="認証" value="OIDC" unit="RS256" caption="Discovery + JWKS" tone="ok" />
                                    <EvaStatTile label="GATEWAY" labelJp="中継" value="PROXY" unit="2XX" caption="Cache + Rate Limit" tone="default" />
                                    <EvaStatTile label="TELEMETRY" labelJp="監視" value="3X" unit="L·M·T" caption="Logs · Metrics · Traces" tone="ok" />
                                </div>
                            </div>

                            {/* Right Panel: Interactive System Map + Tabbed Endpoints/Telemetry */}
                            <div className="flex flex-col gap-4 lg:col-span-6">
                                <div
                                    className="p-3"
                                    style={{
                                        border: '1px solid var(--eu-border)',
                                        background: 'var(--eu-surface)',
                                    }}
                                >
                                    <div
                                        className="mb-2 flex items-center justify-between text-[11px] tracking-widest uppercase"
                                        style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}
                                    >
                                        <span>ARCHITECTURE // MAGI TRIAD</span>
                                        <span style={{ color: 'var(--eu-mint)' }}>CLICK NODE TO INSPECT</span>
                                    </div>
                                    <EvaSystemMap {...SYSTEM_TOPOLOGY} compact aria-label="GateAuth Control Plane Architecture" />
                                </div>

                                <Tabs defaultValue="endpoints">
                                    <TabsList>
                                        <TabsTab value="endpoints">EXPOSED ENDPOINTS</TabsTab>
                                        <TabsTab value="telemetry">SUBSYSTEM LEVELS</TabsTab>
                                    </TabsList>

                                    <TabsPanel value="endpoints">
                                        <div className="flex flex-col gap-2">
                                            {EXPOSED_ENDPOINTS.map((endpoint) => (
                                                <div
                                                    key={endpoint.path}
                                                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                                                    style={{
                                                        border: '1px solid var(--eu-border-soft)',
                                                        background: 'var(--eu-surface-2)',
                                                    }}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="eu-badge" data-variant="blue">
                                                            {endpoint.protocol}
                                                        </span>
                                                        <span className="font-semibold tracking-wide uppercase">{endpoint.label}</span>
                                                    </div>
                                                    <code style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-mint)' }}>{endpoint.path}</code>
                                                </div>
                                            ))}

                                            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                                                <div className="p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                                    <ScrollText className="mx-auto mb-1 size-4" style={{ color: 'var(--eu-accent)' }} />
                                                    <div className="tracking-wider uppercase">Logs</div>
                                                </div>
                                                <div className="p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                                    <Activity className="mx-auto mb-1 size-4" style={{ color: 'var(--eu-accent)' }} />
                                                    <div className="tracking-wider uppercase">Metrics</div>
                                                </div>
                                                <div className="p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                                    <GitFork className="mx-auto mb-1 size-4" style={{ color: 'var(--eu-accent)' }} />
                                                    <div className="tracking-wider uppercase">Traces</div>
                                                </div>
                                            </div>
                                        </div>
                                    </TabsPanel>

                                    <TabsPanel value="telemetry">
                                        <div className="flex flex-col gap-3">
                                            <EvaLevelBars columns={TELEMETRY_BARS} label="SUBSYSTEM READINESS" threshold={75} thresholdLabel="MIN 75%" box />
                                        </div>
                                    </TabsPanel>
                                </Tabs>
                            </div>
                        </section>

                        {/* Core Capabilities Grid */}
                        <section className="flex flex-col gap-5">
                            <div className="flex flex-wrap items-end justify-between gap-2 pb-3" style={{ borderBottom: '1px solid var(--eu-border)' }}>
                                <div>
                                    <div className="text-xs tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                        SYSTEM MODULES // 01–06
                                    </div>
                                    <h2 className="text-2xl font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                        Core Capabilities
                                    </h2>
                                </div>
                                <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    Everything needed to authenticate client apps, proxy APIs safely, and observe production traffic.
                                </p>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {CAPABILITIES.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <article
                                            key={item.title}
                                            className="flex flex-col justify-between gap-3 p-4"
                                            style={{
                                                border: '1px solid var(--eu-border)',
                                                background: 'var(--eu-surface)',
                                            }}
                                        >
                                            <div className="flex flex-col gap-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className="flex size-8 items-center justify-center"
                                                            style={{
                                                                border: '1px solid var(--eu-border)',
                                                                background: 'var(--eu-surface-2)',
                                                                color: 'var(--eu-accent)',
                                                            }}
                                                        >
                                                            <Icon className="size-4" />
                                                        </div>
                                                        <span className="text-[11px] tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                            {item.code}
                                                        </span>
                                                    </div>
                                                    <span className="eu-badge">{item.badge}</span>
                                                </div>

                                                <h3 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                    {item.title}
                                                </h3>

                                                <p className="text-xs leading-relaxed" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                                    {item.description}
                                                </p>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    </main>
                </div>
            </EvaShell>
        </>
    );
}
