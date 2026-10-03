import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { FileCodeIcon, SparklesIcon } from 'lucide-react';
import { toast } from 'sonner';

export interface JsonSchemaTabProps {
    generatedSchemaJson: string;
    setGeneratedSchemaJson: (value: string) => void;
    className?: string;
}

export function JsonSchemaTab({
    generatedSchemaJson,
    setGeneratedSchemaJson,
    className = '',
}: JsonSchemaTabProps) {
    function handleFormatJson() {
        if (!generatedSchemaJson.trim()) {
            return;
        }

        try {
            const parsed = JSON.parse(generatedSchemaJson);
            setGeneratedSchemaJson(JSON.stringify(parsed, null, 2));
            toast.success('Format JSON Schema berhasil.');
        } catch {
            toast.error('JSON Schema tidak valid.');
        }
    }

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <FileCodeIcon className="h-3.5 w-3.5 text-primary" />
                    JSON Schema (Draft-07)
                </Label>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={handleFormatJson}
                    >
                        <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                        Format JSON
                    </Button>
                    <CopyButton text={generatedSchemaJson} label="Salin Schema" />
                </div>
            </div>
            <textarea
                value={generatedSchemaJson}
                onChange={(e) => setGeneratedSchemaJson(e.target.value)}
                rows={14}
                className="w-full font-mono text-xs p-3 rounded-lg border bg-zinc-950 text-zinc-200 dark:bg-zinc-900 leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="{\n  &quot;$schema&quot;: &quot;http://json-schema.org/draft-07/schema#&quot;,\n  ...\n}"
            />
            <p className="text-[11px] text-muted-foreground">
                Schema ini otomatis mendeteksi tipe data, properti required, pola format (email, uuid, date-time, uri, ip), dan struktur array item.
            </p>
        </div>
    );
}
