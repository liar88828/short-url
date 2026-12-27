export type RealmThemeKey = 'cyan' | 'violet' | 'gold' | 'emerald';

export type RealmTheme = {
    name: string;
    primary: string;
    primaryRgb: string;
    secondary: string;
    accent: string;
    bgInner: string;
    bgOuter: string;
    nebula1: string;
    nebula2: string;
};

export type PortalStar = {
    angle: number;
    radius: number;
    z: number;
    prevZ: number;
    size: number;
    brightness: number;
};

export const PORTAL_THEMES: Record<RealmThemeKey, RealmTheme> = {
    cyan: {
        name: 'Cyber Cyan',
        primary: '#22d3ee',
        primaryRgb: '34, 211, 238',
        secondary: '#3b82f6',
        accent: '#e0f2fe',
        bgInner: '#05192b',
        bgOuter: '#02040a',
        nebula1: 'rgba(14, 165, 233, 0.22)',
        nebula2: 'rgba(99, 102, 241, 0.18)',
    },
    violet: {
        name: 'Cosmic Violet',
        primary: '#c084fc',
        primaryRgb: '192, 132, 252',
        secondary: '#ec4899',
        accent: '#fae8ff',
        bgInner: '#1e0632',
        bgOuter: '#05010a',
        nebula1: 'rgba(168, 85, 247, 0.24)',
        nebula2: 'rgba(236, 72, 153, 0.18)',
    },
    gold: {
        name: 'Solar Gold',
        primary: '#fbbf24',
        primaryRgb: '251, 191, 36',
        secondary: '#f97316',
        accent: '#fef3c7',
        bgInner: '#2a1203',
        bgOuter: '#090301',
        nebula1: 'rgba(245, 158, 11, 0.24)',
        nebula2: 'rgba(239, 68, 68, 0.18)',
    },
    emerald: {
        name: 'Emerald Rift',
        primary: '#34d399',
        primaryRgb: '52, 211, 153',
        secondary: '#14b8a6',
        accent: '#d1fae5',
        bgInner: '#04251c',
        bgOuter: '#010806',
        nebula1: 'rgba(16, 185, 129, 0.24)',
        nebula2: 'rgba(6, 182, 212, 0.18)',
    },
};

export const PORTAL_THEME_KEYS = Object.keys(PORTAL_THEMES) as RealmThemeKey[];

export function createPortalStar(z: number): PortalStar {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.12 + Math.pow(Math.random(), 0.7) * 1.15;

    return {
        angle,
        radius,
        z,
        prevZ: z,
        size: 0.8 + Math.random() * 2.2,
        brightness: 0.45 + Math.random() * 0.55,
    };
}
