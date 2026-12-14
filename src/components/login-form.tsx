import * as React from "react"
import authService from "@/services/auth.service"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  RotateCw,
  ShieldCheck,
  Phone,
  QrCode,
  CheckCircle2,
  Smartphone,
  AlertCircle
} from "lucide-react"
import { validateCorporateEmail, cleanAndFormatIndianMobile } from "@/utils/validation"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { login } = useAuth()

  // Steps: 'email' (Staff Step 1) | 'otp' (Staff Step 2) | 'guest-phone' (Guest Step 1) | 'guest-otp' (Guest Step 2)
  const [step, setStep] = React.useState<"email" | "otp" | "guest-phone" | "guest-otp">("email")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [otp, setOtp] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [resending, setResending] = React.useState(false)
  const [cooldown, setCooldown] = React.useState(0)
  const [devOtpHint, setDevOtpHint] = React.useState<string | null>(null)

  // Resend countdown timer
  React.useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  // --- STAFF AUTH FLOW ---
  // Step 1: Request Email OTP
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)

    const normalizedEmail = email.trim().toLowerCase()
    const emailCheck = validateCorporateEmail(normalizedEmail)
    if (!emailCheck.isValid) {
      setError(emailCheck.error || "Only @lntecc.com email addresses are allowed.")
      return
    }

    setLoading(true)
    try {
      const res = await authService.requestOtp(normalizedEmail)
      if (res.success) {
        toast.success(res.message || "Verification code sent to your email!")
        setStep("otp")
        setOtp("")
        setCooldown(res.resendCooldown || 60)
        if (res.devOtp) {
          setDevOtpHint(res.devOtp)
        }
      } else {
        throw new Error(res.message || "Failed to send verification code")
      }
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        err.message ||
        "Failed to send verification code"
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  // Resend Staff Email OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return
    setError(null)

    const normalizedEmail = email.trim().toLowerCase()
    const emailCheck = validateCorporateEmail(normalizedEmail)
    if (!emailCheck.isValid) {
      const err = emailCheck.error || "Only @lntecc.com email addresses are allowed."
      setError(err)
      toast.error(err)
      return
    }

    setResending(true)

    try {
      const res = await authService.requestOtp(email.trim().toLowerCase())
      if (res.success) {
        toast.success("New verification code sent to your email!")
        setCooldown(res.resendCooldown || 60)
        setOtp("")
        if (res.devOtp) {
          setDevOtpHint(res.devOtp)
        }
      } else {
        throw new Error(res.message || "Failed to resend verification code")
      }
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        err?.message ||
        "Failed to resend code"
      setError(message)
      toast.error(message)
    } finally {
      setResending(false)
    }
  }

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)

    const cleanOtp = otp.trim()
    if (!cleanOtp) {
      const message = "Please enter the 6-digit verification code."
      setError(message)
      toast.error(message)
      return
    }

    if (cleanOtp.length !== 6) {
      const message = "Please enter the full 6-digit verification code."
      setError(message)
      toast.error(message)
      return
    }

    setLoading(true)
    try {
      const data = await authService.verifyOtp(email.trim().toLowerCase(), cleanOtp)
      if (!data.success || !data.token || !data.user) {
        throw new Error(data.message || "Invalid verification code")
      }

      toast.success("Authentication successful! Welcome.")
      login(data.token, data.user)
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        err.message ||
        "Invalid or expired verification code"
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  // --- GUEST MOBILE SMS OTP FLOW ---
  // Step 1 (Guest): Request SMS OTP
  const handleRequestGuestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)

    const cleanDigits = phone.replace(/\D/g, "")
    if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
      setError("Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).")
      return
    }

    setLoading(true)
    try {
      const res = await authService.requestGuestOtp(cleanDigits)
      if (res.success) {
        toast.success(res.message || "Verification code sent to your mobile!")
        setStep("guest-otp")
        setOtp("")
        setCooldown(res.resendCooldown || 60)
        if (res.devOtp) {
          setDevOtpHint(res.devOtp)
        }
      } else {
        throw new Error(res.message || "Failed to send SMS code")
      }
    } catch (err: any) {
      const message = err?.response?.data?.message || err.message || "Failed to send SMS code"
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  // Resend Guest SMS OTP
  const handleResendGuestOtp = async () => {
    if (cooldown > 0 || resending) return
    setError(null)
    setResending(true)

    try {
      const cleanDigits = phone.replace(/\D/g, "")
      const res = await authService.requestGuestOtp(cleanDigits)
      if (res.success) {
        toast.success("New verification code sent via SMS!")
        setCooldown(res.resendCooldown || 60)
        setOtp("")
        if (res.devOtp) {
          setDevOtpHint(res.devOtp)
        }
      } else {
        throw new Error(res.message || "Failed to resend SMS code")
      }
    } catch (err: any) {
      const message = err?.response?.data?.message || err.message || "Failed to resend code"
      setError(message)
    } finally {
      setResending(false)
    }
  }

  // Step 2 (Guest): Verify SMS OTP
  const handleVerifyGuestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const cleanOtp = otp.trim()
    if (cleanOtp.length !== 6) {
      setError("Please enter the full 6-digit verification code.")
      return
    }

    setLoading(true)
    try {
      const cleanDigits = phone.replace(/\D/g, "")
      const data = await authService.verifyGuestOtp(cleanDigits, cleanOtp)
      if (!data.success || !data.token || !data.user) {
        throw new Error(data.message || "Invalid verification code")
      }

      toast.success("Guest verified! Opening equipment scanner...")
      login(data.token, data.user)
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        err.message ||
        "Failed to log in as Guest"
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const switchAuthMode = (target: "email" | "guest-phone") => {
    if (loading || step === target) return
    setError(null)
    setOtp("")
    setDevOtpHint(null)
    setCooldown(0)
    setStep(target)
  }

  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <Card className="relative border border-white/20 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.8)] rounded-2xl sm:rounded-3xl bg-slate-950/55 bg-gradient-to-b from-slate-900/65 via-slate-950/60 to-slate-950/80 backdrop-blur-xl backdrop-saturate-150 ring-1 ring-inset ring-white/15 overflow-hidden py-0 gap-0">
        {/* Top luminous accent line & subtle ambient glow */}
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-sky-400/75 to-transparent" />
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-44 w-72 rounded-full bg-sky-500/15 blur-3xl" />

        <CardHeader className="relative space-y-3 pt-5 pb-3.5 px-6 sm:px-7">
          {/* Mode Switcher Pill (Step 1) or Verification Step Pill (Step 2) */}
          {(step === "email" || step === "guest-phone") ? (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.06] border border-white/12 backdrop-blur-md">
              <button
                type="button"
                onClick={() => switchAuthMode("email")}
                disabled={loading}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  step === "email"
                    ? "bg-white/[0.15] text-white shadow-sm border border-white/20"
                    : "text-slate-300/80 hover:text-white"
                )}
              >
                <Mail className="size-3.5 text-sky-300" />
                <span>Staff Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => switchAuthMode("guest-phone")}
                disabled={loading}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  step === "guest-phone"
                    ? "bg-white/[0.15] text-white shadow-sm border border-white/20"
                    : "text-slate-300/80 hover:text-white"
                )}
              >
                <Smartphone className="size-3.5 text-sky-300" />
                <span>Guest Access</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-200">
                <ShieldCheck className="size-3.5 text-sky-300" />
                {step === "otp" ? "Email OTP Verification" : "SMS OTP Verification"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep(step === "otp" ? "email" : "guest-phone")
                  setError(null)
                  setDevOtpHint(null)
                }}
                className="text-xs font-semibold text-sky-300 hover:text-sky-200 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ArrowLeft className="size-3" />
                {step === "otp" ? "Change email" : "Change number"}
              </button>
            </div>
          )}

          <div className="space-y-1">
            <CardTitle className="text-xl sm:text-[22px] font-bold tracking-tight text-white">
              {step === "email" && "Sign in to your account"}
              {step === "otp" && "Enter verification code"}
              {step === "guest-phone" && "Guest scanner access"}
              {step === "guest-otp" && "Enter SMS code"}
            </CardTitle>
            <CardDescription className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed font-normal">
              {step === "email" && "Use your registered @lntecc.com email to receive a one-time security code."}
              {step === "otp" && (
                <>
                  We sent a 6-digit code to <span className="font-semibold text-white">{email}</span>.
                </>
              )}
              {step === "guest-phone" && "Enter your registered 10-digit mobile number to access the QR scanner."}
              {step === "guest-otp" && (
                <>
                  We sent a 6-digit SMS code to <span className="font-semibold text-white">+91 {phone.replace(/\D/g, "")}</span>.
                </>
              )}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="relative px-6 sm:px-7 pb-6 pt-0">
          {error && (
            <div className="mb-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs font-medium text-rose-200 animate-in fade-in-0 duration-200 flex items-start gap-2.5 backdrop-blur-md">
              <AlertCircle className="size-4 shrink-0 text-rose-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* STEP 1: STAFF EMAIL ENTRY FORM */}
          {step === "email" && (
            <form onSubmit={handleRequestOtp} className="space-y-3.5">
              <FieldGroup className="gap-3.5">
                <Field>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <FieldLabel htmlFor="email" className="text-xs font-semibold text-slate-200 tracking-wide">
                      Company Email Address
                    </FieldLabel>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/25 text-[10px] font-semibold text-sky-200 tracking-wide">
                      @lntecc.com only
                    </span>
                  </div>
                  <div className="relative">
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@lntecc.com"
                      required
                      autoFocus
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        if (error) setError(null)
                        setEmail(e.target.value)
                      }}
                      disabled={loading}
                      className="h-11 rounded-xl bg-white/[0.07] text-sm pl-10 pr-3.5 border-white/20 focus:bg-white/[0.11] focus:border-sky-400/80 focus:ring-2 focus:ring-sky-400/25 transition-all font-medium text-white placeholder:text-slate-400 backdrop-blur-md [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_rgba(15,23,42,0.75)] [&:-webkit-autofill]:[transition:background-color_9999s_ease-in-out_0s]"
                    />
                    <Mail className="absolute left-3.5 top-3.5 size-4 text-sky-200/80 pointer-events-none" />
                  </div>
                </Field>

                <Field className="pt-0.5">
                  <Button
                    type="submit"
                    disabled={loading || !email.trim()}
                    className="group w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-[#003366] via-[#004488] to-[#0055A5] hover:from-[#003d7a] hover:to-[#0064c2] active:scale-[0.99] text-white shadow-[0_10px_28px_-6px_rgba(0,68,136,0.75)] border border-sky-300/30 transition-all cursor-pointer text-sm gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <RotateCw className="size-4 animate-spin" />
                        Sending verification code...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 w-full">
                        Continue with Email OTP
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </Button>
                </Field>
              </FieldGroup>

              <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-slate-300/80">
                <ShieldCheck className="size-3.5 text-sky-300/85 shrink-0" />
                <span>Restricted to registered L&amp;T personnel &amp; guest inspectors</span>
              </div>
            </form>
          )}

          {/* STEP 2: STAFF EMAIL OTP VERIFICATION FORM */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              <FieldGroup className="gap-3.5">
                <Field>
                  <div className="flex items-center justify-between mb-1">
                    <FieldLabel htmlFor="otp" className="text-xs font-semibold text-slate-200">
                      6-Digit Security Code
                    </FieldLabel>
                    <span className="text-[11px] font-medium text-slate-400">
                      Valid for 5 min
                    </span>
                  </div>

                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="••••••"
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => {
                      if (error) setError(null)
                      const val = e.target.value.replace(/\D/g, "").slice(0, 6)
                      setOtp(val)
                    }}
                    disabled={loading}
                    className={cn(
                      "h-14 px-4 text-center font-mono text-2xl sm:text-3xl font-bold tracking-[0.45em] rounded-xl bg-white/[0.08] border-white/20 focus:bg-white/[0.12] focus:border-sky-400/80 focus:ring-2 focus:ring-sky-400/25 shadow-inner text-white transition-all backdrop-blur-md placeholder:text-slate-500",
                      error && "border-rose-400/80 focus:border-rose-400 focus:ring-rose-500/25 bg-rose-500/10"
                    )}
                  />
                </Field>

                {devOtpHint && (
                  <div
                    onClick={() => setOtp(devOtpHint)}
                    className="p-2.5 rounded-xl bg-sky-950/60 border border-sky-400/30 text-xs text-sky-200 flex items-center justify-between cursor-pointer hover:bg-sky-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="size-4 text-sky-400 shrink-0" />
                      <span>Dev OTP: <strong>{devOtpHint}</strong></span>
                    </div>
                    <span className="font-bold underline text-[11px] text-sky-300">Auto-fill</span>
                  </div>
                )}

                <Field className="pt-0.5">
                  <Button
                    type="submit"
                    disabled={loading || otp.trim().length !== 6}
                    className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-[#003366] via-[#004488] to-[#0055A5] hover:from-[#003d7a] hover:to-[#0064c2] active:scale-[0.99] text-white shadow-[0_10px_28px_-6px_rgba(0,68,136,0.75)] border border-sky-300/30 transition-all cursor-pointer text-sm gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <RotateCw className="size-4 animate-spin" />
                        Verifying code...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 w-full">
                        Verify &amp; Sign In
                        <ShieldCheck className="size-4" />
                      </span>
                    )}
                  </Button>

                  <div className="flex items-center justify-between pt-3 text-xs text-slate-300">
                    <span>Didn't receive the email?</span>
                    {cooldown > 0 ? (
                      <span className="font-semibold text-slate-400 tabular-nums">
                        Resend in {cooldown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resending}
                        className="font-bold text-sky-300 hover:text-sky-200 hover:underline cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {resending ? "Sending..." : "Resend Code"}
                      </button>
                    )}
                  </div>
                </Field>
              </FieldGroup>
            </form>
          )}

          {/* STEP 3: GUEST MOBILE PHONE ENTRY FORM */}
          {step === "guest-phone" && (
            <form onSubmit={handleRequestGuestOtp} className="space-y-3.5">
              <FieldGroup className="gap-3.5">
                <Field>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <FieldLabel htmlFor="phone" className="text-xs font-semibold text-slate-200 tracking-wide">
                      Mobile Number
                    </FieldLabel>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-[10px] font-semibold text-slate-200">
                      SMS OTP
                    </span>
                  </div>

                  <div className="relative flex items-center">
                    <div className="absolute left-3 flex items-center gap-1.5 text-slate-200 font-semibold text-xs border-r border-white/20 pr-2.5 pointer-events-none">
                      <Phone className="size-3.5 text-sky-200/80" />
                      <span>+91</span>
                    </div>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="98765 43210"
                      required
                      autoFocus
                      maxLength={16}
                      value={phone}
                      onPaste={(e) => {
                        e.preventDefault()
                        const pasted = e.clipboardData.getData("text")
                        const cleaned = cleanAndFormatIndianMobile(pasted)
                        setPhone(cleaned)
                      }}
                      onChange={(e) => {
                        if (error) setError(null)
                        const val = cleanAndFormatIndianMobile(e.target.value)
                        setPhone(val)
                      }}
                      disabled={loading}
                      className="h-11 rounded-xl bg-white/[0.07] text-sm pl-20 pr-3.5 border-white/20 focus:bg-white/[0.11] focus:border-sky-400/80 focus:ring-2 focus:ring-sky-400/25 transition-all font-medium text-white tracking-wider placeholder:text-slate-400 backdrop-blur-md [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_rgba(15,23,42,0.75)]"
                    />
                  </div>
                </Field>

                <Field className="pt-0.5">
                  <Button
                    type="submit"
                    disabled={loading || phone.replace(/\D/g, "").length !== 10}
                    className="group w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-[#003366] via-[#004488] to-[#0055A5] hover:from-[#003d7a] hover:to-[#0064c2] active:scale-[0.99] text-white shadow-[0_10px_28px_-6px_rgba(0,68,136,0.75)] border border-sky-300/30 transition-all cursor-pointer text-sm gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <RotateCw className="size-4 animate-spin" />
                        Sending verification code...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 w-full">
                        Send Verification Code via SMS
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </Button>
                </Field>
              </FieldGroup>

              <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-slate-300/80">
                <QrCode className="size-3.5 text-sky-300/85 shrink-0" />
                <span>Scoped access for authorized equipment QR inspection</span>
              </div>
            </form>
          )}

          {/* STEP 4: GUEST SMS OTP VERIFICATION FORM */}
          {step === "guest-otp" && (
            <form onSubmit={handleVerifyGuestOtp} className="space-y-3.5">
              <FieldGroup className="gap-3.5">
                <Field>
                  <div className="flex items-center justify-between mb-1">
                    <FieldLabel htmlFor="guest-otp" className="text-xs font-semibold text-slate-200">
                      6-Digit SMS Code
                    </FieldLabel>
                    <span className="text-[11px] font-medium text-slate-400">
                      Valid for 5 min
                    </span>
                  </div>

                  <Input
                    id="guest-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="••••••"
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => {
                      if (error) setError(null)
                      const val = e.target.value.replace(/\D/g, "").slice(0, 6)
                      setOtp(val)
                    }}
                    disabled={loading}
                    className={cn(
                      "h-14 px-4 text-center font-mono text-2xl sm:text-3xl font-bold tracking-[0.45em] rounded-xl bg-white/[0.08] border-white/20 focus:bg-white/[0.12] focus:border-teal-300/80 focus:ring-2 focus:ring-teal-400/25 shadow-inner text-white transition-all backdrop-blur-md placeholder:text-slate-500",
                      error && "border-rose-400/80 focus:border-rose-400 focus:ring-rose-500/25 bg-rose-500/10"
                    )}
                  />
                </Field>

                {devOtpHint && (
                  <div
                    onClick={() => setOtp(devOtpHint)}
                    className="p-2.5 rounded-xl bg-teal-950/70 border border-teal-400/35 text-xs text-teal-200 flex items-center justify-between cursor-pointer hover:bg-teal-900/70 transition-colors"
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="size-4 text-teal-400 shrink-0" />
                      <span>Local Test SMS OTP: <strong>{devOtpHint}</strong></span>
                    </div>
                    <span className="font-bold underline text-[11px] text-teal-300">Auto-fill</span>
                  </div>
                )}

                <Field className="pt-0.5">
                  <Button
                    type="submit"
                    disabled={loading || otp.trim().length !== 6}
                    className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-[#003366] via-[#004488] to-[#0055A5] hover:from-[#003d7a] hover:to-[#0064c2] active:scale-[0.99] text-white shadow-[0_10px_28px_-6px_rgba(0,68,136,0.75)] border border-sky-300/30 transition-all cursor-pointer text-sm gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <RotateCw className="size-4 animate-spin" />
                        Verifying code...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 w-full">
                        <QrCode className="size-4" />
                        Verify &amp; Access QR Scanner
                      </span>
                    )}
                  </Button>

                  <div className="flex items-center justify-between pt-3 text-xs text-slate-300">
                    <span>Didn't receive the SMS?</span>
                    {cooldown > 0 ? (
                      <span className="font-semibold text-slate-400 tabular-nums">
                        Resend in {cooldown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendGuestOtp}
                        disabled={resending}
                        className="font-bold text-emerald-300 hover:text-emerald-200 hover:underline cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {resending ? "Sending..." : "Resend SMS Code"}
                      </button>
                    )}
                  </div>
                </Field>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
