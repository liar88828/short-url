import { Clock, Copy, QrCode, RefreshCw, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EvaButton } from '@/components/evangelion/button';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';

const MAX_QR_ATTEMPTS = 5;
const COOLDOWN_STORAGE_KEY = 'eva_qr_login_cooldown_until';

type QrLoginPanelProps = {
    apiUrl?: string;
    serverIp?: string;
};

type QrSessionState = {
    token: string;
    qr_svg: string;
    expires_at: string;
    ttl_seconds: number;
    remaining?: number;
    max_attempts?: number;
    api_url?: string;
    server_ip?: string;
};

type QrRateLimitError = {
    message?: string;
    retry_after?: number;
    remaining?: number;
};

type QrPollStatus = 'pending' | 'scanned' | 'approved' | 'expired' | 'consumed' | 'invalid';

function readXsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

function readStoredCooldownSeconds(): number {
    try {
        const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);

        if (!raw) {
            return 0;
        }

        const untilMs = Number.parseInt(raw, 10);

        if (!Number.isFinite(untilMs)) {
            return 0;
        }

        const diff = Math.ceil((untilMs - Date.now()) / 1000);

        if (diff <= 0) {
            window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);

            return 0;
        }

        return diff;
    } catch {
        return 0;
    }
}

function writeStoredCooldownSeconds(seconds: number): void {
    try {
        if (seconds <= 0) {
            window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);

            return;
        }

        window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now() + seconds * 1000));
    } catch {
        // Ignore storage errors
    }
}

function formatCountdown(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

type QrFetchResult = { kind: 'ok'; data: QrSessionState } | { kind: 'rate_limited'; retryAfter: number; message: string } | { kind: 'error' };

async function requestQrSession(): Promise<QrFetchResult> {
    try {
        const response = await fetch('/qr-login/session', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': readXsrfToken(),
            },
        });

        if (response.status === 429) {
            const limitData = (await response.json().catch(() => ({}))) as QrRateLimitError;

            return {
                kind: 'rate_limited',
                retryAfter: Math.max(1, limitData.retry_after ?? 300),
                message: limitData.message ?? 'QR generation limit reached. Please wait 5 minutes.',
            };
        }

        if (!response.ok) {
            return { kind: 'error' };
        }

        return {
            kind: 'ok',
            data: (await response.json()) as QrSessionState,
        };
    } catch {
        return { kind: 'error' };
    }
}

export function QrLoginPanel({ apiUrl, serverIp }: QrLoginPanelProps) {
    const [initialCooldown] = useState<number>(() => readStoredCooldownSeconds());
    const [session, setSession] = useState<QrSessionState | null>(null);
    const [status, setStatus] = useState<QrPollStatus>('pending');
    const [loading, setLoading] = useState<boolean>(initialCooldown === 0);
    const [error, setError] = useState<string | null>(null);
    const [remaining, setRemaining] = useState<number>(initialCooldown > 0 ? 0 : MAX_QR_ATTEMPTS);
    const [cooldownSeconds, setCooldownSeconds] = useState<number>(initialCooldown);

    const applyFetchResult = useCallback((result: QrFetchResult) => {
        if (result.kind === 'rate_limited') {
            writeStoredCooldownSeconds(result.retryAfter);
            setCooldownSeconds(result.retryAfter);
            setRemaining(0);
            setError(result.message);
            setLoading(false);

            return;
        }

        if (result.kind === 'error') {
            setError('Unable to generate QR code. Please retry.');
            setLoading(false);

            return;
        }

        setSession(result.data);
        setRemaining(typeof result.data.remaining === 'number' ? result.data.remaining : MAX_QR_ATTEMPTS);
        writeStoredCooldownSeconds(0);
        setCooldownSeconds(0);
        setLoading(false);
    }, []);

    const createSession = useCallback(async () => {
        const activeCooldown = readStoredCooldownSeconds();

        if (activeCooldown > 0) {
            setCooldownSeconds(activeCooldown);
            setRemaining(0);
            setLoading(false);

            return;
        }

        setLoading(true);
        setError(null);
        setStatus('pending');

        const result = await requestQrSession();
        applyFetchResult(result);
    }, [applyFetchResult]);

    useEffect(() => {
        if (initialCooldown > 0) {
            return;
        }

        let cancelled = false;

        void requestQrSession().then((result) => {
            if (!cancelled) {
                applyFetchResult(result);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [applyFetchResult, initialCooldown]);

    useEffect(() => {
        if (cooldownSeconds <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setCooldownSeconds((prev) => {
                if (prev <= 1) {
                    writeStoredCooldownSeconds(0);
                    setRemaining(MAX_QR_ATTEMPTS);
                    setError(null);

                    return 0;
                }

                return prev - 1;
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [cooldownSeconds]);

    useEffect(() => {
        if (!session || status === 'approved' || status === 'expired' || status === 'consumed' || status === 'invalid') {
            return;
        }

        const interval = window.setInterval(async () => {
            try {
                const response = await fetch(`/qr-login/status/${encodeURIComponent(session.token)}`, {
                    credentials: 'same-origin',
                    headers: { Accept: 'application/json' },
                });

                if (!response.ok) {
                    setStatus('expired');

                    return;
                }

                const data = (await response.json()) as { status: QrPollStatus; redirect?: string };
                setStatus(data.status);

                if (data.status === 'approved') {
                    window.location.assign(data.redirect ?? '/dashboard');
                }
            } catch {
                // Ignore transient polling errors
            }
        }, 2000);

        return () => window.clearInterval(interval);
    }, [session, status]);

    const isCooldown = cooldownSeconds > 0;
    const statusTone = isCooldown && !session ? 'alert' : status === 'scanned' || status === 'approved' ? 'ok' : status === 'expired' || status === 'invalid' ? 'alert' : 'warn';
    const statusLabel =
        isCooldown && !session
            ? `COOLDOWN // ${formatCountdown(cooldownSeconds)}`
            : status === 'scanned'
              ? 'SCANNED // APPROVE ON PHONE'
              : status === 'approved'
                ? 'AUTHORIZED // REDIRECTING'
                : status === 'expired' || status === 'invalid'
                  ? 'EXPIRED // REGENERATE'
                  : 'AWAITING MOBILE SCAN';

    return (
        <div
            className="flex flex-col items-center gap-4 p-5 text-center"
            style={{
                border: '1px solid var(--eu-border)',
                background: 'var(--eu-surface-2)',
            }}
        >
            <div className="flex w-full items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--eu-accent)', fontFamily: 'var(--eva-telop), sans-serif' }}>
                    <QrCode className="size-4" />
                    QR Mobile Auth
                </span>
                <EvaStatusPlate tone={statusTone} label={statusLabel} live={!isCooldown && (status === 'pending' || status === 'scanned')} />
            </div>

            {loading ? (
                <div className="flex size-[228px] items-center justify-center border border-[var(--eu-border-soft)] bg-[var(--eu-bg)] text-xs" style={{ color: 'var(--eu-muted)' }}>
                    Generating QR token...
                </div>
            ) : isCooldown && !session ? (
                <div className="flex size-[228px] flex-col items-center justify-center gap-2 border border-[var(--eu-alert)] bg-[var(--eu-bg)] p-4 text-xs" style={{ color: 'var(--eu-alert)' }}>
                    <Clock className="size-6" />
                    <span className="font-mono font-bold uppercase">QR Limit Reached</span>
                    <span className="font-mono text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                        Wait {formatCountdown(cooldownSeconds)} before generating a new QR.
                    </span>
                </div>
            ) : error ? (
                <div className="flex size-[228px] flex-col items-center justify-center gap-3 border border-[var(--eu-alert)] bg-[var(--eu-bg)] p-4 text-xs" style={{ color: 'var(--eu-alert)' }}>
                    <span>{error}</span>
                    <EvaButton type="button" variant="monolith" size="sm" onClick={() => void createSession()} disabled={isCooldown}>
                        <RefreshCw className="size-3.5" />
                        {isCooldown ? `Wait ${formatCountdown(cooldownSeconds)}` : 'Retry'}
                    </EvaButton>
                </div>
            ) : (
                session && (
                    <div className="relative bg-white p-2" style={{ border: '2px solid var(--eu-accent)' }}>
                        {/* are svg to send a qrcode iamge */}
                        <div className="[&>svg]:block [&>svg]:size-[212px]" dangerouslySetInnerHTML={{ __html: session.qr_svg }} />
                        {(status === 'expired' || status === 'invalid') && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/85 p-4 text-xs text-white">
                                <span className="font-mono uppercase">QR Expired</span>
                                <EvaButton type="button" variant="primary" size="sm" onClick={() => void createSession()} disabled={isCooldown}>
                                    <RefreshCw className="size-3.5" />
                                    {isCooldown ? `Wait ${formatCountdown(cooldownSeconds)}` : 'Refresh QR'}
                                </EvaButton>
                            </div>
                        )}
                    </div>
                )
            )}

            <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-mono), monospace' }}>
                <Smartphone className="size-3.5 shrink-0" style={{ color: 'var(--eu-accent)' }} />
                Scan with your Flutter app, then confirm biometric &amp; password.
            </p>

            <div
                className="flex w-full flex-col gap-1.5 px-3 py-2 text-left text-[11px]"
                style={{
                    border: '1px solid var(--eu-border-soft)',
                    background: 'var(--eu-bg)',
                    fontFamily: 'var(--eva-mono), monospace',
                }}
            >
                <div className="flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--eu-muted)' }}>CURRENT API</span>
                    <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-semibold" style={{ color: 'var(--eu-accent)' }}>
                            {session?.api_url ?? apiUrl ?? `${window.location.origin}/api`}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                const resolvedApi = session?.api_url ?? apiUrl ?? `${window.location.origin}/api`;
                                void navigator.clipboard?.writeText(resolvedApi);
                                toast.success('API URL copied');
                            }}
                            aria-label="Copy API URL"
                            className="shrink-0 p-0.5 hover:opacity-80"
                            style={{ color: 'var(--eu-muted)' }}
                        >
                            <Copy className="size-3" />
                        </button>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--eu-muted)' }}>CURRENT IP</span>
                    <span className="font-semibold" style={{ color: 'var(--eu-ink)' }}>
                        {session?.server_ip ?? serverIp ?? window.location.hostname}
                    </span>
                </div>
            </div>

            <div className="flex w-full items-center justify-between gap-3">
                <span className="font-mono text-[11px] tracking-wider uppercase" style={{ color: remaining === 0 || isCooldown ? 'var(--eu-alert)' : 'var(--eu-muted)' }}>
                    {isCooldown ? `WAIT ${formatCountdown(cooldownSeconds)}` : `${remaining} / ${MAX_QR_ATTEMPTS} LEFT`}
                </span>
                <EvaButton type="button" variant="monolith" size="sm" onClick={() => void createSession()} disabled={loading || isCooldown}>
                    {isCooldown ? <Clock className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                    {isCooldown ? `Wait ${formatCountdown(cooldownSeconds)}` : 'Regenerate QR'}
                </EvaButton>
            </div>
        </div>
    );
}
