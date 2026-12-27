import { Clock, RefreshCw, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EvaButton } from '@/components/evangelion/button';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Spinner } from '@/components/ui/spinner';
import { formatCountdown } from '@/lib/formater';
import { readStoredCooldownSeconds, readXsrfToken, writeStoredCooldownSeconds } from '@/lib/utils';

const MAX_RELOAD_ATTEMPTS = 5;
const RELOAD_COOLDOWN_STORAGE_KEY = 'eva_login_challenge_cooldown_until';

export type LoginChallengeState = {
    token: string;
    number: number;
    expiresAt: string;
};

type LoginChallengePanelProps = {
    challenge: LoginChallengeState;
    onChallengeChange: (challenge: LoginChallengeState) => void;
    onCancel: (errorMessage?: string) => void;
    onApproved?: (redirect: string) => void;
};

export function LoginChallengePanel({ challenge, onChallengeChange, onCancel, onApproved }: LoginChallengePanelProps) {
    const [initialCooldown] = useState<number>(() => readStoredCooldownSeconds(RELOAD_COOLDOWN_STORAGE_KEY));
    const [reloading, setReloading] = useState(false);
    const [remaining, setRemaining] = useState<number>(initialCooldown > 0 ? 0 : MAX_RELOAD_ATTEMPTS);
    const [cooldownSeconds, setCooldownSeconds] = useState<number>(initialCooldown);

    useEffect(() => {
        if (cooldownSeconds <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setCooldownSeconds((prev) => {
                if (prev <= 1) {
                    writeStoredCooldownSeconds(RELOAD_COOLDOWN_STORAGE_KEY, 0);
                    setRemaining(MAX_RELOAD_ATTEMPTS);

                    return 0;
                }

                return prev - 1;
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [cooldownSeconds]);

    useEffect(() => {
        let cancelled = false;
        const timer = window.setInterval(async () => {
            try {
                const response = await fetch(`/login-challenge/status/${encodeURIComponent(challenge.token)}`, {
                    credentials: 'same-origin',
                    headers: { Accept: 'application/json' },
                });
                const data = (await response.json().catch(() => ({}))) as { status?: string; redirect?: string };

                if (cancelled) {
                    return;
                }

                if (data.status === 'approved') {
                    toast.success('Sign-in approved. Entering portal...');
                    const target = data.redirect ?? '/dashboard';

                    if (onApproved) {
                        onApproved(target);
                    } else {
                        window.location.href = target;
                    }

                    return;
                }

                if (data.status === 'rejected') {
                    const message = 'Sign-in request was denied or wrong number selected on mobile.';
                    toast.error(message);
                    onCancel(message);

                    return;
                }

                if (data.status === 'expired' || data.status === 'invalid' || response.status === 404) {
                    const message = 'Verification expired. Please sign in again.';
                    toast.error(message);
                    onCancel(message);
                }
            } catch {
                // Keep polling on transient network errors.
            }
        }, 2000);

        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [challenge.token, onApproved, onCancel]);

    async function handleResendChallenge() {
        const activeCooldown = readStoredCooldownSeconds(RELOAD_COOLDOWN_STORAGE_KEY);

        if (activeCooldown > 0) {
            setCooldownSeconds(activeCooldown);
            setRemaining(0);
            toast.error(`Reload limit reached. Wait ${formatCountdown(activeCooldown)}.`);

            return;
        }

        if (reloading) {
            toast.info('Reloading challenge number. Please wait.');

            return;
        }

        setReloading(true);

        try {
            const response = await fetch('/login-challenge/resend', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': readXsrfToken(),
                },
                body: JSON.stringify({ token: challenge.token }),
            });

            const data = (await response.json().catch(() => ({}))) as {
                token?: string;
                number?: number;
                expires_at?: string;
                remaining?: number;
                retry_after?: number;
                message?: string;
            };

            if (response.status === 429) {
                const retryAfter = Math.max(1, data.retry_after ?? 300);
                writeStoredCooldownSeconds(RELOAD_COOLDOWN_STORAGE_KEY, retryAfter);
                setCooldownSeconds(retryAfter);
                setRemaining(0);
                toast.error(data.message ?? 'Reload limit reached. Please wait 5 minutes.');

                return;
            }

            if (!response.ok) {
                const message = data.message ?? 'Challenge expired. Please sign in again.';
                toast.error(message);
                onCancel(message);

                return;
            }

            if (data.token && typeof data.number === 'number') {
                onChallengeChange({
                    token: data.token,
                    number: data.number,
                    expiresAt: data.expires_at ?? '',
                });

                if (typeof data.remaining === 'number') {
                    setRemaining(data.remaining);
                }

                writeStoredCooldownSeconds(RELOAD_COOLDOWN_STORAGE_KEY, 0);
                setCooldownSeconds(0);
                toast.success(`New number generated: tap ${data.number} on your mobile app.`);
            }
        } catch {
            toast.error('Unable to reach authentication server.');
        } finally {
            setReloading(false);
        }
    }

    const isCooldown = cooldownSeconds > 0;

    return (
        <div className="flex flex-col items-center gap-4 py-2 text-center">
            <EvaStatusPlate tone="warn" label="MOBILE APPROVAL" labelJp="端末承認" live />

            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--eu-muted)' }}>
                <Smartphone className="size-4" style={{ color: 'var(--eu-accent)' }} />
                <span>Open the mobile app notification and tap this number:</span>
            </div>

            <div
                className="flex size-24 items-center justify-center text-4xl font-extrabold tracking-wider"
                style={{
                    border: '2px solid var(--eu-accent)',
                    background: 'var(--eu-surface-2)',
                    color: 'var(--eu-accent)',
                    fontFamily: 'var(--eva-mono), monospace',
                    boxShadow: 'var(--eu-glow)',
                }}
            >
                {challenge.number}
            </div>

            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--eu-muted)' }}>
                <Spinner />
                <span>Waiting for approval on your mobile device...</span>
            </div>

            <div className="flex w-full items-center justify-between gap-3 pt-1">
                <span className="font-mono text-[11px] tracking-wider uppercase" style={{ color: remaining === 0 || isCooldown ? 'var(--eu-alert)' : 'var(--eu-muted)' }}>
                    {isCooldown ? `WAIT ${formatCountdown(cooldownSeconds)}` : `${remaining} / ${MAX_RELOAD_ATTEMPTS} LEFT`}
                </span>
                <EvaButton type="button" variant="primary" size="sm" onClick={() => void handleResendChallenge()} disabled={reloading || isCooldown}>
                    {isCooldown ? <Clock className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                    {isCooldown ? `Wait ${formatCountdown(cooldownSeconds)}` : reloading ? 'Reloading...' : 'Reload Number'}
                </EvaButton>
            </div>

            <EvaButton type="button" variant="monolith" className="w-full justify-center" onClick={() => onCancel()}>
                Cancel &amp; use another account
            </EvaButton>
        </div>
    );
}
