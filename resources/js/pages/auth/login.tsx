import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { CredentialsLoginPanel } from '@/pages/auth/credentials-login-panel';
import { EvaShell } from '@/components/evangelion/shell';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EVA_THEMES } from '@/components/evangelion/theme';
import type { EvaTheme } from '@/components/evangelion/theme';
import { LoginChallengePanel } from '@/pages/auth/login-challenge-panel';
import type { LoginChallengeState } from '@/pages/auth/login-challenge-panel';
import PasskeyVerify from '@/components/passkey-verify';
import Portal from '@/pages/auth/portal';
import { QrLoginPanel } from '@/pages/auth/qr-login-panel';
import { home } from '@/routes';

type Props = {
    status?: string;
    canResetPassword: boolean;
    apiUrl?: string;
    serverIp?: string;
};

export default function Login({ status, canResetPassword, apiUrl, serverIp }: Props) {
    const { loginPortalEnabled = true } = usePage<{ loginPortalEnabled?: boolean }>().props;
    const [evaTheme, setEvaTheme] = useState<EvaTheme>('original');
    const [authMode, setAuthMode] = useState<'credentials' | 'qr'>('credentials');
    const [challenge, setChallenge] = useState<LoginChallengeState | null>(null);
    const [challengeError, setChallengeError] = useState<string | null>(null);
    const [portalRedirect, setPortalRedirect] = useState<string | null>(null);

    function handleLoginSuccess(redirect: string) {
        if (loginPortalEnabled) {
            setPortalRedirect(redirect);

            return;
        }

        router.visit(redirect);
    }

    if (portalRedirect) {
        return <Portal autoEnter redirectTo={portalRedirect} />;
    }

    return (
        <>
            <Head title="Log in — GateAuth" />

            <EvaShell theme={evaTheme}>
                <div className="flex min-h-screen flex-col" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                    {/* Top Bar */}
                    <header
                        style={{
                            borderBottom: '1px solid var(--eu-border)',
                            background: 'var(--eu-surface)',
                        }}
                    >
                        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3">
                            <Link href={home()} className="flex items-center gap-2.5">
                                <div
                                    className="flex size-8 items-center justify-center"
                                    style={{
                                        border: '1.5px solid var(--eu-accent)',
                                        background: 'var(--eu-surface-2)',
                                        color: 'var(--eu-accent)',
                                        boxShadow: 'var(--eu-glow)',
                                    }}
                                >
                                    <ShieldCheck className="size-4" />
                                </div>
                                <span className="text-sm font-bold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                    GATEAUTH // AUTH
                                </span>
                            </Link>

                            <div className="flex items-center gap-3">
                                <div className="eu-seg" role="group" aria-label="Evangelion UI Theme">
                                    {EVA_THEMES.map((item) => (
                                        <button key={item.id} type="button" className="eu-seg-item" data-selected={evaTheme === item.id ? '' : undefined} onClick={() => setEvaTheme(item.id)}>
                                            {item.label}
                                        </button>
                                    ))}
                                </div>

                                <Link href={home()} className="eu-btn">
                                    <ArrowLeft className="size-3.5" />
                                    Home
                                </Link>
                            </div>
                        </div>
                    </header>

                    {/* Centered Auth Terminal */}
                    <main className="flex flex-1 items-center justify-center px-6 py-10">
                        <div
                            className="w-full max-w-md p-6 sm:p-8 md:max-w-4xl"
                            style={{
                                border: '1.5px solid var(--eu-border)',
                                background: 'var(--eu-surface)',
                            }}
                        >
                            <div className="mb-6 flex flex-col gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <EvaStatusPlate tone="ok" label="AUTH TERMINAL" labelJp="認証端末" live={false} />
                                    <span className="eu-badge" data-variant="blue">
                                        MAGI · ACCESS
                                    </span>
                                </div>

                                <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                                    Log in to your account
                                </h1>

                                <p className="text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    Enter your operator credentials below to access the GateAuth control plane.
                                </p>
                            </div>

                            {status && (
                                <div
                                    className="mb-5 px-3 py-2 text-xs font-medium"
                                    style={{
                                        border: '1px solid var(--eu-mint)',
                                        background: 'var(--eu-surface-2)',
                                        color: 'var(--eu-mint)',
                                        fontFamily: 'var(--eva-mono), monospace',
                                    }}
                                >
                                    {status}
                                </div>
                            )}

                            <div className="mb-4">
                                <PasskeyVerify onSuccessRedirect={handleLoginSuccess} />
                            </div>

                            <div className="mb-5 md:hidden">
                                <div className="eu-seg grid w-full grid-cols-2" role="group" aria-label="Authentication method">
                                    <button type="button" className="eu-seg-item justify-center" data-selected={authMode === 'credentials' ? '' : undefined} onClick={() => setAuthMode('credentials')}>
                                        Credentials
                                    </button>
                                    <button type="button" className="eu-seg-item justify-center" data-selected={authMode === 'qr' ? '' : undefined} onClick={() => setAuthMode('qr')}>
                                        QR Mobile
                                    </button>
                                </div>
                            </div>

                            <div className="md:grid md:grid-cols-2 md:items-stretch md:gap-8 md:border-t md:border-[var(--eu-border-soft)] md:pt-6">
                                <div className={authMode === 'credentials' ? 'flex flex-col' : 'hidden md:flex md:flex-col'}>
                                    <div className="mb-4 flex items-center justify-between gap-2">
                                        <span
                                            className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase"
                                            style={{ color: 'var(--eu-accent)', fontFamily: 'var(--eva-telop), sans-serif' }}
                                        >
                                            <KeyRound className="size-4" />
                                            Operator Credentials
                                        </span>
                                        <span className="font-mono text-[10px] tracking-widest uppercase" style={{ color: 'var(--eu-muted)' }}>
                                            PASS // 01
                                        </span>
                                    </div>

                                    <div className={!challenge ? 'block' : 'hidden'}>
                                        <CredentialsLoginPanel
                                            canResetPassword={canResetPassword}
                                            challengeError={challengeError}
                                            onClearChallengeError={() => setChallengeError(null)}
                                            onChallengeStarted={(nextChallenge) => setChallenge(nextChallenge)}
                                        />
                                    </div>
                                    {challenge && (
                                        <LoginChallengePanel
                                            challenge={challenge}
                                            onChallengeChange={setChallenge}
                                            onApproved={handleLoginSuccess}
                                            onCancel={(errorMessage) => {
                                                setChallenge(null);
                                                setChallengeError(errorMessage ?? null);
                                            }}
                                        />
                                    )}
                                </div>

                                <div
                                    className={
                                        authMode === 'qr' ? 'block md:border-l md:border-[var(--eu-border-soft)] md:pl-8' : 'hidden md:block md:border-l md:border-[var(--eu-border-soft)] md:pl-8'
                                    }
                                >
                                    <QrLoginPanel apiUrl={apiUrl} serverIp={serverIp} onApproved={handleLoginSuccess} />
                                </div>
                            </div>
                        </div>
                    </main>
                </div>
            </EvaShell>
        </>
    );
}
