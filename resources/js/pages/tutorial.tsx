import { Head } from '@inertiajs/react';
import { dashboard, tutorial } from '@/routes';
import { ArrowRightIcon, BookOpenIcon, CheckCircleIcon, GlobeIcon, KeyIcon, LinkIcon, PlusCircleIcon, ShieldCheckIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type Step = {
    step: number;
    title: string;
    description: string;
    code?: string;
    note?: string;
};

const steps: Step[] = [
    {
        step: 1,
        title: '1. Daftarkan Master URL (Sistem Rahasia / Target)',
        description: 'Buka menu "Master & Short URLs" dan buat Master URL. Tentukan nama target, original URL endpoint, dan original token rahasia untuk otorisasi target.',
        note: 'Satu Master URL dapat memiliki banyak Short URL item untuk klien/pengguna yang berbeda.',
    },
    {
        step: 2,
        title: '2. Tambahkan Short URL Item (Client Gateway)',
        description: 'Di bawah Master URL yang sudah dibuat, klik "+ Tambah Item". Tentukan short code (misal: /siakad-magang) dan token client (short_token).',
        code: 'Authorization: Bearer <short_token>',
        note: 'Token client ini yang diberikan kepada Sistem Magang / klien.',
    },
    {
        step: 3,
        title: '3. Sistem Magang Memanggil Gateway',
        description: 'Sistem Magang memanggil gateway via path short_url dengan Authorization header berisi short_token.',
        code: `GET /{short_url}
Authorization: Bearer <short_token>`,
    },
    {
        step: 4,
        title: '4. Gateway Mengganti Token & Mem-proxy Request',
        description: 'Gateway memvalidasi short_url dan short_token, lalu otomatis mengganti header dengan original_token dan meneruskan request ke original_url target.',
        code: `GET {original_url}
Authorization: Bearer <original_token>`,
        note: 'Original token tidak pernah bocor ke sisi klien / Sistem Magang.',
    },
];

const faqItems = [
    {
        q: 'Apa yang terjadi jika URL Token tidak valid?',
        a: 'Gateway akan merespons dengan HTTP 401 Unauthorized dan request tidak akan diteruskan ke Sistem Rahasia.',
    },
    {
        q: 'Apa yang terjadi jika Short URL sudah kadaluarsa?',
        a: 'Gateway akan merespons dengan HTTP 403 Forbidden. Short URL yang expired tidak dapat diakses.',
    },
    {
        q: 'Bisakah Short URL tanpa batas waktu?',
        a: 'Ya, kosongkan field "Tanggal Kadaluarsa" saat membuat Short URL.',
    },
    {
        q: 'Apakah Sistem Magang tahu API Token Sistem Rahasia?',
        a: 'Tidak. API Token hanya tersimpan di server gateway dan tidak pernah dikembalikan ke Sistem Magang.',
    },
];

export default function Tutorial() {
    return (
        <>
            <Head title="Tutorial — Cara Penggunaan" />

            <div className="flex h-full flex-1 flex-col gap-8 p-6">
                {/* Header */}
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <BookOpenIcon className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Tutorial</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Cara menggunakan Short URL Gateway — jembatan antara Sistem Magang dan Sistem Rahasia.</p>
                    </div>
                </div>

                {/* Overview diagram */}
                <div className="rounded-xl border p-5">
                    <h2 className="mb-4 font-semibold">Gambaran Alur</h2>
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <div className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2 font-medium text-blue-600 dark:text-blue-400">
                            <GlobeIcon className="h-4 w-4" />
                            Sistem Magang
                        </div>
                        <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="flex items-center gap-2 rounded-lg bg-violet-500/10 px-3 py-2 font-medium text-violet-600 dark:text-violet-400">
                            <LinkIcon className="h-4 w-4" />
                            Short URL Gateway
                            <Badge variant="secondary" className="ml-1 text-[10px]">
                                validasi token
                            </Badge>
                        </div>
                        <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 font-medium text-emerald-600 dark:text-emerald-400">
                            <ShieldCheckIcon className="h-4 w-4" />
                            Sistem Rahasia
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">Gateway berfungsi sebagai proxy yang menyembunyikan identitas dan token Sistem Rahasia dari Sistem Magang.</p>
                </div>

                {/* Step-by-step */}
                <div>
                    <h2 className="mb-4 font-semibold">Langkah-langkah</h2>
                    <div className="flex flex-col gap-4">
                        {steps.map((s) => (
                            <div key={s.step} className="rounded-xl border p-5">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{s.step}</div>
                                    <div className="flex-1">
                                        <h3 className="font-semibold">{s.title}</h3>
                                        <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>

                                        {s.code && <pre className="mt-3 overflow-x-auto rounded-md bg-muted px-4 py-3 font-mono text-xs">{s.code}</pre>}

                                        {s.note && (
                                            <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                                                <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                                {s.note}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Token explanation */}
                <div className="rounded-xl border p-5">
                    <div className="mb-4 flex items-center gap-2">
                        <KeyIcon className="h-4 w-4 text-primary" />
                        <h2 className="font-semibold">Penjelasan Token</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-lg bg-muted/50 p-4">
                            <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase dark:text-blue-400">URL Token</p>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Diberikan ke <strong>Sistem Magang</strong>. Digunakan sebagai <code className="rounded bg-muted px-1 text-xs">Authorization: Bearer</code> saat memanggil gateway.
                            </p>
                        </div>
                        <div className="rounded-lg bg-muted/50 p-4">
                            <p className="text-xs font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">API Token</p>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Digunakan oleh <strong>gateway</strong> untuk memanggil Sistem Rahasia. Tidak pernah diekspos ke Sistem Magang.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Quick example */}
                <div className="rounded-xl border p-5">
                    <div className="mb-4 flex items-center gap-2">
                        <PlusCircleIcon className="h-4 w-4 text-primary" />
                        <h2 className="font-semibold">Contoh Penggunaan</h2>
                    </div>
                    <p className="mb-3 text-sm text-muted-foreground">Sistem Magang memanggil endpoint berikut:</p>
                    <pre className="overflow-x-auto rounded-md bg-muted px-4 py-3 font-mono text-xs leading-relaxed">
                        {`GET https://short-url.test/magang-api
Authorization: Bearer eyJhbGciOiJIUzI1...`}
                    </pre>
                    <p className="mt-4 mb-3 text-sm text-muted-foreground">Gateway meneruskan request ke Sistem Rahasia:</p>
                    <pre className="overflow-x-auto rounded-md bg-muted px-4 py-3 font-mono text-xs leading-relaxed">
                        {`GET https://api.sistem-rahasia.com/endpoint
Authorization: Bearer sk-rahasia-abc123...`}
                    </pre>
                </div>

                {/* FAQ */}
                <div>
                    <h2 className="mb-4 font-semibold">FAQ</h2>
                    <div className="flex flex-col gap-3">
                        {faqItems.map((item, i) => (
                            <div key={i} className="rounded-xl border p-4">
                                <p className="text-sm font-medium">{item.q}</p>
                                <p className="mt-1 text-sm text-muted-foreground">{item.a}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

Tutorial.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Tutorial', href: tutorial().url },
    ],
};
