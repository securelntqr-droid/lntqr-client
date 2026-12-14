import React, { useMemo, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PieChart as PieChartIcon, BarChart3 } from "lucide-react";
import type { SummaryCardsData } from "@/services/dashboard.service";

interface Props {
    data: SummaryCardsData;
}

interface MetricItem {
    key: "totalTools" | "available" | "moving" | "repair" | "missing" | "scrap";
    label: string;
    shortLabel: string;
    count: number;
    color: string;
    gradientFrom: string;
    gradientTo: string;
    pillClass: string;
    rowClass: string;
    labelClass: string;
    ringClass: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

function describeDonutArc(
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    startAngle: number,
    endAngle: number
) {
    const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
    const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
    const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
    const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);
    const largeArc = endAngle - startAngle <= 180 ? "0" : "1";

    return [
        "M", outerStart.x, outerStart.y,
        "A", outerR, outerR, 0, largeArc, 0, outerEnd.x, outerEnd.y,
        "L", innerEnd.x, innerEnd.y,
        "A", innerR, innerR, 0, largeArc, 1, innerStart.x, innerStart.y,
        "Z",
    ].join(" ");
}

export const ToolsAnalyticsChart: React.FC<Props> = ({ data }) => {
    const [activeTab, setActiveTab] = useState<"pie" | "bar">("pie");
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const totalTools = data.totalTools || 0;
    const available = data.available || 0;
    const moving = data.inTransit ?? data.moving ?? 0;
    const repair = data.repair ?? data.damagedRepair ?? 0;
    const missing = data.missing || 0;
    const scrap = data.scrap || 0;

    const allMetrics: MetricItem[] = useMemo(
        () => [
            {
                key: "totalTools",
                label: "Total Tools",
                shortLabel: "Total",
                count: totalTools,
                color: "#2563EB",
                gradientFrom: "#3B82F6",
                gradientTo: "#1D4ED8",
                pillClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
                rowClass: "bg-gradient-to-r from-blue-50/90 via-blue-50/40 to-white dark:from-blue-950/35 dark:via-blue-900/15 dark:to-card border-blue-200/90 dark:border-blue-800/60",
                labelClass: "text-blue-800 dark:text-blue-200",
                ringClass: "ring-blue-500/30",
            },
            {
                key: "available",
                label: "Available",
                shortLabel: "Available",
                count: available,
                color: "#10B981",
                gradientFrom: "#34D399",
                gradientTo: "#059669",
                pillClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
                rowClass: "bg-gradient-to-r from-emerald-50/90 via-emerald-50/40 to-white dark:from-emerald-950/35 dark:via-emerald-900/15 dark:to-card border-emerald-200/90 dark:border-emerald-800/60",
                labelClass: "text-emerald-800 dark:text-emerald-200",
                ringClass: "ring-emerald-500/30",
            },
            {
                key: "moving",
                label: "Moving",
                shortLabel: "Moving",
                count: moving,
                color: "#06B6D4",
                gradientFrom: "#22D3EE",
                gradientTo: "#0891B2",
                pillClass: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
                rowClass: "bg-gradient-to-r from-cyan-50/90 via-cyan-50/40 to-white dark:from-cyan-950/35 dark:via-cyan-900/15 dark:to-card border-cyan-200/90 dark:border-cyan-800/60",
                labelClass: "text-cyan-800 dark:text-cyan-200",
                ringClass: "ring-cyan-500/30",
            },
            {
                key: "repair",
                label: "Repair",
                shortLabel: "Repair",
                count: repair,
                color: "#F59E0B",
                gradientFrom: "#FBBF24",
                gradientTo: "#D97706",
                pillClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
                rowClass: "bg-gradient-to-r from-amber-50/90 via-amber-50/40 to-white dark:from-amber-950/35 dark:via-amber-900/15 dark:to-card border-amber-200/90 dark:border-amber-800/60",
                labelClass: "text-amber-800 dark:text-amber-200",
                ringClass: "ring-amber-500/30",
            },
            {
                key: "missing",
                label: "Missing",
                shortLabel: "Missing",
                count: missing,
                color: "#F43F5E",
                gradientFrom: "#FB7185",
                gradientTo: "#E11D48",
                pillClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
                rowClass: "bg-gradient-to-r from-rose-50/90 via-rose-50/40 to-white dark:from-rose-950/35 dark:via-rose-900/15 dark:to-card border-rose-200/90 dark:border-rose-800/60",
                labelClass: "text-rose-800 dark:text-rose-200",
                ringClass: "ring-rose-500/30",
            },
            {
                key: "scrap",
                label: "Scrap",
                shortLabel: "Scrap",
                count: scrap,
                color: "#9333EA",
                gradientFrom: "#A855F7",
                gradientTo: "#7E22CE",
                pillClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
                rowClass: "bg-gradient-to-r from-purple-50/90 via-purple-50/40 to-white dark:from-purple-950/35 dark:via-purple-900/15 dark:to-card border-purple-200/90 dark:border-purple-800/60",
                labelClass: "text-purple-800 dark:text-purple-200",
                ringClass: "ring-purple-500/30",
            },
        ],
        [totalTools, available, moving, repair, missing, scrap]
    );

    const statusBreakdown = useMemo(
        () => allMetrics.filter((m) => m.key !== "totalTools"),
        [allMetrics]
    );

    const breakdownSum = useMemo(
        () => statusBreakdown.reduce((sum, item) => sum + item.count, 0),
        [statusBreakdown]
    );

    const pieSlices = useMemo(() => {
        const nonZero = statusBreakdown.filter((item) => item.count > 0);
        if (nonZero.length === 0) return [];

        if (nonZero.length === 1) {
            const single = nonZero[0];
            return [
                {
                    ...single,
                    pct: 100,
                    startAngle: 0,
                    endAngle: 359.99,
                    isFullCircle: true,
                },
            ];
        }

        // Ensure tiny non-zero slices (e.g., 2 repair out of 9430) remain visually discernible and hoverable
        const minDisplayAngle = 7;
        const rawAngles = nonZero.map((item) => (item.count / breakdownSum) * 360);
        const clampedAngles = rawAngles.map((deg) => Math.max(deg, minDisplayAngle));
        const clampedTotal = clampedAngles.reduce((a, b) => a + b, 0);
        const normalizedAngles = clampedAngles.map((deg) => (deg / clampedTotal) * 360);

        let currentAngle = 0;
        return nonZero.map((item, idx) => {
            const angle = normalizedAngles[idx];
            const startAngle = currentAngle;
            const endAngle = currentAngle + angle;
            currentAngle = endAngle;
            return {
                ...item,
                pct: breakdownSum > 0 ? (item.count / breakdownSum) * 100 : 0,
                startAngle,
                endAngle,
                isFullCircle: false,
            };
        });
    }, [statusBreakdown, breakdownSum]);

    const hoveredMetric = useMemo(
        () => allMetrics.find((m) => m.key === hoveredKey) || null,
        [allMetrics, hoveredKey]
    );

    const pctDenom = totalTools > 0 ? totalTools : Math.max(breakdownSum, 1);

    const barMaxValue = useMemo(() => {
        const maxCount = Math.max(...allMetrics.map((m) => m.count), 1);
        const magnitude = Math.pow(10, Math.floor(Math.log10(maxCount)));
        const step = magnitude / 2 || 1;
        return Math.ceil(maxCount / step) * step;
    }, [allMetrics]);

    const yAxisTicks = useMemo(() => {
        return [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(barMaxValue * ratio));
    }, [barMaxValue]);

    const centerTitle = hoveredMetric ? hoveredMetric.label : "Total Tools";
    const centerValue = hoveredMetric ? hoveredMetric.count : totalTools;
    const centerPct = hoveredMetric
        ? `${((hoveredMetric.count / pctDenom) * 100).toFixed(hoveredMetric.count > 0 && (hoveredMetric.count / pctDenom) * 100 < 0.1 ? 2 : 1)}%`
        : "100% Fleet";

    return (
        <Card className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md shadow-sm overflow-hidden h-full flex flex-col p-0 gap-0 transition-all hover:border-border">
            {/* Card Header with Pie / Bar Tabs */}
            <CardHeader className="p-3 sm:p-3.5 bg-gradient-to-r from-blue-500/10 via-emerald-500/5 to-purple-500/5 border-b border-border/50 shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 sm:p-2 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-blue-500/20 ring-2 ring-blue-500/10 shrink-0">
                            {activeTab === "pie" ? (
                                <PieChartIcon className="size-4 sm:size-4.5" />
                            ) : (
                                <BarChart3 className="size-4 sm:size-4.5" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <CardTitle className="text-sm sm:text-base font-bold tracking-tight text-foreground truncate">
                                Tools Overview Analytics
                            </CardTitle>
                            <CardDescription className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5 leading-snug truncate">
                                Live distribution across Total, Available, Moving, Repair, Missing &amp; Scrap
                            </CardDescription>
                        </div>
                    </div>

                    {/* Pie Chart & Bar Chart Tab Switcher */}
                    <div
                        role="tablist"
                        aria-label="Chart view selector"
                        className="inline-flex items-center gap-1 bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 p-1 rounded-xl border border-indigo-500/25 shrink-0 self-start sm:self-center shadow-2xs"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "pie"}
                            onClick={() => {
                                setActiveTab("pie");
                                setHoveredKey(null);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                activeTab === "pie"
                                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/25"
                                    : "text-blue-700 dark:text-blue-300 hover:bg-blue-500/15"
                            }`}
                        >
                            <PieChartIcon className="size-3.5" />
                            <span>Pie Chart</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "bar"}
                            onClick={() => {
                                setActiveTab("bar");
                                setHoveredKey(null);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                activeTab === "bar"
                                    ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm shadow-purple-500/25"
                                    : "text-purple-700 dark:text-purple-300 hover:bg-purple-500/15"
                            }`}
                        >
                            <BarChart3 className="size-3.5" />
                            <span>Bar Chart</span>
                        </button>
                    </div>
                </div>
            </CardHeader>

            {/* Chart Content */}
            <CardContent className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col justify-between gap-3 overflow-y-auto">
                {activeTab === "pie" ? (
                    <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-4 md:gap-5 min-h-[240px]">
                        {/* Donut / Pie SVG */}
                        <div className="relative w-56 h-56 sm:w-64 sm:h-64 shrink-0 flex items-center justify-center">
                            <svg
                                viewBox="0 0 220 220"
                                className="w-full h-full drop-shadow-sm overflow-visible"
                                role="img"
                                aria-label="Tools status breakdown pie chart"
                            >
                                <defs>
                                    {allMetrics.map((m) => (
                                        <linearGradient
                                            key={m.key}
                                            id={`pie-grad-${m.key}`}
                                            x1="0%"
                                            y1="0%"
                                            x2="100%"
                                            y2="100%"
                                        >
                                            <stop offset="0%" stopColor={m.gradientFrom} />
                                            <stop offset="100%" stopColor={m.gradientTo} />
                                        </linearGradient>
                                    ))}
                                </defs>

                                {pieSlices.length === 0 ? (
                                    <circle
                                        cx="110"
                                        cy="110"
                                        r="74"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="32"
                                        className="text-muted/40"
                                    />
                                ) : (
                                    pieSlices.map((slice) => {
                                        const isHovered = hoveredKey === slice.key;
                                        const isDimmed = hoveredKey !== null && hoveredKey !== "totalTools" && !isHovered;

                                        if (slice.isFullCircle) {
                                            return (
                                                <circle
                                                    key={slice.key}
                                                    cx="110"
                                                    cy="110"
                                                    r="75"
                                                    fill="none"
                                                    stroke={`url(#pie-grad-${slice.key})`}
                                                    strokeWidth={isHovered ? 40 : 36}
                                                    className="transition-all duration-200"
                                                    onMouseEnter={() => setHoveredKey(slice.key)}
                                                    onMouseLeave={() => setHoveredKey(null)}
                                                />
                                            );
                                        }

                                        const gap = pieSlices.length > 1 ? 1.4 : 0;
                                        const outerR = isHovered ? 98 : 93;
                                        const innerR = 56;
                                        const d = describeDonutArc(
                                            110,
                                            110,
                                            outerR,
                                            innerR,
                                            slice.startAngle + gap / 2,
                                            slice.endAngle - gap / 2
                                        );

                                        return (
                                            <path
                                                key={slice.key}
                                                d={d}
                                                fill={`url(#pie-grad-${slice.key})`}
                                                opacity={isDimmed ? 0.45 : 1}
                                                className="transition-all duration-200"
                                                onMouseEnter={() => setHoveredKey(slice.key)}
                                                onMouseLeave={() => setHoveredKey(null)}
                                            />
                                        );
                                    })
                                )}
                            </svg>

                            {/* Donut Center Metric Display */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground leading-tight">
                                    {centerTitle}
                                </span>
                                <span className="text-2xl font-extrabold tracking-tight text-foreground tabular-nums mt-0.5">
                                    {centerValue.toLocaleString()}
                                </span>
                                <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 border"
                                    style={{
                                        color: hoveredMetric ? hoveredMetric.color : "#2563EB",
                                        borderColor: hoveredMetric ? `${hoveredMetric.color}40` : "#2563EB40",
                                        backgroundColor: hoveredMetric ? `${hoveredMetric.color}15` : "#2563EB15",
                                    }}
                                >
                                    {centerPct}
                                </span>
                            </div>
                        </div>

                        {/* Interactive 6-Metric Legend (Total + 5 Status Breakdowns) */}
                        <div className="w-full flex-1 grid grid-cols-2 sm:grid-cols-1 gap-2 min-w-0">
                            {allMetrics.map((item) => {
                                const pct = (item.count / pctDenom) * 100;
                                const isActive = hoveredKey === item.key;

                                return (
                                    <div
                                        key={item.key}
                                        onMouseEnter={() => setHoveredKey(item.key)}
                                        onMouseLeave={() => setHoveredKey(null)}
                                        className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-left transition-all select-none shadow-2xs ${item.rowClass} ${
                                            isActive
                                                ? `ring-2 ${item.ringClass} shadow-xs scale-[1.01]`
                                                : "hover:brightness-[0.98] dark:hover:brightness-110"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span
                                                className="size-2.5 rounded-full shrink-0 shadow-2xs"
                                                style={{ backgroundColor: item.color }}
                                            />
                                            <span className={`text-xs font-bold truncate ${item.labelClass}`}>
                                                {item.label}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className={`text-xs font-extrabold tabular-nums ${item.labelClass}`}>
                                                {item.count.toLocaleString()}
                                            </span>
                                            <span className={`hidden sm:inline-flex text-[10px] font-bold px-1.5 py-0.5 rounded-md border tabular-nums min-w-[44px] justify-center ${item.pillClass}`}>
                                                {item.key === "totalTools"
                                                    ? "100%"
                                                    : `${pct > 0 && pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1)}%`}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* Colorful Bar Chart View showing all 6 tool metrics */
                    <div className="flex-1 flex flex-col justify-between gap-3 min-h-[240px]">
                        <div className="flex-1 flex gap-2 items-stretch min-h-[195px] pt-4 pb-1">
                            {/* Y-Axis Scale */}
                            <div className="flex flex-col-reverse justify-between text-[10px] font-semibold text-muted-foreground tabular-nums pr-1 pb-6 select-none">
                                {yAxisTicks.map((tick, idx) => (
                                    <span key={idx} className="leading-none">
                                        {tick >= 1000 ? `${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k` : tick}
                                    </span>
                                ))}
                            </div>

                            {/* Bars Area with Gridlines */}
                            <div className="relative flex-1 flex flex-col">
                                <div className="relative flex-1 border-b border-l border-border/70">
                                    {/* Horizontal Gridlines */}
                                    {[0.25, 0.5, 0.75, 1].map((ratio) => (
                                        <div
                                            key={ratio}
                                            className="absolute inset-x-0 border-t border-dashed border-border/45 pointer-events-none"
                                            style={{ bottom: `${ratio * 100}%` }}
                                        />
                                    ))}

                                    {/* Vertical Gradient Bars */}
                                    <div className="absolute inset-0 flex items-end justify-around gap-1.5 sm:gap-3 px-1.5 sm:px-3">
                                        {allMetrics.map((item) => {
                                            const rawPct = barMaxValue > 0 ? (item.count / barMaxValue) * 100 : 0;
                                            const heightPct = item.count === 0 ? 2 : Math.max(rawPct, 4);
                                            const isHovered = hoveredKey === item.key;
                                            const isDimmed = hoveredKey !== null && !isHovered;

                                            return (
                                                <div
                                                    key={item.key}
                                                    onMouseEnter={() => setHoveredKey(item.key)}
                                                    onMouseLeave={() => setHoveredKey(null)}
                                                    className="flex-1 h-full flex flex-col items-center justify-end group min-w-0 select-none"
                                                    title={`${item.label}: ${item.count.toLocaleString()}`}
                                                >
                                                    {/* Count Value Pill Above Bar */}
                                                    <span
                                                        className={`text-[10px] sm:text-[11px] font-extrabold tabular-nums mb-1 transition-transform duration-200 ${
                                                            isHovered ? "-translate-y-0.5 scale-105" : ""
                                                        }`}
                                                        style={{ color: item.color }}
                                                    >
                                                        {item.count.toLocaleString()}
                                                    </span>

                                                    {/* Bar Column */}
                                                    <div
                                                        className="w-full max-w-[44px] rounded-t-lg transition-all duration-300 shadow-sm relative overflow-hidden"
                                                        style={{
                                                            height: `${heightPct}%`,
                                                            background:
                                                                item.count === 0
                                                                    ? `${item.color}30`
                                                                    : `linear-gradient(180deg, ${item.gradientFrom} 0%, ${item.gradientTo} 100%)`,
                                                            opacity: isDimmed ? 0.5 : 1,
                                                            boxShadow: isHovered
                                                                ? `0 6px 16px -3px ${item.color}55`
                                                                : undefined,
                                                        }}
                                                    >
                                                        <div className="absolute inset-x-0 top-0 h-1 bg-white/30" />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* X-Axis Category Labels */}
                                <div className="flex items-center justify-around gap-1.5 sm:gap-3 px-1.5 sm:px-3 pt-1.5 h-6">
                                    {allMetrics.map((item) => (
                                        <span
                                            key={item.key}
                                            className={`flex-1 text-center text-[10px] sm:text-[11px] font-bold truncate ${
                                                hoveredKey === item.key
                                                    ? "text-foreground"
                                                    : "text-muted-foreground"
                                            }`}
                                        >
                                            {item.shortLabel}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Bottom Summary Pill Strip */}
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-border/50">
                            {allMetrics.map((item) => (
                                <div
                                    key={item.key}
                                    onMouseEnter={() => setHoveredKey(item.key)}
                                    onMouseLeave={() => setHoveredKey(null)}
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all select-none ${item.pillClass} ${
                                        hoveredKey === item.key ? "scale-105 shadow-xs" : ""
                                    }`}
                                >
                                    <span
                                        className="size-1.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                    />
                                    <span>{item.shortLabel}:</span>
                                    <span className="tabular-nums">{item.count.toLocaleString()}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default ToolsAnalyticsChart;
