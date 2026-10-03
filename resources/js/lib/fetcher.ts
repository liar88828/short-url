export const fetcher = async <T = any>(url: string): Promise<T> => {
    const res = await fetch(url, {
        headers: {
            Accept: 'application/json',
        },
    });

    if (!res.ok) {
        const error = new Error('An error occurred while fetching data.');
        try {
            const info = await res.json();
            (error as any).info = info;
        } catch {
            // ignore JSON parse failure on non-JSON error pages
        }
        (error as any).status = res.status;
        throw error;
    }

    return res.json();
};

export default fetcher;
