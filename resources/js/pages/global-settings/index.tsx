import { Head, useForm } from '@inertiajs/react';
import { ActivityIcon, ClockIcon, DatabaseIcon, DatabaseZapIcon, GitForkIcon, SaveIcon, ScrollTextIcon, ShieldAlertIcon, ShieldCheckIcon, SparklesIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import DashboardController from '@/actions/App/Http/Controllers/DashboardController';
import GlobalSettingController, { update as updateGlobalSetting } from '@/actions/App/Http/Controllers/GlobalSettingController';
import { EvaInput } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaSwitch } from '@/components/evangelion/switch';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Label } from '@/components/ui/label';
import { formatTtlSummary, resolveUnit, TTL_PRESETS as PRESETS, UNIT_LABELS, UNIT_MULTIPLIERS } from '@/lib/formater';
import type { TimeUnit } from '@/lib/formater';

export interface GlobalSetting {
    id: number;
    is_log_enabled: boolean;
    is_cache_enabled: boolean;
    cache_ttl_seconds: number;
    is_api_v1_schema_enabled: boolean;
    is_api_v1_log_enabled: boolean;
    is_api_v1_cache_enabled: boolean;
    api_v1_cache_ttl_seconds: number;
    is_api_v1_block_enabled: boolean;
    api_v1_block_max_errors: number;
    api_v1_block_duration_seconds: number;
    is_observability_traces_enabled: boolean;
    observability_trace_retention_limit: number;
    observability_slow_query_ms: number;
    is_observability_metrics_snapshot_enabled: boolean;
    observability_metrics_snapshot_interval_seconds: number;
    is_login_portal_enabled: boolean;
    created_at?: string | null;
    updated_at?: string | null;
}

type Props = {
    settings: GlobalSetting;
};

export default function GlobalSettingsIndex({ settings }: Props) {
    const initialSeconds = settings.cache_ttl_seconds ?? 600;
    const initialApiV1Seconds = settings.api_v1_cache_ttl_seconds ?? 600;
    const initialBlockSeconds = settings.api_v1_block_duration_seconds ?? 300;
    const [unit, setUnit] = useState<TimeUnit>(() => resolveUnit(initialSeconds));
    const [amountInput, setAmountInput] = useState<string>(() => String(Math.max(1, Math.round(initialSeconds / UNIT_MULTIPLIERS[resolveUnit(initialSeconds)]))));
    const [apiV1Unit, setApiV1Unit] = useState<TimeUnit>(() => resolveUnit(initialApiV1Seconds));
    const [apiV1AmountInput, setApiV1AmountInput] = useState<string>(() => String(Math.max(1, Math.round(initialApiV1Seconds / UNIT_MULTIPLIERS[resolveUnit(initialApiV1Seconds)]))));
    const [blockUnit, setBlockUnit] = useState<TimeUnit>(() => resolveUnit(initialBlockSeconds));
    const [blockAmountInput, setBlockAmountInput] = useState<string>(() => String(Math.max(1, Math.round(initialBlockSeconds / UNIT_MULTIPLIERS[resolveUnit(initialBlockSeconds)]))));

    const { data, setData, patch, processing, isDirty, errors } = useForm({
        is_log_enabled: settings.is_log_enabled,
        is_cache_enabled: settings.is_cache_enabled,
        cache_ttl_seconds: initialSeconds,
        is_api_v1_schema_enabled: settings.is_api_v1_schema_enabled ?? true,
        is_api_v1_log_enabled: settings.is_api_v1_log_enabled ?? true,
        is_api_v1_cache_enabled: settings.is_api_v1_cache_enabled ?? true,
        api_v1_cache_ttl_seconds: initialApiV1Seconds,
        is_api_v1_block_enabled: settings.is_api_v1_block_enabled ?? true,
        api_v1_block_max_errors: settings.api_v1_block_max_errors ?? 1,
        api_v1_block_duration_seconds: initialBlockSeconds,
        is_observability_traces_enabled: settings.is_observability_traces_enabled ?? true,
        observability_trace_retention_limit: settings.observability_trace_retention_limit ?? 2500,
        observability_slow_query_ms: settings.observability_slow_query_ms ?? 100,
        is_observability_metrics_snapshot_enabled: settings.is_observability_metrics_snapshot_enabled ?? true,
        observability_metrics_snapshot_interval_seconds: settings.observability_metrics_snapshot_interval_seconds ?? 60,
        is_login_portal_enabled: settings.is_login_portal_enabled ?? true,
    });

    const handleAmountChange = (raw: string) => {
        setAmountInput(raw);
        const parsed = Number.parseInt(raw, 10);

        if (!Number.isNaN(parsed) && parsed >= 1) {
            setData('cache_ttl_seconds', parsed * UNIT_MULTIPLIERS[unit]);
        }
    };

    const handleAmountBlur = () => {
        const parsed = Number.parseInt(amountInput, 10);

        if (Number.isNaN(parsed) || parsed < 1) {
            setAmountInput(String(Math.max(1, Math.round(data.cache_ttl_seconds / UNIT_MULTIPLIERS[unit]))));
        }
    };

    const handleUnitChange = (nextUnit: TimeUnit) => {
        setUnit(nextUnit);
        const parsed = Number.parseInt(amountInput, 10);
        const amount = !Number.isNaN(parsed) && parsed >= 1 ? parsed : Math.max(1, Math.round(data.cache_ttl_seconds / UNIT_MULTIPLIERS[unit]));
        setAmountInput(String(amount));
        setData('cache_ttl_seconds', amount * UNIT_MULTIPLIERS[nextUnit]);
    };

    const handlePresetClick = (presetSeconds: number, presetUnit: TimeUnit) => {
        setUnit(presetUnit);
        setAmountInput(String(presetSeconds / UNIT_MULTIPLIERS[presetUnit]));
        setData('cache_ttl_seconds', presetSeconds);
    };

    const handleApiV1AmountChange = (raw: string) => {
        setApiV1AmountInput(raw);
        const parsed = Number.parseInt(raw, 10);

        if (!Number.isNaN(parsed) && parsed >= 1) {
            setData('api_v1_cache_ttl_seconds', parsed * UNIT_MULTIPLIERS[apiV1Unit]);
        }
    };

    const handleApiV1AmountBlur = () => {
        const parsed = Number.parseInt(apiV1AmountInput, 10);

        if (Number.isNaN(parsed) || parsed < 1) {
            setApiV1AmountInput(String(Math.max(1, Math.round(data.api_v1_cache_ttl_seconds / UNIT_MULTIPLIERS[apiV1Unit]))));
        }
    };

    const handleApiV1UnitChange = (nextUnit: TimeUnit) => {
        setApiV1Unit(nextUnit);
        const parsed = Number.parseInt(apiV1AmountInput, 10);
        const amount = !Number.isNaN(parsed) && parsed >= 1 ? parsed : Math.max(1, Math.round(data.api_v1_cache_ttl_seconds / UNIT_MULTIPLIERS[apiV1Unit]));
        setApiV1AmountInput(String(amount));
        setData('api_v1_cache_ttl_seconds', amount * UNIT_MULTIPLIERS[nextUnit]);
    };

    const handleApiV1PresetClick = (presetSeconds: number, presetUnit: TimeUnit) => {
        setApiV1Unit(presetUnit);
        setApiV1AmountInput(String(presetSeconds / UNIT_MULTIPLIERS[presetUnit]));
        setData('api_v1_cache_ttl_seconds', presetSeconds);
    };

    const handleBlockAmountChange = (raw: string) => {
        setBlockAmountInput(raw);
        const parsed = Number.parseInt(raw, 10);

        if (!Number.isNaN(parsed) && parsed >= 1) {
            setData('api_v1_block_duration_seconds', parsed * UNIT_MULTIPLIERS[blockUnit]);
        }
    };

    const handleBlockAmountBlur = () => {
        const parsed = Number.parseInt(blockAmountInput, 10);

        if (Number.isNaN(parsed) || parsed < 1) {
            setBlockAmountInput(String(Math.max(1, Math.round(data.api_v1_block_duration_seconds / UNIT_MULTIPLIERS[blockUnit]))));
        }
    };

    const handleBlockUnitChange = (nextUnit: TimeUnit) => {
        setBlockUnit(nextUnit);
        const parsed = Number.parseInt(blockAmountInput, 10);
        const amount = !Number.isNaN(parsed) && parsed >= 1 ? parsed : Math.max(1, Math.round(data.api_v1_block_duration_seconds / UNIT_MULTIPLIERS[blockUnit]));
        setBlockAmountInput(String(amount));
        setData('api_v1_block_duration_seconds', amount * UNIT_MULTIPLIERS[nextUnit]);
    };

    const handleBlockPresetClick = (presetSeconds: number, presetUnit: TimeUnit) => {
        setBlockUnit(presetUnit);
        setBlockAmountInput(String(presetSeconds / UNIT_MULTIPLIERS[presetUnit]));
        setData('api_v1_block_duration_seconds', presetSeconds);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        patch(updateGlobalSetting().url, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Global settings saved.');
            },
            onError: () => {
                toast.error('Failed to save global settings.');
            },
        });
    };

    return (
        <>
            <Head title="Global Settings" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="SYSTEM CONFIG" labelJp="設定制御" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                GLOBAL MATRIX
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Global Settings
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Atur perilaku global API Gateway, middleware <code className="font-mono">/api/v1/*</code>, dan parameter Observability.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                    {/* 01: Gateway Controls */}
                    <section style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <div className="text-[11px] tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                01 // GATEWAY CONTROLS
                            </div>
                            <h2 className="text-lg font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                Gateway Controls
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Pengaturan ini berlaku untuk seluruh endpoint Short URL gateway secara global.
                            </p>
                        </div>

                        <div className="flex flex-col gap-5 p-5">
                            {/* Gateway Access Log */}
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-blue)' }}>
                                        <ScrollTextIcon className="size-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="global-log-switch" className="cursor-pointer text-sm font-semibold">
                                                Gateway Access Log
                                            </Label>
                                            <span className="eu-badge" data-variant={data.is_log_enabled ? 'mint' : undefined}>
                                                {data.is_log_enabled ? 'ON' : 'OFF'}
                                            </span>
                                        </div>
                                        <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                            Catat setiap request gateway dan responsnya ke tabel <code className="font-mono">url_access_logs</code>.
                                        </p>
                                    </div>
                                </div>
                                <EvaSwitch id="global-log-switch" checked={data.is_log_enabled} onCheckedChange={(checked) => setData('is_log_enabled', checked)} />
                            </div>

                            <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />

                            {/* Gateway Response Cache */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-accent)' }}>
                                            <DatabaseZapIcon className="size-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="global-cache-switch" className="cursor-pointer text-sm font-semibold">
                                                    Gateway Response Cache
                                                </Label>
                                                <span className="eu-badge" data-variant={data.is_cache_enabled ? 'mint' : undefined}>
                                                    {data.is_cache_enabled ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                Aktifkan pembacaan dan penyimpanan response cache di tabel <code className="font-mono">cache</code> untuk setiap request sukses (2xx).
                                            </p>
                                        </div>
                                    </div>
                                    <EvaSwitch id="global-cache-switch" checked={data.is_cache_enabled} onCheckedChange={(checked) => setData('is_cache_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-2.5 p-3.5" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="global-cache-ttl" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                            Durasi Cache Global (TTL)
                                        </Label>
                                        <span className="text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatTtlSummary(data.cache_ttl_seconds)}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <EvaInput
                                            id="global-cache-ttl"
                                            type="number"
                                            min={1}
                                            value={amountInput}
                                            disabled={!data.is_cache_enabled}
                                            onChange={(e) => handleAmountChange(e.target.value)}
                                            onBlur={handleAmountBlur}
                                            className="w-28 font-mono text-sm"
                                        />
                                        <EvaSelect value={unit} disabled={!data.is_cache_enabled} onValueChange={(val) => handleUnitChange(val as TimeUnit)}>
                                            <EvaSelectTrigger className="w-32 text-xs">
                                                <EvaSelectValue />
                                            </EvaSelectTrigger>
                                            <EvaSelectContent>
                                                {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                    <EvaSelectItem key={u} value={u} className="text-xs">
                                                        {UNIT_LABELS[u]}
                                                    </EvaSelectItem>
                                                ))}
                                            </EvaSelectContent>
                                        </EvaSelect>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <button
                                                key={preset.seconds}
                                                type="button"
                                                className="eu-btn h-6 px-2 text-[11px]"
                                                data-variant={data.cache_ttl_seconds === preset.seconds ? 'primary' : undefined}
                                                disabled={!data.is_cache_enabled}
                                                onClick={() => handlePresetClick(preset.seconds, preset.unit)}
                                                style={{ padding: '0 8px' }}
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>

                                    {errors.cache_ttl_seconds && (
                                        <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                            {errors.cache_ttl_seconds}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 02: API v1 Middleware Controls */}
                    <section style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <div className="text-[11px] tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                02 // API V1 MIDDLEWARE
                            </div>
                            <h2 className="text-lg font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                API v1 Middleware Controls
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Aktifkan atau nonaktifkan middleware untuk seluruh endpoint SSO Provider <code className="font-mono">/api/v1/*</code>.
                            </p>
                        </div>

                        <div className="flex flex-col gap-5 p-5">
                            {/* Response Schema */}
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-mint)' }}>
                                        <ShieldCheckIcon className="size-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="api-v1-schema-switch" className="cursor-pointer text-sm font-semibold">
                                                API v1 Response Schema
                                            </Label>
                                            <span className="eu-badge" data-variant={data.is_api_v1_schema_enabled ? 'mint' : undefined}>
                                                {data.is_api_v1_schema_enabled ? 'ON' : 'OFF'}
                                            </span>
                                        </div>
                                        <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                            Otomatis simpan response schema ke <code className="font-mono">schema_payloads</code> saat request <code className="font-mono">/api/v1/*</code> sukses
                                            (2xx).
                                        </p>
                                    </div>
                                </div>
                                <EvaSwitch id="api-v1-schema-switch" checked={data.is_api_v1_schema_enabled} onCheckedChange={(checked) => setData('is_api_v1_schema_enabled', checked)} />
                            </div>

                            <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />

                            {/* Access Log */}
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-blue)' }}>
                                        <ScrollTextIcon className="size-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="api-v1-log-switch" className="cursor-pointer text-sm font-semibold">
                                                API v1 Access Log
                                            </Label>
                                            <span className="eu-badge" data-variant={data.is_api_v1_log_enabled ? 'mint' : undefined}>
                                                {data.is_api_v1_log_enabled ? 'ON' : 'OFF'}
                                            </span>
                                        </div>
                                        <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                            Catat setiap request dan respons <code className="font-mono">/api/v1/*</code> ke tabel <code className="font-mono">url_access_logs</code>.
                                        </p>
                                    </div>
                                </div>
                                <EvaSwitch id="api-v1-log-switch" checked={data.is_api_v1_log_enabled} onCheckedChange={(checked) => setData('is_api_v1_log_enabled', checked)} />
                            </div>

                            <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />

                            {/* Response Cache */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-accent)' }}>
                                            <DatabaseZapIcon className="size-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="api-v1-cache-switch" className="cursor-pointer text-sm font-semibold">
                                                    API v1 Response Cache
                                                </Label>
                                                <span className="eu-badge" data-variant={data.is_api_v1_cache_enabled ? 'mint' : undefined}>
                                                    {data.is_api_v1_cache_enabled ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                Aktifkan response caching untuk endpoint <code className="font-mono">GET /api/v1/*</code> yang sukses (2xx).
                                            </p>
                                        </div>
                                    </div>
                                    <EvaSwitch id="api-v1-cache-switch" checked={data.is_api_v1_cache_enabled} onCheckedChange={(checked) => setData('is_api_v1_cache_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-2.5 p-3.5" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="api-v1-cache-ttl" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                            Durasi Cache API v1 (TTL)
                                        </Label>
                                        <span className="text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatTtlSummary(data.api_v1_cache_ttl_seconds)}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <EvaInput
                                            id="api-v1-cache-ttl"
                                            type="number"
                                            min={1}
                                            value={apiV1AmountInput}
                                            disabled={!data.is_api_v1_cache_enabled}
                                            onChange={(e) => handleApiV1AmountChange(e.target.value)}
                                            onBlur={handleApiV1AmountBlur}
                                            className="w-28 font-mono text-sm"
                                        />
                                        <EvaSelect value={apiV1Unit} disabled={!data.is_api_v1_cache_enabled} onValueChange={(val) => handleApiV1UnitChange(val as TimeUnit)}>
                                            <EvaSelectTrigger className="w-32 text-xs">
                                                <EvaSelectValue />
                                            </EvaSelectTrigger>
                                            <EvaSelectContent>
                                                {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                    <EvaSelectItem key={u} value={u} className="text-xs">
                                                        {UNIT_LABELS[u]}
                                                    </EvaSelectItem>
                                                ))}
                                            </EvaSelectContent>
                                        </EvaSelect>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <button
                                                key={`api-v1-${preset.seconds}`}
                                                type="button"
                                                className="eu-btn h-6 px-2 text-[11px]"
                                                data-variant={data.api_v1_cache_ttl_seconds === preset.seconds ? 'primary' : undefined}
                                                disabled={!data.is_api_v1_cache_enabled}
                                                onClick={() => handleApiV1PresetClick(preset.seconds, preset.unit)}
                                                style={{ padding: '0 8px' }}
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>

                                    {errors.api_v1_cache_ttl_seconds && (
                                        <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                            {errors.api_v1_cache_ttl_seconds}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />

                            {/* Error Block */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-alert)' }}>
                                            <ShieldAlertIcon className="size-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="api-v1-block-switch" className="cursor-pointer text-sm font-semibold">
                                                    API v1 Error Block (4xx / 5xx)
                                                </Label>
                                                <span className="eu-badge" data-variant={data.is_api_v1_block_enabled ? 'emergency' : undefined}>
                                                    {data.is_api_v1_block_enabled ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                Blokir sementara URL <code className="font-mono">/api/v1/*</code> jika melebihi batas error <code className="font-mono">4xx/5xx</code>.
                                            </p>
                                        </div>
                                    </div>
                                    <EvaSwitch id="api-v1-block-switch" checked={data.is_api_v1_block_enabled} onCheckedChange={(checked) => setData('is_api_v1_block_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-3 p-3.5" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="flex flex-col gap-1.5">
                                            <Label htmlFor="api-v1-block-max-errors" className="text-xs font-semibold">
                                                Batas Error (Limit)
                                            </Label>
                                            <EvaInput
                                                id="api-v1-block-max-errors"
                                                type="number"
                                                min={1}
                                                max={1000}
                                                value={data.api_v1_block_max_errors}
                                                disabled={!data.is_api_v1_block_enabled}
                                                onChange={(e) => setData('api_v1_block_max_errors', Math.max(1, Number.parseInt(e.target.value, 10) || 1))}
                                                className="font-mono text-sm"
                                            />
                                            <span className="text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                                Blokir setelah {data.api_v1_block_max_errors}x error 4xx/5xx
                                            </span>
                                            {errors.api_v1_block_max_errors && (
                                                <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                                    {errors.api_v1_block_max_errors}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <Label htmlFor="api-v1-block-duration" className="flex items-center gap-1.5 text-xs font-semibold">
                                                    <ClockIcon className="size-3.5" style={{ color: 'var(--eu-alert)' }} />
                                                    Durasi Block
                                                </Label>
                                                <span className="text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                    {formatTtlSummary(data.api_v1_block_duration_seconds)}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <EvaInput
                                                    id="api-v1-block-duration"
                                                    type="number"
                                                    min={1}
                                                    value={blockAmountInput}
                                                    disabled={!data.is_api_v1_block_enabled}
                                                    onChange={(e) => handleBlockAmountChange(e.target.value)}
                                                    onBlur={handleBlockAmountBlur}
                                                    className="w-24 font-mono text-sm"
                                                />
                                                <EvaSelect value={blockUnit} disabled={!data.is_api_v1_block_enabled} onValueChange={(val) => handleBlockUnitChange(val as TimeUnit)}>
                                                    <EvaSelectTrigger className="w-28 text-xs">
                                                        <EvaSelectValue />
                                                    </EvaSelectTrigger>
                                                    <EvaSelectContent>
                                                        {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                            <EvaSelectItem key={u} value={u} className="text-xs">
                                                                {UNIT_LABELS[u]}
                                                            </EvaSelectItem>
                                                        ))}
                                                    </EvaSelectContent>
                                                </EvaSelect>
                                            </div>
                                            {errors.api_v1_block_duration_seconds && (
                                                <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                                    {errors.api_v1_block_duration_seconds}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <button
                                                key={`block-${preset.seconds}`}
                                                type="button"
                                                className="eu-btn h-6 px-2 text-[11px]"
                                                data-variant={data.api_v1_block_duration_seconds === preset.seconds ? 'primary' : undefined}
                                                disabled={!data.is_api_v1_block_enabled}
                                                onClick={() => handleBlockPresetClick(preset.seconds, preset.unit)}
                                                style={{ padding: '0 8px' }}
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 03: Observability Controls */}
                    <section style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <div className="text-[11px] tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                03 // OBSERVABILITY
                            </div>
                            <h2 className="text-lg font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                Observability Controls (Traces &amp; Metrics)
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Atur perekaman distributed trace, batas slow query SQL, retensi data trace, dan interval snapshot metrik sistem.
                            </p>
                        </div>

                        <div className="flex flex-col gap-5 p-5">
                            {/* Distributed Tracing */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-blue)' }}>
                                            <GitForkIcon className="size-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="obs-traces-switch" className="cursor-pointer text-sm font-semibold">
                                                    Distributed Request Tracing
                                                </Label>
                                                <span className="eu-badge" data-variant={data.is_observability_traces_enabled ? 'mint' : undefined}>
                                                    {data.is_observability_traces_enabled ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                Rekam trace &amp; span (HTTP, Controller, SQL, Outbound HTTP) ke tabel <code className="font-mono">request_traces</code> dan{' '}
                                                <code className="font-mono">trace_spans</code>.
                                            </p>
                                        </div>
                                    </div>
                                    <EvaSwitch
                                        id="obs-traces-switch"
                                        checked={data.is_observability_traces_enabled}
                                        onCheckedChange={(checked) => setData('is_observability_traces_enabled', checked)}
                                    />
                                </div>

                                <div className="ml-11 grid gap-4 p-3.5 sm:grid-cols-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="obs-trace-retention" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <DatabaseIcon className="size-3.5" style={{ color: 'var(--eu-blue)' }} />
                                            Batas Retensi Trace
                                        </Label>
                                        <EvaInput
                                            id="obs-trace-retention"
                                            type="number"
                                            min={100}
                                            max={50000}
                                            value={data.observability_trace_retention_limit}
                                            disabled={!data.is_observability_traces_enabled}
                                            onChange={(e) => {
                                                const parsed = Number.parseInt(e.target.value, 10);

                                                if (!Number.isNaN(parsed) && parsed >= 100) {
                                                    setData('observability_trace_retention_limit', parsed);
                                                }
                                            }}
                                            className="font-mono text-sm"
                                        />
                                        <span className="text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                            Maksimal {data.observability_trace_retention_limit} trace terbaru yang disimpan (100–50.000).
                                        </span>
                                        {errors.observability_trace_retention_limit && (
                                            <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                                {errors.observability_trace_retention_limit}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="obs-slow-query" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                            Ambang Slow Query SQL (ms)
                                        </Label>
                                        <EvaInput
                                            id="obs-slow-query"
                                            type="number"
                                            min={1}
                                            max={10000}
                                            value={data.observability_slow_query_ms}
                                            disabled={!data.is_observability_traces_enabled}
                                            onChange={(e) => {
                                                const parsed = Number.parseInt(e.target.value, 10);

                                                if (!Number.isNaN(parsed) && parsed >= 1) {
                                                    setData('observability_slow_query_ms', parsed);
                                                }
                                            }}
                                            className="font-mono text-sm"
                                        />
                                        <span className="text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                            Tandai query SQL ≥ {data.observability_slow_query_ms} ms sebagai warning di waterfall.
                                        </span>
                                        {errors.observability_slow_query_ms && (
                                            <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                                {errors.observability_slow_query_ms}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />

                            {/* Auto System Metrics Snapshot */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-mint)' }}>
                                            <ActivityIcon className="size-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="obs-snapshot-switch" className="cursor-pointer text-sm font-semibold">
                                                    Auto System Metrics Snapshot
                                                </Label>
                                                <span className="eu-badge" data-variant={data.is_observability_metrics_snapshot_enabled ? 'mint' : undefined}>
                                                    {data.is_observability_metrics_snapshot_enabled ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                Rekam sampel CPU, RAM host, PHP peak memory, dan disk ke tabel <code className="font-mono">system_metric_snapshots</code> secara berkala.
                                            </p>
                                        </div>
                                    </div>
                                    <EvaSwitch
                                        id="obs-snapshot-switch"
                                        checked={data.is_observability_metrics_snapshot_enabled}
                                        onCheckedChange={(checked) => setData('is_observability_metrics_snapshot_enabled', checked)}
                                    />
                                </div>

                                <div className="ml-11 flex flex-col gap-2 p-3.5 sm:max-w-sm" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="obs-snapshot-interval" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="size-3.5" style={{ color: 'var(--eu-mint)' }} />
                                            Interval Snapshot (Detik)
                                        </Label>
                                        <span className="text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatTtlSummary(data.observability_metrics_snapshot_interval_seconds)}
                                        </span>
                                    </div>
                                    <EvaInput
                                        id="obs-snapshot-interval"
                                        type="number"
                                        min={10}
                                        max={3600}
                                        value={data.observability_metrics_snapshot_interval_seconds}
                                        disabled={!data.is_observability_metrics_snapshot_enabled}
                                        onChange={(e) => {
                                            const parsed = Number.parseInt(e.target.value, 10);

                                            if (!Number.isNaN(parsed) && parsed >= 10) {
                                                setData('observability_metrics_snapshot_interval_seconds', parsed);
                                            }
                                        }}
                                        className="font-mono text-sm"
                                    />
                                    <span className="text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                        Minimal 10 detik, maksimal 3600 detik (1 jam).
                                    </span>
                                    {errors.observability_metrics_snapshot_interval_seconds && (
                                        <p className="text-xs" style={{ color: 'var(--eu-alert)' }}>
                                            {errors.observability_metrics_snapshot_interval_seconds}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="my-1" style={{ borderTop: '1px solid var(--eu-border-soft)' }} />

                            {/* Login Portal Transition */}
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 p-2" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)', color: 'var(--eu-accent)' }}>
                                        <SparklesIcon className="size-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="login-portal-switch" className="cursor-pointer text-sm font-semibold">
                                                Login Portal Transition
                                            </Label>
                                            <span className="eu-badge" data-variant={data.is_login_portal_enabled ? 'mint' : undefined}>
                                                {data.is_login_portal_enabled ? 'ON' : 'OFF'}
                                            </span>
                                        </div>
                                        <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                            Tampilkan animasi transisi Dimensional Portal saat login berhasil sebelum masuk ke dashboard.
                                        </p>
                                    </div>
                                </div>
                                <EvaSwitch id="login-portal-switch" checked={data.is_login_portal_enabled} onCheckedChange={(checked) => setData('is_login_portal_enabled', checked)} />
                            </div>
                        </div>

                        {/* Footer Save Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" style={{ borderTop: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)' }}>
                            <span className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: isDirty ? 'var(--eu-accent)' : 'var(--eu-muted)' }}>
                                {isDirty ? 'UNSAVED CHANGES // ADA PERUBAHAN YANG BELUM DISIMPAN.' : 'SYNCHRONIZED // PENGATURAN SUDAH TERSIMPAN.'}
                            </span>
                            <button type="submit" className="eu-btn" data-variant="primary" disabled={processing || !isDirty}>
                                <SaveIcon className="size-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                            </button>
                        </div>
                    </section>
                </form>
            </div>
        </>
    );
}

GlobalSettingsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: DashboardController.index().url },
        { title: 'Global Settings', href: GlobalSettingController.index().url },
    ],
};
