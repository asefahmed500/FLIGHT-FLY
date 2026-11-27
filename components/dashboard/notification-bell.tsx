"use client"

import { useState } from "react"
import { Bell, Check, CheckCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/lib/auth-context"
import { useNotifications, markNotificationsRead } from "@/lib/app-data"
import { cn } from "@/lib/utils"

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function NotificationBell() {
  const { user } = useAuth()
  const { notifications, unreadCount, loading, error, refresh } = useNotifications(user)
  const [marking, setMarking] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)

  const markAll = async () => {
    if (!user || marking || unreadCount === 0) return
    setMarking(true)
    try {
      await markNotificationsRead(user, true)
      refresh()
    } finally {
      setMarking(false)
    }
  }

  const markOne = async (id: string) => {
    if (!user || markingId) return
    setMarkingId(id)
    try {
      await markNotificationsRead(user, false, id)
      refresh()
    } finally {
      setMarkingId(null)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={`Notifications (${unreadCount} unread)`} />
        }
      >
        <div className="relative">
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[9px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="p-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Notifications
          </span>
          {unreadCount > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                markAll()
              }}
              disabled={marking}
              className="flex items-center gap-1 text-[11px] font-medium text-[#EA580C] hover:underline disabled:opacity-50"
            >
              <CheckCheck className="size-3" /> Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />
        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col gap-2.5 px-3 py-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-3/4" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
              <p className="text-xs font-medium text-rose-600">Couldn&apos;t load notifications</p>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  refresh()
                }}
                className="text-[11px] font-medium text-[#EA580C] hover:underline"
              >
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              No notifications yet — booking updates land here.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "border-b border-slate-100 px-3 py-2.5 last:border-0",
                  !n.read && "bg-orange-50/60"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className={cn("text-xs leading-snug", n.read ? "font-medium text-slate-700" : "font-semibold text-[#111111]")}>
                    {n.title}
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-[10px] text-slate-400">{timeAgo(n.createdAt)}</span>
                    {!n.read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          markOne(n.id)
                        }}
                        disabled={markingId === n.id}
                        aria-label="Mark as read"
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#EA580C] disabled:opacity-50"
                      >
                        <Check className="size-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{n.body}</p>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}