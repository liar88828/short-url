import { create } from 'zustand';

export interface SandboxSchemaForm {
    currentMethod: string;
    currentSubPath: string;
    mockStatusCode: number;
    schemaLabel: string;
    schemaNotes: string;
    isMockEnabled: boolean;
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
    mockStatusCode: 200,
    schemaLabel: '',
    schemaNotes: '',
    isMockEnabled: false,
    isValidated: true,
    savingSchema: false,
};

export const useSandboxSchemaFormStore = create<SandboxSchemaFormStore>((set) => ({
    form: initialSandboxSchemaForm,

    setFormField: (key, value) => set((state) => ({ form: { ...state.form, [key]: value } })),
    setForm: (partial) => set((state) => ({ form: { ...state.form, ...partial } })),
    resetForm: () => set({ form: initialSandboxSchemaForm }),
}));
