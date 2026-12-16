import { EvaButton } from '@/components/evangelion/button';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { KeyIcon, ShieldCheckIcon } from 'lucide-react';

export interface SandboxAuthHeadersProps {
    token: string;
    setToken: (token: string) => void;
    selectedItem?: { short_token?: string } | null;
    className?: string;
}

export function SandboxAuthHeaders({ token, setToken, selectedItem, className = '' }: SandboxAuthHeadersProps) {
    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                    <Label htmlFor="auth-token" className="flex items-center gap-1.5 text-xs">
                        <KeyIcon className="h-3.5 w-3.5 text-primary" />
                        Authorization Bearer Token (short_token)
                    </Label>
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <ShieldCheckIcon className="h-3 w-3 text-emerald-500" />
                        Divalidasi oleh middleware gateway
                    </span>
                </div>
                <EvaInput id="auth-token" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Masukkan short_token..." className="font-mono text-xs" />
            </div>

            {/* Quick Token Presets */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-muted-foreground">Tes Cepat:</span>
                <EvaButton
                    type="button"
                    variant="monolith"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                        if (selectedItem?.short_token) {
                            setToken(selectedItem.short_token);
                        }
                    }}
                >
                    Gunakan Token Asli
                </EvaButton>
                <EvaButton type="button" variant="monolith" size="sm" className="h-7 text-xs" onClick={() => setToken('invalid_token_sample_123')}>
                    Tes Token Salah (401)
                </EvaButton>
                <EvaButton type="button" variant="monolith" size="sm" className="h-7 text-xs" onClick={() => setToken('')}>
                    Kosongkan Token (401)
                </EvaButton>
            </div>
        </div>
    );
}
