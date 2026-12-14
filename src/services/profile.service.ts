import api, { buildApiUrl } from "@/lib/axios";

export type ProfileType = "Subcontractor" | "ScrapDealer" | "Supplier";

export interface ProfileDocument {
    _id: string;
    title: string;
    documentType: string;
    fileName: string;
    originalName: string;
    fileUrl: string;
    fileType?: string;
    fileSize?: number;
    uploadedAt?: string;
    uploadedBy?: string;
}

export interface KeyPersonnelContact {
    _id?: string;
    name: string;
    designation: string;
    phone: string;
    alternatePhone: string;
    email: string;
}

export interface ProfileRecord {
    _id: string;
    profileType: ProfileType;
    name: string;
    code: string;
    contactPerson?: string;
    contactDesignation?: string;
    contactPhone?: string;
    alternatePhone?: string;
    contactEmail?: string;
    keyPersonnel?: KeyPersonnelContact[];
    address?: string;
    gstNumber?: string;
    panNumber?: string;
    aadhaarNumber?: string;
    licenseNumber?: string;
    status: "Active" | "Inactive";
    projects?: any[];
    stores?: any[];
    customFields?: Record<string, any>;
    documents?: ProfileDocument[];
    metrics?: {
        dcCount?: number;
        rcCount?: number;
        returnedCount?: number;
        missingCount?: number;
        scrapCount?: number;
        supplyCount?: number;
    };
    createdBy?: {
        _id?: string;
        name?: string;
        email?: string;
        role?: string;
    };
    createdAt?: string;
    updatedAt?: string;
}

export interface GetProfilesParams {
    profileType?: ProfileType;
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
}

class ProfileService {
    async getProfiles(params: GetProfilesParams = {}) {
        const response = await api.get("/api/profiles", { params });
        return response.data;
    }

    async getProfileById(id: string) {
        const response = await api.get(`/api/profiles/${id}`);
        return response.data;
    }

    async createProfile(data: Partial<ProfileRecord>) {
        const response = await api.post("/api/profiles", data);
        return response.data;
    }

    async updateProfile(id: string, data: Partial<ProfileRecord>) {
        const response = await api.put(`/api/profiles/${id}`, data);
        return response.data;
    }

    async deleteProfile(id: string) {
        const response = await api.delete(`/api/profiles/${id}`);
        return response.data;
    }

    async uploadDocument(profileId: string, formData: FormData, profileType?: string) {
        const url = profileType
            ? `/api/profiles/${profileId}/documents?profileType=${encodeURIComponent(profileType)}`
            : `/api/profiles/${profileId}/documents`;
        const response = await api.post(url, formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        });
        return response.data;
    }

    async deleteDocument(profileId: string, docId: string) {
        const response = await api.delete(`/api/profiles/${profileId}/documents/${docId}`);
        return response.data;
    }

    getDocumentDownloadUrl(filename: string) {
        return buildApiUrl(`/api/profiles/documents/file/${encodeURIComponent(filename)}`);
    }
}

export const profileService = new ProfileService();
export default profileService;
