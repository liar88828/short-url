export function getTraceComponentColor(component: string, status: string) {
    if (status === 'error') {
        return {
            badge: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
            bar: 'bg-rose-500',
        };
    }

    switch (component) {
        case 'http.server':
            return { badge: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300', bar: 'bg-slate-500' };
        case 'controller':
            return { badge: 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400', bar: 'bg-blue-500' };
        case 'db.query':
            return {
                badge:
                    status === 'warning' ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                bar: status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500',
            };
        case 'http.client':
            return { badge: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400', bar: 'bg-cyan-500' };
        default:
            return { badge: 'border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400', bar: 'bg-purple-500' };
    }
}
