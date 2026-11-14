import React from 'react';
import { ZapIcon, LayersIcon } from 'lucide-react';
import { toast } from 'sonner';

import { useSandboxStore } from '@/stores/use-sandbox-store';

export type EndpointItem = {
    id?: number;
    method: string;
    sub_path: string;
    label?: string | null;
    hasSchema?: boolean;
    is_cache?: boolean;
    response_schema?: Record<string, unknown> | null;
};

export type ActiveEndpointSchema = {
    id: number;
    http_method: string;
    sub_path: string;
    is_cache?: boolean;
} | null;

export const SandboxEndpointToolbar: React.FC = () => {
    const sandboxStore = useSandboxStore();

    const availableEndpoints = sandboxStore.getAvailableEndpoints();
    const cleanSubPath = sandboxStore
        .getCleanSubPath()
        .split('?')[0]
        .replace(/^\/+|\/+$/g, '');
    const method = sandboxStore.method;

    const onSelectEndpoint = (subPathVal: string, methodVal?: string) => {
        sandboxStore.selectEndpoint(subPathVal, methodVal);
        toast.info(`Endpoint dipilih: ${methodVal || method} /${subPathVal || '(root)'}`);
    };

    if (availableEndpoints.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <LayersIcon className="h-3 w-3 text-primary" />
                    Endpoint Tersimpan:
                </span>
                {availableEndpoints.map((ep, idx) => {
                    const isCurrent = cleanSubPath === ep.sub_path.replace(/^\/+|\/+$/g, '') && method.toUpperCase() === ep.method.toUpperCase();

                    return (
                        <button
                            key={`${ep.method}-${ep.sub_path}-${ep.is_cache}-${idx}`}
                            type="button"
                            onClick={() => onSelectEndpoint(ep.sub_path, ep.method)}
                            className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] transition-all ${
                                isCurrent
                                    ? 'border-primary bg-primary/10 font-bold text-primary ring-1 ring-primary/40'
                                    : 'border-border bg-background/80 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                            title={ep.label || `Pilih [${ep.method}] /${ep.sub_path}`}
                        >
                            <span className="text-[10px] font-semibold">{ep.method}</span>
                            <span>/{ep.sub_path || '(root)'}</span>
                            {ep.is_cache ? (
                                <span
                                    className="inline-flex items-center gap-0.5 rounded border border-amber-500/20 bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-600 dark:text-amber-400"
                                    title="Cache Aktif"
                                >
                                    <ZapIcon className="h-2.5 w-2.5" />
                                    Cache
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
