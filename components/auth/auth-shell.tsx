import Link from "next/link"
import { FlightFlyMark } from "@/components/icons"

interface AuthShellProps {
  eyebrow: string
  title: React.ReactNode
  subtitle: string
  children: React.ReactNode
}

/**
 * Shared page shell for the split auth pages (/login, /register,
 * /forgot-password): brand mark, heading block, card, legal footer.
 */
export function AuthShell({ eyebrow, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#FAFAFA] px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-[#111111] text-orange-400">
          <FlightFlyMark className="size-5" />
        </div>
        <span className="text-lg font-semibold tracking-tight text-[#111111]">
          FLIGHT<span className="text-[#EA580C]">FLY</span>
        </span>
      </Link>

      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-2xl tracking-[-0.02em] text-[#111111]">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
        </div>

        <div className="rounded-xl border border-[#EA580C]/20 bg-white p-6 shadow-sm">{children}</div>

        <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
          By continuing you agree to FlightFly&apos;s{" "}
          <Link href="/terms" className="text-slate-600 underline underline-offset-2">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-slate-600 underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
