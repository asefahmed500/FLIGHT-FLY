"use client"

import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"
import { Spinner } from "@/components/ui/spinner"

function LoginInner() {
  const { user, role, loading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")

  // Legacy /login?tab=… links keep working via the split auth pages.
  useEffect(() => {
    if (tabParam === "signup") router.replace("/register")
    else if (tabParam === "forgot") router.replace("/forgot-password")
  }, [tabParam, router])

  useEffect(() => {
    if (loading) return
    if (user) {
      router.replace(role === "admin" ? "/admin" : "/dashboard")
    }
  }, [user, role, loading, router])

  if (loading || user) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#FAFAFA]">
        <Spinner className="size-8 text-[#EA580C]" />
      </div>
    )
  }

  return (
    <AuthShell
      eyebrow="Member sign in"
      title={
        <>
          Welcome{" "}
          <span className="font-display font-normal italic">back</span>
        </>
      }
      subtitle="Sign in to manage your bookings, passes and favorites."
    >
      <LoginForm onSuccess={() => router.replace(role === "admin" ? "/admin" : "/dashboard")} />
    </AuthShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-[#FAFAFA]">
          <Spinner className="size-8 text-[#EA580C]" />
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  )
}
