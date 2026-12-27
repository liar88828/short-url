import { EvaBadge } from '@/components/evangelion/badge';
import type { EvaBadgeVariant } from '@/components/evangelion/badge';

export function MethodBadge({ method }: { method: string }) {
    const normalized = method.toUpperCase();
    const variant: EvaBadgeVariant = normalized === 'GET' ? 'blue' : normalized === 'POST' ? 'mint' : normalized === 'DELETE' ? 'emergency' : 'default';

    return <EvaBadge variant={variant}>{normalized}</EvaBadge>;
}

export function StatusBadge({ status }: { status: number | null }) {
    if (!status) {
        return <EvaBadge>UNKNOWN</EvaBadge>;
    }

    if (status >= 200 && status < 300) {
        return <EvaBadge variant="mint">{status} OK</EvaBadge>;
    }

    if (status >= 400 && status < 500) {
        return <EvaBadge>{status} CLIENT ERR</EvaBadge>;
    }

    return <EvaBadge variant="emergency">{status} ERROR</EvaBadge>;
}
