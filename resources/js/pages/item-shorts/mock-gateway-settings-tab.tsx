import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

export interface MockGatewaySettingsTabProps {
    schemaMethod: string;
    setSchemaMethod: (method: string) => void;
    schemaSubPath: string;
    setSchemaSubPath: (subPath: string) => void;
    mockStatusCode: number;
    setMockStatusCode: (code: number) => void;
    schemaLabel: string;
    setSchemaLabel: (label: string) => void;
    schemaNotes: string;
    setSchemaNotes: (notes: string) => void;
    isMockEnabled: boolean;
    setIsMockEnabled: (enabled: boolean) => void;
    isValidated: boolean;
    setIsValidated: (validated: boolean) => void;
    className?: string;
}

export function MockGatewaySettingsTab({
    schemaMethod,
    setSchemaMethod,
    schemaSubPath,
    setSchemaSubPath,
    mockStatusCode,
    setMockStatusCode,
    schemaLabel,
    setSchemaLabel,
    schemaNotes,
    setSchemaNotes,
    isMockEnabled,
    setIsMockEnabled,
    isValidated,
    setIsValidated,
    className = '',
}: MockGatewaySettingsTabProps) {
    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">HTTP Method</Label>
                    <select
                        value={schemaMethod}
                        onChange={(e) => setSchemaMethod(e.target.value)}
                        className="h-9 px-3 rounded-md border bg-background text-xs font-mono"
                    >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="PATCH">PATCH</option>
                        <option value="DELETE">DELETE</option>
                    </select>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">Sub Path</Label>
                    <Input
                        value={schemaSubPath}
                        onChange={(e) => setSchemaSubPath(e.target.value)}
                        placeholder="contoh: master-program-studi atau users"
                        className="h-9 text-xs font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">HTTP Mock Status Code</Label>
                    <Input
                        type="number"
                        value={mockStatusCode}
                        onChange={(e) => setMockStatusCode(parseInt(e.target.value) || 200)}
                        className="h-9 text-xs font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">Label Schema</Label>
                    <Input
                        value={schemaLabel}
                        onChange={(e) => setSchemaLabel(e.target.value)}
                        placeholder="Nama / label deskriptif schema"
                        className="h-9 text-xs"
                    />
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Catatan Tambahan</Label>
                <textarea
                    value={schemaNotes}
                    onChange={(e) => setSchemaNotes(e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2.5 rounded-md border bg-background"
                    placeholder="Catatan mengenai schema atau mock API ini..."
                />
            </div>

            <div className="space-y-3 pt-2 border-t">
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="modal-is-mock-enabled"
                        checked={isMockEnabled}
                        onCheckedChange={(checked) => setIsMockEnabled(Boolean(checked))}
                    />
                    <label htmlFor="modal-is-mock-enabled" className="text-xs font-medium cursor-pointer">
                        Aktifkan Mock Mode pada Gateway (Langsung kirim respon mock tanpa meneruskan ke backend asli)
                    </label>
                </div>

                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="modal-is-validated"
                        checked={isValidated}
                        onCheckedChange={(checked) => setIsValidated(Boolean(checked))}
                    />
                    <label htmlFor="modal-is-validated" className="text-xs font-medium cursor-pointer">
                        Tandai Terverifikasi / Validated (Diperlukan agar mock gateway siap disajikan)
                    </label>
                </div>
            </div>
        </div>
    );
}
