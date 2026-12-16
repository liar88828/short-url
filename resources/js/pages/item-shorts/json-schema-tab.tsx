import { EvaButton } from '@/components/evangelion/button';
import { EvaTextarea } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { FileCodeIcon, SparklesIcon } from 'lucide-react';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';

export interface JsonSchemaTabProps {
    className?: string;
}

export function JsonSchemaTab({ className = '' }: JsonSchemaTabProps) {
    const { generatedSchemaJson, setGeneratedSchemaJson, formatGeneratedSchemaJson } = useSchemaFormStore();

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5 text-xs font-semibold">
                    <FileCodeIcon className="h-3.5 w-3.5 text-primary" />
                    JSON Schema (Draft-07)
                </Label>
                <div className="flex items-center gap-2">
                    <EvaButton type="button" variant="monolith" size="sm" className="h-6 text-xs" onClick={formatGeneratedSchemaJson}>
                        <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                        Format JSON
                    </EvaButton>
                    <CopyButton text={generatedSchemaJson} label="Salin Schema" />
                </div>
            </div>
            <EvaTextarea
                value={generatedSchemaJson}
                onChange={(e) => setGeneratedSchemaJson(e.target.value)}
                rows={14}
                className="leading-relaxed"
                placeholder='{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  ...\n}'
            />
            <p className="text-[11px] text-muted-foreground">Schema ini otomatis mendeteksi tipe data, properti required, pola format (email, uuid, date-time, uri, ip), dan struktur array item.</p>
        </div>
    );
}
