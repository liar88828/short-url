import { EvaCard, EvaCardContent, EvaCardDescription, EvaCardHeader, EvaCardTitle } from '@/components/evangelion/card';

export type MetricSeriesPoint = {
    label: string;
    requests: number;
    errors: number;
    avg_latency_ms: number;
    p95_latency_ms: number;
};

export function ThroughputBarChart({ series }: { series: MetricSeriesPoint[] }) {
    const maxRequests = Math.max(1, ...series.map((point) => point.requests));

    return (
        <EvaCard>
            <EvaCardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <EvaCardTitle className="text-base">Request Throughput & Error Volume</EvaCardTitle>
                        <EvaCardDescription>Total requests vs 4xx/5xx error counts per time bucket</EvaCardDescription>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                            Success
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                            Errors
                        </span>
                    </div>
                </div>
            </EvaCardHeader>
            <EvaCardContent>
                {series.length === 0 ? (
                    <div className="flex h-52 items-center justify-center text-sm text-muted-foreground">Belum ada data metrik pada rentang waktu ini.</div>
                ) : (
                    <div className="flex h-52 items-end gap-1.5 pt-6">
                        {series.map((point, index) => {
                            const okCount = Math.max(0, point.requests - point.errors);
                            const totalHeight = point.requests > 0 ? Math.max(6, Math.round((point.requests / maxRequests) * 100)) : 2;
                            const errorShare = point.requests > 0 ? Math.round((point.errors / point.requests) * 100) : 0;
                            const okShare = 100 - errorShare;

                            return (
                                <div key={`${point.label}-${index}`} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                                    <div className="pointer-events-none absolute -top-6 z-10 hidden rounded border bg-popover px-2 py-1 text-[10px] font-medium whitespace-nowrap text-popover-foreground shadow-md group-hover:block">
                                        {point.label}: {point.requests} req ({point.errors} err)
                                    </div>
                                    <div className="flex w-full flex-1 items-end justify-center">
                                        <div
                                            className="flex w-full max-w-8 flex-col overflow-hidden rounded-t-sm bg-muted/40 transition-all group-hover:opacity-90"
                                            style={{ height: `${totalHeight}%` }}
                                        >
                                            {point.errors > 0 && <div className="w-full bg-rose-500" style={{ height: `${errorShare}%` }} />}
                                            {okCount > 0 && <div className="w-full bg-primary" style={{ height: `${okShare}%` }} />}
                                        </div>
                                    </div>
                                    <span className="w-full truncate text-center font-mono text-[10px] text-muted-foreground">{index % 2 === 0 || series.length <= 12 ? point.label : ''}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </EvaCardContent>
        </EvaCard>
    );
}

export function LatencyTrendChart({ series }: { series: MetricSeriesPoint[] }) {
    const maxLatency = Math.max(10, ...series.map((p) => Math.max(p.avg_latency_ms, p.p95_latency_ms)));
    const width = 560;
    const height = 180;
    const padX = 12;
    const padY = 14;
    const plotWidth = width - padX * 2;
    const plotHeight = height - padY * 2;

    const toPoints = (key: 'avg_latency_ms' | 'p95_latency_ms') => {
        if (series.length === 0) return '';

        if (series.length === 1) {
            const y = padY + plotHeight - (series[0][key] / maxLatency) * plotHeight;

            return `${padX},${y} ${width - padX},${y}`;
        }

        return series
            .map((point, idx) => {
                const x = padX + (idx / (series.length - 1)) * plotWidth;
                const y = padY + plotHeight - (point[key] / maxLatency) * plotHeight;

                return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
    };

    const avgPoints = toPoints('avg_latency_ms');
    const p95Points = toPoints('p95_latency_ms');

    return (
        <EvaCard>
            <EvaCardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <EvaCardTitle className="text-base">Request Latency Trend (ms)</EvaCardTitle>
                        <EvaCardDescription>Average vs P95 response time across time buckets</EvaCardDescription>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                            <span className="h-0.5 w-3 bg-emerald-500" />
                            Avg (ms)
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-0.5 w-3 bg-amber-500" />
                            P95 (ms)
                        </span>
                    </div>
                </div>
            </EvaCardHeader>
            <EvaCardContent>
                {series.length === 0 ? (
                    <div className="flex h-52 items-center justify-center text-sm text-muted-foreground">Belum ada data latency pada rentang waktu ini.</div>
                ) : (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                            <span>Peak: {Math.round(maxLatency)} ms</span>
                            <span>0 ms baseline</span>
                        </div>
                        <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full overflow-visible" role="img" aria-label="Request latency line chart">
                            {[0.25, 0.5, 0.75, 1].map((ratio) => {
                                const y = padY + plotHeight * (1 - ratio);

                                return <line key={ratio} x1={padX} y1={y} x2={width - padX} y2={y} stroke="currentColor" strokeOpacity={0.12} strokeDasharray="4 4" />;
                            })}
                            <polyline fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={p95Points} />
                            <polyline fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={avgPoints} />
                        </svg>
                        <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                            <span>{series[0]?.label}</span>
                            <span>{series[Math.floor(series.length / 2)]?.label}</span>
                            <span>{series[series.length - 1]?.label}</span>
                        </div>
                    </div>
                )}
            </EvaCardContent>
        </EvaCard>
    );
}
