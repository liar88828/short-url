import { Head, usePage } from '@inertiajs/react';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { Separator } from '@/components/ui/separator';
import type { User } from '@/types';

type ScopeItem = {
    id: string;
    description: string;
};

type Props = {
    client: {
        id: string;
        name: string;
    };
    scopes: ScopeItem[];
    request: {
        state: string;
    };
    authToken: string;
    csrfToken: string;
};

export default function OAuthAuthorize({ client, scopes, request, authToken, csrfToken }: Props) {
    const page = usePage<{ auth: { user: User } }>();
    const user = page.props.auth.user;

    return (
        <>
            <Head title={`Authorize ${client.name}`} />

            <div className="flex flex-col gap-5">
                <div className="flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                    <h1 className="text-xl font-semibold tracking-tight">Authorization Request</h1>
                    <p className="text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground">{client.name}</span> is requesting permission to access your account.
                    </p>
                </div>

                <div className="rounded-lg border bg-muted/40 px-3.5 py-2.5 text-sm">
                    <div className="text-xs text-muted-foreground">Signed in as</div>
                    <div className="font-medium text-foreground">{user.name}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                </div>

                {scopes.length > 0 && (
                    <div className="flex flex-col gap-2.5">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Requested permissions</p>
                        <ul className="flex flex-col gap-2 rounded-lg border p-3">
                            {scopes.map((scope) => (
                                <li key={scope.id} className="flex items-start gap-2.5 text-sm">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <div className="flex flex-col gap-0.5">
                                        <span className="font-medium text-foreground">{scope.description}</span>
                                        <EvaBadge variant="monolith" className="w-fit font-mono text-[10px]">
                                            {scope.id}
                                        </EvaBadge>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <Separator />

                <div className="flex flex-col gap-2.5">
                    <form method="post" action="/oauth/authorize" className="w-full">
                        <input type="hidden" name="_token" value={csrfToken} />
                        <input type="hidden" name="state" value={request.state} />
                        <input type="hidden" name="client_id" value={client.id} />
                        <input type="hidden" name="auth_token" value={authToken} />
                        <EvaButton type="submit" variant="primary" className="w-full">
                            <CheckCircle2 data-icon="inline-start" />
                            Authorize {client.name}
                        </EvaButton>
                    </form>

                    <form method="post" action="/oauth/authorize" className="w-full">
                        <input type="hidden" name="_method" value="DELETE" />
                        <input type="hidden" name="_token" value={csrfToken} />
                        <input type="hidden" name="state" value={request.state} />
                        <input type="hidden" name="client_id" value={client.id} />
                        <input type="hidden" name="auth_token" value={authToken} />
                        <EvaButton type="submit" variant="monolith" className="w-full">
                            <XCircle data-icon="inline-start" />
                            Cancel
                        </EvaButton>
                    </form>
                </div>
            </div>
        </>
    );
}
