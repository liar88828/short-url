import { Form, Link } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput } from '@/components/evangelion/input';
import InputError from '@/components/input-error';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type CredentialsLoginPanelProps = {
    canResetPassword: boolean;
};

export function CredentialsLoginPanel({ canResetPassword }: CredentialsLoginPanelProps) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <Form {...store.form()} resetOnSuccess={['password']} className="flex flex-col gap-5">
            {({ processing, errors }) => (
                <>
                    <div className="eu-field">
                        <label htmlFor="email" className="eu-field-label">
                            Email address
                        </label>
                        <EvaInput id="email" type="email" name="email" required autoFocus tabIndex={1} autoComplete="email" placeholder="operator@domain.test" className="h-10 text-sm" />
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
                        <EvaCheckbox id="remember" name="remember" tabIndex={3} />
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
                </>
            )}
        </Form>
    );
}
