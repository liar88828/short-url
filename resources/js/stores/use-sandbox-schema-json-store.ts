import { create } from 'zustand';
import { toast } from 'sonner';

export interface SandboxSchemaJsonStore {
    generatedSchemaJson: string;
    setGeneratedSchemaJson: (json: string) => void;
    formatGeneratedSchemaJson: () => void;
    resetGeneratedSchemaJson: () => void;
}

export const useSandboxSchemaJsonStore = create<SandboxSchemaJsonStore>((set, get) => ({
    generatedSchemaJson: '',

    setGeneratedSchemaJson: (generatedSchemaJson) => set({ generatedSchemaJson }),

    formatGeneratedSchemaJson: () => {
        try {
            const parsed = JSON.parse(get().generatedSchemaJson);
            set({ generatedSchemaJson: JSON.stringify(parsed, null, 2) });
            toast.success('JSON Schema berhasil diformat.');
        } catch {
            toast.error('JSON Schema tidak valid');
        }
    },

    resetGeneratedSchemaJson: () => set({ generatedSchemaJson: '' }),
}));
