"use client"

import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { useMyBookings } from "@/lib/app-data"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/stat-card"
import { DataErrorBanner } from "@/components/data-error-banner"
import { Ticket, ArrowRight, Plane, Wallet, CalendarDays, Sparkles, QrCode } from "lucide-react"
import { FlightFlyMark } from "@/components/icons"

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-orange-50 text-orange-700 border-orange-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
}

function parsePrice(value: string | undefined | null): number {
  if (!value) return 0
  const num = parseFloat(value.replace(/[^0-9.]/g, ""))
  return Number.isFinite(num) ? num : 0
}

// Timezone-proof month labels for the upcoming-trip card: derive from the
// raw YYYY-MM-DD string instead of tz-dependent Date parsing.
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export default function DashboardOverviewPage() {
  const { user, profile, role } = useAuth()
  const { bookings, loading, error, refresh } = useMyBookings(user)

  const activeBookings = bookings.filter((b) => b.status !== "cancelled")
  const confirmed = bookings.filter((b) => b.status === "approved").length
  const pending = bookings.filter((b) => b.status === "pending").length
  const spend = bookings
    .filter((b) => b.status === "approved")
    .reduce((sum, b) => sum + parsePrice(b.finalPrice || b.price), 0)
  const fmt = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(0)}`)

  // The one thing the traveler actually wants: the next approved trip.
  const today = new Date().toISOString().split("T")[0]
  const upcoming = bookings
    .filter((b) => b.status === "approved" && b.travelDate && b.travelDate >= today)
    .sort((a, b) => (a.travelDate! < b.travelDate! ? -1 : 1))[0]
  const dateParts = upcoming?.travelDate?.split("-") ?? null
  const upcomingDay = dateParts ? Number(dateParts[2]) : null
  const upcomingMonth = dateParts ? MONTH_SHORT[Number(dateParts[1]) - 1] : null

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">
          Welcome back, {profile?.displayName?.split(" ")[0] || "Traveler"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {role === "admin" ? "Executive access active." : "Your VIP travel dashboard."}
        </p>
      </div>

      <DataErrorBanner error={error} onRetry={refresh} context="your reservations" />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Reservations"
          value={bookings.length}
          loading={loading}
          hint={<span className="text-emerald-600 font-medium">{confirmed} confirmed</span>}
          icon={<Ticket className="size-5" />}
        />
        <StatCard
          label="Pending Approval"
          value={pending}
          loading={loading}
          hint={<span className="text-orange-600 font-medium">Awaiting admin review</span>}
          icon={<Sparkles className="size-5" />}
          iconClassName="bg-orange-500/10 text-orange-500"
        />
        <StatCard
          label="Active Trips"
          value={activeBookings.length}
          loading={loading}
          hint={<span className="text-muted-foreground font-medium">Upcoming & in-progress</span>}
          icon={<Plane className="size-5" />}
          iconClassName="bg-[#EA580C]/10 text-[#EA580C]"
        />
        <StatCard
          label="Total Travel Spend"
          value={loading ? undefined : fmt(spend)}
          loading={loading}
          hint={<span className="text-emerald-600 font-medium">Approved reservations</span>}
          icon={<Wallet className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-500"
        />
      </div>

      {/* Next trip — the reason a customer opens this page */}
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="size-4 text-[#EA580C]" /> Your next trip
          </CardTitle>
          <CardDescription>Approved reservations with an upcoming travel date</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-20 w-full" />
          ) : upcoming ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[#111111] text-white">
                  <span className="text-lg leading-none font-semibold">
                    {upcomingDay}
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-orange-400">
                    {upcomingMonth}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{upcoming.itemTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    {upcoming.cabinClass} • {upcoming.guests ?? 1} traveler(s) • {upcoming.refId}
                  </p>
                  <Badge variant="outline" className="mt-1.5 bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                    Confirmed
                  </Badge>
                </div>
              </div>
              <Button render={<Link href="/dashboard/passes" />} size="sm" variant="outline" className="shrink-0">
                <QrCode className="size-3.5" data-icon="inline-start" /> Open pass
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 py-2">
              <p className="text-sm text-muted-foreground">Nothing on the calendar yet.</p>
              <Button render={<Link href="/flights" />} size="sm" variant="outline">
                Browse deals <ArrowRight className="size-3.5" data-icon="inline-end" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Reservations</CardTitle>
            <CardDescription>Live from PostgreSQL</CardDescription>
          </div>
          <Button render={<Link href="/dashboard/bookings" />} size="sm" variant="outline">
              View all <ArrowRight className="ml-1 size-3.5" data-icon="inline-end" />
            </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <FlightFlyMark className="size-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No reservations yet.</p>
              <Button render={<Link href="/#popular-deals" />} size="sm">Browse deals</Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {bookings.slice(0, 5).map((b) => (
                <li key={b.id} className="flex flex-col gap-2 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{b.itemType}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">{b.refId}</span>
                      <Badge variant="outline" className={STATUS_STYLES[b.status]}>{b.status}</Badge>
                    </div>
                    <p className="mt-1 truncate font-semibold">{b.itemTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.cabinClass} • {b.passengerName}{b.travelDate ? ` • Travel ${b.travelDate}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    {b.promoCode && b.finalPrice !== b.price ? (
                      <span className="text-right">
                        <span className="block text-xs text-slate-400 line-through">{b.price}</span>
                        <span className="text-lg font-semibold text-primary">{b.finalPrice}</span>
                      </span>
                    ) : (
                      <span className="text-lg font-semibold text-primary">{b.finalPrice || b.price}</span>
                    )}
                    <Button render={<Link href="/dashboard/passes" />} size="sm" variant="ghost">Pass</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}