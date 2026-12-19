import { Link } from '@inertiajs/react';
import { Eye, EyeOff, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput } from '@/components/evangelion/input';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import InputError from '@/components/input-error';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { request } from '@/routes/password';

type CredentialsLoginPanelProps = {
    canResetPassword: boolean;
};

type ChallengeState = {
    token: string;
    number: number;
    expiresAt: string;
};

function readXsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export function CredentialsLoginPanel({ canResetPassword }: CredentialsLoginPanelProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
    const [challenge, setChallenge] = useState<ChallengeState | null>(null);
    const [challengeError, setChallengeError] = useState<string | null>(null);

    useEffect(() => {
        if (!challenge) {
            return;
        }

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
                    toast.success('Sign-in approved. Redirecting...');
                    window.location.href = data.redirect ?? '/dashboard';

                    return;
                }

                if (data.status === 'rejected') {
                    const message = 'Sign-in request was denied or wrong number selected on mobile.';
                    setChallenge(null);
                    setChallengeError(message);
                    toast.error(message);

                    return;
                }

                if (data.status === 'expired' || data.status === 'invalid' || response.status === 404) {
                    const message = 'Verification expired. Please sign in again.';
                    setChallenge(null);
                    setChallengeError(message);
                    toast.error(message);
                }
            } catch {
                // Keep polling on transient network errors.
            }
        }, 2000);

        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [challenge]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (processing) {
            toast.info('Authentication is already in progress. Please wait.');

            return;
        }

        setProcessing(true);
        setErrors({});
        setChallengeError(null);

        try {
            const response = await fetch('/login-challenge', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': readXsrfToken(),
                },
                body: JSON.stringify({ email, password, remember }),
            });

            const data = (await response.json().catch(() => ({}))) as {
                token?: string;
                number?: number;
                expires_at?: string;
                message?: string;
                errors?: { email?: string[]; password?: string[] };
            };

            if (!response.ok) {
                const emailError = data.errors?.email?.[0] ?? (response.status !== 422 ? data.message : undefined);
                const passwordError = data.errors?.password?.[0];
                setErrors({
                    email: emailError,
                    password: passwordError,
                });
                toast.error(emailError ?? passwordError ?? 'Authentication failed. Please check your credentials.');

                return;
            }

            if (data.token && typeof data.number === 'number') {
                setPassword('');
                setChallenge({
                    token: data.token,
                    number: data.number,
                    expiresAt: data.expires_at ?? '',
                });
                toast.info(`Open your mobile app and tap ${data.number} to approve sign-in.`);
            }
        } catch {
            const message = 'Unable to reach authentication server.';
            setErrors({ email: message });
            toast.error(message);
        } finally {
            setProcessing(false);
        }
    }

    if (challenge) {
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

                <EvaButton type="button" variant="monolith" className="mt-2 w-full justify-center" onClick={() => setChallenge(null)}>
                    Cancel &amp; use another account
                </EvaButton>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {challengeError && (
                <div
                    className="px-3 py-2 text-xs font-medium"
                    style={{
                        border: '1px solid var(--eu-danger, #ef4444)',
                        background: 'var(--eu-surface-2)',
                        color: 'var(--eu-danger, #ef4444)',
                    }}
                >
                    {challengeError}
                </div>
            )}

            <div className="eu-field">
                <label htmlFor="email" className="eu-field-label">
                    Email address
                </label>
                <EvaInput
                    id="email"
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    tabIndex={1}
                    autoComplete="email"
                    placeholder="operator@domain.test"
                    className="h-10 text-sm"
                />
                <InputError message={errors.email} />
            </div>

            <div className="eu-field">
                <div className="flex items-center justify-between gap-2">
                    <label htmlFor="password" className="eu-field-label">
                        Password
                    </label>
                    {canResetPassword && (
                        <Link
                            href={request()}
                            tabIndex={5}
                            className="text-xs tracking-wider uppercase underline-offset-4 hover:underline"
                            style={{ color: 'var(--eu-accent)', fontFamily: 'var(--eva-mono), monospace' }}
                        >
                            Forgot password?
                        </Link>
                    )}
                </div>

                <div className="eu-input-group">
                    <EvaInput
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        tabIndex={2}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="h-10 border-0 text-sm"
                    />
                    <EvaButton
                        type="button"
                        variant="monolith"
                        size="icon"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="h-10 border-0 border-l border-[var(--eu-border-soft)]"
                        style={{ color: 'var(--eu-muted)' }}
                    >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </EvaButton>
                </div>
                <InputError message={errors.password} />
            </div>

            <label htmlFor="remember" className="flex cursor-pointer items-center gap-2.5 text-xs">
                <EvaCheckbox id="remember" name="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} tabIndex={3} />
                <span className="tracking-wider uppercase" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-telop), sans-serif' }}>
                    Remember session
                </span>
            </label>

            <EvaButton type="submit" variant="primary" className="w-full justify-center py-2.5" tabIndex={4} disabled={processing} data-test="login-button">
                {processing && <Spinner />}
                Authenticate
            </EvaButton>

            <div
                className="pt-2 text-center text-xs"
                style={{
                    borderTop: '1px solid var(--eu-border-soft)',
                    color: 'var(--eu-muted)',
                    fontFamily: 'var(--eva-geist), sans-serif',
                }}
            >
                Don&apos;t have an account?{' '}
                <Link href={register()} tabIndex={5} className="font-semibold underline underline-offset-4" style={{ color: 'var(--eu-accent)' }}>
                    Sign up
                </Link>
            </div>
        </form>
    );
}
