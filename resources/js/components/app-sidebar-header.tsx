import { Volume2, VolumeX } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { playSfx } from '@/components/evangelion/sfx';
import { EVA_THEMES } from '@/components/evangelion/theme';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useEvaSfx } from '@/hooks/use-eva-sfx';
import { useEvaTheme } from '@/hooks/use-eva-theme';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const [evaTheme, setEvaTheme] = useEvaTheme();
    const [sfxEnabled, setSfxEnabled] = useEvaSfx();

    return (
        <header
            className="flex h-16 shrink-0 items-center justify-between gap-2 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4"
            style={{
                borderBottom: '1px solid var(--eu-border)',
                background: 'var(--eu-surface)',
                color: 'var(--eu-ink)',
            }}
        >
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    className="eu-btn"
                    data-variant={sfxEnabled ? 'nominal' : undefined}
                    onClick={() => setSfxEnabled(!sfxEnabled)}
                    title={sfxEnabled ? 'Disable EVA SFX' : 'Enable EVA SFX'}
                    aria-label={sfxEnabled ? 'Disable EVA SFX' : 'Enable EVA SFX'}
                    style={{ padding: '5px 10px', fontSize: '11px' }}
                >
                    {sfxEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                    <span>SFX {sfxEnabled ? 'ON' : 'OFF'}</span>
                </button>

                <div className="eu-seg" role="group" aria-label="Evangelion UI Theme">
                    {EVA_THEMES.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className="eu-seg-item"
                            data-selected={evaTheme === item.id ? '' : undefined}
                            onClick={() => {
                                setEvaTheme(item.id);
                                playSfx('select');
                            }}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>
        </header>
    );
}
