import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import
{
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import
{
    AlertCircleIcon,
    CheckCircle2Icon,
    CodeIcon,
    PlusIcon,
    RefreshCwIcon,
    RotateCcwIcon,
    SaveIcon,
    Trash2Icon,
} from 'lucide-react';
import { FAKER_METHOD_OPTIONS } from '@/lib/faker-options';
import { useFakerFormStore } from '@/stores/use-faker-form-store';

interface FakerFieldTableProps
{
    isSavingDb: boolean;
    isAutoSaving: boolean;
    generatedSchemaJson?: string;
    onSaveToDatabase: () => void;
    onArrayCountChange: ( parentName: string, count: number ) => void;
}

export function FakerFieldTable ( {
    isSavingDb,
    isAutoSaving,
    generatedSchemaJson,
    onSaveToDatabase,
    onArrayCountChange,
}: FakerFieldTableProps )
{
    const {
        fields,
        rootFields,
        groupedNestedFields,
        validation,
        setFieldKey,
        setFieldMethod,
        removeField,
        newFieldKey,
        setNewFieldKey,
        addField,
        resetFields,
        arrayCounts,
    } = useFakerFormStore();

    return (
        <div className="rounded-lg border bg-card overflow-hidden">
            <div className="p-2.5 px-3 bg-muted/40 border-b flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <CodeIcon className="h-4 w-4 text-primary" />
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                Pemetaan Field &amp; Faker Expression ({ fields.length } field)
                            </span>
                            { validation.isValid ? (
                                <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30 gap-1 font-medium py-0 h-5">
                                    <CheckCircle2Icon className="h-3 w-3 text-emerald-500" />
                                    Valid &amp; Siap Disimpan
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30 gap-1 font-medium py-0 h-5" title={ validation.errors.join( '\n' ) }>
                                    <AlertCircleIcon className="h-3 w-3 text-amber-500" />
                                    { validation.errors.length } Error Validasi
                                </Badge>
                            ) }
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Pilih expression faker yang sesuai untuk tiap key
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={ () => resetFields( generatedSchemaJson ) }
                        className="h-7 text-xs border-muted-foreground/30 text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                        <RotateCcwIcon className="mr-1.5 h-3.5 w-3.5" />
                        Reset Fields
                    </Button>

                    <Button
                        type="button"
                        size="sm"
                        disabled={ isSavingDb || isAutoSaving }
                        onClick={ onSaveToDatabase }
                        className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                    >
                        { isSavingDb ? (
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <SaveIcon className="mr-1.5 h-3.5 w-3.5" />
                        ) }
                        Simpan ke Database
                    </Button>
                </div>
            </div>

            <div className="divide-y divide-border max-h-[320px] overflow-y-auto">
                { fields.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground text-xs">
                        Belum ada field yang didefinisikan. Tambahkan field baru di bawah atau klik tombol Sync.
                    </div>
                ) : (
                    <>
                        {/* 1. Root Level Fields */ }
                        { rootFields.map( ( { field, idx } ) => (
                            <div key={ idx } className="p-2.5 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/20 transition-colors">
                                <div className="flex items-center gap-2 min-w-[160px] sm:w-[220px]">
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-muted text-muted-foreground uppercase font-semibold">
                                        Root
                                    </span>
                                    <div className="flex flex-col flex-1">
                                        <Input
                                            value={ field.key }
                                            onChange={ ( e ) => setFieldKey( idx, e.target.value ) }
                                            className={ `h-8 font-mono text-xs font-semibold ${
                                                validation.fieldErrors[ idx ] ? 'border-destructive ring-1 ring-destructive/40' : ''
                                            }` }
                                            placeholder="nama_field"
                                        />
                                        { validation.fieldErrors[ idx ] && (
                                            <span className="text-[10px] text-destructive font-sans mt-0.5">
                                                { validation.fieldErrors[ idx ] }
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-muted-foreground font-mono text-xs hidden sm:inline">&rarr;</span>
                                </div>

                                <div className="flex-1 min-w-[200px]">
                                    <Select
                                        value={ field.fakerMethod }
                                        onValueChange={ ( value ) => setFieldMethod( idx, value ) }
                                    >
                                        <SelectTrigger className="w-full h-8 px-2.5 font-mono text-xs">
                                            <SelectValue placeholder="Pilih Faker Method..." />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-[300px]">
                                            { FAKER_METHOD_OPTIONS.map( ( grp ) => (
                                                <SelectGroup key={ grp.group }>
                                                    <SelectLabel className="font-semibold text-xs text-primary">{ grp.group }</SelectLabel>
                                                    { grp.options.map( ( opt ) => (
                                                        <SelectItem key={ opt.value } value={ opt.value } className="font-mono text-xs">
                                                            { opt.label }
                                                        </SelectItem>
                                                    ) ) }
                                                </SelectGroup>
                                            ) ) }
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center gap-1 shrink-0 justify-end">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        onClick={ () => removeField( idx ) }
                                        title="Hapus field"
                                    >
                                        <Trash2Icon className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ) ) }

                        {/* 2. Grouped Nested / Array Child Fields */ }
                        { groupedNestedFields.map( ( [ parentName, childItems ] ) => (
                            <div key={ parentName } className="p-3 bg-muted/15 border-t border-border">
                                {/* Array Header Label & Max Data Input */ }
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2 bg-muted/40 p-2 rounded-md border border-border/70">
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/15 text-primary border border-primary/20">
                                            ARRAY [ ]
                                        </span>
                                        <span className="font-mono text-xs font-bold text-foreground">
                                            "{ parentName }":
                                        </span>
                                        <span className="text-[11px] text-muted-foreground hidden sm:inline">
                                            (Nested Items Generator)
                                        </span>
                                    </div>

                                    {/* Max Data Input Control */ }
                                    <div className="flex items-center gap-2">
                                        <label className="text-[11px] font-medium text-muted-foreground whitespace-nowrap flex items-center gap-1.5">
                                            <span>Max Data:</span>
                                            { isAutoSaving && (
                                                <span className="text-[10px] text-emerald-500 font-mono animate-pulse flex items-center gap-0.5">
                                                    <RefreshCwIcon className="h-2.5 w-2.5 animate-spin" />
                                                    saving...
                                                </span>
                                            ) }
                                        </label>
                                        <div className={ `flex items-center gap-1 bg-background rounded-md border px-1.5 py-0.5 shadow-xs ${
                                            validation.countErrors[ parentName ] ? 'border-destructive ring-1 ring-destructive/40' : 'border-border'
                                        }` }>
                                            <span className="text-[10px] font-mono text-muted-foreground">range(1,</span>
                                            <Input
                                                type="number"
                                                min={ 1 }
                                                max={ 500 }
                                                value={ arrayCounts[ parentName ] ?? 48 }
                                                onChange={ ( e ) =>
                                                {
                                                    const val = parseInt( e.target.value, 10 );
                                                    onArrayCountChange( parentName, isNaN( val ) ? 1 : Math.max( 1, Math.min( 500, val ) ) );
                                                } }
                                                className="h-6 w-14 px-1 py-0 text-xs font-mono font-bold text-center border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                            />
                                            <span className="text-[10px] font-mono text-muted-foreground">)</span>
                                        </div>
                                        <span className="text-[10px] text-muted-foreground font-mono">
                                            { childItems.length } props
                                        </span>
                                    </div>
                                </div>

                                {/* Children Container with ml-3 and square border */ }
                                <div className="ml-3 p-2.5 space-y-2 rounded-md border border-border bg-card/80 shadow-xs">
                                    { childItems.map( ( { field, idx } ) => (
                                        <div
                                            key={ idx }
                                            className="p-2 rounded-md border border-border/70 bg-background/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-primary/40 transition-colors"
                                        >
                                            <div className="flex items-center gap-2 min-w-[160px] sm:w-[220px]">
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-primary/10 text-primary font-semibold">
                                                    { parentName }.
                                                </span>
                                                <div className="flex flex-col flex-1">
                                                    <Input
                                                        value={ field.key }
                                                        onChange={ ( e ) => setFieldKey( idx, e.target.value ) }
                                                        className={ `h-7 font-mono text-xs font-semibold ${
                                                            validation.fieldErrors[ idx ] ? 'border-destructive ring-1 ring-destructive/40' : ''
                                                        }` }
                                                        placeholder="nama_field"
                                                    />
                                                    { validation.fieldErrors[ idx ] && (
                                                        <span className="text-[10px] text-destructive font-sans mt-0.5">
                                                            { validation.fieldErrors[ idx ] }
                                                        </span>
                                                    ) }
                                                </div>
                                                <span className="text-muted-foreground font-mono text-xs hidden sm:inline">&rarr;</span>
                                            </div>

                                            <div className="flex-1 min-w-[200px]">
                                                <Select
                                                    value={ field.fakerMethod }
                                                    onValueChange={ ( value ) => setFieldMethod( idx, value ) }
                                                >
                                                    <SelectTrigger className="w-full h-7 px-2.5 font-mono text-xs">
                                                        <SelectValue placeholder="Pilih Faker Method..." />
                                                    </SelectTrigger>
                                                    <SelectContent className="max-h-[300px]">
                                                        { FAKER_METHOD_OPTIONS.map( ( grp ) => (
                                                            <SelectGroup key={ grp.group }>
                                                                <SelectLabel className="font-semibold text-xs text-primary">{ grp.group }</SelectLabel>
                                                                { grp.options.map( ( opt ) => (
                                                                    <SelectItem key={ opt.value } value={ opt.value } className="font-mono text-xs">
                                                                        { opt.label }
                                                                    </SelectItem>
                                                                ) ) }
                                                            </SelectGroup>
                                                        ) ) }
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0 justify-end">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                    onClick={ () => removeField( idx ) }
                                                    title="Hapus field"
                                                >
                                                    <Trash2Icon className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ) ) }
                                </div>
                            </div>
                        ) ) }
                    </>
                ) }
            </div>
            {/* Add new field row */ }
            <div className="p-2.5 px-3 bg-muted/20 border-t flex items-center gap-2">
                <Input
                    value={ newFieldKey }
                    onChange={ ( e ) => setNewFieldKey( e.target.value ) }
                    onKeyDown={ ( e ) =>
                    {
                        if ( e.key === 'Enter' )
                        {
                            e.preventDefault();
                            addField();
                        }
                    } }
                    placeholder="Tambah field baru (misal: bio, status, age)..."
                    className="h-8 text-xs flex-1"
                />
                <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={ () => addField() }
                    className="h-8 text-xs shrink-0"
                >
                    <PlusIcon className="mr-1 h-3 w-3" />
                    Tambah Field
                </Button>
            </div>
        </div>
    );
}
