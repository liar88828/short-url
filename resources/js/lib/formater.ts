export type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days';

export const UNIT_MULTIPLIERS: Record<TimeUnit, number> = {
    seconds: 1,
    minutes: 60,
    hours: 3600,
    days: 86400,
};

export const UNIT_LABELS: Record<TimeUnit, string> = {
    seconds: 'Detik',
    minutes: 'Menit',
    hours: 'Jam',
    days: 'Hari',
};

export const TTL_PRESETS: { label: string; seconds: number; unit: TimeUnit }[] = [
    { label: '30 Detik', seconds: 30, unit: 'seconds' },
    { label: '1 Menit', seconds: 60, unit: 'minutes' },
    { label: '5 Menit', seconds: 300, unit: 'minutes' },
    { label: '10 Menit', seconds: 600, unit: 'minutes' },
    { label: '1 Jam', seconds: 3600, unit: 'hours' },
    { label: '1 Hari', seconds: 86400, unit: 'days' },
    { label: '7 Hari', seconds: 604800, unit: 'days' },
];

export function toDatetimeLocal(dateString: string | null): string {
    if (!dateString) return '';

    const d = new Date(dateString);

    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function formatDateTime(iso: string | null): string {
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

export function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}

export function formatRelativeTime(iso: string | null, emptyLabel = 'Belum ada akses'): string {
    if (!iso) {
        return emptyLabel;
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absSeconds = Math.abs(diffSeconds);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

    if (absSeconds < 60) {
        return rtf.format(diffSeconds, 'second');
    }

    const diffMinutes = Math.round(diffSeconds / 60);

    if (Math.abs(diffMinutes) < 60) {
        return rtf.format(diffMinutes, 'minute');
    }

    const diffHours = Math.round(diffMinutes / 60);

    if (Math.abs(diffHours) < 24) {
        return rtf.format(diffHours, 'hour');
    }

    const diffDays = Math.round(diffHours / 24);

    return rtf.format(diffDays, 'day');
}

export function getInitials(name: string, fallback = 'AP', splitPattern: RegExp = /\s+/): string {
    return (
        name
            .replace(/^@/, '')
            .split(splitPattern)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || fallback
    );
}

export function resolveUnit(seconds: number): TimeUnit {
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

export function formatTtlSummary(seconds: number): string {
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

export function formatCountdown(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSingleLineCurl(curlCommand: string): string {
    return curlCommand
        .replace(/\\\r?\n\s*/g, ' ')
        .replace(/\r\n\s*/g, ' ')
        .trim();
}

export function parseNonEmptyLines(value: string): string[] {
    return value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
}

export function getEvaMethodVariant(method: string): 'blue' | 'mint' | 'emergency' | undefined {
    const m = method.toUpperCase();

    if (m === 'GET') {
        return 'blue';
    }

    if (m === 'POST') {
        return 'mint';
    }

    if (m === 'DELETE') {
        return 'emergency';
    }

    return undefined;
}

export function getMethodColor(method: string): string {
    switch (method.toUpperCase()) {
        case 'GET':
            return 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-900';
        case 'POST':
            return 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900';
        case 'PUT':
            return 'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900';
        case 'PATCH':
            return 'bg-purple-500/10 text-purple-600 border-purple-200 dark:border-purple-900';
        case 'DELETE':
            return 'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-900';
        default:
            return 'bg-muted text-muted-foreground';
    }
}

export function getStatusColor(status: number): string {
    if (status >= 200 && status < 300) return 'bg-emerald-600 text-white';

    if (status >= 400 && status < 500) return 'bg-amber-600 text-white';

    if (status >= 500) return 'bg-rose-600 text-white';

    return 'bg-zinc-600 text-white';
}
