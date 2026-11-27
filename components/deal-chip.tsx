import { Flame } from "lucide-react"

export function DealChip({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md bg-[#F97316] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white ${className}`}
    >
      <Flame className="h-3 w-3" /> Deal
    </span>
  )
}