import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ClockIcon, DatabaseZapIcon, ScrollTextIcon, SaveIcon, SettingsIcon, ShieldCheckIcon } from 'lucide-react';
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
    created_at?: string | null;
    updated_at?: string | null;
}

type TimeUnit = 'seconds' | 'minutes' | 'hours';

const UNIT_MULTIPLIERS: Record<TimeUnit, number> = {
    seconds: 1,
    minutes: 60,
    hours: 3600,
};

const UNIT_LABELS: Record<TimeUnit, string> = {
    seconds: 'Detik',
    minutes: 'Menit',
    hours: 'Jam',
};

const PRESETS: { label: string; seconds: number; unit: TimeUnit }[] = [
    { label: '30 Detik', seconds: 30, unit: 'seconds' },
    { label: '1 Menit', seconds: 60, unit: 'minutes' },
    { label: '5 Menit', seconds: 300, unit: 'minutes' },
    { label: '10 Menit', seconds: 600, unit: 'minutes' },
    { label: '1 Jam', seconds: 3600, unit: 'hours' },
    { label: '24 Jam', seconds: 86400, unit: 'hours' },
];

function resolveUnit(seconds: number): TimeUnit {
    if (seconds >= 3600 && seconds % 3600 === 0) {
        return 'hours';
    }

    if (seconds >= 60 && seconds % 60 === 0) {
        return 'minutes';
    }

    return 'seconds';
}

function formatTtlSummary(seconds: number): string {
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
    const [unit, setUnit] = useState<TimeUnit>(() => resolveUnit(initialSeconds));
    const [amountInput, setAmountInput] = useState<string>(() => String(Math.max(1, Math.round(initialSeconds / UNIT_MULTIPLIERS[resolveUnit(initialSeconds)]))));

    const { data, setData, patch, processing, isDirty, errors } = useForm({
        is_log_enabled: settings.is_log_enabled,
        is_cache_enabled: settings.is_cache_enabled,
        cache_ttl_seconds: initialSeconds,
        is_api_v1_schema_enabled: settings.is_api_v1_schema_enabled ?? true,
        is_api_v1_log_enabled: settings.is_api_v1_log_enabled ?? true,
        is_api_v1_cache_enabled: settings.is_api_v1_cache_enabled ?? true,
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
                                                {(['seconds', 'minutes', 'hours'] as TimeUnit[]).map((u) => (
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
                                            Aktifkan response caching untuk endpoint <code className="font-mono">GET /api/v1/*</code> menggunakan durasi TTL global.
                                        </p>
                                    </div>
                                </div>
                                <Switch id="api-v1-cache-switch" checked={data.is_api_v1_cache_enabled} onCheckedChange={(checked) => setData('is_api_v1_cache_enabled', checked)} />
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
