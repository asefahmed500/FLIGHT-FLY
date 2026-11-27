"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatCard } from "@/components/stat-card"
import { DataErrorBanner } from "@/components/data-error-banner"
import { DollarSign, FileText, Users, ShieldCheck, ArrowRight, Check, X, CheckCircle2, Hourglass } from "lucide-react"
import { useAllBookings, useUsers, setBookingStatus } from "@/lib/app-data"
import { useAuth } from "@/lib/auth-context"
import { cn } from "@/lib/utils"
import { useState } from "react"
import type { Booking } from "@/lib/types"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function parsePrice(value: string | undefined | null): number {
  if (!value) return 0
  const num = parseFloat(value.replace(/[^0-9.]/g, ""))
  return Number.isFinite(num) ? num : 0
}

function bookingMonth(b: { createdAt?: { seconds?: number; nanoseconds?: number } | string }): number {
  const t = b.createdAt
  if (t && typeof t === "object" && "seconds" in t && typeof t.seconds === "number") {
    return new Date(t.seconds * 1000).getMonth()
  }
  if (typeof t === "string") return new Date(t).getMonth()
  return -1
}

function ts(b: { createdAt?: { seconds?: number; nanoseconds?: number } | string }): number {
  const t = b.createdAt
  if (t && typeof t === "object" && "seconds" in t && typeof t.seconds === "number") {
    return t.seconds * 1000
  }
  if (typeof t === "string") {
    const v = new Date(t).getTime()
    if (Number.isFinite(v)) return v
  }
  return 0
}

function gross(b: Booking): number {
  return parsePrice(b.finalPrice || b.price)
}

export default function AdminOverviewPage() {
  const { user } = useAuth()
  const { bookings, loading, error, refresh } = useAllBookings(user)
  const { users, loading: usersLoading } = useUsers(user)
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState("")

  const approved = bookings.filter((b) => b.status === "approved")
  const pending = bookings.filter((b) => b.status === "pending")
  const adminCount = users.filter((u) => u.role === "admin").length
  const revenue = approved.reduce((sum, b) => sum + gross(b), 0)
  const avgTicket = approved.length ? revenue / approved.length : 0

  const queue = (b: Booking, status: "approved" | "rejected") => async () => {
    if (!user) return
    setBusy(b.id)
    setActionError("")
    try {
      await setBookingStatus(user, b.id, status)
      refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update booking status.")
    } finally {
      setBusy(null)
    }
  }

  const monthly: Record<number, number> = {}
  approved.forEach((b) => {
    const m = bookingMonth(b)
    if (m >= 0) monthly[m] = (monthly[m] || 0) + gross(b)
  })
  const revenueData = MONTH_NAMES.map((month, i) => ({ month, revenue: monthly[i] || 0 }))

  const fmt = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(0)}`)
  const loadingAll = loading || usersLoading

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">Executive Travel Control Center</h1>
        <p className="text-sm text-muted-foreground">Live bookings, revenue and accounts — straight from PostgreSQL.</p>
      </div>

      <DataErrorBanner error={error} onRetry={refresh} context="revenue analytics" />

      {/* Approval queue — the one thing that needs an admin's decision */}
      <Card className="rounded-lg">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Hourglass className="size-4 text-orange-500" /> Needs your review
            </CardTitle>
            <CardDescription>{loading ? "Syncing…" : `${pending.length} reservation(s) awaiting approval`}</CardDescription>
          </div>
          <Button render={<Link href="/admin/bookings?status=pending" />} size="sm" variant="outline">
            Open queue <ArrowRight className="size-3.5" data-icon="inline-end" />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : pending.length === 0 ? (
            <div className="flex items-center gap-3 py-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-5 text-emerald-500" /> All caught up — no pending reservations.
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {pending.slice(0, 4).map((b) => (
                <li key={b.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#EA580C]">{b.refId}</span>
                      <Badge variant="secondary" className="text-[10px] uppercase">{b.itemType}</Badge>
                      {b.travelDate && <span className="text-xs text-muted-foreground">travel {b.travelDate}</span>}
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium">{b.passengerName} — {b.itemTitle}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold text-emerald-600">{b.finalPrice || b.price}</span>
                    <Button size="sm" className="h-8 bg-emerald-600 hover:bg-emerald-700" disabled={busy === b.id} onClick={queue(b, "approved")}>
                      <Check className="size-3.5" data-icon="inline-start" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 border-rose-200 text-rose-600 hover:bg-rose-50" disabled={busy === b.id} onClick={queue(b, "rejected")}>
                      <X className="size-3.5" data-icon="inline-start" /> Reject
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {actionError && <p className="mt-2 text-xs font-medium text-rose-600">{actionError}</p>}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Approved Revenue"
          value={loadingAll ? undefined : fmt(revenue)}
          loading={loadingAll}
          hint={<span className="text-emerald-600 font-medium">{approved.length} approved bookings</span>}
          icon={<DollarSign className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
        />
        <StatCard
          label="Total Reservations"
          value={loading ? undefined : bookings.length}
          loading={loading}
          hint={<span className="text-orange-600 font-medium">{pending.length} awaiting review</span>}
          icon={<FileText className="size-5" />}
          iconClassName="bg-[#EA580C]/10 text-[#EA580C]"
        />
        <StatCard
          label="Active Users"
          value={usersLoading ? undefined : users.length}
          loading={usersLoading}
          hint={<span className="text-orange-600 font-medium">Auth accounts synced</span>}
          icon={<Users className="size-5" />}
          iconClassName="bg-orange-500/10 text-orange-500"
        />
        <StatCard
          label="Admin Accounts"
          value={usersLoading ? undefined : adminCount}
          loading={usersLoading}
          hint={<span className="text-emerald-600 font-medium">Allowlist + DB role enforced</span>}
          icon={<ShieldCheck className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="rounded-lg lg:col-span-8">
          <CardHeader>
            <CardTitle>Monthly Revenue Breakdown ($)</CardTitle>
            <CardDescription>Computed from approved bookings in PostgreSQL</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : approved.length === 0 ? (
              <div className="flex h-72 flex-col items-center justify-center gap-2 text-center">
                <DollarSign className="size-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">No approved bookings yet — the chart fills in once revenue flows.</p>
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height={280} minWidth={0} debounce={80}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#EA580C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-lg lg:col-span-4">
          <CardHeader>
            <CardTitle>Platform Performance</CardTitle>
            <CardDescription>Live from PostgreSQL &amp; Auth SDK</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {loadingAll ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <>
                <div className="flex items-center justify-between rounded-lg border-b border-border pb-2 text-sm">
                  <span className="text-muted-foreground">Booking Conversion Rate</span>
                  <span className="font-semibold">
                    {bookings.length ? `${((approved.length / bookings.length) * 100).toFixed(1)}%` : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border-b border-border pb-2 text-sm">
                  <span className="text-muted-foreground">Avg. Ticket Price</span>
                  <span className="font-semibold">{approved.length ? fmt(avgTicket) : "—"}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border-b border-border pb-2 text-sm">
                  <span className="text-muted-foreground">Pending Reviews</span>
                  <span className="font-semibold">{pending.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border-b border-border pb-2 text-sm">
                  <span className="text-muted-foreground">Rejected</span>
                  <span className="font-semibold">{bookings.filter((b) => b.status === "rejected").length}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent reservations table */}
      <Card className="rounded-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Reservations</CardTitle>
            <CardDescription>Latest bookings synced from PostgreSQL</CardDescription>
          </div>
          <Button render={<Link href="/admin/bookings" />} size="sm" variant="outline">
            View all <ArrowRight className="size-3.5" data-icon="inline-end" />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No reservations yet.</p>
          ) : (
            <div className="overflow-x-auto">\n            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Ref</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...bookings]
                  .sort((a, b) => ts(b) - ts(a))
                  .slice(0, 5)
                  .map((b: Booking) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs font-semibold text-[#EA580C]">{b.refId}</TableCell>
                      <TableCell className="font-medium">{b.passengerName}</TableCell>
                      <TableCell>
                        <p className="font-medium">{b.itemTitle}</p>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">{b.itemType}</p>
                      </TableCell>
                      <TableCell className="font-semibold text-emerald-600">
                        {b.finalPrice && b.finalPrice !== b.price ? (
                          <span>
                            <span className="mr-1 line-through text-muted-foreground">{b.price}</span>
                            {b.finalPrice}
                          </span>
                        ) : (
                          b.price
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "capitalize",
                            b.status === "approved" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                            b.status === "pending" && "bg-orange-50 text-orange-700 border-orange-200",
                            b.status === "rejected" && "bg-rose-50 text-rose-700 border-rose-200",
                            b.status === "cancelled" && "bg-slate-100 text-slate-600 border-slate-200"
                          )}
                        >
                          {b.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>\n            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}