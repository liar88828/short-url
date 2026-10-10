import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { DicesIcon, RefreshCwIcon, SparklesIcon } from 'lucide-react';
import { useSchemaMockJsonStore } from '@/stores/use-schema-mock-json-store';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';

export interface FakerMockTabProps {
    itemCounts?: number[];
    className?: string;
}

export function FakerMockTab({
    itemCounts = [1, 3, 5, 10],
    className = '',
}: FakerMockTabProps) {
    const { mockResponseJson, setMockResponseJson, formatMockResponseJson, regenerateFakeData } = useSchemaMockJsonStore();
    const fakeItemCount = useSchemaFormStore((state) => state.form.fakeItemCount);

    return (
        <div className={`flex flex-col gap-3 ${className}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border bg-primary/5 border-primary/20">
                <div className="flex items-center gap-2">
                    <DicesIcon className="h-4 w-4 text-primary" />
                    <span className="text-xs font-medium text-foreground">
                        Sintesis Data Palsu (Faker Engine):
                    </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-muted-foreground mr-1">Jumlah Data Array:</span>
                    {itemCounts.map((count) => (
                        <Button
                            key={count}
                            type="button"
                            size="sm"
                            variant={fakeItemCount === count ? 'default' : 'outline'}
                            className="h-7 px-2 text-xs"
                            onClick={() => regenerateFakeData(count)}
                        >
                            {count} item
                        </Button>
                    ))}
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2 text-xs ml-1"
                        onClick={() => regenerateFakeData()}
                    >
                        <RefreshCwIcon className="mr-1 h-3 w-3" />
                        Re-roll Faker
                    </Button>
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Mock Response JSON (Hasil Sintesis Faker)</Label>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={formatMockResponseJson}
                        >
                            <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                            Format JSON
                        </Button>
                        <CopyButton text={mockResponseJson} label="Salin Mock JSON" />
                    </div>
                </div>
                <textarea
                    value={mockResponseJson}
                    onChange={(e) => setMockResponseJson(e.target.value)}
                    rows={13}
                    className="w-full font-mono text-xs p-3 rounded-lg border bg-zinc-950 text-zinc-200 dark:bg-zinc-900 leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="[\n  {\n    &quot;id&quot;: 1,\n    ...\n  }\n]"
                />
                <p className="text-[11px] text-muted-foreground">
                    Data tiruan di atas disintesis otomatis berdasarkan skema payload respons dan siap digunakan sebagai mock API.
                </p>
            </div>
        </div>
    );
}
