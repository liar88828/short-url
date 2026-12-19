import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { CredentialsLoginPanel } from '@/components/credentials-login-panel';
import { EvaShell } from '@/components/evangelion/shell';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EVA_THEMES } from '@/components/evangelion/theme';
import type { EvaTheme } from '@/components/evangelion/theme';
import PasskeyVerify from '@/components/passkey-verify';
import { QrLoginPanel } from '@/components/qr-login-panel';
import { home } from '@/routes';

type Props = {
    status?: string;
    canResetPassword: boolean;
    apiUrl?: string;
    serverIp?: string;
};

export default function Login({ status, canResetPassword, apiUrl, serverIp }: Props) {
    const [evaTheme, setEvaTheme] = useState<EvaTheme>('original');
    const [authMode, setAuthMode] = useState<'credentials' | 'qr'>('credentials');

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
                            className="w-full max-w-md p-6 sm:p-8"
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
                                <PasskeyVerify />
                            </div>

                            <div className="eu-seg mb-5 grid w-full grid-cols-2" role="group" aria-label="Authentication method">
                                <button type="button" className="eu-seg-item justify-center" data-selected={authMode === 'credentials' ? '' : undefined} onClick={() => setAuthMode('credentials')}>
                                    Credentials
                                </button>
                                <button type="button" className="eu-seg-item justify-center" data-selected={authMode === 'qr' ? '' : undefined} onClick={() => setAuthMode('qr')}>
                                    QR Mobile
                                </button>
                            </div>

                            {authMode === 'qr' ? <QrLoginPanel apiUrl={apiUrl} serverIp={serverIp} /> : <CredentialsLoginPanel canResetPassword={canResetPassword} />}
                        </div>
                    </main>
                </div>
            </EvaShell>
        </>
    );
}
