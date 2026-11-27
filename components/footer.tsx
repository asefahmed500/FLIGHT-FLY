"use client"

import { ShieldCheck, PhoneCall, Mail, MapPin, Lock } from "lucide-react"
import Link from "next/link"
import { FlightFlyMark } from "@/components/icons"

export function Footer() {
  return (
    <footer className="border-t border-[#EA580C]/20 bg-[#FFF6EC] text-[#6B4A35] text-sm">
      
      {/* Upper Footer Links Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Bio */}
          <div className="lg:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA580C] text-[#3B2317] transition-colors group-hover:bg-[#C2410C]">
                <FlightFlyMark className="h-6 w-6 transition-transform group-hover:scale-110" />
              </div>
              <span className="text-xl font-semibold text-[#3B2317] tracking-tight">
                FLIGHT<span className="text-[#EA580C]">FLY</span>
                <span className="ml-1 inline-block h-2 w-2 rounded-full bg-[#F97316]"></span>
              </span>
            </Link>

            <p className="text-xs text-[#8A6A55] leading-relaxed">
              FlightFly is a premier global corporate travel platform providing executive flight booking, luxury resorts, curated tours, and VIP concierge services.
            </p>

            <div className="pt-2 text-xs space-y-1.5 text-[#6B4A35]">
              <p className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-orange-400" /> +1 (800) 555-FLYFLY
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-orange-400" /> concierge@flightfly.com
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-orange-400" /> 500 Fifth Avenue, Suite 4200, NYC
              </p>
            </div>
          </div>

          {/* Column 2: Destinations */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B2317] mb-4">Top Destinations</h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link href="/flights" className="hover:text-[#EA580C] transition-colors">Business &amp; First Class Flights</Link></li>
              <li><Link href="/hotels/luxury-resorts" className="hover:text-[#EA580C] transition-colors">Luxury Resorts in Bali</Link></li>
              <li><Link href="/hotels" className="hover:text-[#EA580C] transition-colors">Dubai 5-Star Hotels</Link></li>
              <li><Link href="/flights/business-first" className="hover:text-[#EA580C] transition-colors">First Class to Tokyo</Link></li>
              <li><Link href="/hotels/corporate-suites" className="hover:text-[#EA580C] transition-colors">New York Executive Suites</Link></li>
              <li><Link href="/packages" className="hover:text-[#EA580C] transition-colors">Maldives Overwater Villas</Link></li>
            </ul>
          </div>

          {/* Column 3: Services */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B2317] mb-4">Travel Services</h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link href="/flights/private-charter" className="hover:text-[#EA580C] transition-colors">Private Helicopter &amp; Yacht Charter</Link></li>
              <li><Link href="/hotels/boutique-stays" className="hover:text-[#EA580C] transition-colors">Boutique &amp; Luxury Stays</Link></li>
              <li><Link href="/flights/business-first" className="hover:text-[#EA580C] transition-colors">Executive Cabin Bookings</Link></li>
              <li><Link href="/tours/group-escorted" className="hover:text-[#EA580C] transition-colors">Group &amp; Event Booking</Link></li>
              <li><Link href="/deals" className="hover:text-[#EA580C] transition-colors">Flash Deals &amp; Offers</Link></li>
              <li><Link href="/#app-newsletter" className="hover:text-[#EA580C] transition-colors">VIP Travel Digest</Link></li>
            </ul>
          </div>

          {/* Column 4: Customer Support */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B2317] mb-4">Customer Support</h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link href="/dashboard/bookings" className="hover:text-[#EA580C] transition-colors">Manage Your Reservation</Link></li>
              <li><Link href="/dashboard/bookings" className="hover:text-[#EA580C] transition-colors">Refund &amp; Cancellation Status</Link></li>
              <li><Link href="/visa" className="hover:text-[#EA580C] transition-colors">Visa &amp; Entry Requirements</Link></li>
              <li><Link href="/packages" className="hover:text-[#EA580C] transition-colors">Holiday Packages &amp; Insurance-Backed Trips</Link></li>
              <li><Link href="/terms" className="hover:text-[#EA580C] transition-colors">Booking Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-[#EA580C] transition-colors">Privacy &amp; Data Protection</Link></li>
            </ul>
          </div>

          {/* Column 5: Trust & Accreditations */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B2317] mb-4">Trust & Security</h4>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl border border-[#EA580C]/15 bg-white/60 flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0" />
                <div>
                  <span className="font-semibold text-[#3B2317] block">IATA Accredited</span>
                  <span className="text-[10px] text-[#8A6A55]">License # 91-284920</span>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-[#EA580C]/15 bg-white/60 flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="font-semibold text-[#3B2317] block">256-Bit SSL Secure</span>
                  <span className="text-[10px] text-[#8A6A55]">Bank-Grade Encryption</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Payment Provider & Trust Strip */}
      <div className="border-t border-[#EA580C]/15 bg-[#FFF1E4] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          
          <div className="flex flex-wrap items-center justify-center gap-3 text-[#8A6A55]">
            <span className="text-[#6B4A35] font-semibold">Accepted Payments:</span>
            <div className="flex flex-wrap items-center gap-3 text-[#6B4A35] font-semibold">
              <span className="border border-[#EA580C]/15 bg-white/60 px-2 py-1 rounded text-[10px]">VISA</span>
              <span className="border border-[#EA580C]/15 bg-white/60 px-2 py-1 rounded text-[10px]">MASTERCARD</span>
              <span className="border border-[#EA580C]/15 bg-white/60 px-2 py-1 rounded text-[10px]">AMEX</span>
              <span className="border border-[#EA580C]/15 bg-white/60 px-2 py-1 rounded text-[10px]">APPLE PAY</span>
              <span className="border border-[#EA580C]/15 bg-white/60 px-2 py-1 rounded text-[10px]">PAYPAL</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[#8A6A55]">
            <a href="/privacy" className="hover:text-[#EA580C] transition-colors">Privacy Policy</a>
            <span>•</span>
            <a href="/terms" className="hover:text-[#EA580C] transition-colors">Terms of Service</a>
            <span>•</span>
            <a href="/privacy" className="hover:text-[#EA580C] transition-colors">Cookie Settings</a>
          </div>

        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-[#EA580C]/15 py-4 text-center text-xs text-[#8A6A55]">
        <p>© {new Date().getFullYear()} FlightFly Travel Technologies Inc. All rights reserved.</p>
      </div>

    </footer>
  )
}
