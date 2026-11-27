"use client"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

const ICON_PROPS = { "data-icon": "inline-start" } as const

export interface PageTabItem {
  value: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
}

interface PageTabsProps {
  value: string
  onValueChange: (value: string) => void
  items: PageTabItem[]
  /** Rendered inside the Tabs root — e.g. TabsContent panels. */
  children?: React.ReactNode
  className?: string
  size?: "sm" | "lg"
}

/**
 * Single shared tab-row used for page-level and section-level navigation.
 * One visual language everywhere: compact pill row, subtle white active
 * state, horizontal scroll on narrow screens (never wraps mid-row).
 */
export function PageTabs({ value, onValueChange, items, children, className, size = "sm" }: PageTabsProps) {
  return (
    <Tabs value={value} onValueChange={onValueChange}>
      <TabsList
        className={cn(
          "no-scrollbar flex h-auto w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-200/70 p-1",
          className
        )}
      >
        {items.map((item) => {
          const Icon = item.icon
          return (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className={cn(
                "h-auto flex-none whitespace-nowrap rounded-md font-medium text-slate-600 hover:text-slate-900 data-active:bg-white data-active:text-[#111111] data-active:shadow-sm",
                size === "sm" ? "px-3 py-1.5 text-xs" : "gap-2 px-4 py-2.5 text-sm"
              )}
            >
              {Icon && <Icon className={size === "sm" ? "size-3.5" : "size-4"} {...ICON_PROPS} />}
              {item.label}
            </TabsTrigger>
          )
        })}
      </TabsList>
      {children}
    </Tabs>
  )
}
