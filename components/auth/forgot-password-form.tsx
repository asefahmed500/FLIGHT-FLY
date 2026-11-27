"use client"

import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"

const forgotSchema = z.object({
  email: z.string().min(1, "Email is required").email("Please enter a valid email address"),
})

type ForgotFormValues = z.infer<typeof forgotSchema>

export function ForgotPasswordForm() {
  const { resetPassword } = useAuth()
  const [sentTo, setSentTo] = useState("")
  const [authError, setAuthError] = useState("")

  const form = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  })

  const onSubmit = async (data: ForgotFormValues) => {
    setAuthError("")
    try {
      await resetPassword(data.email)
      setSentTo(data.email)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Failed to send reset email.")
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4 py-2 text-center">
        <CheckCircle2 className="mx-auto size-8 text-emerald-500" aria-hidden="true" />
        <p className="text-sm text-slate-600">
          Reset link sent to <span className="font-semibold text-slate-900">{sentTo}</span>. Check your inbox.
        </p>
        <Button
          render={<Link href="/login" />}
          variant="outline"
          className="h-11 w-full border-[#EA580C]/20 text-sm font-medium"
        >
          <ArrowLeft className="size-4" data-icon="inline-start" />
          Back to sign in
        </Button>
      </div>
    )
  }

  return (
    <div>
      {authError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-center text-xs font-medium text-rose-600">
          {authError}
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email" className="text-xs font-medium text-slate-600">
            Email
          </Label>
          <Input
            id="forgot-email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            aria-invalid={!!form.formState.errors.email}
            aria-describedby={form.formState.errors.email ? "forgot-email-error" : undefined}
            {...form.register("email")}
            className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
          />
          {form.formState.errors.email && (
            <p id="forgot-email-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.email.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-11 w-full bg-[#111111] text-sm font-medium text-white hover:bg-[#EA580C]"
        >
          {form.formState.isSubmitting ? "Sending…" : "Send reset link"}
        </Button>
      </form>

      <p className="mt-5 border-t border-slate-100 pt-4 text-center">
        <Link href="/login" className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#EA580C]">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
