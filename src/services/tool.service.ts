import api, { buildApiUrl } from "@/lib/axios";

export interface ToolRecord {
    _id: string;
    toolId?: string;
    toolCode?: string;
    description?: string;
    toolType?: string;
    status: string;
    makeYear?: string;
    capacity?: string;
    safeWorkingLoad?: string;
    metalType?: string;
    toolVariant?: string;
    dateOfSupply?: string;
    validityPeriod?: string;
    purchaserName?: string;
    purchaserContact?: string;
    supplierCode?: string;
    testCertificate?: string;
    subcontractorName?: string;
    subcontractorCode?: string;
    subcontractorMobile?: string;
    jobCode?: string;
    jobDescription?: string;
    remarks?: string;
    qrLink?: string;
    project?: any;
    currentSite?: any;
    createdAt?: string;
    updatedAt?: string;
    name?: string;
    category?: string;
    serialNumber?: string;
    condition?: string;
    isDeleted?: boolean;
    deletedAt?: string;
    deletedBy?: any;
    isPrinted?: boolean;
    printedAt?: string;
    printedBy?: any;
    isScrapped?: boolean;
    scrappedAt?: string;
    scrappedBy?: any;
    scrapReason?: string;
    isDisposed?: boolean;
    disposedAt?: string;
    disposalChallanId?: any;
    disposalChallanNumber?: string;
    scrapDealer?: any;
    inspectionStatus?: string;
    inspectionResult?: 'Pass' | 'Fail' | string;
    inspectionAction?: 'Pass' | 'Repair' | 'Scrap' | string;
    inspectedBy?: any;
    inspectedAt?: string;
    inspectionHistory?: any[];
}

export interface ExpiringToolNotificationRecord extends ToolRecord {
    nextInspectionDueDate?: string;
    dueDate?: string;
    diffMs?: number;
    isExpired?: boolean;
    isExpiringSoon?: boolean;
    daysRemaining?: number;
    daysOverdue?: number;
    hoursRemaining?: number;
}

export interface ToolListResponse {
    success: boolean;
    data: ToolRecord[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    message?: string;
}

export interface ToolDetailResponse {
    success: boolean;
    data: ToolRecord;
    message?: string;
}

export interface ToolMutationResponse {
    success: boolean;
    data?: ToolRecord;
    message?: string;
}

export interface BulkImportPreviewResponse {
    success: boolean;
    data: {
        jobId: string;
        records: any[];
        totalRows: number;
        validCount: number;
        invalidCount: number;
        columns: any[];
        pagination: {
            page: number;
            pageSize: number;
            totalPages: number;
        };
    };
    message?: string;
}

export interface BulkImportCommitData {
    successCount: number;
    failedCount: number;
    failedRows?: Array<{ row: number | string; reason: string }>;
}

export interface BulkImportCommitResponse {
    success: boolean;
    data: {
        jobId: string;
        status: string;
        totalToProcess: number;
    };
    message?: string;
}

export interface ImportJobProgress {
    processedCount: number;
    successCount: number;
    failedCount: number;
    totalToProcess: number;
    percentage: number;
    failedRows: Array<{ row: number | string; reason: string }>;
}

export interface ImportJobStatus {
    _id: string;
    status: 'parsing' | 'preview_ready' | 'processing' | 'completed' | 'failed';
    totalRows: number;
    validCount: number;
    invalidCount: number;
    progress: ImportJobProgress;
    completedAt?: string;
}

export const toolService = {
    /**
     * Retrieves tools assigned to a specific store with optional filtering and sorting.
     */
    getToolsByStore: async (storeId: string, queryParams?: Record<string, string>): Promise<ToolListResponse> => {
        const query = new URLSearchParams(queryParams || {});
        const url = (!storeId || storeId === 'all')
            ? `/api/tools?${query.toString()}`
            : `/api/stores/${storeId}/tools?${query.toString()}`;
        const response = await api.get<ToolListResponse>(url);
        return response.data;
    },

    /**
     * Retrieves details of a single tool by its unique ID.
     */
    getToolById: async (toolId: string, storeId?: string, projectId?: string): Promise<ToolDetailResponse> => {
        const params = new URLSearchParams();
        if (storeId) params.append('storeId', storeId);
        if (projectId) params.append('projectId', projectId);
        const queryString = params.toString() ? `?${params.toString()}` : '';
        const url = `/api/tools/${encodeURIComponent(toolId)}${queryString}`;
        const response = await api.get<ToolDetailResponse>(url);
        return response.data;
    },

    /**
     * Soft deletes an existing tool by ID (supports async mode for live progress bar).
     */
    deleteTool: async (toolId: string, storeId?: string, isAsync = false): Promise<any> => {
        const query = isAsync ? `?async=true${storeId ? `&storeId=${encodeURIComponent(storeId)}` : ''}` : '';
        const url = `/api/tools/${encodeURIComponent(toolId)}${query}`;
        const response = await api.delete(url);
        return response.data;
    },

    /**
     * Soft deletes multiple tools by ID list (supports async mode for live progress bar).
     */
    bulkDeleteTools: async (toolIds: string[], storeId?: string, isAsync = false): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = (storeId && storeId !== 'all') ? `/api/stores/${storeId}/tools/bulk-delete` : `/api/tools/bulk-delete`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, { toolIds, async: isAsync });
        return response.data;
    },

    /**
     * Retrieves status of an asynchronous delete job.
     */
    getDeleteJobStatus: async (jobId: string): Promise<{ success: boolean; data: any }> => {
        const url = `/api/tools/delete-jobs/${encodeURIComponent(jobId)}/status`;
        const response = await api.get<{ success: boolean; data: any }>(url);
        return response.data;
    },

    /**
     * Marks selected tools as Printed.
     */
    markToolsAsPrinted: async (toolIds: string[]): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = `/api/tools/mark-printed`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, { toolIds });
        return response.data;
    },

    /**
     * Unmarks selected tools as Printed (resets to Not Printed).
     */
    unmarkToolsAsPrinted: async (toolIds: string[]): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = `/api/tools/unmark-printed`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, { toolIds });
        return response.data;
    },

    /**
     * Moves printed tools directly to the Scrap page without creating a Delivery Challan.
     */
    bulkScrapTools: async (toolIds: string[], reason?: string): Promise<{ success: boolean; message?: string; count?: number }> => {
        const url = `/api/tools/bulk-scrap`;
        const response = await api.post<{ success: boolean; message?: string; count?: number }>(url, { toolIds, reason });
        return response.data;
    },

    /**
     * Retrieves scrapped printed tools from Scrap section.
     */
    getScrappedTools: async (queryParams?: Record<string, string>): Promise<ToolListResponse> => {
        const query = new URLSearchParams(queryParams || {});
        const url = `/api/tools/scrap?${query.toString()}`;
        const response = await api.get<ToolListResponse>(url);
        return response.data;
    },

    /**
     * Retrieves soft-deleted tools from Trash.
     */
    getDeletedTools: async (queryParams?: Record<string, string>): Promise<ToolListResponse> => {
        const query = new URLSearchParams(queryParams || {});
        const url = `/api/tools/trash?${query.toString()}`;
        const response = await api.get<ToolListResponse>(url);
        return response.data;
    },

    /**
     * Restores a soft-deleted tool by ID.
     */
    restoreTool: async (toolId: string): Promise<ToolMutationResponse> => {
        const url = `/api/tools/${encodeURIComponent(toolId)}/restore`;
        const response = await api.post<ToolMutationResponse>(url);
        return response.data;
    },

    /**
     * Restores multiple soft-deleted tools.
     */
    bulkRestoreTools: async (toolIds: string[]): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = `/api/tools/bulk-restore`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, { toolIds });
        return response.data;
    },

    /**
     * Permanently deletes a tool by ID (Admin only).
     */
    permanentDeleteTool: async (toolId: string): Promise<ToolMutationResponse> => {
        const url = `/api/tools/${encodeURIComponent(toolId)}/permanent`;
        const response = await api.delete<ToolMutationResponse>(url);
        return response.data;
    },

    /**
     * Permanently deletes multiple tools (Admin only).
     */
    bulkPermanentDeleteTools: async (toolIds: string[]): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = `/api/tools/bulk-permanent-delete`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, { toolIds });
        return response.data;
    },

    /**
     * Creates a new tool under a store.
     */
    createTool: async (storeId: string, data: Record<string, unknown>): Promise<ToolMutationResponse> => {
        const url = `/api/stores/${storeId}/tools`;
        const response = await api.post<ToolMutationResponse>(url, data);
        return response.data;
    },

    /**
     * Updates an existing tool by its unique ID or _id.
     */
    updateTool: async (toolId: string, data: Record<string, unknown>): Promise<ToolMutationResponse> => {
        const url = `/api/tools/${encodeURIComponent(toolId)}`;
        const response = await api.put<ToolMutationResponse>(url, data);
        return response.data;
    },

    /**
     * Exports tools from a store as an Excel/CSV blob file.
     */
    exportTools: async (storeId: string, queryParams?: Record<string, string>): Promise<Blob> => {
        const query = new URLSearchParams(queryParams || {});
        const url = (!storeId || storeId === 'all')
            ? `/api/tools/export?${query.toString()}`
            : `/api/stores/${storeId}/tools/export?${query.toString()}`;
        const response = await api.get(url, { responseType: "blob" });
        return response.data;
    },

    /**
     * Previews a bulk import spreadsheet — returns jobId + first page of records.
     * Records are stored server-side; client fetches pages on demand.
     */
    previewBulkImport: async (storeId: string, formData: FormData): Promise<BulkImportPreviewResponse> => {
        const url = `/api/stores/${storeId}/tools/bulk-import/preview`;
        const response = await api.post<BulkImportPreviewResponse>(url, formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            },
            timeout: 120000 // 2 min timeout for large file uploads
        });
        return response.data;
    },

    /**
     * Fetches paginated preview records from a stored import job.
     */
    getImportJobRecords: async (storeId: string, jobId: string, page: number, pageSize: number) => {
        const url = `/api/stores/${storeId}/tools/bulk-import/jobs/${jobId}/records?page=${page}&pageSize=${pageSize}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Fetches import job status (for page reload recovery).
     */
    getImportJobStatus: async (storeId: string, jobId: string): Promise<{ success: boolean; data: ImportJobStatus }> => {
        const url = `/api/stores/${storeId}/tools/bulk-import/jobs/${jobId}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Commits an import job — returns immediately, processing happens in background.
     */
    commitBulkImport: async (storeId: string, jobId: string): Promise<BulkImportCommitResponse> => {
        const url = `/api/stores/${storeId}/tools/bulk-import/commit`;
        const response = await api.post<BulkImportCommitResponse>(url, { jobId });
        return response.data;
    },

    /**
     * Fetches created tools for an import job with pagination, filters, and search.
     * Returns lightweight tool metadata with qrLink (QR images are rendered on the client).
     */
    getImportedJobTools: async (
        storeId: string, 
        jobId: string, 
        params?: { 
            page?: number; 
            pageSize?: number; 
            filter?: 'all' | 'printed' | 'unprinted'; 
            search?: string; 
            offset?: number; 
            limit?: number; 
        }
    ): Promise<{ 
        success: boolean; 
        data: {
            tools: any[];
            pagination: { page: number; pageSize: number; total: number; totalPages: number };
            stats?: { total: number; printedCount: number; unprintedCount: number };
            jobStatus?: string;
            progress?: any;
        } 
    }> => {
        const searchParams = new URLSearchParams();
        if (params?.page) searchParams.append('page', String(params.page));
        if (params?.pageSize) searchParams.append('pageSize', String(params.pageSize));
        if (params?.filter) searchParams.append('filter', params.filter);
        if (params?.search) searchParams.append('search', params.search);
        if (params?.offset !== undefined) searchParams.append('offset', String(params.offset));
        if (params?.limit !== undefined) searchParams.append('limit', String(params.limit));

        const query = searchParams.toString();
        const url = `/api/stores/${storeId}/tools/bulk-import/jobs/${jobId}/imported-tools${query ? `?${query}` : ''}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Creates an EventSource for SSE progress streaming of an import job.
     * Returns the EventSource instance; caller must manage cleanup.
     */
    createImportProgressStream: (storeId: string, jobId: string): EventSource => {
        const url = buildApiUrl(`/api/stores/${encodeURIComponent(storeId)}/tools/bulk-import/jobs/${encodeURIComponent(jobId)}/progress`);
        return new EventSource(url, { withCredentials: true });
    },

    /**
     * Downloads the sample Excel file template for bulk import.
     */
    downloadSampleBulkImport: async (storeId: string): Promise<Blob> => {
        const url = `/api/stores/${storeId}/tools/bulk-import/sample`;
        const response = await api.get(url, { responseType: "blob" });
        return response.data;
    },

    getToolFilterOptions: async (storeId: string): Promise<Record<string, string[]>> => {
        const url = (!storeId || storeId === 'all')
            ? `/api/tools/filter-options`
            : `/api/stores/${storeId}/tools/filter-options`;
        const response = await api.get<{ success: boolean; data: Record<string, string[]> }>(url);
        return response.data?.data || {};
    },

    /**
     * Applies bulk edits across multiple tools.
     */
    bulkEditTools: async (
        storeId: string,
        payload: {
            toolIds?: string[];
            filterCriteria?: Record<string, string>;
            updates: Record<string, any>;
        }
    ): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = (storeId && storeId !== 'all') ? `/api/stores/${storeId}/tools/bulk-edit` : `/api/tools/bulk-edit`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, payload);
        return response.data;
    },

    transferTools: async (payload: {
        sourceStoreId: string;
        destinationStoreId: string;
        toolIds: string[];
        remarks?: string;
    }): Promise<{ success: boolean; message?: string; data?: any }> => {
        const url = `/api/stores/${payload.sourceStoreId}/tools/transfer`;
        const response = await api.post<{ success: boolean; message?: string; data?: any }>(url, payload);
        return response.data;
    },

    /**
     * Looks up tool validity and sanitized details using QR code or Tool ID.
     */
    lookupToolValidity: async (code: string, storeId?: string, projectId?: string): Promise<{
        success: boolean;
        data?: {
            toolId: string;
            description: string;
            project: string;
            store: string;
            expiryDate: string;
            validityStatus: 'VALID' | 'EXPIRED' | 'INVALID_EXPIRY';
            validityLabel: string;
            isValid: boolean;
            status: string;
        };
        status?: string;
        message?: string;
    }> => {
        const params = new URLSearchParams({ code });
        if (storeId) params.append('storeId', storeId);
        if (projectId) params.append('projectId', projectId);
        const url = `/api/tools/lookup-validity?${params.toString()}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Performs quality inspection on one or more tools (Pass/Fail -> Repair/Scrap).
     */
    inspectTools: async (payload: {
        toolIds: string[];
        result: 'Pass' | 'Fail';
        action?: 'Pass' | 'Repair' | 'Scrap';
        validation?: string;
        remarks?: string;
    }): Promise<{ success: boolean; message?: string; data?: any }> => {
        const response = await api.post('/api/tools/inspect', payload);
        return response.data;
    },

    /**
     * List tools that are expired or expiring within 3 months for notification alerts.
     */
    getExpiringNotifications: async (): Promise<{ success: boolean; data: ExpiringToolNotificationRecord[] }> => {
        const response = await api.get('/api/tools/expiring-notifications');
        return response.data;
    },
};

export default toolService;
