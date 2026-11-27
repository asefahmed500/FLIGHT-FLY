"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useDeals } from "@/lib/firestore-data"
import { useBookingStore } from "@/lib/stores/booking-store"
import type { BookingItemType } from "@/lib/types"

function dealType(category: string): BookingItemType {
  switch (category) {
    case "flights":
      return "flight"
    case "hotels":
      return "hotel"
    case "tours":
      return "tour"
    case "visa":
      return "visa"
    case "tickets":
      return "ticket"
    default:
      return "package"
  }
}

export function HomeDeals() {
  const { deals, loading } = useDeals()
  const featured = deals.slice(0, 3)

  if (loading || featured.length === 0) return null

  return (
    <section
      id="featured-deals"
      className="bg-gradient-to-b from-[#FFF6EC] via-[#FFF9F3] to-transparent px-4 pb-16 pt-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">
              Selected offers
            </p>
            <h2 className="mt-4 text-3xl leading-tight text-[#3B2317] sm:text-4xl">
              A few good reasons to go.
            </h2>
          </div>
          <Link
            href="/deals"
            className="inline-flex items-center gap-1.5 text-sm text-[#EA580C] transition-colors hover:text-[#C2410C]"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
            See all deals
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((deal) => (
            <Card key={deal.id} className="group">
              <Link
                href={`/deals/${deal.id}`}
                className="block h-28 overflow-hidden bg-gradient-to-br from-[#FFE7D0] to-[#FFD9B5]"
              >
                <img
                  src={deal.image || undefined}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                />
              </Link>
              <CardHeader>
                <CardTitle className="text-lg text-[#3B2317]">
                  <Link href={`/deals/${deal.id}`} className="hover:text-[#EA580C]">
                    {deal.title}
                  </Link>
                </CardTitle>
                <CardAction>
                  <Badge variant="secondary" className="text-[10px] text-[#EA580C]">
                    {deal.badge}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <Badge variant="outline" className="w-fit text-[10px] uppercase tracking-wider">
                  {deal.category}
                </Badge>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-[#8A6A55] line-through">{deal.originalPrice}</span>
                  <span className="text-base text-[#EA580C]">{deal.discountPrice}</span>
                </div>
              </CardContent>
              <CardFooter className="justify-between gap-2">
                <Button render={<Link href={`/deals/${deal.id}`} />} variant="link" className="h-10 px-0 text-sm text-[#EA580C]">
                  <ArrowUpRight data-icon="inline-start" />
                  View details
                </Button>
                <Button
                  variant="link"
                  className="h-10 px-0 text-sm text-[#3B2317]"
                  onClick={() =>
                    useBookingStore.getState().openBooking({
                      itemId: deal.id,
                      title: deal.title,
                      subtitle: deal.subtitle,
                      price: deal.discountPrice,
                      rating: deal.rating,
                      type: dealType(deal.category),
                    })
                  }
                >
                  Book now
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
