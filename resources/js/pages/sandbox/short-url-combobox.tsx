import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';
import type { ItemShort } from '@/types';

type Props = {
    id?: string;
    items: ItemShort[];
    selectedId: string;
    onSelect: (id: string) => void;
};

type ShortUrlOption = ItemShort & {
    value: string;
    display: string;
};

export function ShortUrlCombobox({ id, items, selectedId, onSelect }: Props) {
    const options: ShortUrlOption[] = items.map((item) => ({
        ...item,
        value: item.id.toString(),
        display: `/${item.short_url} — ${item.short_name}`,
    }));

    const selectedOption = options.find((opt) => opt.value === selectedId) ?? null;

    return (
        <Combobox<ShortUrlOption>
            items={options}
            value={selectedOption}
            itemToStringLabel={(item) => item.display}
            itemToStringValue={(item) => item.value}
            onValueChange={(item) => {
                if (item) {
                    onSelect(item.value);
                }
            }}
        >
            <ComboboxInput id={id} placeholder="Pilih Short URL..." aria-label="Pilih Short URL" className="w-64" />
            <ComboboxContent>
                <ComboboxEmpty>Short URL tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(item: ShortUrlOption) => (
                        <ComboboxItem key={item.id} value={item} className="text-xs">
                            <span className="truncate font-medium">
                                /{item.short_url} &mdash; {item.short_name}
                            </span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
