import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';
import type { ItemShort } from '@/types';

type Props = {
    items: ItemShort[];
    shortCode: string;
    onInputChange: (value: string) => void;
    onSelectItem: (id: string) => void;
};

type ShortCodeOption = ItemShort & {
    value: string;
};

export function ShortCodeCombobox({ items, shortCode, onInputChange, onSelectItem }: Props) {
    const options: ShortCodeOption[] = items.map((item) => ({
        ...item,
        value: item.id.toString(),
    }));

    const selectedOption = options.find((opt) => opt.short_url === shortCode) ?? null;

    return (
        <Combobox<ShortCodeOption>
            items={options}
            value={selectedOption}
            inputValue={shortCode}
            itemToStringLabel={(item) => item.short_url}
            itemToStringValue={(item) => item.value}
            onInputValueChange={(value) => {
                onInputChange(value);
            }}
            onValueChange={(item) => {
                if (item) {
                    onSelectItem(item.value);
                }
            }}
        >
            <ComboboxInput placeholder="short_code" aria-label="Short code" className="w-full font-mono text-xs" />
            <ComboboxContent>
                <ComboboxEmpty>Short code tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(item: ShortCodeOption) => (
                        <ComboboxItem key={item.id} value={item} className="text-xs">
                            <div className="flex min-w-0 items-center gap-2 truncate">
                                <span className="font-mono font-semibold">{item.short_url}</span>
                                <span className="truncate text-muted-foreground">&mdash; {item.short_name}</span>
                            </div>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
