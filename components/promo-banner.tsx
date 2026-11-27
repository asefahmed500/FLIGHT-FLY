"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Clock, Flame } from "lucide-react"

interface FeaturedPromo {
  code: string
  percentOff: number
  expiresAt: string | null
}

function useTimeLeft(expiresAt: string | null) {
  const [now, setNow] = useState(() => Date.now())

  const hasExpiry = !!expiresAt
  useEffect(() => {
    if (!hasExpiry) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [hasExpiry])

  return useMemo(() => {
    if (!expiresAt) return null
    const diff = new Date(expiresAt).getTime() - now
    if (diff <= 0) return null
    const totalSec = Math.floor(diff / 1000)
    return {
      hours: Math.floor(totalSec / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    }
  }, [expiresAt, now])
}

export function PromoBanner() {
  const [promo, setPromo] = useState<FeaturedPromo | null>(null)
  const [ready, setReady] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    fetch("/api/promos?featured=1")
      .then((r) => r.json())
      .then((d) => {
        if (active) setPromo(d?.promo ?? null)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  const timeLeft = useTimeLeft(promo?.expiresAt ?? null)

  // No active promo → no banner. Never advertise a code the checkout rejects.
  if (!ready || !promo || (promo.expiresAt && !timeLeft)) return null

  const handleCopy = () => {
    navigator.clipboard.writeText(promo.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const pad = (n: number) => String(n).padStart(2, "0")

  return (
    <div className="border-y border-white/10 bg-[#111111] text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row sm:px-6 lg:px-8">
        {/* Left: one-line offer */}
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
            <Flame className="size-4" aria-hidden="true" />
          </div>
          <p className="text-sm leading-snug">
            <span className="font-semibold text-white">Save {promo.percentOff}%</span>
            <span className="text-slate-400"> on your next booking — use code </span>
            <span className="font-mono font-semibold tracking-tight text-orange-300">{promo.code}</span>
            <span className="text-slate-400"> at checkout.</span>
          </p>
        </div>

        {/* Right: countdown + copy */}
        <div className="flex shrink-0 items-center gap-3">
          {timeLeft && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400" aria-live="off">
              <Clock className="size-3.5 text-orange-400" aria-hidden="true" />
              <span>Ends in</span>
              <span className="font-mono font-medium text-orange-300">
                {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
              </span>
            </div>
          )}
          <Button
            onClick={handleCopy}
            aria-label={`Copy promo code ${promo.code}`}
            className="h-9 rounded-lg bg-white px-4 text-xs font-semibold text-[#111111] hover:bg-orange-300"
          >
            {copied ? "Copied" : `Copy ${promo.code}`}
          </Button>
        </div>
      </div>
    </div>
  )
}
