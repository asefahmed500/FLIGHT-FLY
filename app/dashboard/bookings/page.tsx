"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { useMyBookings, setBookingStatus } from "@/lib/app-data"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Armchair,
  CalendarDays,
  CreditCard,
  Download,
  Eye,
  FileBadge,
  Globe2,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Plane,
  Ticket,
  Users,
  XCircle,
} from "lucide-react"
import { downloadETicket } from "@/lib/e-ticket"
import { useToastStore } from "@/lib/stores/toast-store"
import { DataErrorBanner } from "@/components/data-error-banner"
import { BookingStatusBadge } from "@/components/booking-status-badge"
import { cn } from "@/lib/utils"
import type { Booking, BookingStatus } from "@/lib/types"

const FILTERS = ["all", "pending", "approved", "rejected", "cancelled"] as const
type Filter = (typeof FILTERS)[number]

const STATUS_DOT: Record<BookingStatus, string> = {
  pending: "bg-orange-500",
  approved: "bg-emerald-500",
  rejected: "bg-rose-500",
  cancelled: "bg-slate-400",
}

/** The API serializes createdAt as an ISO string; the legacy type allows a Firestore timestamp. */
function formatCreated(value: Booking["createdAt"]): string | null {
  if (!value) return null
  if (typeof value === "string") return new Date(value).toLocaleDateString()
  if (typeof value === "object" && "seconds" in value) return new Date(value.seconds * 1000).toLocaleDateString()
  return null
}

export default function DashboardBookingsPage() {
  const { user } = useAuth()
  const { bookings, loading, error, refresh } = useMyBookings(user)
  const pushToast = useToastStore((s) => s.push)
  const [filter, setFilter] = useState<Filter>("all")
  const [detail, setDetail] = useState<Booking | null>(null)
  const [busy, setBusy] = useState(false)

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: bookings.length, pending: 0, approved: 0, rejected: 0, cancelled: 0 }
    for (const b of bookings) c[b.status] += 1
    return c
  }, [bookings])

  const visible = useMemo(
    () => (filter === "all" ? bookings : bookings.filter((b) => b.status === filter)),
    [bookings, filter]
  )

  const cancel = async (booking: Booking) => {
    if (!user || busy) return
    setBusy(true)
    try {
      await setBookingStatus(user, booking.id, "cancelled")
      pushToast({
        variant: "success",
        title: "Reservation cancelled",
        description: `${booking.refId} has been cancelled.`,
      })
      setDetail(null)
      refresh()
    } catch (err) {
      pushToast({
        variant: "error",
        title: "Could not cancel",
        description: err instanceof Error ? err.message : "Please try again.",
      })
    } finally {
      setBusy(false)
    }
  }

  const cancelDialog = (booking: Booking, variant: "button" | "action" = "button") => (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          variant === "button" ? (
            <Button
              size="sm"
              variant="outline"
              className="h-9 border-rose-200 text-rose-600 hover:bg-rose-50"
              aria-label={`Cancel reservation ${booking.refId}`}
            />
          ) : (
            <Button size="sm" variant="outline" className="h-9 w-full border-rose-200 text-rose-600 hover:bg-rose-50" />
          )
        }
      >
        {busy ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <XCircle data-icon="inline-start" />}
        Cancel reservation
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel reservation {booking.refId}?</AlertDialogTitle>
          <AlertDialogDescription>
            This cancels {booking.itemTitle} ({booking.finalPrice || booking.price}). The action cannot be undone — you can
            rebook anytime while the offer is live.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep booking</AlertDialogCancel>
          <AlertDialogAction
            className="bg-rose-600 text-white hover:bg-rose-700"
            onClick={(e) => {
              e.preventDefault()
              cancel(booking)
            }}
          >
            {busy ? "Cancelling…" : "Yes, cancel it"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  const detailRows = detail
    ? [
        { icon: Mail, label: "Confirmation Email", value: detail.email },
        { icon: Phone, label: "Phone", value: detail.phone || "—" },
        { icon: CalendarDays, label: "Travel Date", value: detail.travelDate || "To be confirmed" },
        { icon: Users, label: "Travelers", value: detail.guests != null ? String(detail.guests) : "1" },
        { icon: Globe2, label: "Nationality", value: detail.nationality || "—" },
        { icon: FileBadge, label: "Passport No.", value: detail.passportNumber || "Not provided" },
        { icon: Armchair, label: "Class / Tier", value: detail.cabinClass },
        { icon: CreditCard, label: "Payment", value: detail.paymentType === "card" ? "Credit / Debit Card" : "Corporate Invoice" },
      ]
    : []

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">My Reservations</h1>
        <p className="text-sm text-muted-foreground">Bookings synced from PostgreSQL in real time.</p>
      </div>

      <DataErrorBanner error={error} onRetry={refresh} context="your reservations" />

      {/* Status filters with live counts */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
              filter === f
                ? "border-[#EA580C] bg-[#EA580C] text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
            )}
          >
            {f !== "all" && <span className={cn("size-1.5 rounded-full", STATUS_DOT[f])} />}
            <span className="capitalize">{f}</span>
            <span
              className={cn(
                "rounded-sm px-1.5 py-0.5 text-[10px] font-semibold",
                filter === f ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
              )}
            >
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : bookings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Ticket className="size-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">You have no bookings yet. Reserve a deal from the website.</p>
            <Button render={<Link href="/#popular-deals" />} size="sm">Browse deals</Button>
          </CardContent>
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-sm font-medium text-muted-foreground">No {filter} reservations.</p>
            <button onClick={() => setFilter("all")} className="text-xs font-medium text-[#EA580C] hover:underline">
              Show all reservations
            </button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((booking) => (
            <Card key={booking.id} className="rounded-xl">
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{booking.itemType}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">ID: {booking.refId}</span>
                      <BookingStatusBadge status={booking.status} />
                      {booking.promoCode && (
                        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                          {booking.promoCode} {booking.discount}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold tracking-[-0.01em]">{booking.itemTitle}</h3>
                    <p className="text-xs text-muted-foreground">
                      {booking.cabinClass} • Guest: {booking.passengerName} •{" "}
                      {booking.paymentType === "card" ? "Credit / Debit Card" : "Corporate Invoice"}
                      {booking.travelDate ? ` • Travel: ${booking.travelDate}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      {booking.promoCode && booking.discount ? (
                        <>
                          <p className="text-xs text-slate-400 line-through">{booking.price}</p>
                          <p className="text-xl font-semibold text-primary">{booking.finalPrice || booking.price}</p>
                        </>
                      ) : (
                        <p className="text-xl font-semibold text-primary">{booking.finalPrice || booking.price}</p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button size="sm" variant="outline" onClick={() => setDetail(booking)} aria-label={`View reservation ${booking.refId}`}>
                        <Eye data-icon="inline-start" /> Details
                      </Button>
                      {booking.status === "pending" && cancelDialog(booking)}
                      {booking.status === "approved" && (
                        <Button size="sm" variant="outline" onClick={() => downloadETicket(booking, user?.email)}>
                          <Download className="size-3.5" data-icon="inline-start" /> E-Ticket
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reservation detail */}
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-xl bg-white p-0 sm:max-w-[520px]">
          {detail && (
            <>
              <div className="bg-[#111111] p-5 text-white">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <DialogTitle className="text-lg font-semibold tracking-[-0.01em] text-white">
                    {detail.refId}
                  </DialogTitle>
                  <BookingStatusBadge status={detail.status} />
                </div>
                <DialogDescription className="text-sm text-slate-300">
                  {detail.itemTitle} · <span className="uppercase">{detail.itemType}</span>
                </DialogDescription>
              </div>

              <div className="flex flex-col gap-4 p-5">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Traveler</p>
                  <p className="mt-1 text-base font-semibold text-[#111111]">{detail.passengerName}</p>
                  <p className="text-xs text-muted-foreground">Account: {detail.userEmail}</p>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {detailRows.map((r) => (
                    <div key={r.label} className="flex items-center gap-2.5">
                      <r.icon className="size-3.5 shrink-0 text-[#EA580C]" />
                      <div className="min-w-0 leading-tight">
                        <p className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">{r.label}</p>
                        <p className="truncate text-xs font-medium text-slate-800">{r.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Plane className="size-3.5 text-[#EA580C]" />
                    <span className="text-xs text-muted-foreground">
                      {formatCreated(detail.createdAt) ? `Booked ${formatCreated(detail.createdAt)}` : "Recent reservation"}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                      {detail.promoCode ? `Total (${detail.promoCode} ${detail.discount ?? ""})` : "Total"}
                    </p>
                    {detail.promoCode && detail.finalPrice !== detail.price ? (
                      <p className="text-xs">
                        <span className="mr-1 text-slate-400 line-through">{detail.price}</span>
                        <span className="text-sm font-semibold text-emerald-600">{detail.finalPrice}</span>
                      </p>
                    ) : (
                      <p className="text-sm font-semibold text-emerald-600">{detail.finalPrice || detail.price}</p>
                    )}
                  </div>
                </div>

                {detail.specialRequests && (
                  <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-3">
                    <MessageSquare className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                    <div>
                      <p className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">Special Requests</p>
                      <p className="text-xs leading-snug text-slate-700">{detail.specialRequests}</p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  {detail.status === "approved" && (
                    <Button size="sm" className="h-9 flex-1 bg-[#EA580C] hover:bg-[#111111]" onClick={() => downloadETicket(detail, user?.email)}>
                      <Download data-icon="inline-start" /> Download E-Ticket
                    </Button>
                  )}
                  {detail.status === "pending" && (
                    <div className="flex-1">{cancelDialog(detail, "action")}</div>
                  )}
                  <Button size="sm" variant="outline" className="h-9 sm:flex-1" onClick={() => setDetail(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
