import React from 'react';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';

interface SandboxSchemaSettingsTabProps {
    shortCode: string;
    cleanSubPath: string;
}

export const SandboxSchemaSettingsTab: React.FC<SandboxSchemaSettingsTabProps> = () => {
    const { form, setFormField } = useSandboxSchemaFormStore();

    return (
        <div className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="schema-label" className="text-xs">
                    Label / Nama Skema
                </Label>
                <EvaInput
                    id="schema-label"
                    type="text"
                    value={form.schemaLabel}
                    onChange={(e) => setFormField('schemaLabel', e.target.value)}
                    placeholder="Contoh: Master Program Studi"
                    className="text-xs"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="schema-notes" className="text-xs">
                    Catatan / Dokumentasi Endpoint (Opsional)
                </Label>
                <textarea
                    id="schema-notes"
                    rows={3}
                    value={form.schemaNotes}
                    onChange={(e) => setFormField('schemaNotes', e.target.value)}
                    className="rounded-md border bg-background p-2.5 text-xs focus:ring-2 focus:ring-primary focus:outline-none"
                    placeholder="Tambahkan catatan mengenai skema atau response ini..."
                />
            </div>

            {/* Switches / Checkboxes */}
            <div className="flex flex-col gap-4 rounded-lg border bg-muted/20 p-4">
                <div className="flex items-start gap-3">
                    <EvaCheckbox id="is-validated" checked={form.isValidated} onCheckedChange={(checked) => setFormField('isValidated', Boolean(checked))} className="mt-0.5" />
                    <div className="flex flex-col">
                        <Label htmlFor="is-validated" className="cursor-pointer text-xs font-semibold">
                            Validasi &amp; Setujui Skema Ini
                        </Label>
                        <span className="text-[11px] text-muted-foreground">Menandai skema ini sebagai tervalidasi oleh akun admin Anda saat ini.</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
