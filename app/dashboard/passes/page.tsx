"use client"

import { useEffect, useState } from "react"
import QRCode from "qrcode"
import { useAuth } from "@/lib/auth-context"
import { useMyBookings } from "@/lib/app-data"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { downloadETicket } from "@/lib/e-ticket"
import { FlightFlyMark } from "@/components/icons"
import { DataErrorBanner } from "@/components/data-error-banner"
import { Plane, CalendarDays, Users, Armchair, Download, ScanLine } from "lucide-react"
import Link from "next/link"
import type { Booking } from "@/lib/types"

function PassCard({ pass, email }: { pass: Booking; email?: string | null }) {
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    QRCode.toDataURL(
      JSON.stringify({ ref: pass.refId, item: pass.itemTitle, guest: pass.passengerName, status: pass.status }),
      { margin: 1, width: 240 }
    )
      .then((url) => {
        if (active) setQr(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [pass.refId, pass.itemTitle, pass.passengerName, pass.status])

  const meta = [
    { icon: Plane, label: "Type", value: pass.itemType.toUpperCase() },
    { icon: CalendarDays, label: "Travel Date", value: pass.travelDate || "To be confirmed" },
    { icon: Users, label: "Travelers", value: pass.guests != null ? String(pass.guests) : "1" },
    { icon: Armchair, label: "Class / Tier", value: pass.cabinClass },
  ]

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="ff-orange-gradient flex flex-wrap items-center justify-between gap-2 px-6 py-4 text-white">
        <span className="flex items-center gap-2 text-sm">
          <FlightFlyMark className="size-5" /> FlightFly
        </span>
        <span className="text-[10px] uppercase tracking-[0.2em]">Digital travel pass</span>
      </div>

      <CardContent className="p-0">
        <div className="grid gap-0 sm:grid-cols-[1fr_230px]">
          {/* Pass details — sourced from the bookings API only */}
          <div className="flex flex-col gap-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-[#EA580C]">
                <span className="size-1.5 rounded-full bg-[#EA580C]" /> Confirmed · {pass.status}
              </p>
              <Badge variant="outline" className="border-[#EA580C]/25 text-[10px] uppercase tracking-wide text-[#EA580C]">
                {pass.cabinClass || "Pass"}
              </Badge>
            </div>

            <div>
              <h3 className="text-xl leading-snug text-[#3B2317] line-clamp-1">{pass.itemTitle}</h3>
              <p className="mt-1 font-mono text-lg tracking-[0.2em] text-[#8A6A55]">{pass.refId}</p>
              <p className="mt-1 text-xs text-[#8A6A55]">
                Primary guest: <span className="text-[#3B2317]">{pass.passengerName}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              {meta.map((m) => (
                <div key={m.label} className="flex items-center gap-2.5">
                  <m.icon className="size-3.5 shrink-0 text-[#EA580C]" />
                  <div className="min-w-0 leading-tight">
                    <p className="text-[9px] uppercase tracking-wider text-[#8A6A55]">{m.label}</p>
                    <p className="truncate text-xs text-[#3B2317]">{m.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scan stub */}
          <div className="flex flex-col items-center justify-center gap-3 bg-[#FFF8F1] p-6">
            <div className="flex h-32 w-32 items-center justify-center rounded-xl bg-white p-2 shadow-sm">
              {qr ? (
                <img src={qr} alt={`QR code for booking ${pass.refId}`} className="h-full w-full" />
              ) : (
                <Skeleton className="h-full w-full rounded-md" />
              )}
            </div>
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#EA580C]">
              <ScanLine className="size-3" /> Scan at check-in
            </p>
            <Button
              size="sm"
              className="w-full bg-[#EA580C] text-xs text-white hover:bg-[#C2410C]"
              onClick={() => downloadETicket(pass, email)}
            >
              <Download data-icon="inline-start" /> E-Ticket PDF
            </Button>
            <p className="break-all text-center text-[10px] leading-snug text-[#8A6A55]">
              {email || pass.userEmail}
            </p>
          </div>
        </div>
      </CardContent>
    </div>
  )
}

export default function DashboardPassesPage() {
  const { user } = useAuth()
  const { bookings, loading, error, refresh } = useMyBookings(user)

  const passes = bookings.filter((b) => b.status === "approved")

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">Digital Passes &amp; QR Codes</h1>
        <p className="text-sm text-muted-foreground">Boarding passes and access codes for approved reservations.</p>
      </div>

      <DataErrorBanner error={error} onRetry={refresh} context="your passes" />

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : passes.length === 0 ? (
        <Card className="max-w-lg rounded-xl">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ScanLine className="size-10 text-muted-foreground/40" />
            <p className="text-sm font-medium">No active passes yet</p>
            <p className="text-xs text-muted-foreground">
              Approved reservations appear here as digital passes with scannable QR codes and downloadable e-tickets.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {passes.map((pass) => (
            <PassCard key={pass.id} pass={pass} email={user?.email} />
          ))}
        </div>
      )}

      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-4">
        <div>
          <p className="text-sm font-medium">More passes</p>
          <p className="text-xs text-muted-foreground">Additional QR passes appear as your reservations are approved.</p>
        </div>
        <Button render={<Link href="/#popular-deals" />} size="sm" variant="outline">
          Browse deals to book
        </Button>
      </div>
    </div>
  )
}