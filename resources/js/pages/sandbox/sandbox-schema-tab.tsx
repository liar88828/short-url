import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { toast } from 'sonner';

interface SandboxSchemaTabProps
{
    generatedSchemaJson: string;
    setGeneratedSchemaJson: ( value: string ) => void;
}

export const SandboxSchemaTab: React.FC<SandboxSchemaTabProps> = ( {
    generatedSchemaJson,
    setGeneratedSchemaJson,
} ) =>
{
    const handleFormatJson = () =>
    {
        try
        {
            setGeneratedSchemaJson(
                JSON.stringify( JSON.parse( generatedSchemaJson ), null, 2 )
            );
            toast.success( 'JSON Schema berhasil diformat.' );
        }
        catch
        {
            toast.error( 'JSON Schema tidak valid' );
        }
    };

    return (
        <div className="flex flex-col gap-2 pt-2">
            <div className="flex items-center justify-between">
                <Label htmlFor="schema-editor" className="text-xs text-muted-foreground">
                    Format JSON Schema (Draft-07):
                </Label>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={ handleFormatJson }
                    >
                        Format JSON
                    </Button>
                    <CopyButton text={ generatedSchemaJson } label="Salin Schema" />
                </div>
            </div>
            <textarea
                id="schema-editor"
                rows={ 12 }
                value={ generatedSchemaJson }
                onChange={ ( e ) => setGeneratedSchemaJson( e.target.value ) }
                className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                placeholder="{}"
            />
            <p className="text-[11px] text-muted-foreground">
                Skema ini otomatis dihasilkan berdasarkan tipe data respons API asli. Anda dapat menyesuaikannya sebelum menyimpan.
            </p>
        </div>
    );
};
