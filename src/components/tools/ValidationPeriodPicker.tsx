import { useState, useEffect } from "react";
import { ChevronDown, X, Check } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface ValidationPeriodPickerProps {
    value?: string;
    onChange: (value: string) => void;
    className?: string;
    disabled?: boolean;
    allowClear?: boolean;
    clearLabel?: string;
}

const MONTH_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const YEAR_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function ValidationPeriodPicker({
    value = "",
    onChange,
    className = "",
    disabled = false,
    clearLabel = "Do Not Change (Clear)"
}: ValidationPeriodPickerProps) {
    // Parse incoming value
    const parseValue = (val?: string): { unit: "Month" | "Year" | ""; numStr: string; isCustom: boolean } => {
        if (!val || typeof val !== "string") return { unit: "", numStr: "", isCustom: false };
        const str = val.trim();
        if (!str || str === "N/A" || str === "-") return { unit: "", numStr: "", isCustom: false };

        const lower = str.toLowerCase();
        const isMonth = lower.includes("month") || lower.includes("mo");
        const isYear = lower.includes("year") || lower.includes("yr");
        const match = str.match(/(\d+)/);
        const num = match ? match[1] : "";

        if (isMonth) {
            const parsedNum = parseInt(num, 10);
            if (parsedNum >= 12 && parsedNum % 12 === 0) {
                const years = parsedNum / 12;
                return {
                    unit: "Year",
                    numStr: String(years),
                    isCustom: !YEAR_OPTIONS.includes(years)
                };
            }
            return {
                unit: "Month",
                numStr: num,
                isCustom: num !== "" && !MONTH_OPTIONS.includes(parsedNum)
            };
        }
        if (isYear) {
            const parsedNum = parseInt(num, 10);
            return {
                unit: "Year",
                numStr: num,
                isCustom: num !== "" && !YEAR_OPTIONS.includes(parsedNum)
            };
        }
        if (num) {
            const parsedNum = parseInt(num, 10);
            return {
                unit: "Year",
                numStr: num,
                isCustom: !YEAR_OPTIONS.includes(parsedNum)
            };
        }
        return { unit: "", numStr: "", isCustom: false };
    };

    const initial = parseValue(value);
    const [unit, setUnit] = useState<"Month" | "Year" | "">(initial.unit);
    const [selectedNum, setSelectedNum] = useState<string>(initial.numStr);
    const [isCustom, setIsCustom] = useState<boolean>(initial.isCustom);
    const [customNum, setCustomNum] = useState<string>(initial.isCustom ? initial.numStr : "");

    // Sync when external value changes
    useEffect(() => {
        const parsed = parseValue(value);
        setUnit(parsed.unit);
        setSelectedNum(parsed.numStr);
        setIsCustom(parsed.isCustom);
        if (parsed.isCustom) {
            setCustomNum(parsed.numStr);
        }
    }, [value]);

    const formatValue = (u: "Month" | "Year", n: number): string => {
        if (u === "Month") {
            if (n >= 12 && n % 12 === 0) {
                const y = n / 12;
                return `${y} ${y === 1 ? "Year" : "Years"}`;
            }
            return `${n} ${n === 1 ? "Month" : "Months"}`;
        }
        return `${n} ${n === 1 ? "Year" : "Years"}`;
    };

    const handleUnitChange = (newUnit: string) => {
        if (newUnit === "" || newUnit === "All") {
            setUnit("");
            setSelectedNum("");
            setIsCustom(false);
            setCustomNum("");
            onChange("");
            return;
        }

        const validUnit = newUnit as "Month" | "Year";
        setUnit(validUnit);

        const currentN = isCustom ? parseInt(customNum, 10) : parseInt(selectedNum, 10);
        if (!isNaN(currentN) && currentN > 0) {
            onChange(formatValue(validUnit, currentN));
        }
    };

    const handleNumberSelect = (val: string) => {
        if (val === "custom") {
            setIsCustom(true);
            if (customNum && !isNaN(parseInt(customNum, 10)) && unit) {
                onChange(formatValue(unit, parseInt(customNum, 10)));
            }
            return;
        }

        setIsCustom(false);
        setSelectedNum(val);
        if (!unit || val === "") {
            onChange("");
            return;
        }
        const n = parseInt(val, 10);
        if (!isNaN(n) && n > 0) {
            onChange(formatValue(unit, n));
        }
    };

    const handleCustomNumberChange = (raw: string) => {
        setCustomNum(raw);
        if (!unit || !raw.trim()) {
            onChange("");
            return;
        }
        const n = parseInt(raw, 10);
        if (!isNaN(n) && n > 0) {
            onChange(formatValue(unit, n));
        } else {
            onChange("");
        }
    };

    const handleClear = () => {
        setUnit("");
        setSelectedNum("");
        setIsCustom(false);
        setCustomNum("");
        onChange("");
    };

    const currentOptions = unit === "Month" ? MONTH_OPTIONS : YEAR_OPTIONS;

    return (
        <div className={`space-y-1.5 ${className}`}>
            <div className="grid grid-cols-2 gap-2">
                {/* 1. Unit Selector: Month or Year */}
                <div className="relative">
                    <select
                        value={unit}
                        onChange={(e) => handleUnitChange(e.target.value)}
                        disabled={disabled}
                        aria-label="Validation Unit"
                        className="h-7.5 sm:h-8 w-full appearance-none rounded-lg border border-border/60 bg-background/50 hover:bg-background focus:bg-background px-2.5 pr-7 text-xs font-medium text-foreground outline-none transition-all focus:ring-2 focus:ring-primary/40 focus:border-primary disabled:opacity-50 cursor-pointer shadow-2xs"
                    >
                        <option value="">{clearLabel}</option>
                        <option value="Month">Month (Months)</option>
                        <option value="Year">Year (Years)</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                </div>

                {/* 2. Number Selector */}
                <div className="relative">
                    <select
                        value={isCustom ? "custom" : selectedNum}
                        onChange={(e) => handleNumberSelect(e.target.value)}
                        disabled={disabled || !unit}
                        aria-label="Validation Number"
                        className="h-7.5 sm:h-8 w-full appearance-none rounded-lg border border-border/60 bg-background/50 hover:bg-background focus:bg-background px-2.5 pr-7 text-xs font-medium text-foreground outline-none transition-all focus:ring-2 focus:ring-primary/40 focus:border-primary disabled:opacity-50 cursor-pointer shadow-2xs"
                    >
                        <option value="">
                            {unit ? `Select ${unit === "Month" ? "Months" : "Years"}...` : "Select Unit First"}
                        </option>
                        {unit && currentOptions.map((n) => (
                            <option key={n} value={String(n)}>
                                {n} {unit === "Month" ? (n === 1 ? "Month" : "Months") : (n === 1 ? "Year" : "Years")}
                            </option>
                        ))}
                        {unit && <option value="custom">Custom Number...</option>}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                </div>
            </div>

            {/* Custom Number Input when Custom is picked */}
            {isCustom && unit && (
                <div className="pt-1">
                    <Input
                        type="number"
                        min="1"
                        max={unit === "Month" ? 11 : 100}
                        placeholder={unit === "Month" ? "Enter months (1 - 11)" : "Enter years (e.g. 5)"}
                        value={customNum}
                        onChange={(e) => handleCustomNumberChange(e.target.value)}
                        className="h-7.5 sm:h-8 rounded-lg text-xs px-2.5"
                    />
                </div>
            )}

            {/* Live selected badge */}
            {value && value !== "" && value !== "N/A" && value !== "-" && (
                <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 animate-in fade-in">
                    <span className="flex items-center gap-1.5">
                        <Check className="size-3 text-primary shrink-0" />
                        <span>Validation: <strong>{value}</strong></span>
                    </span>
                    <button
                        type="button"
                        onClick={handleClear}
                        className="hover:bg-primary/20 rounded p-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Clear validation"
                    >
                        <X className="size-3" />
                    </button>
                </div>
            )}
        </div>
    );
}

export default ValidationPeriodPicker;