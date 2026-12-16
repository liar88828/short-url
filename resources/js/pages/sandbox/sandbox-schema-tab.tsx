import React from 'react';
import { EvaButton } from '@/components/evangelion/button';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { useSandboxSchemaJsonStore } from '@/stores/use-sandbox-schema-json-store';

export const SandboxSchemaTab: React.FC = () => {
    const { generatedSchemaJson, setGeneratedSchemaJson, formatGeneratedSchemaJson } = useSandboxSchemaJsonStore();

    return (
        <div className="flex flex-col gap-2 pt-2">
            <div className="flex items-center justify-between">
                <Label htmlFor="schema-editor" className="text-xs text-muted-foreground">
                    Format JSON Schema (Draft-07):
                </Label>
                <div className="flex items-center gap-2">
                    <EvaButton type="button" variant="monolith" size="sm" className="h-6 text-xs" onClick={formatGeneratedSchemaJson}>
                        Format JSON
                    </EvaButton>
                    <CopyButton text={generatedSchemaJson} label="Salin Schema" />
                </div>
            </div>
            <textarea
                id="schema-editor"
                rows={12}
                value={generatedSchemaJson}
                onChange={(e) => setGeneratedSchemaJson(e.target.value)}
                className="rounded-md border bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 focus:ring-2 focus:ring-primary focus:outline-none dark:bg-zinc-900"
                placeholder="{}"
            />
            <p className="text-[11px] text-muted-foreground">Skema ini otomatis dihasilkan berdasarkan tipe data respons API asli. Anda dapat menyesuaikannya sebelum menyimpan.</p>
        </div>
    );
};
