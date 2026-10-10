import { create } from 'zustand';
import { toast } from 'sonner';

export interface SchemaForm {
    schemaMethod: string;
    schemaSubPath: string;
    mockStatusCode: number;
    schemaLabel: string;
    schemaNotes: string;
    isMockEnabled: boolean;
    isValidated: boolean;
    fakeItemCount: number;
    isSavingSchema: boolean;
}

export interface SchemaFormStore {
    form: SchemaForm;
    generatedSchemaJson: string;
    setFormField: <K extends keyof SchemaForm>(key: K, value: SchemaForm[K]) => void;
    setForm: (partial: Partial<SchemaForm>) => void;
    setGeneratedSchemaJson: (json: string) => void;
    formatGeneratedSchemaJson: () => void;
    resetForm: () => void;
}

export const initialSchemaForm: SchemaForm = {
    schemaMethod: 'GET',
    schemaSubPath: '',
    mockStatusCode: 200,
    schemaLabel: '',
    schemaNotes: '',
    isMockEnabled: false,
    isValidated: true,
    fakeItemCount: 3,
    isSavingSchema: false,
};

export const useSchemaFormStore = create<SchemaFormStore>((set, get) => ({
    form: initialSchemaForm,
    generatedSchemaJson: '',

    setFormField: (key, value) => set((state) => ({ form: { ...state.form, [key]: value } })),
    setForm: (partial) => set((state) => ({ form: { ...state.form, ...partial } })),
    setGeneratedSchemaJson: (generatedSchemaJson) => set({ generatedSchemaJson }),

    formatGeneratedSchemaJson: () => {
        const { generatedSchemaJson } = get();

        if (!generatedSchemaJson.trim()) {
            return;
        }

        try {
            const parsed = JSON.parse(generatedSchemaJson);
            set({ generatedSchemaJson: JSON.stringify(parsed, null, 2) });
            toast.success('Format JSON Schema berhasil.');
        } catch {
            toast.error('JSON Schema tidak valid.');
        }
    },

    resetForm: () => set({ form: initialSchemaForm, generatedSchemaJson: '' }),
}));
