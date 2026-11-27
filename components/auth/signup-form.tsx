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

const signupSchema = z.object({
  fullname: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().min(1, "Email is required").email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

type SignupFormValues = z.infer<typeof signupSchema>

export function SignupForm({ onSuccess }: { onSuccess: () => void }) {
  const { signUpWithEmail } = useAuth()
  const [successMsg, setSuccessMsg] = useState("")
  const [authError, setAuthError] = useState("")

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullname: "", email: "", password: "" },
  })

  const finish = (message: string) => {
    setSuccessMsg(message)
    setTimeout(() => {
      setSuccessMsg("")
      onSuccess()
    }, 900)
  }

  const onSubmit = async (data: SignupFormValues) => {
    setAuthError("")
    try {
      await signUpWithEmail(data.email, data.password, data.fullname)
      finish(`Account created for ${data.fullname}`)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Failed to create account. Please try again.")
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
          <GoogleButton
            onSuccess={() => finish("Signed in with Google!")}
            onError={setAuthError}
          />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="signup-name" className="text-xs font-medium text-slate-600">
                Full name
              </Label>
              <Input
                id="signup-name"
                type="text"
                placeholder="John Doe"
                autoComplete="name"
                aria-invalid={!!form.formState.errors.fullname}
                aria-describedby={form.formState.errors.fullname ? "signup-name-error" : undefined}
                {...form.register("fullname")}
                className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
              />
              {form.formState.errors.fullname && (
                <p id="signup-name-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.fullname.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email" className="text-xs font-medium text-slate-600">
                Email
              </Label>
              <Input
                id="signup-email"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                aria-invalid={!!form.formState.errors.email}
                aria-describedby={form.formState.errors.email ? "signup-email-error" : undefined}
                {...form.register("email")}
                className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
              />
              {form.formState.errors.email && (
                <p id="signup-email-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-pass" className="text-xs font-medium text-slate-600">
                Password
              </Label>
              <Input
                id="signup-pass"
                type="password"
                placeholder="Min 8 characters"
                autoComplete="new-password"
                aria-invalid={!!form.formState.errors.password}
                aria-describedby={form.formState.errors.password ? "signup-pass-error" : undefined}
                {...form.register("password")}
                className="h-11 border-[#EA580C]/20 text-sm focus:border-[#EA580C]"
              />
              {form.formState.errors.password && (
                <p id="signup-pass-error" role="alert" className="text-xs font-medium text-rose-500">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="h-11 w-full bg-[#EA580C] text-sm font-medium text-white hover:bg-[#111111]"
            >
              {form.formState.isSubmitting ? "Creating account…" : "Create account"}
              <ArrowRight className="size-4" data-icon="inline-end" />
            </Button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#EA580C] hover:underline">
              Sign in
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
