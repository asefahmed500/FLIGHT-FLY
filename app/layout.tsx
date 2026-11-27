import { Geist, Geist_Mono, Instrument_Serif, Inter } from "next/font/google"

import "./globals.css"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/lib/auth-context"
import { BookingProvider } from "@/components/booking-provider"
import { Chatbot } from "@/components/chatbot"
import { cn } from "@/lib/utils"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
})

export const metadata = {
  title: "FlightFly | Luxury Travel, Flights, Hotels & Experiences",
  description: "Book premium flights, 5-star handpicked hotels, executive car rentals, luxury cruises, and holiday packages with FlightFly.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased scroll-smooth",
        inter.variable,
        geist.variable,
        geistMono.variable,
        instrumentSerif.variable,
        "font-sans"
      )}
    >
      <body className="min-h-screen bg-transparent text-[#3B2317] selection:bg-[#F97316] selection:text-white">
        <AuthProvider>
          <TooltipProvider>
            {children}
            <BookingProvider />
            <Chatbot />
          </TooltipProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
