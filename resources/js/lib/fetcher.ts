export interface FetchError extends Error {
    info?: unknown;
    status?: number;
}

export const fetcher = async <T = unknown>(url: string): Promise<T> => {
    const res = await fetch(url, {
        headers: {
            Accept: 'application/json',
        },
    });

    if (!res.ok) {
        const error: FetchError = new Error('An error occurred while fetching data.');

        try {
            const info: unknown = await res.json();
            error.info = info;
        } catch {
            // ignore JSON parse failure on non-JSON error pages
        }

        error.status = res.status;

        throw error;
    }

    return res.json() as Promise<T>;
};

export default fetcher;
