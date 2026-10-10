import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/copy-button';
import { FileJsonIcon, RefreshCwIcon, ServerIcon, SparklesIcon } from 'lucide-react';
import { toast } from 'sonner';
import { type BackendTestResult } from '@/stores/use-faker-form-store';

interface FakerBackendResultModalProps
{
    open: boolean;
    onOpenChange: ( open: boolean ) => void;
    backendResult: BackendTestResult | null;
    isTestingBackend: boolean;
    onReGenerate: () => void;
    onApplyMockJson: ( jsonStr: string ) => void;
}

export function FakerBackendResultModal ( {
    open,
    onOpenChange,
    backendResult,
    isTestingBackend,
    onReGenerate,
    onApplyMockJson,
}: FakerBackendResultModalProps )
{
    return (
        <Dialog open={ open } onOpenChange={ onOpenChange }>
            <DialogContent className="flex flex-col min-w-5xl">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <ServerIcon className="h-4 w-4" />
                        </div>
                        <DialogTitle className="text-sm font-semibold">
                            Hasil Generate Mock dari Backend PHP
                        </DialogTitle>
                    </div>
                    <DialogDescription className="text-xs">
                        Hasil evaluasi dynamic mock generator service berbasis Faker &amp; PHP template dari backend.
                    </DialogDescription>
                </DialogHeader>

                { backendResult && (
                    <div className="flex flex-col gap-3 my-2 overflow-hidden flex-1">
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-muted/40 text-xs border">
                            <div className="flex items-center gap-2">
                                <span className="text-muted-foreground font-medium">Strategi Generator:</span>
                                <Badge variant="outline" className="text-[11px] font-mono border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5">
                                    { backendResult.source || 'faker_dynamic' }
                                </Badge>
                            </div>
                            { backendResult.label && (
                                <span className="text-muted-foreground text-[11px] truncate max-w-[200px]">
                                    Label: <span className="font-semibold text-foreground">{ backendResult.label }</span>
                                </span>
                            ) }
                        </div>

                        <div className="flex flex-col gap-1.5 flex-1 min-h-0">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                    <FileJsonIcon className="h-3.5 w-3.5 text-primary" />
                                    Evaluated JSON Data
                                </span>
                                <CopyButton
                                    text={ JSON.stringify( backendResult.data, null, 2 ) }
                                    label="Salin JSON"
                                />
                            </div>
                            <pre className="bg-zinc-950 text-emerald-400 dark:bg-zinc-900 overflow-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 flex-1 max-h-[350px]">
                                { JSON.stringify( backendResult.data, null, 2 ) }
                            </pre>
                        </div>
                    </div>
                ) }

                <DialogFooter className="flex items-center justify-between sm:justify-between w-full gap-2 border-t pt-3 mt-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={ isTestingBackend }
                        onClick={ onReGenerate }
                        className="text-xs h-8"
                    >
                        { isTestingBackend ? (
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                        ) }
                        Re-generate
                    </Button>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={ () => onOpenChange( false ) }
                            className="text-xs h-8"
                        >
                            Tutup
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={ () =>
                            {
                                if ( backendResult?.data !== undefined )
                                {
                                    onApplyMockJson( JSON.stringify( backendResult.data, null, 2 ) );
                                    onOpenChange( false );
                                    toast.success( 'Mock data dari backend berhasil diterapkan ke Mock Payload!' );
                                }
                            } }
                            className="text-xs h-8 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-600/90 hover:to-teal-600/90 text-white"
                        >
                            <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                            Terapkan ke Mock Payload
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
