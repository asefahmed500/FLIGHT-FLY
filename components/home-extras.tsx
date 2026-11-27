import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

const steps = [
  {
    number: "01",
    title: "Tell us where",
    text: "One search covers flights, rooms, tours and visas.",
  },
  {
    number: "02",
    title: "Choose your way",
    text: "Compare a short list of options, all clearly priced.",
  },
  {
    number: "03",
    title: "Go, knowing it's handled",
    text: "Your itinerary and concierge stay with you throughout.",
  },
]

const stats = [
  { value: "500+", label: "Airlines and partners" },
  { value: "120", label: "Destinations served" },
  { value: "24/7", label: "Concierge support" },
  { value: "1", label: "Itinerary, start to finish" },
]

const destinations = [
  {
    city: "Dubai",
    country: "United Arab Emirates",
    href: "/hotels?q=Dubai",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=800&auto=format&fit=crop",
  },
  {
    city: "Paris",
    country: "France",
    href: "/flights?q=Paris",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=800&auto=format&fit=crop",
  },
  {
    city: "Tokyo",
    country: "Japan",
    href: "/flights?q=Tokyo",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?q=80&w=800&auto=format&fit=crop",
  },
  {
    city: "Maldives",
    country: "Indian Ocean",
    href: "/packages?q=Maldives",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?q=80&w=800&auto=format&fit=crop",
  },
]

export function HomeSteps() {
  return (
    <section className="bg-gradient-to-r from-[#FFF6EC] via-[#FFECD9] to-[#FFF6EC] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl leading-tight text-[#3B2317] sm:text-3xl">
          From idea to takeoff.
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-[#EA580C]/25 bg-white/75 p-5"
            >
              <span className="text-3xl leading-none text-[#EA580C]/45">{step.number}</span>
              <h3 className="mt-3 text-base text-[#3B2317]">{step.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#6B4A35]">{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomeStats() {
  return (
    <section className="bg-gradient-to-b from-transparent via-[#FFF4E8] to-transparent px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">
          At a glance
        </p>
        <div className="mt-8 grid grid-cols-2 gap-8 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="text-4xl leading-none text-[#EA580C] sm:text-5xl">
                {stat.value}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#6B4A35]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomeQuickNav() {
  const links = [
    { href: "/flights", label: "Flights" },
    { href: "/hotels", label: "Hotels" },
    { href: "/tours", label: "Tours" },
    { href: "/tickets", label: "Tickets" },
    { href: "/visa", label: "Visas" },
    { href: "/deals", label: "Deals" },
  ]

  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <span className="text-[11px] uppercase tracking-[0.2em] text-[#8A6A55]">
          Keep exploring
        </span>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-sm text-[#EA580C] transition-colors hover:text-[#C2410C]"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </section>
  )
}

export function HomeDestinations() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">
            Places on our minds
          </p>
          <h2 className="mt-4 text-3xl leading-tight text-[#3B2317] sm:text-4xl">
            Somewhere worth going.
          </h2>
        </div>
        <Link
          href="/hotels"
          className="inline-flex items-center gap-1.5 text-sm text-[#EA580C] transition-colors hover:text-[#C2410C]"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          Browse stays
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {destinations.map((place) => (
          <Link
            key={place.city}
            href={place.href}
            className="group relative block aspect-[3/4] overflow-hidden bg-gradient-to-br from-[#FFE7D0] to-[#FFD9B5]"
          >
            <img
              src={place.image}
              alt={place.city}
              loading="lazy"
              className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-[#3B2317]/75 via-transparent to-transparent" />
            <ArrowUpRight
              className="absolute right-3 top-3 size-4 text-white opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
            <span className="absolute inset-x-0 bottom-0 p-4">
              <span className="block text-lg leading-tight text-white">{place.city}</span>
              <span className="mt-1 block text-[10px] uppercase tracking-wider text-white/70">
                {place.country}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function HomeQuote() {
  return (
    <section className="px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <p className="font-display text-3xl leading-snug text-[#3B2317] italic sm:text-4xl">
          “They handled the details I didn&apos;t even know I needed to think about. I just
          turned up and enjoyed it.”
        </p>
        <span className="mt-6 h-px w-16 bg-[#EA580C]/50" aria-hidden="true" />
        <p className="mt-4 font-display text-lg text-[#EA580C] italic">A. Rahman</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#8A6A55]">
          Dubai to Tokyo
        </p>
      </div>
    </section>
  )
}
