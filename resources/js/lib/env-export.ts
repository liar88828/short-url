export function buildSsoClientEnvSnippet(baseUrl: string, id: string, secret: string | null, redirectUri: string): string {
    return [
        `UAUTH_BASE_URL="${baseUrl}"`,
        `UAUTH_CLIENT_ID="${id}"`,
        `UAUTH_CLIENT_SECRET="${secret ?? ''}"`,
        `UAUTH_REDIRECT_URI="${redirectUri}"`,
        `UAUTH_SCOPES="roles groups"`,
        `UAUTH_ROUTES_ENABLED=false`,
    ].join('\n');
}

export function toEnvPrefix(name: string): string {
    const cleaned = name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

    if (!cleaned) {
        return 'API';
    }

    return /^\d/.test(cleaned) ? `APP_${cleaned}` : cleaned;
}

export function buildMasterUrlEnvContent(
    entries: Array<{
        item: { short_name: string; short_url: string; short_token: string };
        master: { original_name: string; original_url: string; original_token?: string | null };
    }>,
    mode: 'real' | 'short',
    origin: string,
): string {
    const usedPrefixes = new Map<string, number>();

    return entries
        .map(({ item, master }) => {
            const basePrefix = toEnvPrefix(item.short_url || item.short_name);
            const count = usedPrefixes.get(basePrefix) ?? 0;
            usedPrefixes.set(basePrefix, count + 1);
            const prefix = count === 0 ? basePrefix : `${basePrefix}_${count + 1}`;

            if (mode === 'real') {
                return [`# ${item.short_name} (${master.original_name}) - Real`, `${prefix}_URL="${master.original_url}"`, `${prefix}_TOKEN="${master.original_token ?? ''}"`].join('\n');
            }

            return [`# ${item.short_name} - Short / Gateway`, `${prefix}_URL="${origin}/${item.short_url}"`, `${prefix}_TOKEN="${item.short_token}"`].join('\n');
        })
        .join('\n\n');
}

export function downloadTextFile(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
