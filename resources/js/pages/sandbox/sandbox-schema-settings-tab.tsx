import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';

interface SandboxSchemaSettingsTabProps
{
    shortCode: string;
    cleanSubPath: string;
}

export const SandboxSchemaSettingsTab: React.FC<SandboxSchemaSettingsTabProps> = ( {
    shortCode,
    cleanSubPath,
} ) =>
{
    const { form, setFormField } = useSandboxSchemaFormStore();
    return (
        <div className="flex flex-col gap-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="mock-status" className="text-xs">
                        Mock HTTP Status Code
                    </Label>
                    <Input
                        id="mock-status"
                        type="number"
                        value={ form.mockStatusCode }
                        onChange={ ( e ) => setFormField( 'mockStatusCode', parseInt( e.target.value ) || 200 ) }
                        className="font-mono text-xs"
                        min={ 100 }
                        max={ 599 }
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="schema-label" className="text-xs">
                        Label / Nama Skema
                    </Label>
                    <Input
                        id="schema-label"
                        type="text"
                        value={ form.schemaLabel }
                        onChange={ ( e ) => setFormField( 'schemaLabel', e.target.value ) }
                        placeholder="Contoh: Master Program Studi"
                        className="text-xs"
                    />
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="schema-notes" className="text-xs">
                    Catatan / Dokumentasi Endpoint (Opsional)
                </Label>
                <textarea
                    id="schema-notes"
                    rows={ 3 }
                    value={ form.schemaNotes }
                    onChange={ ( e ) => setFormField( 'schemaNotes', e.target.value ) }
                    className="text-xs bg-background border rounded-md p-2.5 focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Tambahkan catatan mengenai skema atau response ini..."
                />
            </div>

            {/* Switches / Checkboxes */ }
            <div className="rounded-lg border p-4 bg-muted/20 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                    <Checkbox
                        id="is-mock-enabled"
                        checked={ form.isMockEnabled }
                        onCheckedChange={ ( checked ) => setFormField( 'isMockEnabled', Boolean( checked ) ) }
                        className="mt-0.5"
                    />
                    <div className="flex flex-col">
                        <Label htmlFor="is-mock-enabled" className="text-xs font-semibold cursor-pointer">
                            Aktifkan Mock Response Langsung pada Gateway
                        </Label>
                        <span className="text-[11px] text-muted-foreground">
                            Jika dicentang, request ke <code className="font-mono text-primary">/{ shortCode }/{ cleanSubPath }</code> akan langsung merespons dengan data mock di atas tanpa mem-forward ke server backend asli.
                        </span>
                    </div>
                </div>

                <div className="flex items-start gap-3 border-t pt-3">
                    <Checkbox
                        id="is-validated"
                        checked={ form.isValidated }
                        onCheckedChange={ ( checked ) => setFormField( 'isValidated', Boolean( checked ) ) }
                        className="mt-0.5"
                    />
                    <div className="flex flex-col">
                        <Label htmlFor="is-validated" className="text-xs font-semibold cursor-pointer">
                            Validasi &amp; Setujui Skema Ini
                        </Label>
                        <span className="text-[11px] text-muted-foreground">
                            Menandai skema ini sebagai tervalidasi oleh akun admin Anda saat ini agar siap dijadikan mock resmi.
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
