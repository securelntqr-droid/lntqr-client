import {
    Card,
    CardContent,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
    DropdownMenuGroup
} from "@/components/ui/dropdown-menu"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter
} from "@/components/ui/sheet"
import { SearchableSelect } from "@/components/ui/searchable-select"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SearchIcon, Loader2, ArrowUpIcon, ArrowDownIcon, ArrowUpDown, DownloadIcon, FileUp, SlidersHorizontal, RotateCcw, X, CheckSquare, Square, Truck, Edit3, Trash2, Printer, Archive, ArrowRightLeft, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Check, ClipboardCheck, Wrench } from "lucide-react"
import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useParams, useNavigate, useLocation, useSearchParams } from "react-router-dom"
import toolService from "@/services/tool.service"
import storeService from "@/services/store.service"
import projectService from "@/services/project.service"
import { toast } from "sonner"
import formService from "@/services/form.service"
import { ToolFormModal } from "./ToolFormModal"
import { VendorSelectionModal } from "./VendorSelectionModal"
import { BulkEditToolsModal } from "./BulkEditToolsModal"
import { ToolTransferModal } from "./ToolTransferModal"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { MoveToScrapModal } from "./MoveToScrapModal"
import { ToolInspectionModal } from "./ToolInspectionModal"
import { DeleteProgressModal } from "./DeleteProgressModal"
import { QuickToolViewModal } from "@/components/tools/QuickToolViewModal"
import { useAuth } from "@/contexts/AuthContext"
import NoAccessPage from "../NoAccessPage"
import { hasPagePermission } from "@/utils/navigation"

const statusColors: Record<string, string> = {
    "Available": "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 ring-1 ring-emerald-500/30 shadow-sm",
    "In Use": "bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 ring-1 ring-blue-500/30 shadow-sm",
    "Moving": "bg-indigo-500/15 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400 ring-1 ring-indigo-500/30 shadow-sm animate-pulse",
    "Repair": "bg-orange-500/15 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 ring-1 ring-orange-500/30 shadow-sm font-bold",
    "Missing": "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 ring-1 ring-rose-500/30 shadow-sm font-bold",
    "Maintenance": "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 ring-1 ring-amber-500/30 shadow-sm",
    "Damaged": "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 ring-1 ring-rose-500/30 shadow-sm",
    "Expired": "bg-slate-500/15 text-slate-700 dark:bg-slate-500/20 dark:text-slate-400 ring-1 ring-slate-500/30 shadow-sm",
}

const TOOL_COLUMNS = [
    { key: "description", label: "Description", minWidth: "min-w-[165px]" },
    { key: "makeYear", label: "Make", minWidth: "min-w-[105px]" },
    { key: "capacity", label: "Capacity", minWidth: "min-w-[120px]" },
    { key: "safeWorkingLoad", label: "Safe Working Load", minWidth: "min-w-[185px]" },
    { key: "purchaserName", label: "Purchaser Name", minWidth: "min-w-[165px]" },
    { key: "supplierCode", label: "Supplier Code", minWidth: "min-w-[145px]" },
    { key: "dateOfSupply", label: "Date of Supply", minWidth: "min-w-[155px]" },
    { key: "validation", label: "Validation", minWidth: "min-w-[155px]" },
    { key: "toolType", label: "Tool Type", minWidth: "min-w-[130px]" },
    { key: "metalType", label: "Metal Type", minWidth: "min-w-[135px]" },
    { key: "toolVariant", label: "Tool Variant", minWidth: "min-w-[140px]" },
    { key: "purchaserContact", label: "Purchaser Contact", minWidth: "min-w-[175px]" },
    { key: "jobCode", label: "Job Code", minWidth: "min-w-[125px]" },
    { key: "jobDescription", label: "Job Description", minWidth: "min-w-[165px]" },
    { key: "currentSite", label: "Current Site", minWidth: "min-w-[145px]" },
    { key: "toolCode", label: "Item Code", minWidth: "min-w-[130px]" }
];

const PAGE_SIZE_OPTIONS = [15, 30, 50, 70, 100];

const renderFieldValue = (tool: any, key: string) => {
    let val: any = undefined;
    if (key === 'currentSite') {
        val = tool.storeName || (tool.currentSite && typeof tool.currentSite === 'object' ? (tool.currentSite.name || tool.currentSite.location) : tool.currentSite);
    } else if (key === 'validation') {
        const rawVal = tool.validityPeriod || tool.validation || tool.customFields?.validation || tool.customFields?.validityPeriod;
        if (rawVal && rawVal !== 'N/A' && rawVal !== '-' && String(rawVal).trim() !== '') {
            const str = String(rawVal).trim();
            const monthMatch = str.match(/^(\d+)\s*months?$/i);
            if (monthMatch) {
                const months = parseInt(monthMatch[1], 10);
                if (months >= 12 && months % 12 === 0) {
                    const y = months / 12;
                    val = `${y} ${y === 1 ? 'Year' : 'Years'}`;
                } else {
                    val = `${months} ${months === 1 ? 'Month' : 'Months'}`;
                }
            } else {
                const yearMatch = str.match(/^(\d+)\s*years?$/i);
                if (yearMatch) {
                    const y = parseInt(yearMatch[1], 10);
                    val = `${y} ${y === 1 ? 'Year' : 'Years'}`;
                } else {
                    val = str;
                }
            }
        } else {
            const purchaserStr = (tool.purchaserName || tool.customFields?.purchaserName || '').trim().toLowerCase();
            if (purchaserStr === 'third party inspection' || purchaserStr.includes('third party inspection')) {
                val = '1 Year';
            } else {
                val = '3 Years';
            }
        }
    } else if (key === 'toolCode') {
        val = tool.toolCode || tool.itemCode || tool.customFields?.toolCode || tool.customFields?.itemCode;
    } else {
        val = tool[key] !== undefined ? tool[key] : tool.customFields?.[key];
    }

    if (val === undefined || val === null || String(val).trim() === '') {
        return '-';
    }

    if (typeof val === 'object') {
        val = val.name || val.location || val.projectCode || JSON.stringify(val);
    } else if (key === 'dateOfSupply' && val) {
        let str = String(val).trim();
        // Handle raw Excel serial numbers like "46165"
        if (!isNaN(Number(str)) && Number(str) > 30000 && Number(str) < 100000 && !str.includes('/') && !str.includes('-')) {
            const excelEpoch = new Date(Date.UTC(1899, 11, 30));
            const dateObj = new Date(excelEpoch.getTime() + Number(str) * 86400000);
            if (!isNaN(dateObj.getTime())) {
                const mm = dateObj.getUTCMonth() + 1;
                const dd = dateObj.getUTCDate();
                const yyyy = dateObj.getUTCFullYear();
                str = `${mm}/${dd}/${yyyy}`;
            }
        }
        
        // Handle invalid parsed strings like "1/1/46165" where year is Excel serial number 46165
        if (typeof str === 'string' && str.includes('/')) {
            const parts = str.split('/');
            if (parts.length === 3) {
                const yearNum = Number(parts[2]);
                if (!isNaN(yearNum) && yearNum > 30000 && yearNum < 100000) {
                    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                    const dateObj = new Date(excelEpoch.getTime() + yearNum * 86400000);
                    if (!isNaN(dateObj.getTime())) {
                        const mm = dateObj.getUTCMonth() + 1;
                        const dd = dateObj.getUTCDate();
                        const yyyy = dateObj.getUTCFullYear();
                        str = `${mm}/${dd}/${yyyy}`;
                    }
                }
            }
        }

        let parsedDate = new Date(str);
        if (isNaN(parsedDate.getTime()) && typeof str === 'string' && str.includes('/')) {
            const parts = str.split('/');
            if (parts.length === 3) {
                const y = parseInt(parts[2], 10);
                if (y < 3000) {
                    parsedDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                }
            }
        }
        val = (isNaN(parsedDate.getTime()) || parsedDate.getFullYear() > 3000) ? str : parsedDate.toLocaleDateString();
    }
    return String(val);
};

export function StoreToolsPage({ overrideStoreId }: { overrideStoreId?: string } = {}) {
    const { storeId: paramStoreId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const isAllToolsMode = (!paramStoreId && !overrideStoreId) || paramStoreId === 'all' || overrideStoreId === 'all' || location.pathname === '/tools';
    const storeId = (overrideStoreId && overrideStoreId !== 'all')
        ? overrideStoreId
        : (paramStoreId && paramStoreId !== 'all')
            ? paramStoreId
            : ((location.state as any)?.fromStoreId && (location.state as any)?.fromStoreId !== 'all')
                ? (location.state as any)?.fromStoreId
                : (isAllToolsMode ? 'all' : undefined);

    const { user } = useAuth();
    const isAdmin = user?.role === "Admin";
    const canInspect = Boolean(isAdmin || user?.hasInspectionAccess);
    const isInspectionRestricted = Boolean(!isAdmin && user?.hasInspectionAccess);

    // Pass along dynamic breadcrumbs if they exist
    const currentBreadcrumbs = (location.state as any)?.breadcrumbs || [];

    const [tools, setTools] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    // Multi-Select Challan Workflow States
    const [selectedToolIds, setSelectedToolIds] = useState<Set<string>>(new Set());
    const [selectedToolsMap, setSelectedToolsMap] = useState<Record<string, any>>({});
    const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
    const [isMoveToScrapModalOpen, setIsMoveToScrapModalOpen] = useState(false);
    const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
    const [quickViewTool, setQuickViewTool] = useState<any | null>(null);
    const [isSelectingAll, setIsSelectingAll] = useState(false);
    const [isBulkActionsOpen, setIsBulkActionsOpen] = useState(false);
    const bulkActionsRef = useRef<HTMLDivElement>(null);
    const isFirstMount = useRef(true);
    const hasSetBreadcrumbsRef = useRef(false);

    useEffect(() => {
        if (selectedToolIds.size === 0) {
            setIsBulkActionsOpen(false);
        }
    }, [selectedToolIds.size]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (bulkActionsRef.current && !bulkActionsRef.current.contains(event.target as Node)) {
                setIsBulkActionsOpen(false);
            }
        };
        if (isBulkActionsOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isBulkActionsOpen]);

    // Delete Modal State
    // Delete & Print Batch Modal State
    const [deleteDialog, setDeleteDialog] = useState<{
        isOpen: boolean;
        isBulk: boolean;
        toolId?: string;
        toolCode?: string;
        isPrinted?: boolean;
    }>({
        isOpen: false,
        isBulk: false
    });
    const [deleteProgressModal, setDeleteProgressModal] = useState<{
        open: boolean;
        jobId: string | null;
        totalCount: number;
    }>({
        open: false,
        jobId: null,
        totalCount: 0
    });
    const [deleting, setDeleting] = useState(false);
    const [markingPrinted, setMarkingPrinted] = useState(false);
    const [unmarkingPrinted, setUnmarkingPrinted] = useState(false);

    const isToolDeletable = (status?: string): boolean => {
        const s = (status || "").trim().toLowerCase();
        return s === "available" || s === "missing";
    };


    const handleBulkDelete = () => {
        if (selectedToolIds.size === 0) return;
        const nonDeletable = selectedToolsList.filter(t => !isToolDeletable(t.status));
        if (nonDeletable.length > 0) {
            toast.error("Cannot delete tools with status Moving. Only Available and Missing tools can be deleted.");
            return;
        }
        setDeleteDialog({
            isOpen: true,
            isBulk: true
        });
    };

    const selectedToolsList = useMemo(() => {
        return Array.from(selectedToolIds).map(id => selectedToolsMap[id] || tools.find(t => t._id === id)).filter(Boolean);
    }, [selectedToolIds, selectedToolsMap, tools]);

    const effectiveSourceStoreId = useMemo(() => {
        if (storeId && storeId !== 'all') return storeId;
        const firstTool = selectedToolsList[0];
        if (!firstTool) return "";
        return firstTool.currentSite?._id || firstTool.currentSite || firstTool.store?._id || firstTool.store || "";
    }, [storeId, selectedToolsList]);

    const totalSelected = selectedToolIds.size;
    const { printedCount, unprintedCount, hasRepairTool, hasMovingTool, hasMissingTool, hasNonDeletableTool } = useMemo(() => {
        let printed = 0;
        let unprinted = 0;
        let repair = false;
        let moving = false;
        let missing = false;
        let nonDeletable = false;

        for (let i = 0; i < selectedToolsList.length; i++) {
            const t = selectedToolsList[i];
            if (t.isPrinted) {
                printed++;
            } else {
                unprinted++;
            }
            if (t.status === "Repair") repair = true;
            if (t.status === "Moving") moving = true;
            if (t.status === "Missing") missing = true;
            if (!isToolDeletable(t.status)) nonDeletable = true;
        }

        return {
            printedCount: printed,
            unprintedCount: unprinted,
            hasRepairTool: repair,
            hasMovingTool: moving,
            hasMissingTool: missing,
            hasNonDeletableTool: nonDeletable
        };
    }, [selectedToolsList]);

    // "Mark as Printed" is only clickable if ALL selected tools are NOT printed (0 are printed)
    const canMarkAsPrinted = totalSelected > 0 && printedCount === 0 && unprintedCount === totalSelected;

    // "Unprint" is only clickable if ALL selected tools are PRINTED (0 are unprinted)
    const canUnprint = totalSelected > 0 && unprintedCount === 0 && printedCount === totalSelected;

    // Subcontractor DC, Transfer, and Scrap flows require ALL selected tools to be marked as Printed
    const areAllSelectedPrinted = totalSelected > 0 && unprintedCount === 0 && printedCount === totalSelected;

    // Only Admin can delete tools, and strictly unprinted tools only
    const canDeleteSelected = isAdmin && totalSelected > 0 && printedCount === 0 && unprintedCount === totalSelected;

    const handleMarkPrinted = async () => {
        if (isInspectionRestricted) {
            toast.error("Users with Inspection access cannot mark tools as printed.");
            return;
        }
        if (selectedToolIds.size === 0 || !canMarkAsPrinted) return;
        setMarkingPrinted(true);
        try {
            const res = await toolService.markToolsAsPrinted(Array.from(selectedToolIds));
            if (res.success) {
                toast.success(res.message || `Marked ${selectedToolIds.size} tools as Printed`);
                handleClearSelection();
                fetchTools();
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error?.response?.data?.message || "Failed to mark tools as printed");
        } finally {
            setMarkingPrinted(false);
        }
    };

    const handleUnmarkPrinted = async (targetToolIds?: string[]) => {
        if (isInspectionRestricted) {
            toast.error("Users with Inspection access cannot unmark tools as printed.");
            return;
        }
        const idsToUnmark = targetToolIds || Array.from(selectedToolIds);
        if (idsToUnmark.length === 0) return;
        if (!targetToolIds && !canUnprint) return;
        setUnmarkingPrinted(true);
        try {
            const res = await toolService.unmarkToolsAsPrinted(idsToUnmark);
            if (res.success) {
                toast.success(res.message || `Unmarked ${idsToUnmark.length} tool(s) as Printed`);
                if (!targetToolIds) {
                    handleClearSelection();
                }
                fetchTools();
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error?.response?.data?.message || "Failed to unmark tools as printed");
        } finally {
            setUnmarkingPrinted(false);
        }
    };

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            const deleteStoreScope = storeId && storeId !== 'all' ? storeId : undefined;
            if (deleteDialog.isBulk) {
                const targetIds = Array.from(selectedToolIds);
                const res = await toolService.bulkDeleteTools(targetIds, deleteStoreScope, true);
                if (res.success && res.data?.jobId) {
                    setDeleteDialog(prev => ({ ...prev, isOpen: false }));
                    setDeleteProgressModal({
                        open: true,
                        jobId: res.data.jobId,
                        totalCount: targetIds.length
                    });
                } else {
                    toast.success(res.message || `Deleted ${targetIds.length} tools`);
                    handleClearSelection();
                    fetchTools();
                    setDeleteDialog(prev => ({ ...prev, isOpen: false }));
                }
            } else if (deleteDialog.toolId) {
                const res = await toolService.deleteTool(deleteDialog.toolId, deleteStoreScope, true);
                if (res.success && res.data?.jobId) {
                    setDeleteDialog(prev => ({ ...prev, isOpen: false }));
                    setDeleteProgressModal({
                        open: true,
                        jobId: res.data.jobId,
                        totalCount: 1
                    });
                } else {
                    toast.success(res.message || "Tool deleted successfully");
                    fetchTools();
                    setDeleteDialog(prev => ({ ...prev, isOpen: false }));
                }
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error?.response?.data?.message || "Failed to delete tool(s)");
            setDeleteDialog(prev => ({ ...prev, isOpen: false }));
        } finally {
            setDeleting(false);
        }
    };

    const handleDeleteJobComplete = () => {
        setDeleteProgressModal({ open: false, jobId: null, totalCount: 0 });
        handleClearSelection();
        fetchTools();
        toast.success("Tool(s) moved to Trash. Remaining active tool IDs have been automatically re-sequenced.");
    };

    // Pagination and Filter States
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(15);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [search, setSearch] = useState(() => searchParams.get("search") || "");
    const [category, setCategory] = useState("All");
    const [status, setStatus] = useState(() => searchParams.get("status") || "All");
    const [printStatus, setPrintStatus] = useState("All");
    const [expiryFilter, setExpiryFilter] = useState(() => searchParams.get("expiryStatus") || searchParams.get("expiry") || "All"); // "All" | "expired" | "expiring_soon" | "valid"

    // Enterprise All Tools Mode Project & Store Filters
    const [selectedProject, setSelectedProject] = useState<string>("All");
    const [selectedStore, setSelectedStore] = useState<string>("All");
    const [projectsList, setProjectsList] = useState<{ label: string; value: string }[]>([]);
    const [allStoresList, setAllStoresList] = useState<any[]>([]);

    useEffect(() => {
        if (!isAllToolsMode) return;
        Promise.all([
            projectService.getProjects(),
            storeService.getStores()
        ]).then(([projRes, storeRes]) => {
            if (projRes.success && projRes.data) {
                setProjectsList(projRes.data.map((p: any) => ({
                    label: p.name,
                    value: p._id
                })));
            }
            if (storeRes.success && storeRes.data) {
                setAllStoresList(storeRes.data);
            }
        }).catch(err => console.error("Error loading projects/stores for filter:", err));
    }, [isAllToolsMode]);

    const filteredStoreOptions = useMemo(() => {
        let stores = allStoresList;
        if (selectedProject && selectedProject !== 'All') {
            stores = stores.filter(s => {
                const pId = typeof s.project === 'object' ? s.project?._id : (s.projectId || s.project);
                return pId === selectedProject;
            });
        }
        return stores.map(s => ({
            label: s.name,
            value: s._id
        }));
    }, [allStoresList, selectedProject]);

    const handleProjectChange = (projId: string) => {
        setSelectedProject(projId);
        setPage(1);
        if (projId !== 'All') {
            const currentStoreObj = allStoresList.find(s => s._id === selectedStore);
            const currentStoreProjId = currentStoreObj ? (typeof currentStoreObj.project === 'object' ? currentStoreObj.project?._id : (currentStoreObj.projectId || currentStoreObj.project)) : null;
            if (currentStoreProjId !== projId) {
                setSelectedStore('All');
            }
        }
    };

    const handleStoreChange = (storeIdVal: string) => {
        setSelectedStore(storeIdVal);
        setPage(1);
        if (storeIdVal !== 'All' && selectedProject === 'All') {
            const st = allStoresList.find(s => s._id === storeIdVal);
            const pId = st ? (typeof st.project === 'object' ? st.project?._id : (st.projectId || st.project)) : null;
            if (pId) {
                setSelectedProject(pId);
            }
        }
    };

    useEffect(() => {
        const urlStatus = searchParams.get("status");
        if (urlStatus && urlStatus !== status) {
            setStatus(urlStatus);
            setPage(1);
        }
        const urlExpiry = searchParams.get("expiryStatus") || searchParams.get("expiry");
        if (urlExpiry && urlExpiry !== expiryFilter) {
            setExpiryFilter(urlExpiry);
            setPage(1);
        }
        const urlSearch = searchParams.get("search");
        if (urlSearch && urlSearch !== search) {
            setSearch(urlSearch);
            setPage(1);
        }
    }, [searchParams]);

    const requestedSearchTokens = useMemo(() => {
        if (!search || !search.trim()) return [];
        const raw = search.trim();
        let tokens: string[] = [];

        if (raw.includes(',') || raw.includes('\n') || raw.includes('|') || raw.includes(';') || raw.includes('\t')) {
            const rawTokens = raw.split(/[\n,|\t;]+/).map(t => t.trim()).filter(Boolean);
            for (const rt of rawTokens) {
                tokens.push(...rt.split(/\s+/).map(s => s.trim()).filter(Boolean));
            }
        } else {
            const spaceTokens = raw.split(/[\s|\t;]+/).map(s => s.trim()).filter(Boolean);
            const looksLikeMultipleCodes = spaceTokens.length > 1 && spaceTokens.every(t => /^[A-Za-z0-9_-]+$/.test(t) && (/\d/.test(t) || t.length >= 6));
            if (looksLikeMultipleCodes) {
                tokens = spaceTokens;
            } else {
                return [];
            }
        }

        const unique: string[] = [];
        const seen = new Set<string>();
        for (const t of tokens) {
            const l = t.toLowerCase();
            if (!seen.has(l)) {
                seen.add(l);
                unique.push(t);
            }
        }
        return unique;
    }, [search]);

    const searchMatchInfo = useMemo(() => {
        if (requestedSearchTokens.length <= 1) {
            return { isMulti: false, foundTokens: [], notFoundTokens: [] };
        }

        const foundTokens: string[] = [];
        const notFoundTokens: string[] = [];

        for (const tok of requestedSearchTokens) {
            const lowerTok = tok.toLowerCase();
            const isMatch = tools.some(t => {
                const tId = (t.toolId || '').toLowerCase();
                const tCode = (t.toolCode || '').toLowerCase();
                const tDesc = (t.description || '').toLowerCase();
                const tStatus = (t.status || '').toLowerCase();
                const isPrintedMatch = (lowerTok === 'printed' && t.isPrinted) ||
                    ((lowerTok === 'unprint' || lowerTok === 'unprinted' || lowerTok === 'not printed') && !t.isPrinted);
                const isExpiredMatch = lowerTok === 'expired' && t.nextInspectionDueDate && new Date(t.nextInspectionDueDate) < new Date();
                const isExpiringMatch = (lowerTok === 'expiry' || lowerTok === 'soon' || lowerTok === 'expiring' || lowerTok === 'expiring soon' || lowerTok === 'expiry soon') &&
                    t.nextInspectionDueDate && new Date(t.nextInspectionDueDate) >= new Date() && new Date(t.nextInspectionDueDate) <= new Date(Date.now() + 90 * 86400000);
                return tId.includes(lowerTok) || tCode.includes(lowerTok) || tDesc.includes(lowerTok) || tStatus === lowerTok || isPrintedMatch || isExpiredMatch || isExpiringMatch;
            });

            if (isMatch) {
                foundTokens.push(tok);
            } else {
                notFoundTokens.push(tok);
            }
        }

        return {
            isMulti: true,
            foundTokens,
            notFoundTokens
        };
    }, [requestedSearchTokens, tools]);

    const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
    const [advancedFilters, setAdvancedFilters] = useState<Record<string, string>>({
        description: "",
        toolId: "",
        toolCode: "",
        makeYear: "",
        capacity: "",
        safeWorkingLoad: "",
        metalType: "",
        toolVariant: "",
        purchaserName: "",
        purchaserContact: "",
        supplierCode: "",
        dateOfSupply: "",
        validityPeriod: "",
        jobCode: "",
        remarks: ""
    });

    const [draftAdvancedFilters, setDraftAdvancedFilters] = useState<Record<string, string>>({
        description: "",
        toolId: "",
        toolCode: "",
        makeYear: "",
        capacity: "",
        safeWorkingLoad: "",
        metalType: "",
        toolVariant: "",
        purchaserName: "",
        purchaserContact: "",
        supplierCode: "",
        dateOfSupply: "",
        validityPeriod: "",
        jobCode: "",
        remarks: ""
    });
    const [draftCategory, setDraftCategory] = useState("All");
    const [draftStatus, setDraftStatus] = useState("All");
    const [draftPrintStatus, setDraftPrintStatus] = useState("All");
    const [draftExpiryFilter, setDraftExpiryFilter] = useState("All");

    useEffect(() => {
        if (isFilterSheetOpen) {
            setDraftAdvancedFilters(advancedFilters);
            setDraftCategory(category);
            setDraftStatus(status);
            setDraftPrintStatus(printStatus);
            setDraftExpiryFilter(expiryFilter);
        }
    }, [isFilterSheetOpen, advancedFilters, category, status, printStatus, expiryFilter]);

    const activeFilterCount =
        Object.values(advancedFilters).filter(val => val.trim() !== "").length +
        Object.values(columnFilters).filter(val => val.trim() !== "").length +
        (!isAllToolsMode && category !== "All" ? 1 : 0) +
        (status !== "All" ? 1 : 0) +
        (printStatus !== "All" ? 1 : 0) +
        (expiryFilter !== "All" ? 1 : 0) +
        (isAllToolsMode && selectedProject !== "All" ? 1 : 0) +
        (isAllToolsMode && selectedStore !== "All" ? 1 : 0);

    const resetAllFilters = () => {
        const emptyFilters = {
            description: "",
            toolId: "",
            toolCode: "",
            makeYear: "",
            capacity: "",
            safeWorkingLoad: "",
            metalType: "",
            toolVariant: "",
            purchaserName: "",
            purchaserContact: "",
            supplierCode: "",
            dateOfSupply: "",
            validityPeriod: "",
            jobCode: "",
            remarks: ""
        };
        setSearch("");
        setCategory("All");
        setStatus("All");
        setPrintStatus("All");
        setExpiryFilter("All");
        setSelectedProject("All");
        setSelectedStore("All");
        setColumnFilters({});
        setAdvancedFilters(emptyFilters);
        setDraftCategory("All");
        setDraftStatus("All");
        setDraftPrintStatus("All");
        setDraftExpiryFilter("All");
        setDraftAdvancedFilters(emptyFilters);
        setPage(1);
        toast.success("Filters reset");
    };

    const handleColumnSearchChange = (field: string, value: string) => {
        if (field === "status" && !value && status !== "All") {
            setStatus("All");
        }
        if (field === "printStatus" && !value && printStatus !== "All") {
            setPrintStatus("All");
        }
        if (field === "validation" && !value && advancedFilters.validityPeriod) {
            setAdvancedFilters(prev => ({ ...prev, validityPeriod: "" }));
        }
        setColumnFilters(prev => ({
            ...prev,
            [field]: value
        }));
        setPage(1);
    };

    const handleDraftAdvancedFilterChange = (field: string, value: string) => {
        setDraftAdvancedFilters(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const applyAdvancedFilters = () => {
        setAdvancedFilters(draftAdvancedFilters);
        setCategory(draftCategory);
        setStatus(draftStatus);
        setPrintStatus(draftPrintStatus);
        setExpiryFilter(draftExpiryFilter);
        setPage(1);
        setIsFilterSheetOpen(false);
        toast.success("Filters applied");
    };

    const [filterOptions, setFilterOptions] = useState<Record<string, string[]>>({});
    const [formSchema, setFormSchema] = useState<any>(null);

    useEffect(() => {
        if (!storeId) return;
        toolService.getToolFilterOptions(storeId)
            .then(options => setFilterOptions(options))
            .catch(err => console.error("Failed to fetch tool filter options", err));

        formService.getFormBySlug('tool-form')
            .then(res => {
                if (res.success && res.data) {
                    setFormSchema(res.data);
                }
            })
            .catch(err => console.error("Failed to fetch tool form schema", err));
    }, [storeId]);

    const getOptionsForField = useCallback((field: string, defaultOptions?: string[]): string[] => {
        if (field === 'validityPeriod' || field === 'validation' || field === 'validity') {
            const formValidationField = formSchema?.fields?.find((f: any) => f.name === 'validation' || f.name === 'validityPeriod');
            const schemaOpts = (formValidationField?.options && Array.isArray(formValidationField.options) && formValidationField.options.length > 0)
                ? formValidationField.options
                : ["1 Year", "2 Years", "3 Years"];
            const backendValOpts = [...(filterOptions['validation'] || []), ...(filterOptions['validityPeriod'] || [])];
            return Array.from(new Set([...schemaOpts, ...backendValOpts].filter((v) => v && String(v).trim() !== "" && v !== "N/A" && v !== "-")));
        }
        if (field === 'status') {
            return ["Available", "Moving", "Missing", "Repair"];
        }
        if (field === 'printStatus') {
            return ["Printed", "Unprinted", "Not Printed"];
        }
        const backendOpts = filterOptions[field] || [];
        const stateOpts = Array.from(
            new Set(
                tools
                    .map((t: any) => {
                        return t[field] ?? t.customFields?.[field];
                    })
                    .filter((v: any) => v !== null && v !== undefined && String(v).trim() !== "")
                    .map((v: any) => String(v))
            )
        );
        const combined = Array.from(new Set([...(defaultOptions || []), ...backendOpts, ...stateOpts])).sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
        );
        return combined;
    }, [filterOptions, tools, formSchema]);

    const validationFilterOptions = useMemo(() => getOptionsForField('validation'), [getOptionsForField]);

    const toolTypeOptions = useMemo(() => getOptionsForField('toolType'), [getOptionsForField]);
    const statusAndPrintOptions = useMemo(() => [
        { label: "Available", value: "Available" },
        { label: "Moving", value: "Moving" },
        { label: "Missing", value: "Missing" },
        { label: "Printed", value: "Printed" },
        { label: "Unprinted", value: "Unprinted" },
        { label: "Repair", value: "Repair" },
    ], []);

    const renderFilterInput = (label: string, field: string, placeholder?: string) => {
        const value = draftAdvancedFilters[field] ? draftAdvancedFilters[field] : "";
        const options = getOptionsForField(field);
        const datalistId = `datalist-filter-${field}`;

        return (
            <div>
                <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-muted-foreground block">{label}</label>
                    {value.trim() !== "" && (
                        <button
                            type="button"
                            onClick={() => handleDraftAdvancedFilterChange(field, "")}
                            className="text-[10px] text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                        >
                            Clear
                        </button>
                    )}
                </div>
                <div className="relative">
                    <Input
                        type="text"
                        value={value}
                        onChange={(e) => handleDraftAdvancedFilterChange(field, e.target.value)}
                        placeholder={placeholder || `Search or enter ${label.toLowerCase()}...`}
                        list={datalistId}
                        className="h-9 text-xs rounded-xl bg-background/50 border-border/60 hover:bg-background focus:bg-background transition-all"
                    />
                    {options.length > 0 && (
                        <datalist id={datalistId}>
                            {options.map((opt: string) => (
                                <option key={opt} value={opt} />
                            ))}
                        </datalist>
                    )}
                </div>
            </div>
        );
    };

    const [sortBy, setSortBy] = useState("serialNumber");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

    const buildFilterQueryParams = useCallback(() => {
        const queryParams: Record<string, string> = {
            search,
            category,
            status: columnFilters.status?.trim() || status,
            ...advancedFilters
        };
        Object.entries(columnFilters).forEach(([k, v]) => {
            if (v && v.trim() !== "") {
                queryParams[k] = v.trim();
            }
        });
        if (columnFilters.validation?.trim()) {
            queryParams.validityPeriod = columnFilters.validation.trim();
        }
        if (columnFilters.printStatus?.trim()) {
            queryParams.printStatus = columnFilters.printStatus.trim();
        } else if (printStatus && printStatus !== "All") {
            queryParams.printStatus = printStatus;
        }
        if (expiryFilter && expiryFilter !== "All") {
            queryParams.expiryStatus = expiryFilter;
        }
        if (isAllToolsMode) {
            if (selectedProject && selectedProject !== "All") {
                queryParams.projectId = selectedProject;
            }
            if (selectedStore && selectedStore !== "All") {
                queryParams.storeFilter = selectedStore;
                queryParams.selectedStoreId = selectedStore;
            }
        }
        return queryParams;
    }, [search, category, status, printStatus, expiryFilter, advancedFilters, columnFilters, isAllToolsMode, selectedProject, selectedStore]);

    const fetchTools = useCallback(async () => {
        if (!storeId) return;
        setLoading(true);
        try {
            const queryParams: Record<string, string> = {
                page: page.toString(),
                limit: limit.toString(),
                sortBy,
                sortOrder,
                ...buildFilterQueryParams()
            };
            const data = await toolService.getToolsByStore(storeId, queryParams);
            if (data?.success) {
                setTools(data.data || []);
                setTotal(data.total || 0);
                setTotalPages(data.totalPages || 1);

                // If we don't have breadcrumbs in state (e.g. on hard refresh),
                // infer the projectId from the tools and reconstruct the breadcrumbs!
                if (!isAllToolsMode && storeId !== 'all' && !hasSetBreadcrumbsRef.current && !(location.state as any)?.breadcrumbs && data.data && data.data.length > 0) {
                    const project = data.data[0].project;
                    const projId = typeof project === 'object' ? project._id : project;
                    if (projId) {
                        hasSetBreadcrumbsRef.current = true;
                        navigate(".", {
                            replace: true,
                            state: {
                                ...location.state,
                                breadcrumbs: [
                                    { label: 'Projects', href: '/projects' },
                                    { label: 'Stores', href: `/projects/${projId}/stores` },
                                    { label: 'Tools', href: `/stores/${storeId}/tools` }
                                ]
                            }
                        });
                    }
                }
            }
        } catch (error: any) {
            console.error(error);
            const message = error?.response?.data?.message || "Failed to fetch tools";
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [storeId, page, limit, sortBy, sortOrder, buildFilterQueryParams]);

    // On initial mount/refresh, fetch immediately without 300ms penalty; debounce subsequent filter/search keystrokes
    useEffect(() => {
        if (isFirstMount.current) {
            isFirstMount.current = false;
            fetchTools();
            return;
        }
        const timeout = setTimeout(() => {
            fetchTools();
        }, 300);
        return () => clearTimeout(timeout);
    }, [fetchTools]);

    useEffect(() => {
        if (!storeId || isAllToolsMode || storeId === 'all') return;
        storeService.getStoreById(storeId).then((res) => {
            if (res.success && res.data) {
                const storeObj: any = res.data;
                const projId = storeObj.projectId || (typeof storeObj.project === 'object' ? storeObj.project?._id : storeObj.project);
                if (projId && (location.state as any)?.projectId !== projId && !hasSetBreadcrumbsRef.current) {
                    hasSetBreadcrumbsRef.current = true;
                    navigate(".", {
                        replace: true,
                        state: {
                            ...location.state,
                            projectId: projId,
                            breadcrumbs: [
                                { label: 'Projects', href: '/projects' },
                                { label: 'Stores', href: `/projects/${projId}/stores` },
                                { label: 'Tools', href: `/stores/${storeId}/tools` }
                            ]
                        }
                    });
                }
            }
        }).catch((err) => console.error("Failed to fetch store details for breadcrumbs", err));
    }, [storeId]);

    const handleSort = (field: string) => {
        const targetField = (field === 'toolId' || field === 'systemId') ? 'serialNumber' : field;
        if (sortBy === targetField || (sortBy === 'serialNumber' && (field === 'toolId' || field === 'systemId'))) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
        } else {
            setSortBy(targetField);
            setSortOrder("asc");
        }
    };

    const renderSortIcon = (field: string) => {
        const isMatch = sortBy === field || (sortBy === 'serialNumber' && (field === 'toolId' || field === 'systemId'));
        if (!isMatch) return <ArrowUpDown className="size-3 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />;
        return sortOrder === "asc"
            ? <ArrowUpIcon className="size-3.5 text-primary animate-in slide-in-from-bottom-1" />
            : <ArrowDownIcon className="size-3.5 text-primary animate-in slide-in-from-top-1" />;
    };

    const renderSearchableHeader = (searchKey: string, sortKey: string, label: string, minWidth: string) => {
        const val = columnFilters[searchKey] || "";
        return (
            <th key={searchKey} className={`px-2 py-1.5 select-none align-middle ${minWidth}`}>
                <div className="flex items-center gap-1 h-7 px-2 rounded-md border border-border/70 bg-background/85 hover:bg-background focus-within:bg-background focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/30 transition-all shadow-2xs">
                    <SearchIcon className="size-3 text-muted-foreground/65 shrink-0" />
                    <input
                        type="text"
                        value={val}
                        onChange={(e) => handleColumnSearchChange(searchKey, e.target.value)}
                        placeholder={label}
                        aria-label={`Search ${label}`}
                        className="w-full min-w-0 bg-transparent text-[11px] font-medium normal-case text-foreground placeholder:uppercase placeholder:text-[10px] sm:placeholder:text-[11px] placeholder:tracking-wider placeholder:font-semibold placeholder:text-muted-foreground focus:outline-none"
                    />
                    {val && (
                        <button
                            type="button"
                            onClick={() => handleColumnSearchChange(searchKey, "")}
                            className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                            title={`Clear ${label}`}
                        >
                            <X className="size-3" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => handleSort(sortKey)}
                        className="group shrink-0 pl-0.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer flex items-center"
                        title={`Sort by ${label}`}
                    >
                        {renderSortIcon(sortKey)}
                    </button>
                </div>
            </th>
        );
    };

    const renderDropdownHeader = (
        searchKey: string,
        sortKey: string,
        label: string,
        options: string[],
        allLabel: string,
        minWidth: string,
        syncedFallbackValue: string = ""
    ) => {
        const rawVal = columnFilters[searchKey]?.trim() || syncedFallbackValue;
        const effectiveValue = rawVal || "All";
        const isFiltered = effectiveValue !== "All" && effectiveValue !== "";

        return (
            <th key={searchKey} className={`px-2 py-1.5 select-none align-middle ${minWidth}`}>
                <div className={`flex items-center gap-1 h-7 pl-2 pr-1.5 rounded-md border bg-background/85 hover:bg-background focus-within:bg-background transition-all shadow-2xs ${isFiltered ? "border-primary/70 ring-1 ring-primary/20" : "border-border/70"}`}>
                    <SearchIcon className={`size-3 shrink-0 ${isFiltered ? "text-primary" : "text-muted-foreground/65"}`} />
                    <SearchableSelect
                        value={effectiveValue}
                        onValueChange={(val) => handleColumnSearchChange(searchKey, val === "All" ? "" : val)}
                        options={options}
                        placeholder={label}
                        triggerPlaceholder={label}
                        searchPlaceholder={`Search ${label.toLowerCase()}...`}
                        allLabel={allLabel}
                        allValue="All"
                        className="h-full flex-1 min-w-0 border-0 bg-transparent shadow-none px-0.5 py-0 hover:bg-transparent focus:ring-0"
                        triggerTextClassName={
                            isFiltered
                                ? "text-[11px] font-semibold text-primary normal-case"
                                : "text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                        }
                    />
                    {isFiltered && (
                        <button
                            type="button"
                            onClick={() => handleColumnSearchChange(searchKey, "")}
                            className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                            title={`Clear ${label}`}
                        >
                            <X className="size-3" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => handleSort(sortKey)}
                        className="group shrink-0 pl-0.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer flex items-center"
                        title={`Sort by ${label}`}
                    >
                        {renderSortIcon(sortKey)}
                    </button>
                </div>
            </th>
        );
    };

    const isAllFilteredSelected = total > 0 && selectedToolIds.size >= total;

    const handleToggleTool = (tool: any, e: React.MouseEvent) => {
        e.stopPropagation();
        const nextIds = new Set(selectedToolIds);
        const nextMap = { ...selectedToolsMap };
        if (nextIds.has(tool._id)) {
            nextIds.delete(tool._id);
            delete nextMap[tool._id];
        } else {
            nextIds.add(tool._id);
            nextMap[tool._id] = tool;
        }
        setSelectedToolIds(nextIds);
        setSelectedToolsMap(nextMap);
    };

    const handleSelectAllFiltered = async () => {
        if (!storeId) return;
        if (isAllFilteredSelected) {
            setSelectedToolIds(new Set());
            setSelectedToolsMap({});
            return;
        }
        try {
            setIsSelectingAll(true);
            const queryParams: Record<string, string> = {
                ...buildFilterQueryParams(),
                allIds: "true"
            };
            const res = await toolService.getToolsByStore(storeId, queryParams);
            const filteredTools = res.data || [];
            const nextIds = new Set<string>();
            const nextMap: Record<string, any> = {};
            filteredTools.forEach((t: any) => {
                nextIds.add(t._id);
                nextMap[t._id] = t;
            });
            setSelectedToolIds(nextIds);
            setSelectedToolsMap(nextMap);
            toast.success(`Selected all ${filteredTools.length} filtered tools`);
        } catch (error: any) {
            toast.error("Failed to select all filtered tools");
        } finally {
            setIsSelectingAll(false);
        }
    };

    const handleClearSelection = () => {
        setSelectedToolIds(new Set());
        setSelectedToolsMap({});
        setIsBulkActionsOpen(false);
    };

    const handleOpenBulkEdit = () => {
        if (selectedToolIds.size === 0) {
            toast.info("Please select tools first using checkboxes or click 'Select All Filtered'", {
                action: {
                    label: "Select All Filtered",
                    onClick: async () => {
                        await handleSelectAllFiltered();
                        setIsBulkEditModalOpen(true);
                    }
                }
            });
            return;
        }
        if (hasMovingTool) {
            toast.error("Cannot edit tools with status Moving. No actions are available until returned via Return Challan (RC).");
            return;
        }
        if (hasMissingTool) {
            toast.error("Cannot edit tools with status Missing. Only deletion is available for missing equipment.");
            return;
        }
        setIsBulkEditModalOpen(true);
    };

    const handleExport = async (exportScope: 'all' | 'filtered', exportType: 'excel' | 'csv') => {
        if (!storeId) return;
        setExporting(true);
        try {
            const queryParams: Record<string, string> = {
                sortBy,
                sortOrder,
                exportScope,
                exportType,
                ...(exportScope === "filtered" ? buildFilterQueryParams() : {})
            };
            const blob = await toolService.exportTools(storeId, queryParams);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `tools_export.${exportType === 'excel' ? 'xlsx' : 'csv'}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success("Export successful");
        } catch (error: any) {
            console.error(error);
            const message = error?.response?.data?.message || "Failed to export tools";
            toast.error(message);
        } finally {
            setExporting(false);
        }
    };

    const isPageRestricted = Boolean(
        user &&
        user.role !== "Admin" &&
        user.role !== "Vendor" &&
        !hasPagePermission(user.allowedPages, "/tools")
    );

    const assignedStoreIds = (user?.stores || []).map((s: any) =>
        typeof s === "object" && s?._id ? String(s._id) : String(s)
    );
    const isStoreRestricted = Boolean(
        user &&
        user.role !== "Admin" &&
        user.role !== "Vendor" &&
        !isAllToolsMode &&
        storeId &&
        storeId !== "all" &&
        user.stores &&
        user.stores.length > 0 &&
        !assignedStoreIds.includes(String(storeId))
    );

    if (isPageRestricted || isStoreRestricted) {
        return <NoAccessPage />;
    }

    return (
        <div className="h-full flex flex-col gap-3 mx-auto w-full pt-1 pb-3 animate-in fade-in duration-300">
            {/* Vendor Scope Banner */}
            {user?.role === "Vendor" && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300 shadow-2xs">
                    <div className="flex items-center gap-2">
                        <Truck className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>
                            <strong>Vendor Delivery Scope:</strong> Displaying tools explicitly assigned to <strong>{user.username || "your vendor account"}</strong> via active Delivery Challans (DC). Unassigned tools are hidden.
                        </span>
                    </div>
                    <span className="font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px]">
                        {total} Assigned Tool(s)
                    </span>
                </div>
            )}

            {/* Standard Application Layout Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/20 shrink-0">
                        <Wrench className="size-4" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground">{isAllToolsMode ? "All Tools" : "Tools"}</h1>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5">
                            {loading && total === 0 ? (
                                <Skeleton className="h-3 w-24 rounded inline-block" />
                            ) : (
                                `${total} ${isAllToolsMode ? "Total Equipment Units" : "Total Tools"}`
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7.5 px-2.5 text-[11px] font-semibold rounded-lg shadow-2xs border-border/80 hover:bg-muted/50 transition-all cursor-pointer group"
                                    disabled={exporting}
                                />
                            }
                        >
                            {exporting ? (
                                <Loader2 className="size-3.5 mr-1.5 animate-spin text-primary" />
                            ) : (
                                <DownloadIcon className="size-3.5 mr-1.5 text-primary" />
                            )}
                            Export Data
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 p-1.5 rounded-xl">
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Filtered Results</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleExport('filtered', 'excel')} className="rounded-lg cursor-pointer my-0.5 text-xs">
                                    Export to Excel
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('filtered', 'csv')} className="rounded-lg cursor-pointer my-0.5 text-xs">
                                    Export to CSV
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator className="my-1" />
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">All Records</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleExport('all', 'excel')} className="rounded-lg cursor-pointer my-0.5 text-xs">
                                    Export All to Excel
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('all', 'csv')} className="rounded-lg cursor-pointer my-0.5 text-xs">
                                    Export All to CSV
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {!isAllToolsMode && isAdmin && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-7.5 px-2.5 text-[11px] font-semibold rounded-lg shadow-2xs border-border/80 hover:bg-muted/50 transition-all cursor-pointer gap-1.5"
                            onClick={() => {
                                const newBreadcrumbs = [...currentBreadcrumbs, { label: 'Import Tools', href: `/stores/${storeId}/tools/import` }];
                                navigate(`/stores/${storeId}/tools/import`, { state: { breadcrumbs: newBreadcrumbs } });
                            }}
                        >
                            <FileUp className="size-3.5 text-primary" />
                            Bulk Import
                        </Button>
                    )}

                    {isAdmin && (
                        <Button
                            variant={selectedToolIds.size > 0 && !hasMissingTool && !hasMovingTool ? "default" : "outline"}
                            size="sm"
                            className={`h-7.5 px-2.5 text-[11px] font-semibold rounded-lg shadow-2xs border-border/80 transition-all cursor-pointer gap-1.5 ${selectedToolIds.size > 0 && (hasMissingTool || hasMovingTool) ? "opacity-50 cursor-not-allowed" : ""}`}
                            onClick={handleOpenBulkEdit}
                            disabled={selectedToolIds.size > 0 && (hasMissingTool || hasMovingTool)}
                            title={
                                selectedToolIds.size > 0 && hasMovingTool
                                    ? "Cannot edit tools currently Moving on a Delivery Challan"
                                    : selectedToolIds.size > 0 && hasMissingTool
                                        ? "Cannot edit tools with status Missing"
                                        : undefined
                            }
                        >
                            <Edit3 className="size-3.5" />
                            Bulk Edit {selectedToolIds.size > 0 ? `(${selectedToolIds.size})` : ""}
                        </Button>
                    )}

                    {!isAllToolsMode && storeId && storeId !== 'all' && (
                        <ToolFormModal storeId={storeId} onSuccess={fetchTools} />
                    )}
                </div>
            </div>

            <Card className="flex-1 min-h-0 flex flex-col border-border/50 shadow-2xs overflow-hidden rounded-xl bg-gradient-to-b from-background to-background/50 backdrop-blur-xl">
                {/* Floating Glassmorphic Filter Bar */}
                <div className="p-2.5 sm:p-3 border-b bg-muted/20 shrink-0">
                    <div className="flex flex-col md:flex-row items-center gap-2.5">
                        <div className="relative group flex-1 w-full">
                            <SearchIcon className="absolute left-2.5 top-2 size-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <Input
                                placeholder="Search Tool IDs, Status, Print, Expiry (Expired, Soon)..."
                                className="pl-8 h-7.5 text-xs bg-background/50 border-border/60 hover:bg-background focus:bg-background transition-all shadow-2xs rounded-lg"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            />
                        </div>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
                            {/* All Types filter - Hidden on All Tools, Shown only on Store Tools pages */}
                            {!isAllToolsMode && (
                                <div className="w-full sm:w-40">
                                    <SearchableSelect
                                        value={category}
                                        onValueChange={(val) => { setCategory(val); setPage(1); }}
                                        options={toolTypeOptions}
                                        placeholder="All Types"
                                        searchPlaceholder="Search tool type..."
                                        allLabel="All Types"
                                        allValue="All"
                                        className="h-7.5 text-xs rounded-lg bg-background/50 border-border/60"
                                    />
                                </div>
                            )}

                            {/* Project Filter - Only on All Tools page */}
                            {isAllToolsMode && (
                                <div className="w-full sm:w-36 md:w-40">
                                    <SearchableSelect
                                        value={selectedProject}
                                        onValueChange={handleProjectChange}
                                        options={projectsList}
                                        placeholder="All Projects"
                                        searchPlaceholder="Search project..."
                                        allLabel="All Projects"
                                        allValue="All"
                                        className="h-7.5 text-xs rounded-lg bg-background/50 border-border/60"
                                    />
                                </div>
                            )}

                            {/* Store Filter - Only on All Tools page */}
                            {isAllToolsMode && (
                                <div className="w-full sm:w-36 md:w-40">
                                    <SearchableSelect
                                        value={selectedStore}
                                        onValueChange={handleStoreChange}
                                        options={filteredStoreOptions}
                                        placeholder="All Stores"
                                        searchPlaceholder="Search store..."
                                        allLabel="All Stores"
                                        allValue="All"
                                        className="h-7.5 text-xs rounded-lg bg-background/50 border-border/60"
                                    />
                                </div>
                            )}

                            <div className="w-full sm:w-44">
                                <SearchableSelect
                                    value={
                                        status !== "All"
                                            ? status
                                            : printStatus === "Printed"
                                                ? "Printed"
                                                : (printStatus === "Not Printed" || printStatus === "Unprinted" || printStatus === "Unprint")
                                                    ? "Unprinted"
                                                    : "All"
                                    }
                                    onValueChange={(val) => {
                                        if (val === "Printed") {
                                            setStatus("All");
                                            setPrintStatus("Printed");
                                        } else if (val === "Unprinted" || val === "Unprint" || val === "Not Printed") {
                                            setStatus("All");
                                            setPrintStatus("Not Printed");
                                        } else if (val === "All") {
                                            setStatus("All");
                                            setPrintStatus("All");
                                        } else {
                                            setStatus(val);
                                            setPrintStatus("All");
                                        }
                                        setPage(1);
                                    }}
                                    options={statusAndPrintOptions}
                                    placeholder="All Status / Print"
                                    searchPlaceholder="Search status (Available, Moving, Missing, Printed, Unprint)..."
                                    allLabel="All Status / Print"
                                    allValue="All"
                                    className="h-7.5 text-xs rounded-lg bg-background/50 border-border/60"
                                />
                            </div>
                            <div className="w-full sm:w-44">
                                <SearchableSelect
                                    value={expiryFilter}
                                    onValueChange={(val) => {
                                        setExpiryFilter(val);
                                        setPage(1);
                                    }}
                                    options={[
                                        { label: "Already Expired", value: "expired" },
                                        { label: "Expired within 3 Months", value: "expiring_soon" }
                                    ]}
                                    placeholder="All Validity / Expiry"
                                    searchPlaceholder="Filter validity or expiry..."
                                    allLabel="All Validity / Expiry"
                                    allValue="All"
                                    className="h-7.5 text-xs rounded-lg bg-background/50 border-border/60"
                                />
                            </div>

                            <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
                                <SheetTrigger render={
                                    isAllToolsMode ? (
                                        <Button
                                            variant="outline"
                                            className="h-7.5 px-2 rounded-lg border-border/80 hover:bg-muted/50 transition-all font-semibold shrink-0 shadow-2xs cursor-pointer relative flex items-center justify-center gap-1"
                                            title="Advanced Filter"
                                        >
                                            <SlidersHorizontal className="size-3 text-primary" />
                                            {activeFilterCount > 0 && (
                                                <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-primary text-primary-foreground">
                                                    {activeFilterCount}
                                                </span>
                                            )}
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            className="h-7.5 px-2.5 text-[11px] gap-1.5 rounded-lg border-border/80 hover:bg-muted/50 transition-all font-semibold whitespace-nowrap shrink-0 shadow-2xs cursor-pointer"
                                        >
                                            <SlidersHorizontal className="size-3 text-primary" />
                                            <span>Advanced Filter</span>
                                            {activeFilterCount > 0 && (
                                                <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-primary text-primary-foreground">
                                                    {activeFilterCount}
                                                </span>
                                            )}
                                        </Button>
                                    )
                                } />
                                <SheetContent className="w-full !max-w-full sm:!max-w-[750px] lg:!max-w-[860px] overflow-y-auto flex flex-col justify-between p-6 sm:p-8 bg-background/95 backdrop-blur-xl">
                                    <div className="space-y-6">
                                        <SheetHeader className="pb-4 border-b border-border/60">
                                            <SheetTitle className="text-xl font-bold flex items-center gap-2.5">
                                                <SlidersHorizontal className="size-5 text-primary" />
                                                Advanced Dataset Filters
                                            </SheetTitle>
                                            <SheetDescription className="text-sm text-muted-foreground">
                                                Filter tool records across all dataset fields using searchable text inputs and auto-matched database values.
                                            </SheetDescription>
                                        </SheetHeader>

                                        {/* General & Identification */}
                                        <div className="space-y-3">
                                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary/80">General</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {renderFilterInput("Tool ID", "toolId", "e.g. SSSSCP0050825UE0081")}
                                                {renderFilterInput("Validation", "validityPeriod", "e.g. 1 Year, 3 Years...")}
                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label className="text-xs font-medium text-muted-foreground block">Expiry Status</label>
                                                        {draftExpiryFilter !== "All" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDraftExpiryFilter("All")}
                                                                className="text-[10px] text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                                                            >
                                                                Clear
                                                            </button>
                                                        )}
                                                    </div>
                                                    <select
                                                        value={draftExpiryFilter}
                                                        onChange={(e) => setDraftExpiryFilter(e.target.value)}
                                                        className="w-full h-9 text-xs rounded-xl bg-background/50 border border-border/60 px-3 hover:bg-background focus:bg-background transition-all"
                                                    >
                                                        <option value="All">All Expiry Statuses</option>
                                                        <option value="expired">Already Expired</option>
                                                        <option value="expiring_soon">Expired within 3 Months</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label className="text-xs font-medium text-muted-foreground block">Category / Tool Type</label>
                                                        {draftCategory !== "All" && draftCategory.trim() !== "" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDraftCategory("All")}
                                                                className="text-[10px] text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                                                            >
                                                                Clear
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Input
                                                            type="text"
                                                            value={draftCategory === "All" ? "" : draftCategory}
                                                            onChange={(e) => setDraftCategory(e.target.value)}
                                                            placeholder="Search or enter category/type..."
                                                            list="datalist-category"
                                                            className="h-9 text-xs rounded-xl bg-background/50 border-border/60 hover:bg-background focus:bg-background transition-all"
                                                        />
                                                        <datalist id="datalist-category">
                                                            {getOptionsForField('toolType').map((opt: string) => (
                                                                <option key={opt} value={opt} />
                                                            ))}
                                                        </datalist>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label className="text-xs font-medium text-muted-foreground block">Status</label>
                                                        {draftStatus !== "All" && draftStatus.trim() !== "" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDraftStatus("All")}
                                                                className="text-[10px] text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                                                            >
                                                                Clear
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Input
                                                            type="text"
                                                            value={draftStatus === "All" ? "" : draftStatus}
                                                            onChange={(e) => setDraftStatus(e.target.value)}
                                                            placeholder="Search or enter status..."
                                                            list="datalist-status"
                                                            className="h-9 text-xs rounded-xl bg-background/50 border-border/60 hover:bg-background focus:bg-background transition-all"
                                                        />
                                                        <datalist id="datalist-status">
                                                            {getOptionsForField('status').map((opt: string) => (
                                                                <option key={opt} value={opt} />
                                                            ))}
                                                        </datalist>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label className="text-xs font-medium text-muted-foreground block">Print Status</label>
                                                        {draftPrintStatus !== "All" && draftPrintStatus.trim() !== "" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDraftPrintStatus("All")}
                                                                className="text-[10px] text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer"
                                                            >
                                                                Clear
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Input
                                                            type="text"
                                                            value={draftPrintStatus === "All" ? "" : draftPrintStatus}
                                                            onChange={(e) => setDraftPrintStatus(e.target.value)}
                                                            placeholder="Search or enter print status..."
                                                            list="datalist-print-status"
                                                            className="h-9 text-xs rounded-xl bg-background/50 border-border/60 hover:bg-background focus:bg-background transition-all"
                                                        />
                                                        <datalist id="datalist-print-status">
                                                            <option value="Printed" />
                                                            <option value="Not Printed" />
                                                        </datalist>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Dynamic Fields from Schema */}
                                        {formSchema && (
                                            <div className="space-y-3 pt-4 border-t border-border/60">
                                                <h4 className="text-xs font-bold uppercase tracking-wider text-primary/80">Tool Details</h4>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    {formSchema.fields
                                                        .filter((f: any) => 
                                                            !f.disabled && 
                                                            f.type !== 'file' && 
                                                            f.type !== 'checkbox' &&
                                                            !['toolId', 'toolCode', 'validityPeriod', 'validation', 'validity', 'toolType', 'category', 'status', 'printStatus', 'isPrinted'].includes(f.name)
                                                        )
                                                        .sort((a: any, b: any) => a.order - b.order)
                                                        .map((field: any) => (
                                                            <div key={field.id}>
                                                                {renderFilterInput(field.label, field.name, `Filter by ${field.label.toLowerCase()}...`)}
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <SheetFooter className="pt-6 border-t border-border/60 flex flex-row items-center justify-between gap-3 sm:justify-between mt-6">
                                        <Button
                                            variant="outline"
                                            onClick={resetAllFilters}
                                            className="h-10 rounded-xl gap-2 font-semibold px-5 border-border/80 hover:bg-muted/50"
                                        >
                                            <RotateCcw className="size-4" />
                                            Reset All
                                        </Button>
                                        <Button
                                            className="h-10 rounded-xl px-7 font-semibold shadow-md"
                                            onClick={applyAdvancedFilters}
                                        >
                                            Apply Filters
                                        </Button>
                                    </SheetFooter>
                                </SheetContent>
                            </Sheet>

                            {/* Rows per page dropdown right after Advanced Filter */}
                            <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs text-muted-foreground font-medium whitespace-nowrap hidden sm:inline">
                                    Rows per page
                                </span>
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={
                                            <button
                                                type="button"
                                                className="h-10 px-3 rounded-xl border border-border/80 bg-background/50 hover:bg-background text-foreground text-xs font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer shadow-sm focus:outline-none focus:ring-1 focus:ring-primary shrink-0"
                                                title="Rows per page"
                                            />
                                        }
                                    >
                                        <span className="sm:hidden text-muted-foreground font-normal text-xs mr-0.5">Rows:</span>
                                        <span>{limit}</span>
                                        <ChevronDown className="size-3.5 text-muted-foreground stroke-[2.2]" />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-28 min-w-[7rem] p-1 rounded-xl shadow-lg border border-border bg-popover z-50">
                                        {PAGE_SIZE_OPTIONS.map((size) => {
                                            const isSelected = limit === size;
                                            return (
                                                <DropdownMenuItem
                                                    key={size}
                                                    onClick={() => {
                                                        setLimit(size);
                                                        setPage(1);
                                                    }}
                                                    className={`flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                                                        isSelected
                                                            ? "bg-muted/80 text-foreground font-bold"
                                                            : "text-foreground/80 hover:bg-muted hover:text-foreground"
                                                    }`}
                                                >
                                                    <span>{size}</span>
                                                    {isSelected && <Check className="size-3.5 text-foreground/80 stroke-[2.5]" />}
                                                </DropdownMenuItem>
                                            );
                                        })}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {activeFilterCount > 0 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={resetAllFilters}
                                    className="h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground shrink-0"
                                    title="Reset all filters"
                                >
                                    <RotateCcw className="size-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Multi-Tool ID Search Status Banner */}
                    {searchMatchInfo.isMulti && !loading && (
                        <div className="mt-3 p-3 rounded-xl bg-background/80 border border-border/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                                <span className="font-bold text-foreground flex items-center gap-1.5 shrink-0">
                                    <SearchIcon className="size-3.5 text-primary" />
                                    Multi-Tool ID Search ({requestedSearchTokens.length} requested):
                                </span>

                                {/* Found Badges */}
                                {searchMatchInfo.foundTokens.length > 0 && (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20">
                                            <Check className="size-3 text-emerald-500" />
                                            Found ({searchMatchInfo.foundTokens.length}):
                                        </span>
                                        {searchMatchInfo.foundTokens.map(tok => (
                                            <span key={tok} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-mono font-bold text-[11px] border border-emerald-500/20">
                                                {tok}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Not Found Badges */}
                                {searchMatchInfo.notFoundTokens.length > 0 && (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/20">
                                            <X className="size-3 text-rose-500" />
                                            Not Found ({searchMatchInfo.notFoundTokens.length}):
                                        </span>
                                        {searchMatchInfo.notFoundTokens.map(tok => (
                                            <span key={tok} className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-800 dark:text-rose-200 font-mono font-bold text-[11px] line-through border border-rose-500/20">
                                                {tok}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {searchMatchInfo.notFoundTokens.length > 0 ? (
                                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 shrink-0 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20">
                                    {searchMatchInfo.notFoundTokens.length} Tool ID(s) Not Found
                                </span>
                            ) : (
                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                                    ✓ All {requestedSearchTokens.length} Tool IDs Found
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <CardContent className="p-0 flex-1 min-h-0 flex flex-col overflow-hidden">
                    <div className="flex-1 min-h-0 overflow-hidden relative">
                        <div className="h-full overflow-auto">
                            <table className="w-full text-xs text-left whitespace-nowrap">

                                <thead className="sticky top-0 z-10 bg-card shadow-xs">
                                    <tr className="border-b bg-muted text-[10px] sm:text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                                        <th className="w-10 px-2.5 py-2 select-none text-center">
                                            <button
                                                type="button"
                                                onClick={handleSelectAllFiltered}
                                                disabled={isSelectingAll || total === 0}
                                                className="flex items-center justify-center text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                                                title="Select all filtered tools"
                                            >
                                                {isSelectingAll ? (
                                                    <Loader2 className="size-3.5 animate-spin text-primary" />
                                                ) : isAllFilteredSelected && total > 0 ? (
                                                    <CheckSquare className="size-3.5 text-primary" />
                                                ) : (
                                                    <Square className="size-3.5" />
                                                )}
                                            </button>
                                        </th>
                                        {renderSearchableHeader("toolId", "toolId", "System ID", "min-w-[165px]")}
                                        {renderDropdownHeader(
                                            "status",
                                            "status",
                                            "Status",
                                            ["Available", "Moving", "Missing", "Repair"],
                                            "All Status",
                                            "min-w-[140px]",
                                            status !== "All" ? status : ""
                                        )}
                                        {renderDropdownHeader(
                                            "printStatus",
                                            "isPrinted",
                                            "Print Status",
                                            ["Printed", "Not Printed"],
                                            "All Print Status",
                                            "min-w-[165px]",
                                            printStatus !== "All" ? printStatus : ""
                                        )}
                                        {TOOL_COLUMNS.map((col) =>
                                            col.key === "validation"
                                                ? renderDropdownHeader(
                                                    "validation",
                                                    "validation",
                                                    col.label,
                                                    validationFilterOptions,
                                                    "All Validation",
                                                    col.minWidth,
                                                    advancedFilters.validityPeriod || ""
                                                )
                                                : renderSearchableHeader(col.key, col.key, col.label, col.minWidth)
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/40">
                                    {loading ? (
                                        Array.from({ length: Math.min(limit || 15, 12) }).map((_, idx) => (
                                            <tr key={`skeleton-row-${idx}`} className="whitespace-nowrap">
                                                <td className="w-10 px-2.5 py-2.5 text-center">
                                                    <Skeleton className="size-3.5 mx-auto rounded" />
                                                </td>
                                                <td className="px-3.5 py-2.5">
                                                    <Skeleton className="h-5 w-28 rounded-md" />
                                                </td>
                                                <td className="px-3.5 py-2.5">
                                                    <Skeleton className="h-5 w-20 rounded-full" />
                                                </td>
                                                <td className="px-3.5 py-2.5">
                                                    <Skeleton className="h-5 w-20 rounded-full" />
                                                </td>
                                                {TOOL_COLUMNS.map((col) => {
                                                    const widthClass =
                                                        col.key === 'description' ? 'w-44' :
                                                        col.key === 'purchaserName' ? 'w-32' :
                                                        col.key === 'validation' ? 'w-24' :
                                                        col.key === 'dateOfSupply' ? 'w-24' :
                                                        col.key === 'supplierCode' ? 'w-20' :
                                                        col.key === 'makeYear' ? 'w-14' :
                                                        col.key === 'capacity' ? 'w-12' :
                                                        col.key === 'safeWorkingLoad' ? 'w-16' : 'w-24';
                                                    return (
                                                        <td key={col.key} className="px-3.5 py-2.5">
                                                            <Skeleton className={`h-4 ${widthClass} rounded`} />
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))
                                    ) : tools.length === 0 ? (
                                        <tr>
                                            <td colSpan={100} className="px-3.5 py-16 text-center select-none opacity-0">
                                                &nbsp;
                                            </td>
                                        </tr>
                                    ) : tools.map((t) => (
                                        <tr
                                            key={t._id}
                                            className={`group hover:bg-primary/[0.03] transition-colors duration-200 cursor-pointer whitespace-nowrap ${selectedToolIds.has(t._id) ? "bg-primary/[0.05]" : ""
                                                }`}
                                            onClick={() => {
                                                setQuickViewTool(t);
                                            }}
                                        >
                                            <td className="px-2.5 py-2 text-center" onClick={(e) => handleToggleTool(t, e)}>
                                                <button
                                                    type="button"
                                                    className="flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
                                                >
                                                    {selectedToolIds.has(t._id) ? (
                                                        <CheckSquare className="size-3.5 text-primary" />
                                                    ) : (
                                                        <Square className="size-3.5" />
                                                    )}
                                                </button>
                                            </td>
                                            <td className="px-3.5 py-2">
                                                <div className="font-mono text-xs font-semibold text-primary/80 bg-primary/10 inline-flex px-1.5 py-0.5 rounded-md border border-primary/20">
                                                    {t.toolId}
                                                </div>
                                            </td>
                                            <td className="px-3.5 py-2">
                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tracking-wide ${statusColors[t.status] || 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'}`}>
                                                    {t.status === "Available" && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />}
                                                    {t.status}
                                                </span>
                                            </td>
                                            <td className="px-3.5 py-2">
                                                {t.isPrinted ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 ring-1 ring-emerald-500/30">
                                                        <Printer className="size-2.5" />
                                                        Printed
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/15 text-slate-700 dark:bg-slate-500/20 dark:text-slate-400 ring-1 ring-slate-500/30">
                                                        Not Printed
                                                    </span>
                                                )}
                                            </td>

                                            {TOOL_COLUMNS.map((col) => (
                                                <td key={col.key} className="px-3.5 py-2 text-foreground/80 text-xs">
                                                    {col.key === 'validation' ? (
                                                        <div className="flex items-center gap-2">
                                                            <span>{renderFieldValue(t, col.key)}</span>
                                                            {(() => {
                                                                const dueDate = t.nextInspectionDueDate ? new Date(t.nextInspectionDueDate) : null;
                                                                if (!dueDate || isNaN(dueDate.getTime())) return null;
                                                                const now = new Date();
                                                                const threeMonthsAhead = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
                                                                if (dueDate < now) {
                                                                    return (
                                                                        <span
                                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 shrink-0"
                                                                            title={`Expired on ${dueDate.toLocaleDateString('en-IN')}`}
                                                                        >
                                                                            Expired
                                                                        </span>
                                                                    );
                                                                } else if (dueDate <= threeMonthsAhead) {
                                                                    return (
                                                                        <span
                                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shrink-0"
                                                                            title={`Expires on ${dueDate.toLocaleDateString('en-IN')}`}
                                                                        >
                                                                            Expiring Soon
                                                                        </span>
                                                                    );
                                                                }
                                                                return null;
                                                            })()}
                                                        </div>
                                                    ) : (
                                                        renderFieldValue(t, col.key)
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!loading && tools.length === 0 && (
                            <div className="absolute inset-x-0 bottom-0 top-[49px] z-20 flex flex-col items-center justify-center pointer-events-none">
                                <div className="pointer-events-auto flex flex-col items-center justify-center text-muted-foreground max-w-sm mx-auto p-4 text-center">
                                    <SlidersHorizontal className="size-8 text-muted-foreground/40 mb-3" />
                                    <p className="text-sm font-medium text-foreground">No tools found</p>
                                    <p className="text-xs text-muted-foreground mt-1 mb-4">Try adjusting your filters or search terms</p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={resetAllFilters}
                                    >
                                        Clear all filters
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Compact Pagination Bar */}
                    <div className="flex flex-col sm:flex-row items-center justify-between px-3.5 py-1.5 border-t border-border/50 bg-muted/15 gap-2 shrink-0">
                        <div className="text-[11px] font-medium text-muted-foreground w-full sm:w-auto text-center sm:text-left">
                            {loading && total === 0 ? (
                                <Skeleton className="h-3.5 w-40 rounded inline-block" />
                            ) : (
                                <>Showing <span className="font-semibold text-foreground">{total === 0 ? 0 : ((page - 1) * limit) + 1}</span> to <span className="font-semibold text-foreground">{Math.min(page * limit, total)}</span> of <span className="font-semibold text-foreground">{total}</span> items</>
                            )}
                        </div>
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                            {/* First Page */}
                            {page > 1 && (
                                <button
                                    onClick={() => setPage(1)}
                                    disabled={loading}
                                    className="h-6.5 w-6.5 rounded-md flex items-center justify-center border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                    title="First Page"
                                >
                                    <ChevronsLeft className="size-3.5" />
                                </button>
                            )}

                            {/* Previous Page */}
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1 || loading}
                                className="h-6.5 w-6.5 rounded-md flex items-center justify-center border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                title="Previous Page"
                            >
                                <ChevronLeft className="size-3.5" />
                            </button>

                            {/* Page Range Buttons */}
                            {(() => {
                                const pageRange = [];
                                const maxVisiblePages = 5;
                                let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
                                let endPage = startPage + maxVisiblePages - 1;

                                if (endPage > totalPages) {
                                    endPage = totalPages;
                                    startPage = Math.max(1, endPage - maxVisiblePages + 1);
                                }

                                for (let i = startPage; i <= endPage; i++) {
                                    pageRange.push(i);
                                }

                                return pageRange.map((pNum) => {
                                    const isActive = pNum === page;
                                    return (
                                        <button
                                            key={pNum}
                                            onClick={() => setPage(pNum)}
                                            disabled={loading}
                                            className={`h-6.5 min-w-[26px] px-1.5 rounded-md flex items-center justify-center text-[11px] transition-all cursor-pointer border ${
                                                isActive
                                                    ? "bg-primary border-primary text-primary-foreground font-bold shadow-2xs"
                                                    : "bg-background border-border/70 hover:bg-muted text-foreground font-medium"
                                            }`}
                                        >
                                            {pNum}
                                        </button>
                                    );
                                });
                            })()}

                            {/* Next Page */}
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages || loading}
                                className="h-6.5 w-6.5 rounded-md flex items-center justify-center border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                title="Next Page"
                            >
                                <ChevronRight className="size-3.5" />
                            </button>

                            {/* Last Page */}
                            {page < totalPages && (
                                <button
                                    onClick={() => setPage(totalPages)}
                                    disabled={loading}
                                    className="h-6.5 w-6.5 rounded-md flex items-center justify-center border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                                    title="Last Page"
                                >
                                    <ChevronsRight className="size-3.5" />
                                </button>
                            )}
                        </div>
                        <div className="hidden sm:block w-full sm:w-auto text-right text-[11px] text-muted-foreground">
                            Page <span className="font-bold text-foreground">{page}</span> of <span className="font-bold text-foreground">{totalPages}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Floating Bulk Selection Action Button & Popover (Positioned on the bottom-left to never block center pagination) */}
            {selectedToolIds.size > 0 && (
                <div ref={bulkActionsRef} className="fixed bottom-3 sm:bottom-5 left-4 sm:left-6 z-50 flex flex-col items-start gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
                    {/* Expanded Actions Popover / Card */}
                    {isBulkActionsOpen && (
                        <div className="bg-card/95 backdrop-blur-xl p-4 rounded-2xl border border-border shadow-2xl ring-1 ring-primary/20 w-[calc(100vw-2rem)] max-w-sm sm:max-w-md animate-in slide-in-from-bottom-2 fade-in-50 duration-200 flex flex-col gap-3">
                            {/* Header row with count, label, and clear */}
                            <div className="flex items-center justify-between gap-2.5 pb-2.5 border-b border-border/60">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                                        {selectedToolIds.size}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-sm font-semibold text-foreground truncate">
                                            Selected Tools: {selectedToolIds.size}
                                        </h4>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {isAllFilteredSelected ? "All filtered tools selected" : "Custom inventory selection"}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-lg gap-1"
                                        onClick={handleClearSelection}
                                        title="Clear all selected tools"
                                    >
                                        <X className="size-3.5" />
                                        <span>Clear</span>
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
                                        onClick={() => setIsBulkActionsOpen(false)}
                                        title="Collapse"
                                    >
                                        <ChevronDown className="size-4" />
                                    </Button>
                                </div>
                            </div>

                            {/* Status-specific options (Moving: no options, Missing: only delete, Available: all options) */}
                            {hasMovingTool ? (
                                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                                    <div className="flex items-center justify-center gap-1.5 text-amber-700 dark:text-amber-400 font-semibold text-xs mb-1">
                                        <Truck className="size-4" />
                                        <span>Already Moving</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                                        Selected tool(s) are currently Moving on a Delivery Challan. No actions are available until returned via Return Challan (RC).
                                    </p>
                                </div>
                            ) : hasMissingTool ? (
                                <div className="space-y-2.5 w-full">
                                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                                        <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                                            Selected tool(s) are marked as Missing
                                        </p>
                                        <p className="text-[11px] text-muted-foreground mt-0.5">
                                            Only deletion is available for missing equipment.
                                        </p>
                                    </div>


                                    {isAdmin && (
                                        <TooltipProvider delay={100}>
                                            <Tooltip>
                                                <TooltipTrigger className="sm:col-span-2 w-full">
                                                    <span
                                                        className={`w-full block ${!canDeleteSelected ? "cursor-not-allowed" : ""}`}
                                                        title={
                                                            !canDeleteSelected
                                                                ? printedCount > 0
                                                                    ? `Disabled: Cannot delete because ${printedCount} selected tool(s) are Printed. Only unprinted tools can be deleted.`
                                                                    : "Select tools to delete"
                                                                : `Delete ${selectedToolIds.size} unprinted tool(s)`
                                                        }
                                                    >
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={!canDeleteSelected}
                                                            className={`w-full h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                                                                canDeleteSelected
                                                                    ? "text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                                                    : "text-muted-foreground/50 border-border/60 bg-muted/20 cursor-not-allowed opacity-50"
                                                            }`}
                                                            onClick={() => {
                                                                if (!canDeleteSelected) return;
                                                                handleBulkDelete();
                                                                setIsBulkActionsOpen(false);
                                                            }}
                                                        >
                                                            <Trash2 className="size-3.5 shrink-0" />
                                                            <span className="truncate">Delete Selected ({selectedToolIds.size})</span>
                                                        </Button>
                                                    </span>
                                                </TooltipTrigger>
                                                <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                    {!canDeleteSelected
                                                        ? printedCount > 0
                                                            ? `Disabled: Cannot delete because ${printedCount} selected tool(s) are Printed. Only unprinted tools can be deleted.`
                                                            : "Select tools to delete"
                                                        : `Delete ${selectedToolIds.size} unprinted tool(s)`}
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}
                                </div>
                            ) : (
                                <>
                                    {/* Primary Action: Delivery Challan / Sub Contractor (Hidden for Inspection Users) */}
                                    {!isInspectionRestricted && (
                                        hasRepairTool ? (
                                            <TooltipProvider delay={100}>
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <span className="w-full block cursor-not-allowed" title="Cannot create Delivery Challan: Selected tool(s) are under Repair">
                                                            <Button
                                                                size="sm"
                                                                disabled
                                                                className="w-full h-10 text-xs rounded-xl bg-muted text-muted-foreground shadow-none flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                                                            >
                                                                <Truck className="size-4 opacity-50" />
                                                                <span>Tool Under Repair</span>
                                                            </Button>
                                                        </span>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                        Cannot create Delivery Challan: Selected tool(s) are under Repair
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        ) : (
                                            <TooltipProvider delay={100}>
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <span
                                                            className={`w-full block ${!areAllSelectedPrinted ? "cursor-not-allowed" : ""}`}
                                                            title={
                                                                !areAllSelectedPrinted
                                                                    ? "Disabled: All selected tools must be marked as Printed before creating a Delivery Challan"
                                                                    : `Create Subcontractor DC (${selectedToolIds.size} tools)`
                                                            }
                                                        >
                                                            <Button
                                                                size="sm"
                                                                disabled={!areAllSelectedPrinted}
                                                                className={`w-full h-10 text-xs rounded-xl flex items-center justify-center gap-2 font-semibold transition-all ${
                                                                    areAllSelectedPrinted
                                                                        ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md cursor-pointer"
                                                                        : "bg-muted text-muted-foreground shadow-none cursor-not-allowed opacity-50 border border-border/60"
                                                                }`}
                                                                onClick={() => {
                                                                    if (!areAllSelectedPrinted) return;
                                                                    setIsVendorModalOpen(true);
                                                                    setIsBulkActionsOpen(false);
                                                                }}
                                                            >
                                                                <Truck className="size-4" />
                                                                <span>Sub Contractor</span>
                                                            </Button>
                                                        </span>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                        {!areAllSelectedPrinted
                                                            ? "Disabled: All selected tools must be marked as Printed before creating a Delivery Challan"
                                                            : `Create Subcontractor DC (${selectedToolIds.size} tools)`}
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )
                                    )}

                                    {/* Inspection Action (Authorized users only) */}
                                    {canInspect && (
                                        <TooltipProvider delay={100}>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <span
                                                        className={`w-full block ${hasRepairTool ? "cursor-not-allowed" : ""}`}
                                                        title={
                                                            hasRepairTool
                                                                ? "Inspection blocked: Selected tool(s) are already under Repair"
                                                                : `Start Inspection (${selectedToolIds.size} tools)`
                                                        }
                                                    >
                                                        <Button
                                                            size="sm"
                                                            disabled={hasRepairTool}
                                                            className={`w-full h-10 text-xs rounded-xl flex items-center justify-center gap-2 font-semibold transition-all ${
                                                                !hasRepairTool
                                                                    ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white shadow-md shadow-emerald-500/20 cursor-pointer"
                                                                    : "bg-muted text-muted-foreground shadow-none cursor-not-allowed opacity-50 border border-border/60"
                                                            }`}
                                                            onClick={() => {
                                                                if (hasRepairTool) return;
                                                                setIsInspectionModalOpen(true);
                                                                setIsBulkActionsOpen(false);
                                                            }}
                                                        >
                                                            <ClipboardCheck className="size-4 shrink-0" />
                                                            <span>Quality Inspection ({selectedToolIds.size})</span>
                                                        </Button>
                                                    </span>
                                                </TooltipTrigger>
                                                <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                    {hasRepairTool
                                                        ? "Inspection blocked: Selected tool(s) are already under Repair"
                                                        : `Start Quality Inspection for ${selectedToolIds.size} selected tool(s)`}
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}

                                    {/* Grid of Action Buttons (Hidden for Inspection Users, Visible for Admin & Regular Users) */}
                                    {(!isInspectionRestricted || isAdmin) && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                                            {!isInspectionRestricted && (
                                                <>
                                                    <TooltipProvider delay={100}>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <span
                                                                    className={`w-full block ${!canMarkAsPrinted ? "cursor-not-allowed" : ""}`}
                                                                    title={
                                                                        !canMarkAsPrinted
                                                                            ? printedCount > 0 && unprintedCount > 0
                                                                                ? "Disabled: Selection contains mixed printed and not printed tools"
                                                                                : printedCount > 0
                                                                                    ? "Disabled: All selected tools are already printed"
                                                                                    : "Select not printed tools to mark as printed"
                                                                            : `Mark ${selectedToolIds.size} tool(s) as Printed`
                                                                    }
                                                                >
                                                                    <Button
                                                                        variant="outline"
                                                                        size="sm"
                                                                        className={`w-full h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                                                                            canMarkAsPrinted
                                                                                ? "text-emerald-700 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                                                                                : "text-muted-foreground/50 border-border/60 bg-muted/20 cursor-not-allowed opacity-50"
                                                                        }`}
                                                                        onClick={handleMarkPrinted}
                                                                        disabled={markingPrinted || !canMarkAsPrinted}
                                                                    >
                                                                        {markingPrinted ? <Loader2 className="size-3.5 animate-spin shrink-0" /> : <Printer className="size-3.5 shrink-0" />}
                                                                        <span className="truncate">Mark as Printed ({selectedToolIds.size})</span>
                                                                    </Button>
                                                                </span>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                                {!canMarkAsPrinted
                                                                    ? printedCount > 0 && unprintedCount > 0
                                                                        ? "Disabled: Selection contains mixed printed and not printed tools"
                                                                        : printedCount > 0
                                                                            ? "Disabled: All selected tools are already printed"
                                                                            : "Select not printed tools to mark as printed"
                                                                    : `Mark ${selectedToolIds.size} tool(s) as Printed`}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>

                                                    <TooltipProvider delay={100}>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <span
                                                                    className={`w-full block ${!canUnprint ? "cursor-not-allowed" : ""}`}
                                                                    title={
                                                                        !canUnprint
                                                                            ? printedCount > 0 && unprintedCount > 0
                                                                                ? "Disabled: Selection contains mixed printed and not printed tools"
                                                                                : unprintedCount > 0
                                                                                    ? "Disabled: Selected tools are already not printed"
                                                                                    : "Select printed tools to unprint"
                                                                            : `Unprint ${selectedToolIds.size} tool(s) (Reset to Not Printed)`
                                                                    }
                                                                >
                                                                    <Button
                                                                        variant="outline"
                                                                        size="sm"
                                                                        className={`w-full h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                                                                            canUnprint
                                                                                ? "text-amber-700 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                                                                                : "text-muted-foreground/50 border-border/60 bg-muted/20 cursor-not-allowed opacity-50"
                                                                        }`}
                                                                        onClick={() => handleUnmarkPrinted()}
                                                                        disabled={unmarkingPrinted || !canUnprint}
                                                                    >
                                                                        {unmarkingPrinted ? <Loader2 className="size-3.5 animate-spin shrink-0" /> : <RotateCcw className="size-3.5 shrink-0" />}
                                                                        <span className="truncate">Unprint ({selectedToolIds.size})</span>
                                                                    </Button>
                                                                </span>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                                {!canUnprint
                                                                    ? printedCount > 0 && unprintedCount > 0
                                                                        ? "Disabled: Selection contains mixed printed and not printed tools"
                                                                        : unprintedCount > 0
                                                                            ? "Disabled: Selected tools are already not printed"
                                                                            : "Select printed tools to unprint"
                                                                    : `Unprint ${selectedToolIds.size} tool(s) (Reset to Not Printed)`}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>

                                                    <TooltipProvider delay={100}>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <span
                                                                    className={`w-full block ${(!areAllSelectedPrinted || hasRepairTool) ? "cursor-not-allowed" : ""}`}
                                                                    title={
                                                                        hasRepairTool
                                                                            ? "Disabled: Selected tool(s) are under Repair and cannot be transferred"
                                                                            : !areAllSelectedPrinted
                                                                                ? "Disabled: All selected tools must be marked as Printed before performing an inter-store Transfer"
                                                                                : `Transfer ${selectedToolIds.size} tool(s)`
                                                                    }
                                                                >
                                                                    <Button
                                                                        variant="outline"
                                                                        size="sm"
                                                                        disabled={!areAllSelectedPrinted || hasRepairTool}
                                                                        className={`w-full h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                                                                            areAllSelectedPrinted && !hasRepairTool
                                                                                ? "text-indigo-600 border-indigo-200 dark:border-indigo-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 cursor-pointer"
                                                                                : "text-muted-foreground/50 border-border/60 bg-muted/20 cursor-not-allowed opacity-50"
                                                                        }`}
                                                                        onClick={() => {
                                                                            if (!areAllSelectedPrinted || hasRepairTool) return;
                                                                            if (isAllToolsMode || storeId === 'all') {
                                                                                const storeSet = new Set(selectedToolsList.map(t => String(t.currentSite?._id || t.currentSite || t.store?._id || t.store || '')));
                                                                                if (storeSet.size > 1) {
                                                                                    toast.error("All selected tools must belong to the same source store for transfer. Please select tools from a single store.");
                                                                                    return;
                                                                                }
                                                                            }
                                                                            setIsTransferModalOpen(true);
                                                                            setIsBulkActionsOpen(false);
                                                                        }}
                                                                    >
                                                                        <ArrowRightLeft className="size-3.5 shrink-0" />
                                                                        <span className="truncate">Transfer ({selectedToolIds.size})</span>
                                                                    </Button>
                                                                </span>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                                {hasRepairTool
                                                                    ? "Disabled: Selected tool(s) are under Repair and cannot be transferred"
                                                                    : !areAllSelectedPrinted
                                                                        ? "Disabled: All selected tools must be marked as Printed before performing an inter-store Transfer"
                                                                        : `Transfer ${selectedToolIds.size} tool(s)`}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                </>
                                            )}

                                            {isAdmin && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 border-border/80"
                                                    onClick={() => {
                                                        setIsBulkEditModalOpen(true);
                                                        setIsBulkActionsOpen(false);
                                                    }}
                                                    title="Bulk Edit"
                                                >
                                                    <Edit3 className="size-3.5 text-primary shrink-0" />
                                                    <span className="truncate">Bulk Edit ({selectedToolIds.size})</span>
                                                </Button>
                                            )}

                                            {!isInspectionRestricted && (
                                                <TooltipProvider delay={100}>
                                                    <Tooltip>
                                                        <TooltipTrigger>
                                                            <span
                                                                className={`w-full block ${(!areAllSelectedPrinted || hasRepairTool) ? "cursor-not-allowed" : ""}`}
                                                                title={
                                                                    hasRepairTool
                                                                        ? "Disabled: Selected tool(s) are already under Repair and cannot be moved to Scrap"
                                                                        : !areAllSelectedPrinted
                                                                            ? "Disabled: All selected tools must be marked as Printed before moving to Scrap"
                                                                            : `Scrap ${selectedToolIds.size} selected tool(s)`
                                                                }
                                                            >
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    disabled={!areAllSelectedPrinted || hasRepairTool}
                                                                    className={`w-full h-9 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                                                                        areAllSelectedPrinted && !hasRepairTool
                                                                            ? "text-amber-600 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                                                                            : "text-muted-foreground/50 border-border/60 bg-muted/20 cursor-not-allowed opacity-50"
                                                                    }`}
                                                                    onClick={() => {
                                                                        if (!areAllSelectedPrinted || hasRepairTool) return;
                                                                        setIsMoveToScrapModalOpen(true);
                                                                        setIsBulkActionsOpen(false);
                                                                    }}
                                                                >
                                                                    <Archive className="size-3.5 text-amber-600 shrink-0" />
                                                                    <span className="truncate">Scrap Selected ({selectedToolIds.size})</span>
                                                                </Button>
                                                            </span>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                            {hasRepairTool
                                                                ? "Disabled: Selected tool(s) are already under Repair and cannot be moved to Scrap"
                                                                : !areAllSelectedPrinted
                                                                    ? "Disabled: All selected tools must be marked as Printed before moving to Scrap"
                                                                    : `Scrap ${selectedToolIds.size} selected tool(s)`}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            )}

                                            {isAdmin && (
                                                <TooltipProvider delay={100}>
                                                    <Tooltip>
                                                        <TooltipTrigger>
                                                            <span className={`sm:col-span-2 block w-full ${(hasNonDeletableTool || printedCount > 0) ? "cursor-not-allowed" : ""}`}>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    disabled={hasNonDeletableTool || printedCount > 0}
                                                                    className={`h-9 w-full text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 ${
                                                                        (hasNonDeletableTool || printedCount > 0)
                                                                            ? "text-slate-400 border-border bg-muted/40 cursor-not-allowed opacity-50"
                                                                            : "text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                                                    }`}
                                                                    onClick={() => {
                                                                        if (hasNonDeletableTool || printedCount > 0) return;
                                                                        handleBulkDelete();
                                                                        setIsBulkActionsOpen(false);
                                                                    }}
                                                                    title={
                                                                        hasNonDeletableTool
                                                                            ? "Only Available and Missing tools can be deleted"
                                                                            : printedCount > 0
                                                                                ? `Cannot delete: ${printedCount} selected tool(s) are printed. Only unprinted tools can be moved to Trash. Use Unprint first.`
                                                                                : "Delete Selected"
                                                                    }
                                                                >
                                                                    <Trash2 className="size-3.5 shrink-0" />
                                                                    <span className="truncate">Delete Selected ({selectedToolIds.size})</span>
                                                                </Button>
                                                            </span>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xl max-w-xs text-center z-[100]">
                                                            {hasNonDeletableTool
                                                                ? "Disabled: Selected tool(s) include Moving or non-deletable equipment. Only Available and Missing tools can be deleted."
                                                                : printedCount > 0
                                                                    ? `Disabled: ${printedCount} selected tool(s) are Printed. Only unprinted tools can be moved to Trash. Use "Unprint" first or "Scrap Selected".`
                                                                    : `Delete ${selectedToolIds.size} selected tool(s)`}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* Single Left-Side Trigger Button showing count (1, 2, 3...) */}
                    <button
                        type="button"
                        onClick={() => setIsBulkActionsOpen(prev => !prev)}
                        className={`flex items-center gap-2.5 bg-card/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-border shadow-2xl ring-1 transition-all cursor-pointer select-none group shrink-0 ${
                            isBulkActionsOpen ? "ring-primary shadow-primary/10 bg-accent/40" : "ring-primary/20 hover:bg-accent/60"
                        }`}
                        title={isBulkActionsOpen ? "Close actions menu" : "Open actions menu"}
                    >
                        <div className="size-7 sm:size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 group-hover:scale-105 transition-transform">
                            {selectedToolIds.size}
                        </div>
                        <div className="text-left">
                            <h4 className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                                <span>Selected Tools ({selectedToolIds.size})</span>
                                <ChevronUp className={`size-3.5 text-muted-foreground transition-transform duration-200 ${isBulkActionsOpen ? "rotate-180" : ""}`} />
                            </h4>
                            <p className="text-[10px] text-muted-foreground leading-tight hidden sm:block">
                                {isBulkActionsOpen ? "Click to close" : "Click to view actions"}
                            </p>
                        </div>
                    </button>
                </div>
            )}

            <VendorSelectionModal
                open={!isInspectionRestricted && isVendorModalOpen}
                onOpenChange={(val) => {
                    if (isInspectionRestricted) return;
                    setIsVendorModalOpen(val);
                }}
                selectedTools={Object.values(selectedToolsMap)}
                storeId={effectiveSourceStoreId}
            />

            <MoveToScrapModal
                open={!isInspectionRestricted && isMoveToScrapModalOpen}
                onOpenChange={(val) => {
                    if (isInspectionRestricted) return;
                    setIsMoveToScrapModalOpen(val);
                }}
                selectedTools={Object.values(selectedToolsMap)}
                onSuccess={() => {
                    handleClearSelection();
                    fetchTools();
                }}
            />

            <BulkEditToolsModal
                open={isAdmin && isBulkEditModalOpen}
                onOpenChange={setIsBulkEditModalOpen}
                storeId={storeId && storeId !== 'all' ? storeId : ''}
                selectedToolIds={Array.from(selectedToolIds)}
                totalCount={selectedToolIds.size}
                onSuccess={() => {
                    handleClearSelection();
                    fetchTools();
                }}
            />

            <ToolTransferModal
                open={!isInspectionRestricted && isTransferModalOpen}
                onOpenChange={(val) => {
                    if (isInspectionRestricted) return;
                    setIsTransferModalOpen(val);
                }}
                sourceStoreId={effectiveSourceStoreId}
                selectedToolIds={Array.from(selectedToolIds)}
                selectedTools={tools.filter(t => selectedToolIds.has(t._id))}
                onSuccess={() => {
                    handleClearSelection();
                    fetchTools();
                }}
            />

            <ToolInspectionModal
                open={isInspectionModalOpen}
                onOpenChange={setIsInspectionModalOpen}
                selectedTools={selectedToolsList}
                onSuccess={() => {
                    handleClearSelection();
                    fetchTools();
                }}
            />

            <AlertDialog open={deleteDialog.isOpen} onOpenChange={(open) => !deleting && setDeleteDialog(prev => ({ ...prev, isOpen: open }))}>
                <AlertDialogContent className="rounded-xl max-w-md p-4 sm:p-5 shadow-2xl border-border/80">
                    <AlertDialogHeader className="space-y-1.5">
                        <AlertDialogTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-rose-600 dark:text-rose-400">
                            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 shrink-0">
                                <Trash2 className="size-4 text-rose-500" />
                            </div>
                            <span>Confirm Tool Deletion</span>
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-xs text-muted-foreground pt-1 leading-relaxed">
                            {deleteDialog.isBulk ? (
                                <>Are you sure you want to delete <strong>{selectedToolIds.size}</strong> selected unprinted tools? They will move to <strong>Trash</strong>, and all remaining active tool IDs in this project will be automatically re-sequenced in batches.</>
                            ) : (
                                <>Are you sure you want to delete unprinted tool <strong className="font-mono text-foreground">{deleteDialog.toolCode}</strong>? It will move to <strong>Trash</strong>, and all remaining active tool IDs in this project will be automatically re-sequenced in batches.</>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-2 pt-3 border-t border-border/60 mt-3">
                        <AlertDialogCancel disabled={deleting} className="h-8 rounded-lg px-4 text-xs font-semibold hover:bg-muted/60 cursor-pointer">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            onClick={confirmDelete}
                            className="h-8 rounded-lg px-4.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-2xs"
                        >
                            {deleting ? (
                                <Loader2 className="size-3.5 animate-spin mr-1.5" />
                            ) : null}
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <DeleteProgressModal
                open={deleteProgressModal.open}
                jobId={deleteProgressModal.jobId}
                totalCount={deleteProgressModal.totalCount}
                onComplete={handleDeleteJobComplete}
                onClose={() => setDeleteProgressModal({ open: false, jobId: null, totalCount: 0 })}
            />

            <QuickToolViewModal
                tool={quickViewTool}
                open={Boolean(quickViewTool)}
                onClose={() => setQuickViewTool(null)}
            />
        </div>
    )
}

// StoreToolsPage with dynamic vendor database dropdown modal
// StoreToolsPage with dynamic vendor database dropdown modal
