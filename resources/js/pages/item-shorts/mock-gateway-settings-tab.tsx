import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';

export interface MockGatewaySettingsTabProps {
    className?: string;
}

export function MockGatewaySettingsTab({ className = '' }: MockGatewaySettingsTabProps) {
    const { form, setFormField } = useSchemaFormStore();

    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">HTTP Method</Label>
                    <select
                        value={form.schemaMethod}
                        onChange={(e) => setFormField('schemaMethod', e.target.value)}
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
                        value={form.schemaSubPath}
                        onChange={(e) => setFormField('schemaSubPath', e.target.value)}
                        placeholder="contoh: master-program-studi atau users"
                        className="h-9 text-xs font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">HTTP Mock Status Code</Label>
                    <Input
                        type="number"
                        value={form.mockStatusCode}
                        onChange={(e) => setFormField('mockStatusCode', parseInt(e.target.value) || 200)}
                        className="h-9 text-xs font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs">Label Schema</Label>
                    <Input
                        value={form.schemaLabel}
                        onChange={(e) => setFormField('schemaLabel', e.target.value)}
                        placeholder="Nama / label deskriptif schema"
                        className="h-9 text-xs"
                    />
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Catatan Tambahan</Label>
                <textarea
                    value={form.schemaNotes}
                    onChange={(e) => setFormField('schemaNotes', e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2.5 rounded-md border bg-background"
                    placeholder="Catatan mengenai schema atau mock API ini..."
                />
            </div>

            <div className="space-y-3 pt-2 border-t">
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="modal-is-mock-enabled"
                        checked={form.isMockEnabled}
                        onCheckedChange={(checked) => setFormField('isMockEnabled', Boolean(checked))}
                    />
                    <label htmlFor="modal-is-mock-enabled" className="text-xs font-medium cursor-pointer">
                        Aktifkan Mock Mode pada Gateway (Langsung kirim respon mock tanpa meneruskan ke backend asli)
                    </label>
                </div>

                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="modal-is-validated"
                        checked={form.isValidated}
                        onCheckedChange={(checked) => setFormField('isValidated', Boolean(checked))}
                    />
                    <label htmlFor="modal-is-validated" className="text-xs font-medium cursor-pointer">
                        Tandai Terverifikasi / Validated (Diperlukan agar mock gateway siap disajikan)
                    </label>
                </div>
            </div>
        </div>
    );
}
