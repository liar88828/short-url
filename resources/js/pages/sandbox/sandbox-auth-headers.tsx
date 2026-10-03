import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KeyIcon, ShieldCheckIcon } from 'lucide-react';

export interface SandboxAuthHeadersProps {
    token: string;
    setToken: (token: string) => void;
    selectedItem?: { short_token?: string } | null;
    className?: string;
}

export function SandboxAuthHeaders({
    token,
    setToken,
    selectedItem,
    className = '',
}: SandboxAuthHeadersProps) {
    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                    <Label htmlFor="auth-token" className="text-xs flex items-center gap-1.5">
                        <KeyIcon className="h-3.5 w-3.5 text-primary" />
                        Authorization Bearer Token (short_token)
                    </Label>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <ShieldCheckIcon className="h-3 w-3 text-emerald-500" />
                        Divalidasi oleh middleware gateway
                    </span>
                </div>
                <Input
                    id="auth-token"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Masukkan short_token..."
                    className="font-mono text-xs"
                />
            </div>

            {/* Quick Token Presets */}
            <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-xs text-muted-foreground">Tes Cepat:</span>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                        if (selectedItem?.short_token) {
                            setToken(selectedItem.short_token);
                        }
                    }}
                >
                    Gunakan Token Asli
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setToken('invalid_token_sample_123')}
                >
                    Tes Token Salah (401)
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setToken('')}
                >
                    Kosongkan Token (401)
                </Button>
            </div>
        </div>
    );
}
