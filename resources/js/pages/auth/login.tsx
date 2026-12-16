import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInput } from '@/components/evangelion/input';
import { EvaShell } from '@/components/evangelion/shell';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EVA_THEMES } from '@/components/evangelion/theme';
import type { EvaTheme } from '@/components/evangelion/theme';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import { Spinner } from '@/components/ui/spinner';
import { home, register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const [evaTheme, setEvaTheme] = useState<EvaTheme>('original');
    const [showPassword, setShowPassword] = useState(false);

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

                            <Form {...store.form()} resetOnSuccess={['password']} className="flex flex-col gap-5">
                                {({ processing, errors }) => (
                                    <>
                                        <div className="eu-field">
                                            <label htmlFor="email" className="eu-field-label">
                                                Email address
                                            </label>
                                            <EvaInput
                                                id="email"
                                                type="email"
                                                name="email"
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
                                            <input id="remember" type="checkbox" name="remember" tabIndex={3} className="eu-input size-4 accent-[var(--eu-accent)]" />
                                            <span className="tracking-wider uppercase" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-telop), sans-serif' }}>
                                                Remember session
                                            </span>
                                        </label>

                                        <button type="submit" className="eu-btn w-full justify-center py-2.5" data-variant="primary" tabIndex={4} disabled={processing} data-test="login-button">
                                            {processing && <Spinner />}
                                            Authenticate
                                        </button>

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
                                    </>
                                )}
                            </Form>
                        </div>
                    </main>
                </div>
            </EvaShell>
        </>
    );
}
