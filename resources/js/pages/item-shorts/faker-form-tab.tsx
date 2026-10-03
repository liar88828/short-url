import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import {
    CodeIcon,
    PlusIcon,
    Trash2Icon,
    SparklesIcon,
    Wand2Icon,
    RefreshCwIcon,
    LayersIcon,
    FileJsonIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    FileCode2Icon,
} from 'lucide-react';
import { toast } from 'sonner';

import {
    type FakerFieldRule,
    FAKER_METHOD_OPTIONS,
    suggestFakerMethod,
    suggestFakerMethodForValue,
    evaluateFakerRule,
    generatePhpArrayCode,
    generateMockFromFields,
    inferPhpFakerCode,
    extractFieldsFromSample,
} from '@/lib/faker-options';

export type { FakerFieldRule };
export {
    FAKER_METHOD_OPTIONS,
    suggestFakerMethod,
    suggestFakerMethodForValue,
    evaluateFakerRule,
    generatePhpArrayCode,
    generateMockFromFields,
    inferPhpFakerCode,
    extractFieldsFromSample,
};

export interface FakerFormTabProps {
    generatedSchemaJson: string;
    onApplyMockJson: (mockJsonString: string) => void;
    className?: string;
}

const DEFAULT_SAMPLE_JSON = JSON.stringify(
    {
        status: 'TERAKREDITASI UNGGUL',
        data: [
            {
                id: 'bbe69078-8bf0-4200-a8ca-c0cc02983522',
                kode: 'KD-55201',
                nama_program_studi: 'Teknik Informatika',
                nama_program_studi_inggris: 'Teknik Informatika',
                nama_fakultas: 'TEKNIK',
                nama_jenjang_pendidikan: 'S1',
                status: 'TERAKREDITASI UNGGUL',
                idkejuruan: 'Sample idkejuruan 1',
                is_active: 1,
            },
        ],
    },
    null,
    2
);

export function FakerFormTab({
    generatedSchemaJson,
    onApplyMockJson,
    className = '',
}: FakerFormTabProps) {
    const [fields, setFields] = useState<FakerFieldRule[]>([
        { key: 'name', fakerMethod: 'fake()->name()' },
        { key: 'email', fakerMethod: 'fake()->unique()->safeEmail()' },
        { key: 'phone', fakerMethod: 'fake()->phoneNumber()' },
        { key: 'address', fakerMethod: 'fake()->address()' },
        { key: 'bio', fakerMethod: 'fake()->paragraph()' },
        { key: 'age', fakerMethod: 'fake()->numberBetween(18, 30)' },
    ]);

    const [isArrayWrapper, setIsArrayWrapper] = useState<boolean>(true);
    const [arrayCount, setArrayCount] = useState<number>(3);
    const [newFieldKey, setNewFieldKey] = useState<string>('');

    // Sync & Nested PHP Faker Generator State
    const [showSyncPanel, setShowSyncPanel] = useState<boolean>(true);
    const [sampleJsonInput, setSampleJsonInput] = useState<string>(DEFAULT_SAMPLE_JSON);
    const [nestedPhpCode, setNestedPhpCode] = useState<string>('');
    const [previewTab, setPreviewTab] = useState<'nested' | 'flat'>('nested');

    // Build field mapping lookup from the field table
    const fieldMap: Record<string, string> = {};
    for (const f of fields) {
        fieldMap[f.key] = f.fakerMethod;
    }

    // Automatically recompute nested PHP code when fields or sample changes
    useEffect(() => {
        try {
            const parsed = JSON.parse(sampleJsonInput);
            setNestedPhpCode(inferPhpFakerCode(parsed, 0, fieldMap));
        } catch {
            // ignore
        }
    }, [fields, sampleJsonInput]);

    // Extract initial properties when schema changes or is provided
    useEffect(() => {
        if (!generatedSchemaJson.trim()) return;

        try {
            const schema = JSON.parse(generatedSchemaJson);
            const synced = extractAllLeafFields(schema);
            if (synced.length > 0) {
                setFields(synced);
            }
        } catch {
            // keep fallback defaults
        }
    }, [generatedSchemaJson]);

    // Generate PHP array code string for flat fields
    const generatedFlatPhpCode = generatePhpArrayCode(fields);

    function handleFieldChange(index: number, newFakerMethod: string) {
        setFields((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], fakerMethod: newFakerMethod };
            return next;
        });
    }

    function handleFieldNameChange(index: number, newKey: string) {
        setFields((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], key: newKey };
            return next;
        });
    }

    function handleRemoveField(index: number) {
        setFields((prev) => prev.filter((_, i) => i !== index));
    }

    function handleAddField() {
        if (!newFieldKey.trim()) {
            toast.error('Masukkan nama field terlebih dahulu.');
            return;
        }

        const cleanKey = newFieldKey.trim();
        if (fields.some((f) => f.key === cleanKey)) {
            toast.error(`Field '${cleanKey}' sudah ada.`);
            return;
        }

        setFields((prev) => [
            ...prev,
            { key: cleanKey, fakerMethod: suggestFakerMethod(cleanKey) },
        ]);
        setNewFieldKey('');
        toast.success(`Field '${cleanKey}' berhasil ditambahkan.`);
    }

    function handleGenerateNestedFromSample() {
        if (!sampleJsonInput.trim()) {
            toast.error('Masukkan data JSON terlebih dahulu.');
            return;
        }

        try {
            const parsed = JSON.parse(sampleJsonInput);
            const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: generatedCode } = extractFieldsFromSample(parsed);

            setFields(syncedFields);
            setIsArrayWrapper(isArray);
            setArrayCount(extractedCount);
            setNestedPhpCode(generatedCode);
            setPreviewTab('nested');

            toast.success(`Berhasil mengekstrak ${syncedFields.length} field ke tabel dan generate PHP Faker Nested Array!`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Format JSON tidak valid';
            toast.error(`Gagal parsing JSON: ${msg}`);
        }
    }

    function handleSyncFromSchemaJson() {
        if (!generatedSchemaJson.trim()) {
            toast.error('JSON Schema kosong.');
            return;
        }

        try {
            const schema = JSON.parse(generatedSchemaJson);
            const formatted = JSON.stringify(schema, null, 2);
            setSampleJsonInput(formatted);
            const synced = extractAllLeafFields(schema);
            if (synced.length > 0) {
                setFields(synced);
            }
            setPreviewTab('nested');
            toast.success(`Berhasil sinkronkan field dari JSON Schema ke tabel dan preview!`);
        } catch {
            toast.error('Gagal parsing JSON Schema.');
        }
    }

    function handleGenerateAndApply() {
        try {
            if (previewTab === 'nested' && sampleJsonInput.trim()) {
                const parsed = JSON.parse(sampleJsonInput);
                const mockData = generateNestedMockFromJson(parsed, fieldMap);
                const jsonStr = JSON.stringify(mockData, null, 2);
                onApplyMockJson(jsonStr);
                toast.success('Mock JSON berstruktur Nested berhasil digenerate dan diterapkan!');
                return;
            }
        } catch {
            // fallback to flat mock
        }

        if (fields.length === 0) {
            toast.error('Tambahkan minimal 1 field faker.');
            return;
        }

        const mockData = generateMockFromFields(fields, isArrayWrapper, arrayCount);
        const jsonStr = JSON.stringify(mockData, null, 2);
        onApplyMockJson(jsonStr);

        toast.success('Mock JSON berhasil digenerate dari Faker Form dan diterapkan!');
    }

    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-gradient-to-r from-primary/5 via-primary/10 to-indigo-500/5 border-primary/20">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                        <Wand2Icon className="h-4 w-4" />
                    </div>
                    <div>
                        <h4 className="text-xs font-bold text-foreground">Faker Form &amp; Expression Selector</h4>
                        <p className="text-[11px] text-muted-foreground">
                            Pilih generator Faker PHP untuk setiap field dan hasilkan kode <code className="font-mono text-primary font-semibold">fake()-&gt;...</code>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setShowSyncPanel((v) => !v)}
                        className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                    >
                        <RefreshCwIcon className="mr-1 h-3 w-3" />
                        Sync from JSON Sample
                        {showSyncPanel ? <ChevronUpIcon className="ml-1 h-3 w-3" /> : <ChevronDownIcon className="ml-1 h-3 w-3" />}
                    </Button>

                    <div className="flex items-center gap-1.5 text-xs bg-background/80 px-2.5 py-1 rounded-md border">
                        <label className="text-muted-foreground text-[11px]">Format Data:</label>
                        <button
                            type="button"
                            onClick={() => setIsArrayWrapper(true)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                                isArrayWrapper ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            Array ({arrayCount} item)
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsArrayWrapper(false)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                                !isArrayWrapper ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            Single Object
                        </button>
                    </div>

                    {isArrayWrapper && (
                        <div className="flex items-center gap-1 bg-background/80 px-2 py-1 rounded-md border text-xs">
                            <span className="text-[11px] text-muted-foreground">Jumlah:</span>
                            {[1, 3, 5, 10].map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setArrayCount(n)}
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                                        arrayCount === n ? 'bg-primary/20 text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {n}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Sync from JSON Sample & Generate Nested PHP Faker Panel */}
            {showSyncPanel && (
                <div className="p-3.5 rounded-lg border bg-card/60 shadow-xs flex flex-col gap-3 border-indigo-500/20">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <FileJsonIcon className="h-4 w-4 text-indigo-500" />
                            <span className="text-xs font-semibold text-foreground">
                                Generate Nested PHP Faker Array dari Struktur JSON Response
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={handleSyncFromSchemaJson}
                                className="h-6 text-[11px] px-2 text-muted-foreground hover:text-foreground"
                            >
                                <LayersIcon className="mr-1 h-3 w-3" />
                                Sync dari Tab JSON Schema
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                        <div className="md:col-span-8 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-[11px] text-muted-foreground font-medium">
                                    Sample Response JSON (Paste struktur JSON di sini):
                                </Label>
                                <span className="text-[10px] text-muted-foreground font-mono">JSON</span>
                            </div>
                            <textarea
                                value={sampleJsonInput}
                                onChange={(e) => {
                                    setSampleJsonInput(e.target.value);
                                    try {
                                        const p = JSON.parse(e.target.value);
                                        setNestedPhpCode(inferPhpFakerCode(p));
                                    } catch {
                                        // ignore
                                    }
                                }}
                                rows={7}
                                placeholder="Paste response JSON di sini..."
                                className="w-full font-mono text-[11px] p-2.5 rounded-md border bg-muted/20 text-foreground resize-y focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
                            />
                        </div>

                        <div className="md:col-span-4 flex flex-col gap-2.5 justify-between h-full pt-6 md:pt-0">
                            <div className="flex flex-col gap-2">
                                <Button
                                    type="button"
                                    onClick={handleGenerateNestedFromSample}
                                    className="w-full h-9 text-xs bg-indigo-600 hover:bg-indigo-600/90 text-white font-semibold shadow-xs flex items-center justify-center gap-1.5"
                                >
                                    <SparklesIcon className="h-3.5 w-3.5" />
                                    Generate Nested PHP Faker
                                </Button>
                            </div>

                            <div className="p-2.5 rounded-md border bg-muted/30 text-[11px] text-muted-foreground space-y-1">
                                <p className="font-semibold text-foreground flex items-center gap-1">
                                    <CodeIcon className="h-3 w-3 text-indigo-500" />
                                    Otomatis Memetakan:
                                </p>
                                <ul className="list-disc list-inside space-y-0.5 text-[10.5px]">
                                    <li><code className="font-mono text-primary">id</code> &rarr; <code className="font-mono">fake()-&gt;uuid()</code></li>
                                    <li><code className="font-mono">kode</code> &rarr; <code className="font-mono">fake()-&gt;bothify('KD-#####')</code></li>
                                    <li><code className="font-mono">is_active</code> &rarr; <code className="font-mono">fake()-&gt;randomElement([0, 1])</code></li>
                                    <li>Array &amp; Nested Object berulang</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Field Table */}
            <div className="rounded-lg border bg-card overflow-hidden">
                <div className="p-3 bg-muted/40 border-b flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <CodeIcon className="h-3.5 w-3.5 text-primary" />
                        Pemetaan Field &amp; Faker Expression ({fields.length} field)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                        Pilih expression faker yang sesuai untuk tiap key
                    </span>
                </div>

                <div className="divide-y divide-border max-h-[260px] overflow-y-auto">
                    {fields.length === 0 ? (
                        <div className="p-6 text-center text-muted-foreground text-xs">
                            Belum ada field yang didefinisikan. Tambahkan field baru di bawah atau klik tombol Sync.
                        </div>
                    ) : (
                        fields.map((field, idx) => (
                            <div key={idx} className="p-2.5 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/20 transition-colors">
                                <div className="flex items-center gap-2 min-w-[160px] sm:w-[220px]">
                                    <Input
                                        value={field.key}
                                        onChange={(e) => handleFieldNameChange(idx, e.target.value)}
                                        className="h-8 font-mono text-xs font-semibold"
                                        placeholder="nama_field"
                                    />
                                    <span className="text-muted-foreground font-mono text-xs hidden sm:inline">&rarr;</span>
                                </div>

                                <div className="flex-1 min-w-[200px]">
                                    <select
                                        value={field.fakerMethod}
                                        onChange={(e) => handleFieldChange(idx, e.target.value)}
                                        className="w-full h-8 px-2.5 rounded-md border bg-background text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                                    >
                                        {FAKER_METHOD_OPTIONS.map((grp) => (
                                            <optgroup key={grp.group} label={grp.group}>
                                                {grp.options.map((opt) => (
                                                    <option key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center gap-1 shrink-0 justify-end">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        onClick={() => handleRemoveField(idx)}
                                        title="Hapus field"
                                    >
                                        <Trash2Icon className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Add new field row */}
                <div className="p-2.5 px-3 bg-muted/20 border-t flex items-center gap-2">
                    <Input
                        value={newFieldKey}
                        onChange={(e) => setNewFieldKey(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddField();
                            }
                        }}
                        placeholder="Tambah field baru (misal: bio, status, age)..."
                        className="h-8 text-xs flex-1"
                    />
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleAddField}
                        className="h-8 text-xs shrink-0"
                    >
                        <PlusIcon className="mr-1 h-3 w-3" />
                        Tambah Field
                    </Button>
                </div>
            </div>

            {/* Generated Code Previews: Nested PHP Faker Array vs Flat PHP Faker */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 border rounded-lg p-0.5 bg-muted/30">
                        <button
                            type="button"
                            onClick={() => setPreviewTab('nested')}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                                previewTab === 'nested'
                                    ? 'bg-background shadow-xs text-foreground font-semibold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <CodeIcon className="h-3.5 w-3.5 text-emerald-500" />
                            Nested PHP Faker Array (Struktur JSON)
                        </button>
                        <button
                            type="button"
                            onClick={() => setPreviewTab('flat')}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                                previewTab === 'flat'
                                    ? 'bg-background shadow-xs text-foreground font-semibold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <FileCode2Icon className="h-3.5 w-3.5 text-indigo-500" />
                            Flat Fields Array
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        {previewTab === 'nested' ? (
                            <CopyButton text={nestedPhpCode || generatedFlatPhpCode} label="Salin Kode Nested PHP Faker" />
                        ) : (
                            <CopyButton text={generatedFlatPhpCode} label="Salin Kode Flat PHP Faker" />
                        )}
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleGenerateAndApply}
                            className="h-7 text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-600/90 hover:to-teal-600/90 text-white shadow-xs"
                        >
                            <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                            Generate &amp; Terapkan ke Mock JSON
                        </Button>
                    </div>
                </div>

                {previewTab === 'nested' ? (
                    <pre className="bg-zinc-950 text-emerald-400 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                        {nestedPhpCode || generatedFlatPhpCode}
                    </pre>
                ) : (
                    <pre className="bg-zinc-950 text-indigo-300 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                        {generatedFlatPhpCode}
                    </pre>
                )}
            </div>
        </div>
    );
}
