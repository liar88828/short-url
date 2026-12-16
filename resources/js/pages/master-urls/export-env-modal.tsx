import { useMemo } from 'react';
import { DownloadIcon, FileTextIcon } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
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

function toEnvPrefix(name: string): string {
    const cleaned = name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

    if (!cleaned) {
        return 'API';
    }

    return /^\d/.test(cleaned) ? `APP_${cleaned}` : cleaned;
}

function buildEnvContent(entries: SelectedEnvEntry[], mode: EnvExportMode, origin: string): string {
    const usedPrefixes = new Map<string, number>();

    return entries
        .map(({ item, master }) => {
            const basePrefix = toEnvPrefix(item.short_url || item.short_name);
            const count = usedPrefixes.get(basePrefix) ?? 0;
            usedPrefixes.set(basePrefix, count + 1);
            const prefix = count === 0 ? basePrefix : `${basePrefix}_${count + 1}`;

            if (mode === 'real') {
                return [`# ${item.short_name} (${master.original_name}) - Real`, `${prefix}_URL="${master.original_url}"`, `${prefix}_TOKEN="${master.original_token ?? ''}"`].join('\n');
            }

            return [`# ${item.short_name} - Short / Gateway`, `${prefix}_URL="${origin}/${item.short_url}"`, `${prefix}_TOKEN="${item.short_token}"`].join('\n');
        })
        .join('\n\n');
}

function downloadEnvFile(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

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
