import { create } from 'zustand';

export interface SandboxSchemaForm {
    currentMethod: string;
    currentSubPath: string;
    schemaLabel: string;
    schemaNotes: string;
    isValidated: boolean;
    savingSchema: boolean;
}

export interface SandboxSchemaFormStore {
    form: SandboxSchemaForm;
    setFormField: <K extends keyof SandboxSchemaForm>(key: K, value: SandboxSchemaForm[K]) => void;
    setForm: (partial: Partial<SandboxSchemaForm>) => void;
    resetForm: () => void;
}

export const initialSandboxSchemaForm: SandboxSchemaForm = {
    currentMethod: 'GET',
    currentSubPath: '',
    schemaLabel: '',
    schemaNotes: '',
    isValidated: true,
    savingSchema: false,
};

export const useSandboxSchemaFormStore = create<SandboxSchemaFormStore>((set) => ({
    form: initialSandboxSchemaForm,

    setFormField: (key, value) => set((state) => ({ form: { ...state.form, [key]: value } })),
    setForm: (partial) => set((state) => ({ form: { ...state.form, ...partial } })),
    resetForm: () => set({ form: initialSandboxSchemaForm }),
}));
