"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { PageTabs } from "@/components/page-tabs"
import { TabsContent } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plane, Building2, Compass, Package, CalendarIcon, MapPin, Users, Search, Sparkles, Check } from "lucide-react"

function fmt(d: Date | undefined): string {
  return d ? d.toISOString().slice(0, 10) : ""
}

const FIELD_LABEL = "mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-500"
const FIELD_INPUT =
  "h-11 w-full rounded-lg border-slate-200 bg-white/70 pl-9 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-[#8A6A55] focus:bg-white"
const FIELD_TRIGGER =
  "h-11 w-full rounded-lg border-slate-200 bg-white/70 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus:bg-white"

export function HeroSearch() {
  const router = useRouter()

  const [tripType, setTripType] = useState<"round" | "oneway">("round")
  const [flightFrom, setFlightFrom] = useState("")
  const [flightTo, setFlightTo] = useState("")
  const [mode, setMode] = useState("flights")
  const [departDate, setDepartDate] = useState<Date | undefined>(undefined)
  const [returnDate, setReturnDate] = useState<Date | undefined>(undefined)
  const [passengers, setPassengers] = useState("2 Adults, Business Class")

  const [hotelLoc, setHotelLoc] = useState("")
  const [hotelGuests, setHotelGuests] = useState("2 Guests, 1 Room")
  const [checkIn, setCheckIn] = useState<Date | undefined>(undefined)
  const [checkOut, setCheckOut] = useState<Date | undefined>(undefined)

  const [tourLoc, setTourLoc] = useState("")
  const [pkgLoc, setPkgLoc] = useState("")

  const handleFlightSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams({
      from: flightFrom.trim(),
      to: flightTo.trim(),
      trip: tripType,
      class: passengers,
    })
    const seats = passengers.match(/\d+/)
    if (seats) p.set("guests", seats[0])
    if (departDate) p.set("date", fmt(departDate))
    if (tripType === "round" && returnDate) p.set("ret", fmt(returnDate))
    router.push(`/flights?${p.toString()}`)
  }

  const handleHotelSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams({ q: hotelLoc.trim() })
    if (checkIn) p.set("checkin", fmt(checkIn))
    if (checkOut) p.set("checkout", fmt(checkOut))
    p.set("guests", hotelGuests)
    router.push(`/hotels?${p.toString()}`)
  }

  const handleTourSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(`/tours?q=${encodeURIComponent(tourLoc.trim())}`)
  }

  const handlePackageSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(`/packages?q=${encodeURIComponent(pkgLoc.trim())}`)
  }

  return (
    <section id="hero-search" className="relative flex min-h-[560px] items-center justify-center overflow-hidden bg-gradient-to-b from-[#FFF1E4] via-[#FFF8F1] to-[#FFECD9] py-14 px-4 sm:py-16 sm:px-6 lg:px-8">

      <div className="relative z-10 w-full max-w-5xl mx-auto text-center">

        <div className="inline-flex items-center gap-2 rounded-md border border-[#EA580C]/25 bg-white/50 px-3 py-1 text-xs font-medium uppercase tracking-wider text-[#EA580C] backdrop-blur-sm mb-6">
          <Sparkles className="size-3.5" /> Premium Corporate &amp; Leisure Travel
        </div>

        {/* H1 Headline — mask-reveal wipe (hero only, not cards) */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#3B2317] tracking-[-0.02em] leading-[1.15] max-w-4xl mx-auto mb-4">
          <span className="block overflow-hidden pb-1">
            <span className="mask-line">
              Elevate Your Journey With <br className="hidden sm:inline" />
            </span>
          </span>
          <span className="block overflow-hidden pb-1">
            <span
              className="mask-line bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#C2410C] bg-clip-text text-transparent"
              style={{ "--mask-delay": "180ms" } as React.CSSProperties}
            >
              World-Class Luxury Travel
            </span>
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#6B4A35] max-w-2xl mx-auto mb-8 font-normal leading-relaxed">
          Book executive flights, 5-star hotels, curated tours and holiday packages with 24/7 dedicated concierge.
        </p>

        {/* Main Search Card */}
        <div className="border-y border-[#EA580C]/20 bg-white/60 p-4 text-left backdrop-blur-sm sm:p-5">

          <PageTabs
            value={mode}
            onValueChange={setMode}
            items={[
              { value: "flights", label: "Flights", icon: Plane },
              { value: "hotels", label: "Hotels", icon: Building2 },
              { value: "tours", label: "Tours", icon: Compass },
              { value: "packages", label: "Packages", icon: Package },
            ]}
          >

          {/* FLIGHTS */}
          <TabsContent value="flights" className="mt-4 outline-none">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <div className="flex items-center gap-5 text-[13px] font-medium text-slate-600">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="triptype"
                    checked={tripType === "round"}
                    onChange={() => setTripType("round")}
                    className="accent-[#EA580C]"
                  />
                  Round Trip
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="triptype"
                    checked={tripType === "oneway"}
                    onChange={() => setTripType("oneway")}
                    className="accent-[#EA580C]"
                  />
                  One Way
                </label>
              </div>
              <span className="hidden items-center gap-1.5 text-xs font-medium text-[#EA580C] sm:flex">
                <Check className="size-3.5" /> Free cancellation within 24h
              </span>
            </div>

            <form onSubmit={handleFlightSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-12">
              <div className="sm:col-span-1 md:col-span-2">
                <label htmlFor="flight-from" className={FIELD_LABEL}>From</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A6A55]" />
                  <Input
                    id="flight-from"
                    value={flightFrom}
                    onChange={(e) => setFlightFrom(e.target.value)}
                    className={FIELD_INPUT}
                    placeholder="City or airport"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-1 md:col-span-2">
                <label htmlFor="flight-to" className={FIELD_LABEL}>To</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-orange-500" />
                  <Input
                    id="flight-to"
                    value={flightTo}
                    onChange={(e) => setFlightTo(e.target.value)}
                    className={FIELD_INPUT}
                    placeholder="City or airport"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-1 md:col-span-2">
                <span className={FIELD_LABEL}>Departure</span>
                <Popover>
                  <PopoverTrigger className={FIELD_TRIGGER + " inline-flex items-center gap-2 outline-none"}>
                    <CalendarIcon className="size-4 shrink-0 text-[#8A6A55]" />
                    <span className="truncate">{departDate ? departDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Select date"}</span>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white" align="start">
                    <Calendar mode="single" selected={departDate} onSelect={(d) => setDepartDate(d)} />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="sm:col-span-1 md:col-span-2">
                <span className={FIELD_LABEL}>Return</span>
                <Popover>
                  <PopoverTrigger disabled={tripType === "oneway"} className={FIELD_TRIGGER + " inline-flex items-center gap-2 outline-none disabled:opacity-50 disabled:cursor-not-allowed"}>
                    <CalendarIcon className="size-4 shrink-0 text-[#8A6A55]" />
                    <span className="truncate">{tripType === "oneway" ? "N/A" : returnDate ? returnDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Select date"}</span>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white" align="start">
                    <Calendar mode="single" selected={returnDate} onSelect={(d) => setReturnDate(d)} />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="sm:col-span-2 md:col-span-4">
                <span className={FIELD_LABEL}>Travelers &amp; Class</span>
                <Select value={passengers} onValueChange={(val) => val && setPassengers(val)}>
                  <SelectTrigger className={FIELD_TRIGGER + " pr-2"}>
                    <Users className="size-4 shrink-0 text-[#8A6A55]" />
                    <SelectValue placeholder="Travelers" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="1 Adult, Economy">1 Adult, Economy</SelectItem>
                    <SelectItem value="2 Adults, Business Class">2 Adults, Business</SelectItem>
                    <SelectItem value="2 Adults, First Class">2 Adults, First</SelectItem>
                    <SelectItem value="Family (2+2), Economy">Family (2+2), Economy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-12">
                <Button type="submit" className="h-11 w-full rounded-lg bg-[#EA580C] text-sm font-medium text-white hover:bg-[#C2410C]">
                  <Search className="size-4" data-icon="inline-start" />
                  Search flights
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* HOTELS */}
          <TabsContent value="hotels" className="mt-4 outline-none">
            <form onSubmit={handleHotelSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-12">
              <div className="md:col-span-4">
                <label htmlFor="hotel-loc" className={FIELD_LABEL}>Destination / Hotel</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A6A55]" />
                  <Input
                    id="hotel-loc"
                    value={hotelLoc}
                    onChange={(e) => setHotelLoc(e.target.value)}
                    className={FIELD_INPUT}
                    placeholder="City or hotel name"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-1 md:col-span-2">
                <span className={FIELD_LABEL}>Check-in</span>
                <Popover>
                  <PopoverTrigger className={FIELD_TRIGGER + " inline-flex items-center gap-2 outline-none"}>
                    <CalendarIcon className="size-4 shrink-0 text-[#8A6A55]" />
                    <span className="truncate">{checkIn ? checkIn.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Select date"}</span>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white" align="start">
                    <Calendar mode="single" selected={checkIn} onSelect={(d) => setCheckIn(d)} />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="sm:col-span-1 md:col-span-2">
                <span className={FIELD_LABEL}>Check-out</span>
                <Popover>
                  <PopoverTrigger className={FIELD_TRIGGER + " inline-flex items-center gap-2 outline-none"}>
                    <CalendarIcon className="size-4 shrink-0 text-[#8A6A55]" />
                    <span className="truncate">{checkOut ? checkOut.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Select date"}</span>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white" align="start">
                    <Calendar mode="single" selected={checkOut} onSelect={(d) => setCheckOut(d)} />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="md:col-span-4">
                <span className={FIELD_LABEL}>Guests &amp; Rooms</span>
                <Select value={hotelGuests} onValueChange={(val) => val && setHotelGuests(val)}>
                  <SelectTrigger className={FIELD_TRIGGER + " pr-2"}>
                    <Users className="size-4 shrink-0 text-[#8A6A55]" />
                    <SelectValue placeholder="Guests" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="1 Guest, 1 Room">1 Guest, 1 Room</SelectItem>
                    <SelectItem value="2 Guests, 1 Room">2 Guests, 1 Room</SelectItem>
                    <SelectItem value="4 Guests, 2 Rooms">4 Guests, 2 Rooms</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-12">
                <Button type="submit" className="h-11 w-full rounded-lg bg-[#EA580C] text-sm font-medium text-white hover:bg-[#C2410C]">
                  <Building2 className="size-4" data-icon="inline-start" />
                  Search 5-star hotels
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TOURS */}
          <TabsContent value="tours" className="mt-4 outline-none">
            <form onSubmit={handleTourSearch} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-12">
                <label htmlFor="tour-loc" className={FIELD_LABEL}>City or Tour Experience</label>
                <div className="relative">
                  <Compass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A6A55]" />
                  <Input
                    id="tour-loc"
                    value={tourLoc}
                    onChange={(e) => setTourLoc(e.target.value)}
                    className={FIELD_INPUT}
                    placeholder="City or experience, e.g. Dubai desert safari"
                    required
                  />
                </div>
              </div>
              <div className="md:col-span-12">
                <Button type="submit" className="h-11 w-full rounded-lg bg-[#EA580C] text-sm font-medium text-white hover:bg-[#C2410C]">
                  <Compass className="size-4" data-icon="inline-start" />
                  Find guided tours
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* PACKAGES */}
          <TabsContent value="packages" className="mt-4 outline-none">
            <form onSubmit={handlePackageSearch} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-12">
                <label htmlFor="pkg-loc" className={FIELD_LABEL}>Dream Destination</label>
                <div className="relative">
                  <Package className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A6A55]" />
                  <Input
                    id="pkg-loc"
                    value={pkgLoc}
                    onChange={(e) => setPkgLoc(e.target.value)}
                    className={FIELD_INPUT}
                    placeholder="Destination, e.g. Maldives"
                    required
                  />
                </div>
              </div>
              <div className="md:col-span-12">
                <Button type="submit" className="h-11 w-full rounded-lg bg-[#EA580C] text-sm font-medium text-white hover:bg-[#C2410C]">
                  <Package className="size-4" data-icon="inline-start" />
                  Search holiday packages
                </Button>
              </div>
            </form>
          </TabsContent>

        </PageTabs>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-[#8A6A55] sm:gap-8">
          <span className="flex items-center gap-1.5"><Check className="size-3.5 text-[#EA580C]" /> Best Price Guarantee</span>
          <span className="flex items-center gap-1.5"><Check className="size-3.5 text-[#EA580C]" /> 24/7 Dedicated Support</span>
          <span className="flex items-center gap-1.5"><Check className="size-3.5 text-[#EA580C]" /> Flexible Cancellations</span>
          <span className="flex items-center gap-1.5"><Check className="size-3.5 text-[#EA580C]" /> Bank-Grade SSL Payment</span>
        </div>

      </div>
    </section>
  )
}
