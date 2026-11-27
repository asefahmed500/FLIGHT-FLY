"use client"

import { useState } from "react"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts"

interface DemoAccountSelectProps {
  onPick: (email: string, password: string) => void
}

/**
 * Dropdown listing the shared demo accounts. Picking one pre-fills the
 * credentials so reviewers can sign in as admin or customer instantly.
 */
export function DemoAccountSelect({ onPick }: DemoAccountSelectProps) {
  const [value, setValue] = useState("")

  return (
    <div className="space-y-1.5">
      <Label htmlFor="demo-account" className="text-xs font-medium text-slate-600">
        Demo account
      </Label>
      <Select
        value={value}
        onValueChange={(v) => {
          if (!v) return
          setValue(v)
          const account = DEMO_ACCOUNTS.find((a) => a.email === v)
          if (account) onPick(account.email, account.password)
        }}
      >
        <SelectTrigger id="demo-account" className="h-10 w-full border-[#EA580C]/20 bg-white text-sm">
          <SelectValue placeholder="Quick-fill a demo account" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Preview roles</SelectLabel>
            {DEMO_ACCOUNTS.map((account) => (
              <SelectItem key={account.id} value={account.email}>
                {account.label} · {account.email}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <p className="text-[11px] leading-relaxed text-slate-400">
        Shared demo credentials for trying the app — pick one to fill the form.
      </p>
    </div>
  )
}
