import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ActivityIcon, ClockIcon, DatabaseIcon, DatabaseZapIcon, GitForkIcon, ScrollTextIcon, SaveIcon, SettingsIcon, ShieldAlertIcon, ShieldCheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { update as updateGlobalSetting } from '@/actions/App/Http/Controllers/GlobalSettingController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';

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
    created_at?: string | null;
    updated_at?: string | null;
}

type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days';

const UNIT_MULTIPLIERS: Record<TimeUnit, number> = {
    seconds: 1,
    minutes: 60,
    hours: 3600,
    days: 86400,
};

const UNIT_LABELS: Record<TimeUnit, string> = {
    seconds: 'Detik',
    minutes: 'Menit',
    hours: 'Jam',
    days: 'Hari',
};

const PRESETS: { label: string; seconds: number; unit: TimeUnit }[] = [
    { label: '30 Detik', seconds: 30, unit: 'seconds' },
    { label: '1 Menit', seconds: 60, unit: 'minutes' },
    { label: '5 Menit', seconds: 300, unit: 'minutes' },
    { label: '10 Menit', seconds: 600, unit: 'minutes' },
    { label: '1 Jam', seconds: 3600, unit: 'hours' },
    { label: '1 Hari', seconds: 86400, unit: 'days' },
    { label: '7 Hari', seconds: 604800, unit: 'days' },
];

function resolveUnit(seconds: number): TimeUnit {
    if (seconds >= 86400 && seconds % 86400 === 0) {
        return 'days';
    }

    if (seconds >= 3600 && seconds % 3600 === 0) {
        return 'hours';
    }

    if (seconds >= 60 && seconds % 60 === 0) {
        return 'minutes';
    }

    return 'seconds';
}

function formatTtlSummary(seconds: number): string {
    if (seconds % 86400 === 0) {
        const days = seconds / 86400;

        return `${days} hari (${seconds} detik)`;
    }

    if (seconds % 3600 === 0) {
        const hours = seconds / 3600;

        return `${hours} jam (${seconds} detik)`;
    }

    if (seconds % 60 === 0) {
        const minutes = seconds / 60;

        return `${minutes} menit (${seconds} detik)`;
    }

    return `${seconds} detik`;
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

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <SettingsIcon className="h-6 w-6 text-primary" />
                        Global Settings
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">Atur perilaku global API Gateway untuk pencatatan log akses dan response caching.</p>
                </div>

                <form onSubmit={handleSubmit} className="">
                    <Card>
                        <CardHeader>
                            <CardTitle>Gateway Controls</CardTitle>
                            <CardDescription>Pengaturan ini berlaku untuk seluruh endpoint Short URL gateway secara global.</CardDescription>
                        </CardHeader>

                        <CardContent className="flex flex-col gap-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                                        <ScrollTextIcon className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="global-log-switch" className="cursor-pointer text-sm font-semibold">
                                                Gateway Access Log
                                            </Label>
                                            <Badge variant={data.is_log_enabled ? 'default' : 'secondary'}>{data.is_log_enabled ? 'ON' : 'OFF'}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Catat setiap request gateway dan responsnya ke tabel <code className="font-mono">url_access_logs</code>.
                                        </p>
                                    </div>
                                </div>
                                <Switch id="global-log-switch" checked={data.is_log_enabled} onCheckedChange={(checked) => setData('is_log_enabled', checked)} />
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                                            <DatabaseZapIcon className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="global-cache-switch" className="cursor-pointer text-sm font-semibold">
                                                    Gateway Response Cache
                                                </Label>
                                                <Badge variant={data.is_cache_enabled ? 'default' : 'secondary'}>{data.is_cache_enabled ? 'ON' : 'OFF'}</Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Aktifkan pembacaan dan penyimpanan response cache di tabel <code className="font-mono">cache</code> untuk setiap request sukses (2xx).
                                            </p>
                                        </div>
                                    </div>
                                    <Switch id="global-cache-switch" checked={data.is_cache_enabled} onCheckedChange={(checked) => setData('is_cache_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-2.5 rounded-lg border bg-muted/30 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="global-cache-ttl" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                            Durasi Cache Global (TTL)
                                        </Label>
                                        <span className="font-mono text-[11px] text-muted-foreground">{formatTtlSummary(data.cache_ttl_seconds)}</span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Input
                                            id="global-cache-ttl"
                                            type="number"
                                            min={1}
                                            value={amountInput}
                                            disabled={!data.is_cache_enabled}
                                            onChange={(e) => handleAmountChange(e.target.value)}
                                            onBlur={handleAmountBlur}
                                            className="w-28 font-mono text-sm"
                                        />
                                        <Select value={unit} disabled={!data.is_cache_enabled} onValueChange={(val) => handleUnitChange(val as TimeUnit)}>
                                            <SelectTrigger className="w-32 text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                    <SelectItem key={u} value={u} className="text-xs">
                                                        {UNIT_LABELS[u]}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <Button
                                                key={preset.seconds}
                                                type="button"
                                                size="sm"
                                                variant={data.cache_ttl_seconds === preset.seconds ? 'default' : 'outline'}
                                                disabled={!data.is_cache_enabled}
                                                onClick={() => handlePresetClick(preset.seconds, preset.unit)}
                                                className="h-6 px-2 text-[11px]"
                                            >
                                                {preset.label}
                                            </Button>
                                        ))}
                                    </div>

                                    {errors.cache_ttl_seconds && <p className="text-xs text-destructive">{errors.cache_ttl_seconds}</p>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle>API v1 Middleware Controls</CardTitle>
                            <CardDescription>
                                Aktifkan atau nonaktifkan middleware untuk seluruh endpoint SSO Provider <code className="font-mono">/api/v1/*</code>.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="flex flex-col gap-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                                        <ShieldCheckIcon className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="api-v1-schema-switch" className="cursor-pointer text-sm font-semibold">
                                                API v1 Response Schema
                                            </Label>
                                            <Badge variant={data.is_api_v1_schema_enabled ? 'default' : 'secondary'}>{data.is_api_v1_schema_enabled ? 'ON' : 'OFF'}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Otomatis simpan response schema ke <code className="font-mono">schema_payloads</code> saat request <code className="font-mono">/api/v1/*</code> sukses
                                            (2xx).
                                        </p>
                                    </div>
                                </div>
                                <Switch id="api-v1-schema-switch" checked={data.is_api_v1_schema_enabled} onCheckedChange={(checked) => setData('is_api_v1_schema_enabled', checked)} />
                            </div>

                            <Separator />

                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                                        <ScrollTextIcon className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Label htmlFor="api-v1-log-switch" className="cursor-pointer text-sm font-semibold">
                                                API v1 Access Log
                                            </Label>
                                            <Badge variant={data.is_api_v1_log_enabled ? 'default' : 'secondary'}>{data.is_api_v1_log_enabled ? 'ON' : 'OFF'}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Catat setiap request dan respons <code className="font-mono">/api/v1/*</code> ke tabel <code className="font-mono">url_access_logs</code>.
                                        </p>
                                    </div>
                                </div>
                                <Switch id="api-v1-log-switch" checked={data.is_api_v1_log_enabled} onCheckedChange={(checked) => setData('is_api_v1_log_enabled', checked)} />
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                                            <DatabaseZapIcon className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="api-v1-cache-switch" className="cursor-pointer text-sm font-semibold">
                                                    API v1 Response Cache
                                                </Label>
                                                <Badge variant={data.is_api_v1_cache_enabled ? 'default' : 'secondary'}>{data.is_api_v1_cache_enabled ? 'ON' : 'OFF'}</Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Aktifkan response caching untuk endpoint <code className="font-mono">GET /api/v1/*</code> yang sukses (2xx).
                                            </p>
                                        </div>
                                    </div>
                                    <Switch id="api-v1-cache-switch" checked={data.is_api_v1_cache_enabled} onCheckedChange={(checked) => setData('is_api_v1_cache_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-2.5 rounded-lg border bg-muted/30 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="api-v1-cache-ttl" className="flex items-center gap-1.5 text-xs font-semibold">
                                            <ClockIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                            Durasi Cache API v1 (TTL)
                                        </Label>
                                        <span className="font-mono text-[11px] text-muted-foreground">{formatTtlSummary(data.api_v1_cache_ttl_seconds)}</span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Input
                                            id="api-v1-cache-ttl"
                                            type="number"
                                            min={1}
                                            value={apiV1AmountInput}
                                            disabled={!data.is_api_v1_cache_enabled}
                                            onChange={(e) => handleApiV1AmountChange(e.target.value)}
                                            onBlur={handleApiV1AmountBlur}
                                            className="w-28 font-mono text-sm"
                                        />
                                        <Select value={apiV1Unit} disabled={!data.is_api_v1_cache_enabled} onValueChange={(val) => handleApiV1UnitChange(val as TimeUnit)}>
                                            <SelectTrigger className="w-32 text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                    <SelectItem key={u} value={u} className="text-xs">
                                                        {UNIT_LABELS[u]}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <Button
                                                key={`api-v1-${preset.seconds}`}
                                                type="button"
                                                size="sm"
                                                variant={data.api_v1_cache_ttl_seconds === preset.seconds ? 'default' : 'outline'}
                                                disabled={!data.is_api_v1_cache_enabled}
                                                onClick={() => handleApiV1PresetClick(preset.seconds, preset.unit)}
                                                className="h-6 px-2 text-[11px]"
                                            >
                                                {preset.label}
                                            </Button>
                                        ))}
                                    </div>

                                    {errors.api_v1_cache_ttl_seconds && <p className="text-xs text-destructive">{errors.api_v1_cache_ttl_seconds}</p>}
                                </div>
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 rounded-lg bg-red-500/10 p-2 text-red-600 dark:text-red-400">
                                            <ShieldAlertIcon className="h-4 w-4" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="api-v1-block-switch" className="cursor-pointer text-sm font-semibold">
                                                    API v1 Error Block (4xx / 5xx)
                                                </Label>
                                                <Badge variant={data.is_api_v1_block_enabled ? 'default' : 'secondary'}>{data.is_api_v1_block_enabled ? 'ON' : 'OFF'}</Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Blokir sementara URL <code className="font-mono">/api/v1/*</code> jika melebihi batas error <code className="font-mono">4xx/5xx</code>.
                                            </p>
                                        </div>
                                    </div>
                                    <Switch id="api-v1-block-switch" checked={data.is_api_v1_block_enabled} onCheckedChange={(checked) => setData('is_api_v1_block_enabled', checked)} />
                                </div>

                                <div className="ml-11 flex flex-col gap-3 rounded-lg border bg-muted/30 p-3.5">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="flex flex-col gap-1.5">
                                            <Label htmlFor="api-v1-block-max-errors" className="text-xs font-semibold">
                                                Batas Error (Limit)
                                            </Label>
                                            <Input
                                                id="api-v1-block-max-errors"
                                                type="number"
                                                min={1}
                                                max={1000}
                                                value={data.api_v1_block_max_errors}
                                                disabled={!data.is_api_v1_block_enabled}
                                                onChange={(e) => setData('api_v1_block_max_errors', Math.max(1, Number.parseInt(e.target.value, 10) || 1))}
                                                className="font-mono text-sm"
                                            />
                                            <span className="text-[11px] text-muted-foreground">Blokir setelah {data.api_v1_block_max_errors}x error 4xx/5xx</span>
                                            {errors.api_v1_block_max_errors && <p className="text-xs text-destructive">{errors.api_v1_block_max_errors}</p>}
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <Label htmlFor="api-v1-block-duration" className="flex items-center gap-1.5 text-xs font-semibold">
                                                    <ClockIcon className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                                                    Durasi Block
                                                </Label>
                                                <span className="font-mono text-[11px] text-muted-foreground">{formatTtlSummary(data.api_v1_block_duration_seconds)}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Input
                                                    id="api-v1-block-duration"
                                                    type="number"
                                                    min={1}
                                                    value={blockAmountInput}
                                                    disabled={!data.is_api_v1_block_enabled}
                                                    onChange={(e) => handleBlockAmountChange(e.target.value)}
                                                    onBlur={handleBlockAmountBlur}
                                                    className="w-24 font-mono text-sm"
                                                />
                                                <Select value={blockUnit} disabled={!data.is_api_v1_block_enabled} onValueChange={(val) => handleBlockUnitChange(val as TimeUnit)}>
                                                    <SelectTrigger className="w-28 text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {(['seconds', 'minutes', 'hours', 'days'] as TimeUnit[]).map((u) => (
                                                            <SelectItem key={u} value={u} className="text-xs">
                                                                {UNIT_LABELS[u]}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            {errors.api_v1_block_duration_seconds && <p className="text-xs text-destructive">{errors.api_v1_block_duration_seconds}</p>}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <Button
                                                key={`block-${preset.seconds}`}
                                                type="button"
                                                size="sm"
                                                variant={data.api_v1_block_duration_seconds === preset.seconds ? 'default' : 'outline'}
                                                disabled={!data.is_api_v1_block_enabled}
                                                onClick={() => handleBlockPresetClick(preset.seconds, preset.unit)}
                                                className="h-6 px-2 text-[11px]"
                                            >
                                                {preset.label}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* Observability Settings */}
                            <div className="flex flex-col gap-5">
                                <div>
                                    <h3 className="text-sm font-semibold">Observability Controls (Traces &amp; Metrics)</h3>
                                    <p className="text-xs text-muted-foreground">Atur perekaman distributed trace, batas slow query SQL, retensi data trace, dan interval snapshot metrik sistem.</p>
                                </div>

                                {/* Distributed Tracing */}
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 rounded-lg bg-indigo-500/10 p-2 text-indigo-600 dark:text-indigo-400">
                                                <GitForkIcon className="h-4 w-4" />
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <Label htmlFor="obs-traces-switch" className="cursor-pointer text-sm font-semibold">
                                                        Distributed Request Tracing
                                                    </Label>
                                                    <Badge variant={data.is_observability_traces_enabled ? 'default' : 'secondary'}>{data.is_observability_traces_enabled ? 'ON' : 'OFF'}</Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    Rekam trace &amp; span (HTTP, Controller, SQL, Outbound HTTP) ke tabel <code className="font-mono">request_traces</code> dan{' '}
                                                    <code className="font-mono">trace_spans</code>.
                                                </p>
                                            </div>
                                        </div>
                                        <Switch
                                            id="obs-traces-switch"
                                            checked={data.is_observability_traces_enabled}
                                            onCheckedChange={(checked) => setData('is_observability_traces_enabled', checked)}
                                        />
                                    </div>

                                    <div className="ml-11 grid gap-4 rounded-lg border bg-muted/30 p-3.5 sm:grid-cols-2">
                                        <div className="flex flex-col gap-1.5">
                                            <Label htmlFor="obs-trace-retention" className="flex items-center gap-1.5 text-xs font-semibold">
                                                <DatabaseIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                                Batas Retensi Trace
                                            </Label>
                                            <Input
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
                                            <span className="text-[11px] text-muted-foreground">Maksimal {data.observability_trace_retention_limit} trace terbaru yang disimpan (100–50.000).</span>
                                            {errors.observability_trace_retention_limit && <p className="text-xs text-destructive">{errors.observability_trace_retention_limit}</p>}
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <Label htmlFor="obs-slow-query" className="flex items-center gap-1.5 text-xs font-semibold">
                                                <ClockIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                                Ambang Slow Query SQL (ms)
                                            </Label>
                                            <Input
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
                                            <span className="text-[11px] text-muted-foreground">Tandai query SQL ≥ {data.observability_slow_query_ms} ms sebagai warning di waterfall.</span>
                                            {errors.observability_slow_query_ms && <p className="text-xs text-destructive">{errors.observability_slow_query_ms}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Auto System Metrics Snapshot */}
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                                                <ActivityIcon className="h-4 w-4" />
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <Label htmlFor="obs-snapshot-switch" className="cursor-pointer text-sm font-semibold">
                                                        Auto System Metrics Snapshot
                                                    </Label>
                                                    <Badge variant={data.is_observability_metrics_snapshot_enabled ? 'default' : 'secondary'}>
                                                        {data.is_observability_metrics_snapshot_enabled ? 'ON' : 'OFF'}
                                                    </Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    Rekam sampel CPU, RAM host, PHP peak memory, dan disk ke tabel <code className="font-mono">system_metric_snapshots</code> secara berkala.
                                                </p>
                                            </div>
                                        </div>
                                        <Switch
                                            id="obs-snapshot-switch"
                                            checked={data.is_observability_metrics_snapshot_enabled}
                                            onCheckedChange={(checked) => setData('is_observability_metrics_snapshot_enabled', checked)}
                                        />
                                    </div>

                                    <div className="ml-11 flex flex-col gap-2 rounded-lg border bg-muted/30 p-3.5 sm:max-w-sm">
                                        <div className="flex items-center justify-between gap-2">
                                            <Label htmlFor="obs-snapshot-interval" className="flex items-center gap-1.5 text-xs font-semibold">
                                                <ClockIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                Interval Snapshot (Detik)
                                            </Label>
                                            <span className="font-mono text-[11px] text-muted-foreground">{formatTtlSummary(data.observability_metrics_snapshot_interval_seconds)}</span>
                                        </div>
                                        <Input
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
                                        <span className="text-[11px] text-muted-foreground">Minimal 10 detik, maksimal 3600 detik (1 jam).</span>
                                        {errors.observability_metrics_snapshot_interval_seconds && <p className="text-xs text-destructive">{errors.observability_metrics_snapshot_interval_seconds}</p>}
                                    </div>
                                </div>
                            </div>
                        </CardContent>

                        <CardFooter className="flex items-center justify-between border-t pt-4">
                            <span className="text-xs text-muted-foreground">{isDirty ? 'Ada perubahan yang belum disimpan.' : 'Pengaturan sudah tersimpan.'}</span>
                            <Button type="submit" disabled={processing || !isDirty}>
                                <SaveIcon data-icon="inline-start" />
                                {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </div>
        </>
    );
}
