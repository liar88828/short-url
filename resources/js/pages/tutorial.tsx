import { Head } from '@inertiajs/react';
import { ArrowRightIcon, CheckCircleIcon, GlobeIcon, KeyIcon, LinkIcon, PlusCircleIcon, ShieldCheckIcon } from 'lucide-react';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { dashboard, tutorial } from '@/routes';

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

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col gap-2 p-5" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center gap-2">
                        <EvaStatusPlate tone="ok" label="DOCUMENTATION" labelJp="操作手順" live={false} />
                        <span className="eu-badge" data-variant="blue">
                            GATEWAY GUIDE
                        </span>
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                        Tutorial
                    </h1>
                    <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                        Cara menggunakan Short URL Gateway — jembatan antara Sistem Magang dan Sistem Rahasia.
                    </p>
                </div>

                {/* Overview diagram */}
                <section className="p-5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <h2 className="mb-4 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                        Gambaran Alur
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <div
                            className="flex items-center gap-2 px-3 py-2 font-medium"
                            style={{
                                border: '1px solid var(--eu-blue)',
                                background: 'var(--eu-surface-2)',
                                color: 'var(--eu-blue)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            <GlobeIcon className="size-4" />
                            Sistem Magang
                        </div>
                        <ArrowRightIcon className="size-4 shrink-0" style={{ color: 'var(--eu-muted)' }} />
                        <div
                            className="flex items-center gap-2 px-3 py-2 font-medium"
                            style={{
                                border: '1px solid var(--eu-accent)',
                                background: 'var(--eu-surface-2)',
                                color: 'var(--eu-accent)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            <LinkIcon className="size-4" />
                            Short URL Gateway
                            <span className="eu-badge" data-variant="blue">
                                validasi token
                            </span>
                        </div>
                        <ArrowRightIcon className="size-4 shrink-0" style={{ color: 'var(--eu-muted)' }} />
                        <div
                            className="flex items-center gap-2 px-3 py-2 font-medium"
                            style={{
                                border: '1px solid var(--eu-mint)',
                                background: 'var(--eu-surface-2)',
                                color: 'var(--eu-mint)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            <ShieldCheckIcon className="size-4" />
                            Sistem Rahasia
                        </div>
                    </div>
                    <p className="mt-3 text-xs" style={{ color: 'var(--eu-muted)' }}>
                        Gateway berfungsi sebagai proxy yang menyembunyikan identitas dan token Sistem Rahasia dari Sistem Magang.
                    </p>
                </section>

                {/* Step-by-step */}
                <section>
                    <h2 className="mb-4 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                        Langkah-langkah
                    </h2>
                    <div className="flex flex-col gap-4">
                        {steps.map((s) => (
                            <div key={s.step} className="p-5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                                <div className="flex items-start gap-4">
                                    <div
                                        className="flex size-7 shrink-0 items-center justify-center text-xs font-bold"
                                        style={{
                                            background: 'var(--eu-accent)',
                                            color: 'var(--eu-accent-ink)',
                                            fontFamily: 'var(--eva-mono), monospace',
                                        }}
                                    >
                                        0{s.step}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                            {s.title}
                                        </h3>
                                        <p className="mt-1 text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                            {s.description}
                                        </p>

                                        {s.code && (
                                            <pre
                                                className="mt-3 overflow-x-auto px-4 py-3 text-xs"
                                                style={{
                                                    border: '1px solid var(--eu-border-soft)',
                                                    background: 'var(--eu-bg)',
                                                    color: 'var(--eu-mint)',
                                                    fontFamily: 'var(--eva-mono), monospace',
                                                }}
                                            >
                                                {s.code}
                                            </pre>
                                        )}

                                        {s.note && (
                                            <div className="mt-3 flex items-start gap-2 text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--eu-mint)' }} />
                                                {s.note}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Token explanation */}
                <section className="p-5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="mb-4 flex items-center gap-2">
                        <KeyIcon className="size-4" style={{ color: 'var(--eu-accent)' }} />
                        <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                            Penjelasan Token
                        </h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="p-4" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <p className="text-xs font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-blue)' }}>
                                URL Token
                            </p>
                            <p className="mt-2 text-sm" style={{ color: 'var(--eu-muted)' }}>
                                Diberikan ke <strong style={{ color: 'var(--eu-ink)' }}>Sistem Magang</strong>. Digunakan sebagai{' '}
                                <code className="px-1 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', background: 'var(--eu-bg)', color: 'var(--eu-accent)' }}>
                                    Authorization: Bearer
                                </code>{' '}
                                saat memanggil gateway.
                            </p>
                        </div>
                        <div className="p-4" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <p className="text-xs font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-mint)' }}>
                                API Token
                            </p>
                            <p className="mt-2 text-sm" style={{ color: 'var(--eu-muted)' }}>
                                Digunakan oleh <strong style={{ color: 'var(--eu-ink)' }}>gateway</strong> untuk memanggil Sistem Rahasia. Tidak pernah diekspos ke Sistem Magang.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Quick example */}
                <section className="p-5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="mb-4 flex items-center gap-2">
                        <PlusCircleIcon className="size-4" style={{ color: 'var(--eu-accent)' }} />
                        <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                            Contoh Penggunaan
                        </h2>
                    </div>
                    <p className="mb-3 text-sm" style={{ color: 'var(--eu-muted)' }}>
                        Sistem Magang memanggil endpoint berikut:
                    </p>
                    <pre
                        className="overflow-x-auto px-4 py-3 text-xs leading-relaxed"
                        style={{
                            border: '1px solid var(--eu-border-soft)',
                            background: 'var(--eu-bg)',
                            color: 'var(--eu-mint)',
                            fontFamily: 'var(--eva-mono), monospace',
                        }}
                    >
                        {`GET https://short-url.test/magang-api
Authorization: Bearer eyJhbGciOiJIUzI1...`}
                    </pre>
                    <p className="mt-4 mb-3 text-sm" style={{ color: 'var(--eu-muted)' }}>
                        Gateway meneruskan request ke Sistem Rahasia:
                    </p>
                    <pre
                        className="overflow-x-auto px-4 py-3 text-xs leading-relaxed"
                        style={{
                            border: '1px solid var(--eu-border-soft)',
                            background: 'var(--eu-bg)',
                            color: 'var(--eu-accent)',
                            fontFamily: 'var(--eva-mono), monospace',
                        }}
                    >
                        {`GET https://api.sistem-rahasia.com/endpoint
Authorization: Bearer sk-rahasia-abc123...`}
                    </pre>
                </section>

                {/* FAQ */}
                <section>
                    <h2 className="mb-4 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                        FAQ
                    </h2>
                    <div className="flex flex-col gap-3">
                        {faqItems.map((item, i) => (
                            <div key={i} className="p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                                <p className="text-sm font-semibold" style={{ color: 'var(--eu-ink)' }}>
                                    {item.q}
                                </p>
                                <p className="mt-1 text-sm" style={{ color: 'var(--eu-muted)' }}>
                                    {item.a}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>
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
