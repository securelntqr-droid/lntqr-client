import React, { useMemo, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
    CalendarDays,
    ChevronDown,
    FileSpreadsheet,
    TrendingUp,
    TrendingDown,
    FileText,
    RotateCcw,
    ArrowLeftRight,
    Trash2,
    Layers,
} from "lucide-react";
import type { ChallanAnalyticsItem } from "@/services/dashboard.service";

interface ChallanOverviewSectionProps {
    records: ChallanAnalyticsItem[];
}

type TimePreset = "thisMonth" | "lastMonth" | "6m" | "custom";

const TIME_PRESETS: { key: Exclude<TimePreset, "custom">; label: string }[] = [
    { key: "thisMonth", label: "This Month" },
    { key: "lastMonth", label: "Last Month" },
    { key: "6m", label: "Last 6 Months" },
];

type SeriesKey = "dc" | "rc" | "transfer" | "scrap";

const formatRangeDate = (date: Date) =>
    date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
    });

const formatInputDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

const parseInputDate = (val: string, isEndOfDay = false) => {
    const [y, m, d] = val.split("-").map(Number);
    if (!y || !m || !d) return null;
    return isEndOfDay
        ? new Date(y, m - 1, d, 23, 59, 59, 999)
        : new Date(y, m - 1, d, 0, 0, 0, 0);
};

const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

const aggregateRecords = (items: ChallanAnalyticsItem[]) => {
    let dc = 0;
    let rc = 0;
    let transfer = 0;
    let scrap = 0;
    let totalTools = 0;
    let active = 0;
    let completed = 0;

    for (const item of items) {
        if (item.category === "DC") dc += 1;
        else if (item.category === "RC") rc += 1;
        else if (item.category === "Transfer") transfer += 1;
        else if (item.category === "Scrap") scrap += 1;

        totalTools += item.toolCount || 0;
        if (item.status === "Active" || item.status === "Partial" || item.status === "Draft") {
            active += 1;
        } else {
            completed += 1;
        }
    }

    return {
        dc,
        rc,
        transfer,
        scrap,
        total: dc + rc + transfer + scrap,
        totalTools,
        active,
        completed,
    };
};

interface SeriesMetaItem {
    key: SeriesKey;
    label: string;
    shortLabel: string;
    color: string;
    gradientFrom: string;
    gradientTo: string;
    tintBg: string;
    cardClass: string;
    titleClass: string;
    countClass: string;
    iconBgClass: string;
    pillClass: string;
    Icon: React.ComponentType<{ className?: string }>;
}

const SERIES_META: SeriesMetaItem[] = [
    {
        key: "dc",
        label: "DC (Delivery Challan)",
        shortLabel: "Delivery (DC)",
        color: "#2563EB",
        gradientFrom: "#3B82F6",
        gradientTo: "#1D4ED8",
        tintBg: "#DBEAFE",
        cardClass: "bg-gradient-to-br from-blue-50/95 via-sky-50/40 to-white border-blue-200/80",
        titleClass: "text-blue-800",
        countClass: "text-blue-700",
        iconBgClass: "bg-blue-600 text-white shadow-blue-500/20",
        pillClass: "bg-blue-500/10 text-blue-700 border-blue-500/25",
        Icon: FileText,
    },
    {
        key: "rc",
        label: "RC (Return Challan)",
        shortLabel: "Return (RC)",
        color: "#10B981",
        gradientFrom: "#34D399",
        gradientTo: "#059669",
        tintBg: "#D1FAE5",
        cardClass: "bg-gradient-to-br from-emerald-50/95 via-teal-50/40 to-white border-emerald-200/80",
        titleClass: "text-emerald-800",
        countClass: "text-emerald-700",
        iconBgClass: "bg-emerald-600 text-white shadow-emerald-500/20",
        pillClass: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
        Icon: RotateCcw,
    },
    {
        key: "transfer",
        label: "Store Transfer Challan",
        shortLabel: "Store Transfer",
        color: "#F59E0B",
        gradientFrom: "#FBBF24",
        gradientTo: "#D97706",
        tintBg: "#FEF3C7",
        cardClass: "bg-gradient-to-br from-amber-50/95 via-orange-50/40 to-white border-amber-200/80",
        titleClass: "text-amber-800",
        countClass: "text-amber-700",
        iconBgClass: "bg-amber-500 text-white shadow-amber-500/20",
        pillClass: "bg-amber-500/10 text-amber-700 border-amber-500/25",
        Icon: ArrowLeftRight,
    },
    {
        key: "scrap",
        label: "Scrap Disposal Challan",
        shortLabel: "Scrap Disposal",
        color: "#9333EA",
        gradientFrom: "#A855F7",
        gradientTo: "#7E22CE",
        tintBg: "#F3E8FF",
        cardClass: "bg-gradient-to-br from-purple-50/95 via-fuchsia-50/40 to-white border-purple-200/80",
        titleClass: "text-purple-800",
        countClass: "text-purple-700",
        iconBgClass: "bg-purple-600 text-white shadow-purple-500/20",
        pillClass: "bg-purple-500/10 text-purple-700 border-purple-500/25",
        Icon: Trash2,
    },
];

export const ChallanOverviewSection: React.FC<ChallanOverviewSectionProps> = ({ records }) => {
    const now = new Date();
    const defaultStartStr = formatInputDate(new Date(now.getFullYear(), now.getMonth(), 1));
    const defaultEndStr = formatInputDate(now);

    const [preset, setPreset] = useState<TimePreset>("thisMonth");
    const [customStartDate, setCustomStartDate] = useState<string>(defaultStartStr);
    const [customEndDate, setCustomEndDate] = useState<string>(defaultEndStr);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [pickingEdge, setPickingEdge] = useState<"start" | "end">("start");
    const [hoveredSeries, setHoveredSeries] = useState<SeriesKey | null>(null);
    const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

    const parsedRecords = useMemo(
        () =>
            (records || [])
                .map((r) => ({ ...r, parsedDate: new Date(r.date) }))
                .filter((r) => !Number.isNaN(r.parsedDate.getTime())),
        [records]
    );

    const { rangeStart, rangeEnd, activeRangeLabel, selectedPeriodTitle, chartHeading } = useMemo(() => {
        const ref = new Date();
        let start = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
        let end = endOfDay(ref);
        let title = "This Month Created";
        let heading = `This Month (${ref.toLocaleDateString("en-US", { month: "long", year: "numeric" })})`;

        if (preset === "lastMonth") {
            const lastDate = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
            start = new Date(ref.getFullYear(), ref.getMonth() - 1, 1, 0, 0, 0, 0);
            end = new Date(ref.getFullYear(), ref.getMonth(), 0, 23, 59, 59, 999);
            title = "Last Month Created";
            heading = `Last Month (${lastDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })})`;
        } else if (preset === "6m") {
            start = new Date(ref.getFullYear(), ref.getMonth() - 5, 1, 0, 0, 0, 0);
            end = endOfDay(ref);
            title = "Last 6 Months Created";
            heading = "6-Month Monthly Breakdown";
        } else if (preset === "custom") {
            const parsedStart =
                parseInputDate(customStartDate, false) ||
                new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
            const parsedEnd = parseInputDate(customEndDate, true) || endOfDay(ref);
            if (parsedStart.getTime() <= parsedEnd.getTime()) {
                start = parsedStart;
                end = parsedEnd;
            } else {
                start = parsedEnd;
                end = parsedStart;
            }
            title = "Selected Range Created";
            heading = `Selected Range (${formatRangeDate(start)} – ${formatRangeDate(end)})`;
        }

        return {
            rangeStart: start,
            rangeEnd: end,
            activeRangeLabel: `${formatRangeDate(start)} - ${formatRangeDate(end)}`,
            selectedPeriodTitle: title,
            chartHeading: heading,
        };
    }, [preset, customStartDate, customEndDate]);

    const activeStartStr = useMemo(() => formatInputDate(rangeStart), [rangeStart]);
    const activeEndStr = useMemo(() => formatInputDate(rangeEnd), [rangeEnd]);

    const handleCalendarOpenChange = (open: boolean) => {
        if (open) {
            setCustomStartDate(activeStartStr);
            setCustomEndDate(activeEndStr);
            setPickingEdge("start");
        }
        setCalendarOpen(open);
    };

    const handleCalendarDateSelect = (_date: Date, dateString: string) => {
        if (pickingEdge === "start") {
            setCustomStartDate(dateString);
            if (dateString > customEndDate) {
                setCustomEndDate(dateString);
            }
            setPreset("custom");
            setPickingEdge("end");
        } else {
            if (dateString < customStartDate) {
                setCustomEndDate(customStartDate);
                setCustomStartDate(dateString);
            } else {
                setCustomEndDate(dateString);
            }
            setPreset("custom");
            setPickingEdge("start");
            setCalendarOpen(false);
        }
    };

    const selectedStats = useMemo(() => {
        const filtered = parsedRecords.filter(
            (r) => r.parsedDate >= rangeStart && r.parsedDate <= rangeEnd
        );
        return aggregateRecords(filtered);
    }, [parsedRecords, rangeStart, rangeEnd]);

    const prevMonthStats = useMemo(() => {
        const ref = new Date();
        const prevStart = new Date(ref.getFullYear(), ref.getMonth() - 1, 1, 0, 0, 0, 0);
        const prevEnd = new Date(ref.getFullYear(), ref.getMonth(), 0, 23, 59, 59, 999);
        const filtered = parsedRecords.filter(
            (r) => r.parsedDate >= prevStart && r.parsedDate <= prevEnd
        );
        return aggregateRecords(filtered);
    }, [parsedRecords]);

    const thisMonthStats = useMemo(() => {
        const ref = new Date();
        const mStart = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
        const mEnd = endOfDay(ref);
        const filtered = parsedRecords.filter(
            (r) => r.parsedDate >= mStart && r.parsedDate <= mEnd
        );
        return aggregateRecords(filtered);
    }, [parsedRecords]);

    const monthlyGroups = useMemo(() => {
        if (preset !== "6m") return [];
        const ref = new Date();
        const groups = [];
        for (let i = 5; i >= 0; i--) {
            const mDate = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
            const mStart = new Date(mDate.getFullYear(), mDate.getMonth(), 1, 0, 0, 0, 0);
            const mEnd = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0, 23, 59, 59, 999);
            const items = parsedRecords.filter((r) => r.parsedDate >= mStart && r.parsedDate <= mEnd);
            const stats = aggregateRecords(items);
            groups.push({
                key: `${mDate.getFullYear()}-${mDate.getMonth()}`,
                shortMonth: mDate.toLocaleDateString("en-US", { month: "short" }),
                fullMonth: mDate.toLocaleDateString("en-US", { month: "long" }),
                year: String(mDate.getFullYear()),
                ...stats,
            });
        }
        return groups;
    }, [preset, parsedRecords]);

    const chartMaxVal = useMemo(() => {
        const values =
            preset === "6m"
                ? monthlyGroups.flatMap((g) => [g.dc, g.rc, g.transfer, g.scrap])
                : [selectedStats.dc, selectedStats.rc, selectedStats.transfer, selectedStats.scrap];
        const maxRaw = Math.max(...values, 4);
        if (maxRaw <= 4) return 4;
        if (maxRaw <= 8) return 8;
        if (maxRaw <= 12) return 12;
        if (maxRaw <= 20) return 20;
        const step = Math.ceil(maxRaw / 4 / 5) * 5;
        return step * 4;
    }, [preset, monthlyGroups, selectedStats]);

    const yAxisTicks = useMemo(() => {
        return [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(chartMaxVal * ratio));
    }, [chartMaxVal]);

    const monthDelta = thisMonthStats.total - prevMonthStats.total;
    const hoveredMonthObj = useMemo(
        () => monthlyGroups.find((g) => g.key === hoveredMonthKey) || null,
        [monthlyGroups, hoveredMonthKey]
    );

    return (
        <Card className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-md shadow-sm overflow-hidden p-0 gap-0">
            {/* Header */}
            <CardHeader className="p-3.5 sm:p-4 bg-gradient-to-r from-blue-500/10 via-indigo-500/8 to-purple-500/10 border-b border-border/50">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-blue-500/20 ring-2 ring-blue-500/10 shrink-0">
                            <FileSpreadsheet className="size-4.5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <CardTitle className="text-sm sm:text-base font-bold tracking-tight text-foreground">
                                    Challan Overview
                                </CardTitle>
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        monthDelta >= 0
                                            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
                                            : "bg-rose-500/10 text-rose-700 border-rose-500/25"
                                    }`}
                                >
                                    {monthDelta >= 0 ? (
                                        <TrendingUp className="size-3" />
                                    ) : (
                                        <TrendingDown className="size-3" />
                                    )}
                                    This Month: {thisMonthStats.total} vs Prev Month: {prevMonthStats.total}
                                </span>
                            </div>
                            <CardDescription className="text-[11px] text-muted-foreground mt-0.5 truncate">
                                Created DC, RC, Store Transfer &amp; Scrap Disposal Challans analytics
                            </CardDescription>
                        </div>
                    </div>

                    {/* Timeframe Filters & Date Range */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div
                            role="tablist"
                            aria-label="Challan timeframe selector"
                            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 border border-indigo-500/20 shadow-2xs"
                        >
                            {TIME_PRESETS.map((tab) => {
                                const isActive = preset === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => {
                                            setPreset(tab.key);
                                            setHoveredMonthKey(null);
                                        }}
                                        className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                            isActive
                                                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/25"
                                                : "text-slate-600 hover:text-indigo-700 hover:bg-white/70"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        <Popover open={calendarOpen} onOpenChange={handleCalendarOpenChange}>
                            <PopoverTrigger asChild>
                                <button
                                    type="button"
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold shadow-2xs transition-all cursor-pointer ${
                                        preset === "custom"
                                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-indigo-600 shadow-sm shadow-blue-500/25"
                                            : "bg-white/90 text-indigo-700 border-indigo-200/80 hover:bg-indigo-50/70"
                                    }`}
                                >
                                    <CalendarDays
                                        className={`size-3.5 shrink-0 ${
                                            preset === "custom" ? "text-white" : "text-indigo-600"
                                        }`}
                                    />
                                    <span>{activeRangeLabel}</span>
                                    <ChevronDown
                                        className={`size-3 shrink-0 opacity-75 ${
                                            preset === "custom" ? "text-white" : "text-indigo-500"
                                        }`}
                                    />
                                </button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-auto p-3">
                                <div className="space-y-2.5">
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setPickingEdge("start")}
                                            className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                                pickingEdge === "start"
                                                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                                    : "border-border bg-muted/30 text-muted-foreground hover:text-foreground"
                                            }`}
                                        >
                                            <div className="text-[9.5px] font-bold uppercase tracking-wider opacity-75">
                                                From Date
                                            </div>
                                            <div className="text-[11px] font-bold tabular-nums">
                                                {formatRangeDate(parseInputDate(customStartDate) || rangeStart)}
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPickingEdge("end")}
                                            className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                                pickingEdge === "end"
                                                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                                    : "border-border bg-muted/30 text-muted-foreground hover:text-foreground"
                                            }`}
                                        >
                                            <div className="text-[9.5px] font-bold uppercase tracking-wider opacity-75">
                                                To Date
                                            </div>
                                            <div className="text-[11px] font-bold tabular-nums">
                                                {formatRangeDate(parseInputDate(customEndDate) || rangeEnd)}
                                            </div>
                                        </button>
                                    </div>

                                    <Calendar
                                        selected={pickingEdge === "start" ? customStartDate : customEndDate}
                                        rangeStart={customStartDate}
                                        rangeEnd={customEndDate}
                                        onSelect={handleCalendarDateSelect}
                                        className="rounded-xl border border-border/60"
                                    />
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
                {/* Colorful 5-Card Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {/* Total Card */}
                    <div className="col-span-2 sm:col-span-1 rounded-xl border border-indigo-200/85 bg-gradient-to-br from-indigo-50/95 via-blue-50/40 to-white p-3.5 flex flex-col justify-between gap-2 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 truncate">
                                {selectedPeriodTitle}
                            </span>
                            <div className="size-7 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                                <Layers className="size-3.5" />
                            </div>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-2xl font-extrabold text-indigo-700 tabular-nums leading-none">
                                {selectedStats.total}
                            </span>
                            <span className="text-[10.5px] font-semibold text-slate-500 truncate">
                                {selectedStats.totalTools} tools
                            </span>
                        </div>
                        <div className="text-[10.5px] font-semibold text-slate-500">
                            {selectedStats.active} Active &bull; {selectedStats.completed} Done
                        </div>
                    </div>

                    {/* 4 Individual Challan Type Cards */}
                    {SERIES_META.map((series) => {
                        const count = selectedStats[series.key];
                        const prevCount = prevMonthStats[series.key];
                        const pct =
                            selectedStats.total > 0
                                ? ((count / selectedStats.total) * 100).toFixed(0)
                                : "0";
                        const SeriesIcon = series.Icon;
                        const isHighlighted = hoveredSeries === series.key;

                        return (
                            <div
                                key={series.key}
                                onMouseEnter={() => setHoveredSeries(series.key)}
                                onMouseLeave={() => setHoveredSeries(null)}
                                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 shadow-2xs transition-all select-none ${
                                    series.cardClass
                                } ${isHighlighted ? "ring-2 ring-offset-1 ring-indigo-300 -translate-y-0.5" : ""}`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${series.titleClass}`}>
                                        {series.shortLabel}
                                    </span>
                                    <div className={`size-7 rounded-lg flex items-center justify-center shadow-xs shrink-0 ${series.iconBgClass}`}>
                                        <SeriesIcon className="size-3.5" />
                                    </div>
                                </div>
                                <div className="flex items-baseline justify-between gap-2">
                                    <span className={`text-2xl font-extrabold tabular-nums leading-none ${series.countClass}`}>
                                        {count}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${series.pillClass}`}>
                                        {pct}% share
                                    </span>
                                </div>
                                <div className="text-[10.5px] font-semibold text-slate-500">
                                    Prev Month: {prevCount}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Inner Vertical Column Chart Panel */}
                <div className="rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-50/60 via-white to-white p-4 sm:p-5">
                    {/* Chart Sub-Header with Live Hover Info & Non-Clickable Legend */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-4 mb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-800">{chartHeading}</span>
                            {preset === "6m" && hoveredMonthObj && (
                                <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-[10.5px] font-bold text-indigo-700">
                                    {hoveredMonthObj.fullMonth} {hoveredMonthObj.year}: {hoveredMonthObj.total} total (
                                    {hoveredMonthObj.dc} DC &bull; {hoveredMonthObj.rc} RC &bull; {hoveredMonthObj.transfer} Tr &bull;{" "}
                                    {hoveredMonthObj.scrap} Sc)
                                </span>
                            )}
                        </div>

                        {/* Non-Clickable Color Legend */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            {SERIES_META.map((series) => (
                                <div
                                    key={series.key}
                                    onMouseEnter={() => setHoveredSeries(series.key)}
                                    onMouseLeave={() => setHoveredSeries(null)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border select-none transition-all ${
                                        series.pillClass
                                    } ${hoveredSeries === series.key ? "scale-105 shadow-2xs" : ""}`}
                                >
                                    <span
                                        className="size-2 rounded-full shrink-0"
                                        style={{ backgroundColor: series.color }}
                                    />
                                    <span>{series.shortLabel}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Vertical Column Chart Canvas */}
                    <div className="flex flex-col select-none">
                        <div className="flex gap-2.5 sm:gap-3 h-[240px] sm:h-[260px] pt-6">
                            {/* Y-Axis Ticks */}
                            <div className="w-8 sm:w-10 flex flex-col justify-between items-end pr-1.5 text-[10.5px] font-bold text-slate-400 tabular-nums shrink-0 pb-0.5">
                                {yAxisTicks.map((tick, idx) => (
                                    <span key={idx} className="leading-none">
                                        {tick}
                                    </span>
                                ))}
                            </div>

                            {/* Grid & Vertical Bars Area */}
                            <div className="relative flex-1 border-b border-l border-slate-200">
                                {/* Horizontal Dashed Gridlines */}
                                {[0.25, 0.5, 0.75, 1].map((ratio) => (
                                    <div
                                        key={ratio}
                                        className="absolute inset-x-0 border-t border-dashed border-slate-200/80 pointer-events-none"
                                        style={{ bottom: `${ratio * 100}%` }}
                                    />
                                ))}

                                {preset === "6m" ? (
                                    /* 6-Month Grouped Vertical Columns */
                                    <div className="absolute inset-0 flex items-end justify-around gap-1.5 sm:gap-3 px-1.5 sm:px-4">
                                        {monthlyGroups.map((group) => {
                                            const isMonthHovered = hoveredMonthKey === group.key;
                                            return (
                                                <div
                                                    key={group.key}
                                                    onMouseEnter={() => setHoveredMonthKey(group.key)}
                                                    onMouseLeave={() => setHoveredMonthKey(null)}
                                                    className={`flex-1 h-full flex items-end justify-center gap-1 sm:gap-1.5 px-1 rounded-t-xl transition-colors ${
                                                        isMonthHovered ? "bg-indigo-50/60" : ""
                                                    }`}
                                                >
                                                    {SERIES_META.map((series) => {
                                                        const val = group[series.key];
                                                        const rawPct = chartMaxVal > 0 ? (val / chartMaxVal) * 100 : 0;
                                                        const heightPct = val === 0 ? 2 : Math.max(rawPct, 4);
                                                        const isSeriesDimmed =
                                                            hoveredSeries !== null && hoveredSeries !== series.key;

                                                        return (
                                                            <div
                                                                key={series.key}
                                                                onMouseEnter={() => setHoveredSeries(series.key)}
                                                                onMouseLeave={() => setHoveredSeries(null)}
                                                                title={`${group.fullMonth} ${group.year} — ${series.label}: ${val}`}
                                                                className="flex-1 max-w-[26px] h-full flex flex-col items-center justify-end"
                                                            >
                                                                {val > 0 && (
                                                                    <span
                                                                        className="text-[10px] font-extrabold tabular-nums mb-1 leading-none"
                                                                        style={{
                                                                            color: series.color,
                                                                            opacity: isSeriesDimmed ? 0.45 : 1,
                                                                        }}
                                                                    >
                                                                        {val}
                                                                    </span>
                                                                )}
                                                                <div
                                                                    className="w-full rounded-t-md transition-all duration-300 relative overflow-hidden"
                                                                    style={{
                                                                        height: `${heightPct}%`,
                                                                        background:
                                                                            val === 0
                                                                                ? series.tintBg
                                                                                : `linear-gradient(180deg, ${series.gradientFrom} 0%, ${series.gradientTo} 100%)`,
                                                                        opacity: isSeriesDimmed ? 0.35 : 1,
                                                                    }}
                                                                >
                                                                    {val > 0 && (
                                                                        <div className="absolute inset-x-0 top-0 h-1 bg-white/30" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    /* Single Period (This Month / Last Month / Custom Range) — 4 Bold Vertical Columns */
                                    <div className="absolute inset-0 flex items-end justify-around gap-3 sm:gap-6 px-3 sm:px-8">
                                        {SERIES_META.map((series) => {
                                            const val = selectedStats[series.key];
                                            const rawPct = chartMaxVal > 0 ? (val / chartMaxVal) * 100 : 0;
                                            const heightPct = val === 0 ? 2.5 : Math.max(rawPct, 5);
                                            const isHovered = hoveredSeries === series.key;
                                            const isDimmed = hoveredSeries !== null && !isHovered;

                                            return (
                                                <div
                                                    key={series.key}
                                                    onMouseEnter={() => setHoveredSeries(series.key)}
                                                    onMouseLeave={() => setHoveredSeries(null)}
                                                    title={`${series.label}: ${val}`}
                                                    className="flex-1 max-w-[110px] h-full flex flex-col items-center justify-end"
                                                >
                                                    <span
                                                        className={`text-xs font-extrabold tabular-nums mb-1.5 px-2 py-0.5 rounded-full border transition-transform ${
                                                            series.pillClass
                                                        } ${isHovered ? "-translate-y-0.5 scale-105" : ""}`}
                                                    >
                                                        {val}
                                                    </span>
                                                    <div
                                                        className="w-full max-w-[58px] rounded-t-xl transition-all duration-300 shadow-xs relative overflow-hidden"
                                                        style={{
                                                            height: `${heightPct}%`,
                                                            background:
                                                                val === 0
                                                                    ? series.tintBg
                                                                    : `linear-gradient(180deg, ${series.gradientFrom} 0%, ${series.gradientTo} 100%)`,
                                                            opacity: isDimmed ? 0.45 : 1,
                                                            boxShadow: isHovered
                                                                ? `0 8px 18px -4px ${series.color}55`
                                                                : undefined,
                                                        }}
                                                    >
                                                        {val > 0 && (
                                                            <div className="absolute inset-x-0 top-0 h-1.5 bg-white/30" />
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* X-Axis Labels Row */}
                        <div className="flex gap-2.5 sm:gap-3 pt-2">
                            <div className="w-8 sm:w-10 shrink-0" />
                            {preset === "6m" ? (
                                <div className="flex-1 flex items-start justify-around gap-1.5 sm:gap-3 px-1.5 sm:px-4">
                                    {monthlyGroups.map((group) => (
                                        <div
                                            key={group.key}
                                            className="flex-1 text-center min-w-0"
                                        >
                                            <div
                                                className={`text-[11px] sm:text-xs font-bold truncate ${
                                                    hoveredMonthKey === group.key
                                                        ? "text-indigo-700"
                                                        : "text-slate-700"
                                                }`}
                                            >
                                                <span className="hidden sm:inline">{group.fullMonth}</span>
                                                <span className="sm:hidden">{group.shortMonth}</span>
                                            </div>
                                            <div className="text-[10px] font-medium text-slate-400">
                                                {group.year} &bull; {group.total} total
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex-1 flex items-start justify-around gap-3 sm:gap-6 px-3 sm:px-8">
                                    {SERIES_META.map((series) => (
                                        <div key={series.key} className="flex-1 max-w-[110px] text-center min-w-0">
                                            <div
                                                className={`text-[11px] sm:text-xs font-bold truncate ${
                                                    hoveredSeries === series.key
                                                        ? "text-slate-900"
                                                        : "text-slate-600"
                                                }`}
                                            >
                                                {series.shortLabel}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default ChallanOverviewSection;
