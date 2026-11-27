"use client"

import Link from "next/link"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ShieldCheck, KeyRound, CheckCircle2, ArrowRight } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useUsers } from "@/lib/app-data"

export default function AdminSecurityPage() {
  const { user, profile, resetPassword } = useAuth()
  const { users, loading } = useUsers(user)
  const [sending, setSending] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [error, setError] = useState("")

  const admins = users.filter((u) => u.role === "admin")

  const sendReset = async () => {
    if (!user?.email) return
    setSending(true)
    setError("")
    try {
      await resetPassword(user.email)
      setResetSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send the reset link.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">Security &amp; Access</h1>
        <p className="text-sm text-muted-foreground">Live view of who holds admin access and how to secure your account.</p>
      </div>

      {/* Your session */}
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[#EA580C]" /> Your admin session
          </CardTitle>
          <CardDescription>Signed in via Firebase Auth — role resolved from PostgreSQL or the admin allowlist.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Name</p>
              <p className="text-sm font-medium">{profile?.displayName ?? "—"}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Email</p>
              <p className="text-sm font-medium">{user?.email}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Role</p>
              <Badge variant="secondary" className="mt-1 bg-orange-500 text-slate-950">admin</Badge>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Account ID</p>
              <p className="font-mono text-[11px] leading-6 text-slate-600">{user?.uid}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            {resetSent ? (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-600">
                <CheckCircle2 className="size-4" /> Reset link sent to {user?.email}. It expires shortly — check your inbox.
              </p>
            ) : (
              <>
                <p className="mb-2 text-xs text-muted-foreground">Credential compromised or lost? Send a password reset link to your own inbox.</p>
                <Button size="sm" variant="outline" onClick={sendReset} disabled={sending}>
                  <KeyRound data-icon="inline-start" />
                  {sending ? "Sending…" : "Send password reset link"}
                </Button>
                {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Live admin list */}
      <Card className="rounded-lg">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Admin accounts</CardTitle>
            <CardDescription>{loading ? "Syncing…" : `${admins.length} admin(s) in the database`}</CardDescription>
          </div>
          <Button render={<Link href="/admin/users?role=admin" />} size="sm" variant="outline">
            Manage roles <ArrowRight className="size-3.5" data-icon="inline-end" />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="overflow-x-auto">\n            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">{admin.displayName ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{admin.email}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {admin.createdAt
                        ? new Date(admin.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>\n            </div>
          )}
        </CardContent>
      </Card>

      {/* What is enforced — factual reference, not live data */}
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>What is enforced — and where</CardTitle>
          <CardDescription>Server-side controls, not hidden UI buttons.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2 text-sm text-slate-700">
            <li>• Every API mutation verifies the Firebase ID token — unauthenticated requests get a 401.</li>
            <li>• Admin-only routes resolve your effective role (allowlist email or <code className="rounded bg-muted px-1">User.role</code>) before serving data — customers get a 403.</li>
            <li>• Customers can only cancel their own pending bookings; approvals, rejections and cancellations require admin authority.</li>
            <li>• Passwords and sessions are owned by Firebase Auth; this application never handles your password.</li>
            <li>• Live landing content (<code className="rounded bg-muted px-1">catalog</code>, <code className="rounded bg-muted px-1">deals</code>) can only be written by allowlisted admin emails per <code className="rounded bg-muted px-1">firestore.rules</code>.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
