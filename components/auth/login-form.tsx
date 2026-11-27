"use client"

import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"
import { GoogleButton } from "@/components/auth/google-button"
import { DemoAccountSelect } from "@/components/auth/demo-accounts"

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { signInWithEmail } = useAuth()
  const [successMsg, setSuccessMsg] = useState("")
  const [authError, setAuthError] = useState("")

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const finish = (message: string) => {
    setSuccessMsg(message)
    setTimeout(() => {
      setSuccessMsg("")
      onSuccess()
    }, 900)
  }

  const onSubmit = async (data: LoginFormValues) => {
    setAuthError("")
    try {
      await signInWithEmail(data.email, data.password)
      finish(`Welcome back! Signed in as ${data.email}`)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Failed to sign in. Please check your credentials.")
    }
  }

  return (
    <div>
      {authError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-center text-xs font-medium text-rose-600">
          {authError}
        </div>
      )}

      {successMsg ? (
        <p className="py-6 text-center text-sm font-medium text-emerald-600">{successMsg}</p>
      ) : (
        <>
          <div className="mb-5">
            <DemoAccountSelect
              onPick={(email, password) => {
                form.setValue("email", email, { shouldValidate: true })
                form.setValue("password", password, { shouldValidate: true })
              }}
            />
          </div>

          <GoogleButton
            onSuccess={() => finish("Signed in with Google!")}
            onError={setAuthError}
          />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-slate-600">
                Email
              </Label>
              <Input
                id="login-email"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                aria-invalid={!!form.formState.errors.email}
                aria-describedby={form.formState.errors.email ? "login-email-error" : undefined}
                {...form.register("email")}
                className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
              />
              {form.formState.errors.email && (
                <p id="login-email-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-pass" className="text-xs font-medium text-slate-600">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#EA580C] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-pass"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                aria-invalid={!!form.formState.errors.password}
                aria-describedby={form.formState.errors.password ? "login-pass-error" : undefined}
                {...form.register("password")}
                className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
              />
              {form.formState.errors.password && (
                <p id="login-pass-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="h-11 w-full bg-[#111111] text-sm font-medium text-white hover:bg-[#EA580C]"
            >
              {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
              <ArrowRight className="size-4" data-icon="inline-end" />
            </Button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            New to FlightFly?{" "}
            <Link href="/register" className="font-medium text-[#EA580C] hover:underline">
              Create an account
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
