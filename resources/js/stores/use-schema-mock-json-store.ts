import { create } from 'zustand';
import { toast } from 'sonner';
import { generateFakeDataFromSchema } from '@/lib/json-schema';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';

export interface SchemaMockJsonStore {
    mockResponseJson: string;
    setMockResponseJson: (json: string) => void;
    formatMockResponseJson: () => void;
    regenerateFakeData: (count?: number) => void;
    resetMockResponseJson: () => void;
}

export const useSchemaMockJsonStore = create<SchemaMockJsonStore>((set, get) => ({
    mockResponseJson: '',

    setMockResponseJson: (mockResponseJson) => set({ mockResponseJson }),

    formatMockResponseJson: () => {
        const { mockResponseJson } = get();

        if (!mockResponseJson.trim()) {
            return;
        }

        try {
            const parsed = JSON.parse(mockResponseJson);
            set({ mockResponseJson: JSON.stringify(parsed, null, 2) });
            toast.success('Format JSON mock berhasil.');
        } catch {
            toast.error('JSON Mock tidak valid.');
        }
    },

    resetMockResponseJson: () => set({ mockResponseJson: '' }),

    regenerateFakeData: (count) => {
        const { generatedSchemaJson, form, setFormField } = useSchemaFormStore.getState();
        const itemCount = count ?? form.fakeItemCount;

        try {
            const schema = JSON.parse(generatedSchemaJson);
            const fakeData = generateFakeDataFromSchema(schema, undefined, undefined, itemCount);
            set({ mockResponseJson: JSON.stringify(fakeData, null, 2) });
            setFormField('fakeItemCount', itemCount);
            toast.success(`Berhasil generate ${itemCount} data dummy fake dari schema!`);
        } catch {
            toast.error('Schema JSON tidak valid, perbaiki JSON Schema terlebih dahulu.');
        }
    },
}));
