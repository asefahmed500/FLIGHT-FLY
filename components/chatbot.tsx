"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BotMessageSquare, X, Send, ArrowUpRight } from "lucide-react"
import { FlightFlyMark } from "@/components/icons"
import { useAuth } from "@/lib/auth-context"
import { useDeals } from "@/lib/firestore-data"
import { useMyBookings } from "@/lib/app-data"

type ChatRole = "user" | "bot"

interface ChatMessage {
  id: number
  role: ChatRole
  text: string
}

interface ChatContext {
  signedIn: boolean
  bookingCount: number
  deals: Array<{ title: string; discountPrice: string }>
}

const WELCOME =
  "Welcome to FlightFly. I'm Fly, your travel concierge. Ask me about flights, stays, visas, deals or your bookings."

const SUGGESTIONS = ["Show me deals", "My bookings", "Visa help", "Talk to concierge"]

function replyTo(raw: string, ctx: ChatContext): string {
  const text = raw.toLowerCase()

  if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(text)) {
    return "Hello. Tell me where you'd like to go and I'll point you in the right direction."
  }
  if (/\b(deal|deals|offer|offers|discount|promo|sale)\b/.test(text)) {
    if (ctx.deals.length > 0) {
      const top = ctx.deals
        .slice(0, 2)
        .map((d) => `${d.title} — ${d.discountPrice}`)
        .join(" · ")
      return `Here's what's live right now: ${top}. See everything on /deals.`
    }
    return "Live offers are published on /deals. I don't see any active ones at the moment."
  }
  if (/\b(my booking|my bookings|reservation|track|status)\b/.test(text)) {
    if (!ctx.signedIn) return "Sign in at /login and I can show your reservations and passes."
    if (ctx.bookingCount === 0) return "You don't have any reservations yet. Browse /flights to start one."
    return `You have ${ctx.bookingCount} reservation(s). Open /dashboard to see their status and QR passes.`
  }
  if (/\b(visa|immigration|passport|schengen)\b/.test(text)) {
    return "We handle visas end to end — document review, appointments and tracking. Explore /visa to apply."
  }
  if (/\b(book|booking|reserve|flight|fly|plane)\b/.test(text)) {
    return "Search flights from the home page, or open /flights to compare fares. Once booked, everything appears in your dashboard."
  }
  if (/\b(hotel|stay|suite|villa|resort)\b/.test(text)) {
    return "Browse handpicked stays on /hotels — from city suites to overwater villas."
  }
  if (/\b(ticket|event|concert|attraction|tour)\b/.test(text)) {
    return "Tours and experiences are on /tickets and /tours, with skip-the-line entries and guided trips."
  }
  if (/\b(cancel|refund|change)\b/.test(text)) {
    return "Pending reservations can be cancelled from /dashboard/bookings. For approved trips, contact your concierge."
  }
  if (/\b(login|sign in|sign up|register|account)\b/.test(text)) {
    return "Use /login to sign in or create an account. Your dashboard holds bookings, passes and favourites."
  }
  if (/\b(agent|human|concierge|call|phone|contact|support)\b/.test(text)) {
    return "Our 24/7 concierge is at +1 (800) 555-FLYFLY. I can help with the basics here whenever you like."
  }
  return "I can help with flights, stays, visas, tickets, deals and reservations. Try one of the suggestions below, or reach a human concierge at +1 (800) 555-FLYFLY."
}

export function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, role: "bot", text: WELCOME },
  ])
  const [input, setInput] = useState("")
  const [typing, setTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(1)

  const { user } = useAuth()
  const { deals } = useDeals()
  const { bookings } = useMyBookings(user)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, typing, open])

  const send = (value: string) => {
    const clean = value.trim()
    if (!clean) return
    setMessages((prev) => [...prev, { id: idRef.current++, role: "user", text: clean }])
    setInput("")
    setTyping(true)
    setTimeout(() => {
      const answer = replyTo(clean, {
        signedIn: !!user,
        bookingCount: bookings.length,
        deals: deals.slice(0, 2).map((d) => ({ title: d.title, discountPrice: d.discountPrice })),
      })
      setMessages((prev) => [...prev, { id: idRef.current++, role: "bot", text: answer }])
      setTyping(false)
    }, 450)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close concierge chat" : "Open concierge chat"}
        className="ff-orange-gradient fixed bottom-5 right-5 z-50 flex size-13 items-center justify-center rounded-full text-white shadow-lg shadow-[#EA580C]/25 transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <BotMessageSquare className="size-6" />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[30rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-xl bg-white/95 shadow-2xl shadow-[#3B2317]/15 backdrop-blur-md">
          <div className="ff-orange-gradient flex items-center gap-3 px-4 py-3 text-white">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/20">
              <FlightFlyMark className="size-4" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm">Fly · concierge</p>
              <p className="text-[11px] text-white/80">Here to help, anytime</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
              <X className="size-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-[#EA580C] px-3.5 py-2.5 text-sm leading-relaxed text-white"
                    : "max-w-[90%] rounded-xl bg-[#FFF4E8] px-3.5 py-2.5 text-sm leading-relaxed text-[#3B2317]"
                }
              >
                {message.text}
              </div>
            ))}
            {typing && <p className="text-xs text-[#8A6A55]">Fly is typing…</p>}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-[#EA580C]/10 px-4 py-2.5">
            {SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => send(item)}
                className="rounded-full bg-[#FFF4E8] px-2.5 py-1 text-[11px] text-[#EA580C] transition-colors hover:bg-[#FFE7D0]"
              >
                {item}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="flex items-center gap-2 px-4 py-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Message"
              placeholder="Ask me anything…"
              className="h-10 min-w-0 flex-1 rounded-lg bg-[#FFF8F1] px-3 text-sm text-[#3B2317] outline-none placeholder:text-[#8A6A55]"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#EA580C] text-white transition-colors hover:bg-[#C2410C]"
            >
              <Send className="size-4" />
            </button>
          </form>

          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-1 pb-3 text-[11px] text-[#EA580C] hover:underline"
          >
            <ArrowUpRight className="size-3" aria-hidden="true" />
            Go to dashboard
          </Link>
        </div>
      )}
    </>
  )
}
