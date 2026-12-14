import * as React from "react"
import { getCookie, setCookie, eraseCookie } from "@/lib/cookie"
import userService from "@/services/user.service"

export interface User {
    name?: string
    username: string
    role: string
    user_id: string
    email: string
    id: string
    _id?: string
    parentUser?: any
    canCreateUser?: boolean
    isVendor?: boolean
    allowedPages?: string[]
    hasInspectionAccess?: boolean
    projects?: any[]
    stores?: any[]
}

interface AuthContextType {
    user: User | null
    token: string | null
    login: (token: string, userData: any) => void
    logout: () => void
    refreshSession: () => Promise<void>
    loading: boolean
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = React.useState<User | null>(null)
    const [token, setToken] = React.useState<string | null>(null)
    const [loading, setLoading] = React.useState(true)

    const refreshSession = React.useCallback(async () => {
        const storedToken = getCookie("token") || localStorage.getItem("token")
        if (!storedToken) return

        try {
            const res = await userService.getCurrentUser()
            if (res.success && res.data) {
                const u = res.data
                const isGuestRole = u.role === 'Guest'
                const isVendorRole = u.role === 'Vendor' || Boolean(u.isVendor)
                const rawPages = Array.isArray(u.allowedPages)
                    ? u.allowedPages
                    : (isGuestRole ? ["/qr-scanner"] : (isVendorRole ? ["/qr-scanner", "/projects", "/stores", "/tools"] : ["/qr-scanner", "/dashboard", "/projects", "/stores"]))
                const pages = rawPages.includes("/qr-scanner") ? rawPages : ["/qr-scanner", ...rawPages]

                localStorage.setItem("allowedPages", JSON.stringify(pages))

                setUser({
                    name: u.name,
                    username: u.name,
                    role: u.role || 'User',
                    user_id: u.user_id || u.vendorCode || u._id,
                    email: u.email,
                    id: u._id,
                    parentUser: u.parentUser,
                    canCreateUser: Boolean(u.role === 'Admin' || u.canCreateUser),
                    isVendor: isVendorRole,
                    allowedPages: pages,
                    hasInspectionAccess: Boolean(u.role === 'Admin' || u.hasInspectionAccess),
                    projects: u.projects || [],
                    stores: u.stores || []
                })
            }
        } catch (error: any) {
            console.error("Failed to refresh session permissions:", error)
            const status = error?.response?.status
            if (status === 401 || status === 403) {
                eraseCookie("token")
                localStorage.removeItem("token")
                localStorage.removeItem("allowedPages")
                eraseCookie("username")
                eraseCookie("role")
                eraseCookie("user_id")
                eraseCookie("email")
                eraseCookie("id")
                setUser(null)
                setToken(null)
            }
        }
    }, [])

    React.useEffect(() => {
        const handleUnauthorized = () => {
            eraseCookie("token")
            localStorage.removeItem("token")
            localStorage.removeItem("allowedPages")
            eraseCookie("username")
            eraseCookie("role")
            eraseCookie("user_id")
            eraseCookie("email")
            eraseCookie("id")
            setUser(null)
            setToken(null)
        }
        window.addEventListener("lt:unauthorized", handleUnauthorized)
        return () => window.removeEventListener("lt:unauthorized", handleUnauthorized)
    }, [])

    React.useEffect(() => {
        const storedToken = getCookie("token") || localStorage.getItem("token")
        const username = getCookie("username")
        const role = getCookie("role")
        const userId = getCookie("user_id")
        const email = getCookie("email")
        const id = getCookie("id")

        if (storedToken && username && role && email && id) {
            const isGuestRole = role === 'Guest'
            const isVendorRole = role === 'Vendor'
            const savedAllowedPages = localStorage.getItem("allowedPages")
            let initialAllowed: string[]
            try {
                initialAllowed = savedAllowedPages
                    ? JSON.parse(savedAllowedPages)
                    : (isGuestRole ? ["/qr-scanner"] : (isVendorRole ? ["/qr-scanner", "/projects", "/stores", "/tools"] : ["/qr-scanner", "/dashboard", "/projects", "/stores"]))
            } catch {
                initialAllowed = isGuestRole ? ["/qr-scanner"] : (isVendorRole ? ["/qr-scanner", "/projects", "/stores", "/tools"] : ["/qr-scanner", "/dashboard", "/projects", "/stores"])
            }
            if (!initialAllowed.includes("/qr-scanner")) initialAllowed.unshift("/qr-scanner")

            setUser({
                name: username,
                username,
                role,
                user_id: userId || id,
                email,
                id,
                canCreateUser: role === 'Admin',
                isVendor: isVendorRole,
                allowedPages: initialAllowed,
                hasInspectionAccess: role === 'Admin',
                projects: [],
                stores: []
            })
            setToken(storedToken)
            // Asynchronously refresh full assigned projects/stores and allowedPages from API
            refreshSession()
        }
        setLoading(false)
    }, [refreshSession])

    const login = (
        jwtToken: string,
        userData: any
    ) => {
        const isGuestRole = userData.role === 'Guest'
        const isVendorRole = userData.role === 'Vendor' || Boolean(userData.isVendor)
        const userIdVal = userData.user_id || userData.vendorCode || userData._id || userData.id
        const rawAllowedPages = Array.isArray(userData.allowedPages)
            ? userData.allowedPages
            : (isGuestRole ? ["/qr-scanner"] : (isVendorRole ? ["/qr-scanner", "/projects", "/stores", "/tools"] : ["/qr-scanner", "/dashboard", "/projects", "/stores"]))
        const userAllowedPages = rawAllowedPages.includes("/qr-scanner") ? rawAllowedPages : ["/qr-scanner", ...rawAllowedPages]

        setCookie("token", jwtToken, 7)
        localStorage.setItem("token", jwtToken)
        localStorage.setItem("allowedPages", JSON.stringify(userAllowedPages))
        setCookie("username", userData.name || userData.username, 7)
        setCookie("role", userData.role || 'User', 7)
        setCookie("user_id", userIdVal, 7)
        setCookie("email", userData.email, 7)
        setCookie("id", userData._id || userData.id, 7)

        setUser({
            name: userData.name || userData.username,
            username: userData.name || userData.username,
            role: userData.role || 'User',
            user_id: userIdVal,
            email: userData.email,
            id: userData._id || userData.id,
            parentUser: userData.parentUser,
            canCreateUser: Boolean(userData.role === 'Admin' || userData.canCreateUser),
            isVendor: isVendorRole,
            allowedPages: userAllowedPages,
            hasInspectionAccess: Boolean(userData.role === 'Admin' || userData.hasInspectionAccess),
            projects: userData.projects || [],
            stores: userData.stores || []
        })
        setToken(jwtToken)
    }

    const logout = () => {
        // Trigger backend session duration recording
        userService.logout().catch(() => {})

        eraseCookie("token")
        localStorage.removeItem("token")
        localStorage.removeItem("allowedPages")
        eraseCookie("username")
        eraseCookie("role")
        eraseCookie("user_id")
        eraseCookie("email")
        eraseCookie("id")

        setUser(null)
        setToken(null)
    }

    const value = React.useMemo(
        () => ({
            user,
            token,
            login,
            logout,
            refreshSession,
            loading,
        }),
        [user, token, loading, refreshSession]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = React.useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
