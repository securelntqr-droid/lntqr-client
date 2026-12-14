import { Outlet, useLocation } from "react-router-dom"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MobileBottomNav } from "@/components/layout/MobileBottomNav"

export function SidebarLayout() {
    const location = useLocation()
    const isDashboard = location.pathname === "/dashboard" || location.pathname === "/"

    return (
        <SidebarProvider defaultOpen={false} className="h-screen overflow-hidden">
            <AppSidebar />
            <SidebarInset className="h-screen overflow-hidden flex flex-col">
                <SiteHeader />
                {isDashboard ? (
                    <div className="flex-1 min-h-0 px-4 pt-0 pb-20 md:pb-4 flex flex-col overflow-y-auto">
                        <Outlet />
                    </div>
                ) : (
                    <ScrollArea className="flex-1 min-h-0 [&_[data-slot=scroll-area-viewport]>div]:!block [&_[data-slot=scroll-area-viewport]>div]:min-h-full">
                        <div className="p-4 pt-0 pb-20 md:pb-0 flex flex-col min-h-full">
                            <Outlet />
                        </div>
                    </ScrollArea>
                )}
                {/* 5-Button Modern Fixed Bottom Navigation Bar on Mobile Viewports */}
                <MobileBottomNav />
            </SidebarInset>
        </SidebarProvider>
    )
}
