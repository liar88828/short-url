import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';

export type SandboxEndpointOption = {
    method: string;
    sub_path: string;
    label?: string | null;
};

type Props = {
    endpoints: SandboxEndpointOption[];
    selectedValue?: string;
    onSelect: (subPath: string, method?: string) => void;
};

type EndpointItem = SandboxEndpointOption & {
    value: string;
    display: string;
};

export function EndpointCombobox({ endpoints, selectedValue, onSelect }: Props) {
    const items: EndpointItem[] = endpoints.map((ep, idx) => ({
        ...ep,
        value: String(idx),
        display: `[${ep.method}] /${ep.sub_path || '(root)'}${ep.label ? ` — ${ep.label}` : ''}`,
    }));

    const selectedItem = items.find((item) => item.value === selectedValue) ?? null;

    return (
        <Combobox<EndpointItem>
            items={items}
            value={selectedItem}
            itemToStringLabel={(item) => item.display}
            itemToStringValue={(item) => item.value}
            onValueChange={(item) => {
                if (item) {
                    onSelect(item.sub_path, item.method);
                }
            }}
        >
            <ComboboxInput placeholder={`Pilih Endpoint (${endpoints.length})...`} aria-label="Pilih endpoint" className="w-full" />
            <ComboboxContent>
                <ComboboxEmpty>Endpoint tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(item: EndpointItem) => (
                        <ComboboxItem key={`${item.method}-${item.sub_path}-${item.value}`} value={item} className="text-xs">
                            <div className="flex min-w-0 items-center gap-1.5 truncate">
                                <span className="font-mono text-[11px] font-semibold">[{item.method}]</span>
                                <span className="truncate">/{item.sub_path || '(root)'}</span>
                                {item.label && <span className="truncate text-muted-foreground">— {item.label}</span>}
                            </div>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
