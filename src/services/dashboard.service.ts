import api from "@/lib/axios";

export interface SummaryCardsData {
    totalTools: number;
    available: number;
    issued: number;
    underInspection: number;
    inspectionDue: number;
    expired: number;
    damagedRepair: number;
    repair?: number;
    scrap: number;
    usable: number;
    unusable: number;
    missing: number;
    inTransit: number;
    moving?: number;
}

export interface StoreNode {
    id: string;
    name: string;
    type: 'Store' | 'HUB';
    location: string;
    totalTools: number;
    available: number;
    issued: number;
    alertsCount: number;
}

export interface ProjectNode {
    id: string;
    name: string;
    projectCode: string;
    type: 'Project';
    totalTools: number;
    available: number;
    issued: number;
    alertsCount: number;
    stores: StoreNode[];
}

export interface DivisionNode {
    id: string;
    name: string;
    type: 'Division';
    totalTools: number;
    available: number;
    issued: number;
    alertsCount: number;
    projects: ProjectNode[];
}

export interface StatusDistributionItem {
    status: string;
    count: number;
    color: string;
}

export interface ToolLifeAgeData {
    under1Year: number;
    yr1To2: number;
    yr2To3: number;
    over3YrPendingInspection: number;
    extended1Yr: number;
    extended2Yr: number;
    totalExceeding3Yrs: number;
}

export interface ToolMovementData {
    movementsIn: number;
    movementsOut: number;
    transfers: number;
    pendingInward: number;
    currentlyInTransit: number;
}

export interface AlertItem {
    id: string;
    type: string;
    severity: 'warning' | 'danger' | 'info';
    title: string;
    message: string;
    toolId?: string;
    toolDbId?: string;
    project?: any;
    store?: any;
    date: string | Date;
    expiresAt?: string | Date;
}

export interface ActivityItem {
    id: string;
    action: string;
    toolId: string;
    user: string;
    details: string;
    date: string | Date;
    type: string;
}

export interface ChallanAnalyticsItem {
    id: string;
    challanNumber: string;
    category: 'DC' | 'RC' | 'Transfer' | 'Scrap';
    challanType: 'Delivery' | 'Return' | 'Transfer' | 'Scrap';
    status: string;
    toolCount: number;
    date: string | Date;
}

export interface ExecutiveDashboardData {
    summaryCards: SummaryCardsData;
    hierarchyTree: DivisionNode[];
    statusDistribution: StatusDistributionItem[];
    toolLifeAge: ToolLifeAgeData;
    toolMovement: ToolMovementData;
    alerts: AlertItem[];
    recentActivity: ActivityItem[];
    challanRecords?: ChallanAnalyticsItem[];
}

export interface DashboardFilterParams {
    division?: string;
    project?: string;
    store?: string;
    hub?: string;
    category?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    bypassCache?: boolean;
}

// In-Memory Client Dashboard Cache (TTL: 60s) for instant 0ms page transitions
let clientMemoryCache: { key: string; data: ExecutiveDashboardData; timestamp: number } | null = null;
const CLIENT_CACHE_TTL_MS = 60 * 1000;

const getCacheKey = (params: DashboardFilterParams = {}): string => {
    const { bypassCache, ...cleanParams } = params;
    return JSON.stringify(cleanParams);
};

export const dashboardService = {
    /**
     * Synchronously returns cached dashboard statistics if available and fresh (< 60s).
     */
    getCachedStats: (params: DashboardFilterParams = {}): ExecutiveDashboardData | null => {
        const key = getCacheKey(params);
        if (clientMemoryCache && clientMemoryCache.key === key && (Date.now() - clientMemoryCache.timestamp < CLIENT_CACHE_TTL_MS)) {
            return clientMemoryCache.data;
        }
        return null;
    },

    /**
     * Clears in-memory client dashboard cache.
     */
    clearCache: () => {
        clientMemoryCache = null;
    },

    /**
     * Retrieves consolidated or filtered executive dashboard statistics.
     * Uses client memory cache when available unless bypassCache is requested.
     */
    getDashboardStats: async (params: DashboardFilterParams = {}, bypassCache: boolean = false): Promise<ExecutiveDashboardData> => {
        const shouldBypass = bypassCache || params.bypassCache === true;
        const key = getCacheKey(params);

        if (!shouldBypass && clientMemoryCache && clientMemoryCache.key === key && (Date.now() - clientMemoryCache.timestamp < CLIENT_CACHE_TTL_MS)) {
            return clientMemoryCache.data;
        }

        const queryParams = shouldBypass ? { ...params, bypassCache: true } : params;
        const response = await api.get("/api/dashboard/stats", { params: queryParams });
        if (response.data && response.data.success) {
            clientMemoryCache = { key, data: response.data.data, timestamp: Date.now() };
            return response.data.data;
        }
        throw new Error("Failed to load dashboard metrics");
    },

    /**
     * Approves manual inspection and extends tool validity by 1 or 2 years.
     */
    extendToolLife: async (toolId: string, payload: { extensionYears: number; inspectorName: string; remarks?: string }) => {
        clientMemoryCache = null;
        const response = await api.post(`/api/dashboard/tools/${encodeURIComponent(toolId)}/extend-life`, payload);
        return response.data;
    }
};

export default dashboardService;
