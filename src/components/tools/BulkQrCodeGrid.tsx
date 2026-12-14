import { useState, useEffect, useRef, useCallback } from "react";
import QRCode from "qrcode";
import {
    Copy, Check, QrCode, Loader2, ChevronLeft, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import toolService from "@/services/tool.service";

interface BulkQrCodeGridProps {
    storeId: string;
    jobId: string;
    onStatusChange?: () => void;
    isLiveProcessing?: boolean;
    liveSuccessCount?: number;
}

export function BulkQrCodeGrid({
    storeId,
    jobId,
    onStatusChange,
    isLiveProcessing = false,
    liveSuccessCount = 0
}: BulkQrCodeGridProps) {
    const [tools, setTools] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Pagination State
    const [page, setPage] = useState<number>(1);
    const [pageSize, setPageSize] = useState<number>(24);

    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 24,
        total: 0,
        totalPages: 1
    });

    // In-memory cache for client-generated QR Data URLs (ToolID -> Base64 Data URL)
    const qrCache = useRef<Record<string, string>>({});
    const [qrMap, setQrMap] = useState<Record<string, string>>({});

    // Fetch tools from paginated metadata endpoint
    const fetchTools = useCallback(async (currentPage: number, currentSize: number) => {
        if (!storeId || !jobId) return;
        setLoading(true);

        try {
            const res = await toolService.getImportedJobTools(storeId, jobId, {
                page: currentPage,
                pageSize: currentSize,
                filter: "all",
                search: ""
            });

            if (res.success && res.data) {
                const incomingTools = res.data.tools || [];
                setTools(incomingTools);
                setPagination(
                    res.data.pagination || {
                        page: currentPage,
                        pageSize: currentSize,
                        total: incomingTools.length,
                        totalPages: 1
                    }
                );

                // Browser-side on-demand QR code generation for ONLY current page tools
                const toolsNeedingQr = incomingTools.filter(
                    (t: any) => !qrCache.current[t.toolId || t._id]
                );

                if (toolsNeedingQr.length > 0) {
                    Promise.all(
                        toolsNeedingQr.map(async (tool: any) => {
                            const link = tool.qrLink || `https://lntqr.com/vt/${tool.toolId}`;
                            try {
                                const url = await QRCode.toDataURL(link, {
                                    margin: 1,
                                    width: 220,
                                    errorCorrectionLevel: "M",
                                    color: { dark: "#000000", light: "#ffffff" }
                                });
                                qrCache.current[tool.toolId || tool._id] = url;
                            } catch (err) {
                                console.error(`QR Code render failed for ${tool.toolId}:`, err);
                            }
                        })
                    ).then(() => {
                        setQrMap({ ...qrCache.current });
                    });
                } else {
                    setQrMap({ ...qrCache.current });
                }
            }
        } catch (err) {
            console.error("Failed to load imported tools:", err);
            toast.error("Failed to load imported tools.");
        } finally {
            setLoading(false);
        }
    }, [storeId, jobId]);

    // Re-fetch on page or size changes
    useEffect(() => {
        fetchTools(page, pageSize);
    }, [page, pageSize, fetchTools]);

    // Auto-update tools if live processing updates
    useEffect(() => {
        if (isLiveProcessing && liveSuccessCount > 0) {
            fetchTools(page, pageSize);
        }
    }, [liveSuccessCount, isLiveProcessing]);

    const handleCopy = (id: string, text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        toast.success("QR link copied to clipboard");
        setTimeout(() => setCopiedId(null), 2000);
    };

    // Mark specific tools as printed
    const handleMarkToolsPrinted = async (ids: string[]) => {
        if (ids.length === 0) return;
        try {
            const res = await toolService.markToolsAsPrinted(ids);
            if (res.success) {
                toast.success(`Marked ${ids.length} tools as Printed`);
                setTools(prev =>
                    prev.map(t => (ids.includes(t.toolId || t._id) ? { ...t, isPrinted: true } : t))
                );
                if (onStatusChange) onStatusChange();
            } else {
                toast.error(res.message || "Failed to mark tools as printed");
            }
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "Failed to mark tools as printed");
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Grid of Generated QR Codes */}
            {loading ? (
                <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-card rounded-2xl border border-border/60">
                    <Loader2 className="size-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground font-medium">Loading QR label metadata...</p>
                </div>
            ) : tools.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-2xl border border-dashed border-border/60">
                    <QrCode className="size-10 text-muted-foreground/40 mb-3" />
                    <h4 className="text-sm font-semibold text-foreground">No Tools Found</h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                        {isLiveProcessing
                            ? "Waiting for the first batch of tools to be created..."
                            : "No generated QR labels found for this import."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tools.map((tool) => {
                        const toolIdCode = tool.toolId || tool.toolCode || String(tool._id);
                        const qrDataUrl = qrMap[toolIdCode] || qrMap[tool._id];
                        const isPrinted = tool.isPrinted;

                        return (
                            <div
                                key={tool._id || toolIdCode}
                                className="bg-card border border-border/70 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group relative overflow-hidden"
                            >
                                {/* Card Header */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="space-y-0.5 min-w-0">
                                        <h4 className="font-bold text-sm text-foreground truncate" title={tool.description}>
                                            {tool.description || "Tool Item"}
                                        </h4>
                                        <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md inline-block">
                                            {toolIdCode}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleMarkToolsPrinted([toolIdCode])}
                                        title={isPrinted ? "Marked as Printed" : "Click to mark as Printed"}
                                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 transition-colors cursor-pointer ${
                                            isPrinted
                                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
                                        }`}
                                    >
                                        {isPrinted ? "Printed ✓" : "Not Printed"}
                                    </button>
                                </div>

                                {/* Center: Scannable QR Code + Tool Details */}
                                <div className="bg-muted/30 border border-border/60 rounded-xl p-3 flex items-center gap-4">
                                    <div className="size-24 bg-white p-1 rounded-lg border border-border/80 shrink-0 flex items-center justify-center shadow-sm">
                                        {qrDataUrl ? (
                                            <img src={qrDataUrl} alt={toolIdCode} className="size-full object-contain" />
                                        ) : (
                                            <Loader2 className="size-5 animate-spin text-muted-foreground" />
                                        )}
                                    </div>
                                    <div className="space-y-1.5 text-xs min-w-0 flex-1">
                                        <div>
                                            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Date of Supply</span>
                                            <span className="font-semibold text-foreground truncate block">{tool.dateOfSupply || "-"}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Validity Period</span>
                                            <span className="font-semibold text-foreground truncate block">{tool.validityPeriod || "N/A"}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Serial No.</span>
                                            <span className="font-mono text-foreground font-semibold block">{tool.serialNumber || "-"}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleCopy(toolIdCode, tool.qrLink || `https://lntqr.com/vt/${toolIdCode}`)}
                                        className="h-7 text-[11px] px-2 text-muted-foreground hover:text-foreground gap-1"
                                    >
                                        {copiedId === toolIdCode ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                                        <span>{copiedId === toolIdCode ? "Copied Link" : "Copy Link"}</span>
                                    </Button>

                                    <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[140px]">
                                        /vt/{toolIdCode}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-card border border-border/70 rounded-2xl text-xs">
                <div className="flex items-center gap-3 text-muted-foreground">
                    <span>
                        Page <strong className="text-foreground">{pagination.page}</strong> of <strong className="text-foreground">{pagination.totalPages}</strong> ({pagination.total.toLocaleString()} tools)
                    </span>
                    <span className="text-border">|</span>
                    <div className="flex items-center gap-1.5">
                        <span>Per page:</span>
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                            className="h-7 px-2 rounded-lg border border-border/60 bg-background text-foreground text-xs focus:outline-none cursor-pointer font-medium"
                        >
                            <option value={12}>12</option>
                            <option value={24}>24</option>
                            <option value={48}>48</option>
                            <option value={96}>96</option>
                        </select>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={pagination.page <= 1 || loading}
                        className="h-8 text-xs px-3 gap-1 cursor-pointer font-medium"
                    >
                        <ChevronLeft className="size-3.5" /> Previous
                    </Button>
                    <span className="font-semibold text-foreground px-2">
                        {pagination.page} / {pagination.totalPages}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                        disabled={pagination.page >= pagination.totalPages || loading}
                        className="h-8 text-xs px-3 gap-1 cursor-pointer font-medium"
                    >
                        Next <ChevronRight className="size-3.5" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
