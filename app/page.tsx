"use client"

import { Navbar } from "@/components/navbar"
import { HeroSearch } from "@/components/hero-search"
import { HomeBanner } from "@/components/home-banner"
import { HomeNewsletter, HomePromo } from "@/components/home-engagement"
import { HomeEditorial } from "@/components/home-editorial"
import { HomeRoute } from "@/components/home-route"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-transparent font-sans">
      <Navbar />
      <HeroSearch />
      <HomePromo />
      <HomeBanner
        label="Member offers"
        text="Up to 25% off selected business and first-class cabins this month."
        href="/deals"
        cta="See current offers"
      />
      <HomeEditorial />
      <HomeNewsletter />
      <HomeRoute />
      <Footer />
    </main>
  )
}
