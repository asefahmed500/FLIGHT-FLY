import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

interface HomeBannerProps {
  label: string
  text: string
  href: string
  cta: string
  tone?: "light" | "warm"
}

export function HomeBanner({
  label,
  text,
  href,
  cta,
  tone = "light",
}: HomeBannerProps) {
  return (
    <section
      className={
        tone === "warm"
          ? "bg-gradient-to-r from-[#FFD9B5] via-[#FFEAD6] to-[#FFD9B5]"
          : "bg-gradient-to-r from-[#FFF6EC] via-[#FFECD9] to-[#FFF6EC]"
      }
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">{label}</p>
          <p className="mt-2 text-lg leading-snug text-[#3B2317] sm:text-xl">{text}</p>
        </div>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm text-[#EA580C] transition-colors hover:text-[#C2410C] sm:self-auto"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          {cta}
        </Link>
      </div>
    </section>
  )
}
