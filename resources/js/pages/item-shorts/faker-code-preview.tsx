import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/copy-button';
import { CodeIcon, FileCode2Icon, RefreshCwIcon, ServerIcon, SparklesIcon } from 'lucide-react';
import { useFakerFormStore } from '@/stores/use-faker-form-store';

interface FakerCodePreviewProps
{
    isTestingBackend: boolean;
    onTestBackendGenerate: () => void;
    onGenerateAndApply: () => void;
}

export function FakerCodePreview ( {
    isTestingBackend,
    onTestBackendGenerate,
    onGenerateAndApply,
}: FakerCodePreviewProps )
{
    const {
        previewTab,
        setPreviewTab,
        nestedPhpCode,
        generatedFlatPhpCode,
    } = useFakerFormStore();

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 border rounded-lg p-0.5 bg-muted/30">
                    <button
                        type="button"
                        onClick={ () => setPreviewTab( 'nested' ) }
                        className={ `px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${ previewTab === 'nested'
                                ? 'bg-background shadow-xs text-foreground font-semibold'
                                : 'text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <CodeIcon className="h-3.5 w-3.5 text-emerald-500" />
                        Nested PHP Faker Array (Struktur JSON)
                    </button>
                    <button
                        type="button"
                        onClick={ () => setPreviewTab( 'flat' ) }
                        className={ `px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${ previewTab === 'flat'
                                ? 'bg-background shadow-xs text-foreground font-semibold'
                                : 'text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <FileCode2Icon className="h-3.5 w-3.5 text-indigo-500" />
                        Flat Fields Array
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    { previewTab === 'nested' ? (
                        <CopyButton text={ nestedPhpCode || generatedFlatPhpCode } label="Salin Kode Nested PHP Faker" />
                    ) : (
                        <CopyButton text={ generatedFlatPhpCode } label="Salin Kode Flat PHP Faker" />
                    ) }
                    <Button
                        type="button"
                        size="sm"
                        disabled={ isTestingBackend }
                        onClick={ onTestBackendGenerate }
                        variant="outline"
                        className="h-7 text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 shadow-xs"
                    >
                        { isTestingBackend ? (
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <ServerIcon className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                        ) }
                        Uji Generate dari Backend
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={ onGenerateAndApply }
                        className="h-7 text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-600/90 hover:to-teal-600/90 text-white shadow-xs"
                    >
                        <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                        Generate &amp; Terapkan ke Mock Payload
                    </Button>
                </div>
            </div>

            { previewTab === 'nested' ? (
                <pre className="bg-zinc-950 text-emerald-400 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                    { nestedPhpCode || generatedFlatPhpCode }
                </pre>
            ) : (
                <pre className="bg-zinc-950 text-indigo-300 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                    { generatedFlatPhpCode }
                </pre>
            ) }
        </div>
    );
}
