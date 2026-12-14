import { ShieldCheck } from "lucide-react"
import { LoginForm } from "@/components/login-form"
import logoUrl from "@/assets/logo.png"

const BG_VIDEO_URL = "/new-login-bg.mp4"

export function LoginPage() {
    return (
        <div className="min-h-dvh w-full relative bg-slate-950 overflow-y-auto overflow-x-hidden flex flex-col justify-between select-none">
            {/* FIXED BACKGROUND VIDEO LAYER WITH INDUSTRIAL VIGNETTE FOR CONTRAST */}
            <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    disablePictureInPicture
                    controls={false}
                    className="absolute inset-0 w-full h-full object-cover"
                >
                    <source src={BG_VIDEO_URL} type="video/mp4" />
                </video>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(8,14,26,0.42)_0%,rgba(6,11,20,0.52)_58%,rgba(4,7,14,0.8)_100%)]" />
            </div>

            {/* TOP HEADER BAR */}
            <header className="relative z-10 w-full px-5 pt-4 sm:px-8 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5">
                    <div className="size-8 sm:size-9 rounded-lg bg-white/95 shadow-lg border border-white/50 p-1 flex items-center justify-center backdrop-blur-md">
                        <img src={logoUrl} alt="L&T Logo" className="w-full h-full object-contain" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-xs sm:text-sm font-black tracking-wider text-white uppercase leading-none drop-shadow-md">
                            Larsen &amp; Toubro
                        </span>
                        <span className="text-[9px] font-semibold text-slate-200 uppercase tracking-widest mt-0.5 drop-shadow-md">
                            Tools &amp; Equipment Portal
                        </span>
                    </div>
                </div>

                <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/45 border border-white/15 backdrop-blur-md text-[11px] font-medium text-slate-200 shadow-sm">
                    <ShieldCheck className="size-3.5 text-sky-300" />
                    <span>2FA Enterprise Access</span>
                </div>
            </header>

            {/* MAIN CONTENT: CENTERED CARD */}
            <main className="relative z-10 flex-1 w-full flex items-center justify-center px-4 py-4 sm:py-6">
                <div className="w-full max-w-[430px]">
                    <LoginForm />
                </div>
            </main>

            {/* SUB-FOOTER */}
            <footer className="relative z-10 w-full px-4 pb-4 pt-1 text-center text-[11px] text-slate-200/85 font-medium leading-relaxed shrink-0 drop-shadow-md">
                Protected by Enterprise Two-Factor Authentication &bull; &copy; {new Date().getFullYear()} Larsen &amp; Toubro Limited. All rights reserved.
            </footer>
        </div>
    )
}

export default LoginPage
