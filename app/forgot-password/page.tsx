"use client"

import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password reset"
      title={
        <>
          Reset your{" "}
          <span className="font-display font-normal italic">password</span>
        </>
      }
      subtitle="Enter your email and we'll send you a secure reset link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
