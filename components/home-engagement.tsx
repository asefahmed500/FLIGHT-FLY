"use client"

import { useEffect, useState } from "react"
import { Check, Copy, Send } from "lucide-react"

interface FeaturedPromo {
  code: string
  percentOff: number
  expiresAt: string | null
}

export function HomePromo() {
  const [promo, setPromo] = useState<FeaturedPromo | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    fetch("/api/promos?featured=1")
      .then((r) => r.json())
      .then((d) => {
        if (active) setPromo(d?.promo ?? null)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  if (!promo) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promo.code)
    } catch {
      // Clipboard may be unavailable in insecure contexts — still show feedback.
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section className="border-y border-[#EA580C]/15 bg-[#FFF1E4]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-center text-sm text-[#6B4A35] sm:text-left">
          Save {promo.percentOff}% on your next booking — use code{" "}
          <span className="font-mono text-[#EA580C]">{promo.code}</span> at checkout.
        </p>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy promo code ${promo.code}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#EA580C]/25 bg-white/70 px-4 text-xs text-[#EA580C] transition-colors hover:bg-white"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
    </section>
  )
}

export function HomeNewsletter() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setMessage("")
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage(body?.error || "Could not save your subscription. Try again.")
      } else {
        setMessage(
          body?.alreadySubscribed
            ? "You're already on the list!"
            : "You're on the VIP list!"
        )
        setEmail("")
      }
    } catch {
      setMessage("Network error — check your connection and try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="app-newsletter" className="bg-gradient-to-b from-[#FFF1E4] to-transparent px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">Travel notes</p>
        <h2 className="text-3xl leading-tight text-[#3B2317] sm:text-4xl">
          A little inspiration, occasionally.
        </h2>
        <p className="max-w-lg text-sm leading-relaxed text-[#6B4A35]">
          Join the VIP digest for fare drops, new routes and the occasional very good idea.
        </p>
        <form onSubmit={submit} className="mt-6 flex w-full max-w-lg flex-col gap-4 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email address"
            placeholder="name@company.com"
            className="h-12 min-w-0 flex-1 rounded-xl border border-[#EA580C]/15 bg-white/80 px-5 text-sm text-[#3B2317] outline-none placeholder:text-[#8A6A55] focus:border-[#EA580C]/40"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-6 text-sm text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
          >
            <Send className="size-4" data-icon="inline-start" />
            {submitting ? "Joining…" : "Join the VIP Digest"}
          </button>
        </form>
        {message && <p className="text-sm text-[#EA580C]">{message}</p>}
      </div>
    </section>
  )
}
