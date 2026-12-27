import { useMemo } from 'react';
import { DownloadIcon, FileTextIcon } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
import { buildMasterUrlEnvContent as buildEnvContent, downloadTextFile as downloadEnvFile } from '@/lib/env-export';
import type { ItemShort, MasterUrl } from '@/types';

export type EnvExportMode = 'real' | 'short';

export type SelectedEnvEntry = {
    item: ItemShort;
    master: MasterUrl;
};

type Props = {
    open: boolean;
    mode: EnvExportMode;
    onModeChange: (mode: EnvExportMode) => void;
    onClose: () => void;
    entries: SelectedEnvEntry[];
};

export function ExportEnvModal({ open, mode, onModeChange, onClose, entries }: Props) {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    const realEnv = useMemo(() => buildEnvContent(entries, 'real', origin), [entries, origin]);
    const shortEnv = useMemo(() => buildEnvContent(entries, 'short', origin), [entries, origin]);
    const activeEnv = mode === 'real' ? realEnv : shortEnv;

    return (
        <EvaDialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
            <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <EvaDialogHeader>
                    <EvaDialogTitle className="flex items-center gap-2 text-base">
                        <FileTextIcon className="h-4 w-4 text-primary" />
                        Export .env ({entries.length} Item Dipilih)
                    </EvaDialogTitle>
                    <EvaDialogDescription>
                        Salin atau unduh konfigurasi <code className="font-mono">.env</code> untuk target backend asli (Real) atau gateway (Short / Fake).
                    </EvaDialogDescription>
                </EvaDialogHeader>

                <Tabs value={mode} onValueChange={(value) => onModeChange(value as EnvExportMode)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTab value="real">Real .env (Backend Asli)</TabsTab>
                        <TabsTab value="short">Short / Fake .env (Gateway)</TabsTab>
                    </TabsList>

                    <TabsPanel value="real" className="mt-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Menggunakan <code className="font-mono">original_url</code> dan <code className="font-mono">original_token</code>
                            </span>
                            <CopyButton text={realEnv} label="Salin Real .env" />
                        </div>
                        <pre className="max-h-80 overflow-auto rounded-md border bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">{realEnv}</pre>
                    </TabsPanel>

                    <TabsPanel value="short" className="mt-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Menggunakan <code className="font-mono">short_url</code> dan <code className="font-mono">short_token</code>
                            </span>
                            <CopyButton text={shortEnv} label="Salin Short .env" />
                        </div>
                        <pre className="max-h-80 overflow-auto rounded-md border bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">{shortEnv}</pre>
                    </TabsPanel>
                </Tabs>

                <EvaDialogFooter className="gap-2">
                    <EvaButton type="button" variant="monolith" onClick={onClose}>
                        Tutup
                    </EvaButton>
                    <EvaButton type="button" variant="primary" onClick={() => downloadEnvFile(activeEnv, mode === 'real' ? 'real.env' : 'short.env')}>
                        <DownloadIcon className="mr-1.5 h-4 w-4" />
                        Download {mode === 'real' ? 'real.env' : 'short.env'}
                    </EvaButton>
                </EvaDialogFooter>
            </EvaDialogContent>
        </EvaDialog>
    );
}
