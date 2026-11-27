import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { HomeBanner } from "@/components/home-banner"
import { HomeDeals } from "@/components/home-deals"
import {
  HomeDestinations,
  HomeQuickNav,
  HomeQuote,
  HomeStats,
  HomeSteps,
} from "@/components/home-extras"

const chapters = [
  {
    href: "/flights",
    index: "01",
    title: "Flights, without the noise",
    text: "Nonstop and connecting fares on the world's leading carriers, with a clear view of what is included before you book.",
    cta: "Explore flights",
    image:
      "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=1200&auto=format&fit=crop",
  },
  {
    href: "/hotels",
    index: "02",
    title: "Places worth staying",
    text: "Handpicked rooms, quiet resorts and city addresses chosen for their character rather than their star rating.",
    cta: "Explore stays",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop",
  },
  {
    href: "/tickets",
    index: "03",
    title: "The moments around it",
    text: "Skip-the-line entries, small-group tours and local experiences that give a trip its shape.",
    cta: "Explore experiences",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=1200&auto=format&fit=crop",
  },
]

const notes = [
  {
    label: "One place",
    text: "Flights, stays, visas and tickets together, on a single itinerary.",
  },
  {
    label: "Real support",
    text: "A dedicated concierge reachable before, during and after the trip.",
  },
  {
    label: "Clear pricing",
    text: "The price you see is the price you pay. No surprise at checkout.",
  },
]

export function HomeEditorial() {
  return (
    <>
      <section className="px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="mx-auto max-w-6xl">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">
            A quieter way to travel
          </p>
          <h2 className="mt-5 max-w-3xl text-3xl leading-[1.15] text-[#3B2317] sm:text-5xl">
            Go further, with less noise.
          </h2>
          <div className="mt-10 grid gap-8 border-t border-[#EA580C]/20 pt-6 sm:grid-cols-2">
            <p className="max-w-lg text-sm leading-relaxed text-[#6B4A35]">
              FlightFly brings the pieces of a journey into one calm place — a fair fare, a good
              room, the details taken care of, and someone to call when plans change.
            </p>
            <div className="flex flex-wrap items-start gap-x-8 gap-y-3 text-sm">
              {[
                { href: "/flights", label: "Flights" },
                { href: "/hotels", label: "Hotels" },
                { href: "/tours", label: "Tours" },
                { href: "/deals", label: "Deals" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-1 text-[#EA580C] transition-colors hover:text-[#C2410C]"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <HomeSteps />

      <section className="mx-auto max-w-6xl space-y-4 px-4 sm:px-6 lg:px-8">
        {chapters.map((chapter) => (
          <article
            key={chapter.href}
            className="group grid gap-5 rounded-xl bg-white/70 p-5 shadow-sm md:grid-cols-[48px_1fr_340px] md:items-center md:gap-8 md:p-6"
          >
            <span className="text-xs tracking-[0.2em] text-[#EA580C]">{chapter.index}</span>
            <div>
              <h3 className="text-2xl leading-tight text-[#3B2317] sm:text-3xl">
                {chapter.title}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#6B4A35]">
                {chapter.text}
              </p>
              <Link
                href={chapter.href}
                className="mt-5 inline-flex items-center gap-1.5 text-sm text-[#EA580C] transition-colors hover:text-[#C2410C]"
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
                {chapter.cta}
              </Link>
            </div>
            <Link
              href={chapter.href}
              aria-label={chapter.cta}
              className="block h-40 overflow-hidden rounded-lg bg-gradient-to-br from-[#FFE7D0] to-[#FFD9B5] md:h-36"
            >
              <img
                src={chapter.image}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
              />
            </Link>
          </article>
        ))}
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 border-t border-[#EA580C]/15 pt-8 md:grid-cols-3">
          {notes.map((note) => (
            <div key={note.label}>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                {note.label}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#6B4A35]">{note.text}</p>
            </div>
          ))}
        </div>
      </section>

      <HomeStats />

      <HomeQuickNav />

      <HomeBanner
        tone="warm"
        label="Visa & entry"
        text="Paperwork, appointments and follow-up handled by our in-house team."
        href="/visa"
        cta="Explore visa services"
      />

      <HomeDeals />

      <HomeDestinations />

      <HomeQuote />

      <section className="ff-orange-gradient">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl leading-tight text-[#3B2317] sm:text-4xl">
            Where would you like to go?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#6B3410]">
            Start with a search. We will take care of the rest, one detail at a time.
          </p>
          <Link
            href="/flights"
            className="mt-8 inline-flex h-11 items-center gap-2 border border-[#3B2317]/30 px-6 text-sm text-[#3B2317] transition-colors hover:bg-white/40"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
            Start searching
          </Link>
        </div>
      </section>
    </>
  )
}
