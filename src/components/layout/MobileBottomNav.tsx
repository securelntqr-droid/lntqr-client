import { useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import {
  Home,
  Folder,
  QrCode,
  Archive,
  User,
} from "lucide-react"

export function MobileBottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  if (!user) return null

  // Active status checks
  const isHomeActive = location.pathname === "/" || location.pathname === "/dashboard"
  const isProjectsActive =
    location.pathname.startsWith("/projects") ||
    location.pathname.startsWith("/stores") ||
    location.pathname.startsWith("/tools") ||
    location.pathname.startsWith("/challans")
  const isScannerActive = location.pathname.startsWith("/qr-scanner")
  const isScrapActive =
    location.pathname.startsWith("/scrap") ||
    location.pathname.startsWith("/trash") ||
    location.pathname.startsWith("/tools/scrap") ||
    location.pathname.startsWith("/tools/trash")
  const isProfileActive =
    location.pathname.startsWith("/profiles") ||
    location.pathname.startsWith("/users") ||
    location.pathname.startsWith("/settings")

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 block md:hidden bg-background/95 backdrop-blur-md border-t border-border shadow-[0_-2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_-2px_12px_rgba(0,0,0,0.3)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            isHomeActive
              ? "text-primary font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <Home className="size-5" strokeWidth={isHomeActive ? 2.5 : 1.8} />
          <span className="text-[10.5px] mt-1 tracking-tight">Home</span>
        </button>

        {/* 2. Projects */}
        <button
          type="button"
          onClick={() => navigate("/projects")}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            isProjectsActive
              ? "text-primary font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <Folder className="size-5" strokeWidth={isProjectsActive ? 2.5 : 1.8} />
          <span className="text-[10.5px] mt-1 tracking-tight">Projects</span>
        </button>

        {/* 3. Scanner (Center Elevated Circular Button) */}
        <div className="flex flex-col items-center justify-center -mt-5">
          <button
            type="button"
            onClick={() => navigate("/qr-scanner")}
            className="flex items-center justify-center size-13 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 hover:scale-105 active:scale-95 transition-transform"
            aria-label="QR Scanner"
          >
            <QrCode className="size-6 text-white" strokeWidth={2.2} />
          </button>
          <span
            className={`text-[10.5px] mt-1 tracking-tight font-semibold ${
              isScannerActive ? "text-primary" : "text-muted-foreground"
            }`}
          >
            Scanner
          </span>
        </div>

        {/* 4. Scrap */}
        <button
          type="button"
          onClick={() => navigate("/scrap")}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            isScrapActive
              ? "text-primary font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <Archive className="size-5" strokeWidth={isScrapActive ? 2.5 : 1.8} />
          <span className="text-[10.5px] mt-1 tracking-tight">Scrap</span>
        </button>

        {/* 5. Profile */}
        <button
          type="button"
          onClick={() => navigate("/profiles")}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            isProfileActive
              ? "text-primary font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <User className="size-5" strokeWidth={isProfileActive ? 2.5 : 1.8} />
          <span className="text-[10.5px] mt-1 tracking-tight">Profile</span>
        </button>
      </div>
    </nav>
  )
}
