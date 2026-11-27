"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { AuthShell } from "@/components/auth/auth-shell"
import { SignupForm } from "@/components/auth/signup-form"
import { Spinner } from "@/components/ui/spinner"

export default function RegisterPage() {
  const { user, role, loading } = useAuth()
  const router = useRouter()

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
      eyebrow="Create account"
      title={
        <>
          Start your{" "}
          <span className="font-display font-normal italic">journey</span>
        </>
      }
      subtitle="One account for bookings, passes and member deals."
    >
      <SignupForm onSuccess={() => router.replace(role === "admin" ? "/admin" : "/dashboard")} />
    </AuthShell>
  )
}
