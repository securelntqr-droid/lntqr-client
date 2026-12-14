import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useParams } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

import { SidebarLayout } from "@/layouts/SidebarLayout"
import { LoginPage } from "@/pages/auth/LoginPage"
import { DashboardPage } from "@/pages/dashboard/DashboardPage"
import { ProjectsPage } from "@/pages/projects/ProjectsPage"
import { StoresPage } from "@/pages/stores/StoresPage"
import { UsersPage } from "@/pages/users/UsersPage"
import { ProfileManagementPage } from "@/pages/profiles/ProfileManagementPage"
import { UserAccessPage } from "@/pages/users/UserAccessPage"
import { StoreToolsPage } from "@/pages/stores/StoreToolsPage"
import { ImportToolsPage } from "@/pages/stores/ImportToolsPage"
import { QuickToolViewPage } from "@/pages/stores/QuickToolViewPage"
import { SettingsPage } from "@/pages/settings/SettingsPage"
import { SettingsFormManagementPage } from "@/pages/settings/SettingsFormManagementPage"
import { DeliveryChallanPreviewPage } from "@/pages/challans/DeliveryChallanPreviewPage"
import { ChallanHistoryPage } from "@/pages/challans/ChallanHistoryPage"
import { ReturnChallanPreviewPage } from "@/pages/challans/ReturnChallanPreviewPage"

// Reports Hub Imports
import { ReportsPage } from "@/pages/reports/ReportsPage"

import { AdminApprovalDashboard } from "@/pages/admin/AdminApprovalDashboard"
import { ToolViewConfigPage } from "@/pages/settings/ToolViewConfigPage"
import { TrashPage } from "@/pages/stores/TrashPage"
import { ScrapPage } from "@/pages/stores/ScrapPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { NoAccessPage } from "@/pages/NoAccessPage"
import { QRScannerPage } from "@/pages/guest/QRScannerPage"
import { getDefaultAllowedPath } from "@/utils/navigation"

function ProtectedRoute() {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="flex h-screen w-screen items-center justify-center bg-background">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/login" replace />
    }

    return <Outlet />
}

function GuestRouteGuard() {
    const { user } = useAuth()
    const location = useLocation()

    if (user?.role === "Guest" && location.pathname !== "/qr-scanner") {
        return <Navigate to="/qr-scanner" replace />
    }

    return <SidebarLayout />
}

function AdminRoute() {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="flex h-screen w-screen items-center justify-center bg-background">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
        )
    }

    if (!user || user.role !== "Admin") {
        return <Navigate to={getDefaultAllowedPath(user)} replace />
    }

    return <Outlet />
}

function ToolDetailsRedirect() {
    const { toolId } = useParams();
    return <Navigate to={`/vt/${encodeURIComponent(toolId || '')}`} replace />;
}

function PublicRoute() {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="flex h-screen w-screen items-center justify-center bg-background">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
        )
    }

    if (user) {
        return <Navigate to={getDefaultAllowedPath(user)} replace />
    }

    return <Outlet />
}

function IndexRedirect() {
    const { user } = useAuth()
    return <Navigate to={getDefaultAllowedPath(user)} replace />
}

function AppRoutes() {
    const location = useLocation()
    const state = location.state as { backgroundLocation?: Location }
    const backgroundLocation = state?.backgroundLocation

    return (
        <>
            <Routes location={backgroundLocation || location}>
                {/* Public routes - only allowed if not logged in */}
                <Route element={<PublicRoute />}>
                    <Route path="/login" element={<LoginPage />} />
                </Route>

                {/* Protected routes - Requires JWT Authentication */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<GuestRouteGuard />}>
                        <Route index element={<IndexRedirect />} />
                        <Route path="/qr-scanner" element={<QRScannerPage />} />
                        <Route path="/no-access" element={<NoAccessPage />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/projects" element={<ProjectsPage />} />
                        <Route path="/projects/:projectId/stores" element={<StoresPage />} />
                        <Route path="/stores" element={<StoresPage />} />
                        <Route path="/stores/all/tools" element={<Navigate to="/tools" replace />} />
                        <Route path="/stores/:storeId/tools" element={<StoreToolsPage />} />
                        <Route path="/stores/:storeId/tools/import" element={<ImportToolsPage />} />
                        <Route path="/tools" element={<StoreToolsPage />} />
                        <Route path="/tools/scrap" element={<Navigate to="/scrap" replace />} />
                        <Route path="/scrap" element={<ScrapPage />} />
                        <Route path="/vt/:toolId" element={<QuickToolViewPage />} />
                        <Route path="/tooldetails/:toolId" element={<ToolDetailsRedirect />} />
                        <Route path="/challans/delivery/preview" element={<DeliveryChallanPreviewPage />} />
                        <Route path="/challans/history" element={<ChallanHistoryPage />} />
                        <Route path="/challans/return/preview/:dcId" element={<ReturnChallanPreviewPage />} />

                        <Route path="/reports" element={<ReportsPage />} />
                        <Route path="/reports/tools" element={<ReportsPage defaultTab="tools" />} />
                        <Route path="/reports/challans" element={<ReportsPage defaultTab="challans" />} />
                        <Route path="/reports/missing" element={<ReportsPage defaultTab="missing" />} />
                        <Route path="/reports/inspections" element={<ReportsPage defaultTab="inspections" />} />
                        <Route path="/reports/scrap" element={<ReportsPage defaultTab="scrap" />} />
                        <Route path="/reports/subcontractors" element={<Navigate to="/reports" replace />} />

                        <Route path="/profiles" element={<ProfileManagementPage />} />
                        <Route path="/profiles/subcontractors" element={<ProfileManagementPage />} />
                        <Route path="/profiles/scrap-dealers" element={<ProfileManagementPage />} />
                        <Route path="/profiles/suppliers" element={<ProfileManagementPage />} />
                        <Route path="/vendors" element={<ProfileManagementPage />} />
                        <Route path="/users" element={<UsersPage />} />
                        <Route path="/users/:id/access" element={<UserAccessPage />} />
                        <Route path="/admin/approvals" element={<AdminApprovalDashboard />} />
                        <Route path="/approvals" element={<AdminApprovalDashboard />} />

                        {/* Redirect legacy settings/guest-users to /users */}
                        <Route path="/settings/guest-users" element={<Navigate to="/users" replace />} />

                        {/* Settings Routes (enforced internally via allowedPages /settings or /reports) */}
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/settings/forms" element={<SettingsFormManagementPage />} />
                        <Route path="/settings/reports" element={<ReportsPage />} />
                        <Route path="/settings/reports/tools" element={<ReportsPage defaultTab="tools" />} />
                        <Route path="/settings/tool-quick-view" element={<ToolViewConfigPage />} />
                        <Route path="/settings/tool-details-view" element={<Navigate to="/settings/tool-quick-view" replace />} />
                        <Route path="/settings/tool-view" element={<Navigate to="/settings/tool-quick-view" replace />} />

                        {/* Trash Routes (enforced internally via allowedPages /trash) */}
                        <Route path="/tools/trash" element={<Navigate to="/trash" replace />} />
                        <Route path="/trash" element={<TrashPage />} />

                        {/* Admin-only Protected Routes */}
                        <Route element={<AdminRoute />}>
                            <Route path="/reports/logins" element={<ReportsPage defaultTab="logins" />} />
                            <Route path="/settings/reports/logins" element={<ReportsPage defaultTab="logins" />} />
                        </Route>
                    </Route>
                </Route>

                {/* Fallback */}
                <Route path="*" element={<NotFoundPage />} />
            </Routes>

            {/* Render Modal Overlay without unmounting background route */}
            {backgroundLocation && (
                <Routes>
                    <Route path="/vt/:toolId" element={<QuickToolViewPage />} />
                </Routes>
            )}
        </>
    )
}

export function AppRouter() {
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    )
}
 