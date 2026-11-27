import dotenv from "dotenv"
import path from "node:path"

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") })

const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY

export async function getIdToken(email: string, password: string): Promise<string> {
  if (!API_KEY) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not configured")
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  )
  const data = (await res.json()) as { idToken?: string; error?: { message?: string } }
  if (!res.ok || !data.idToken) {
    throw new Error(`Firebase sign-in failed: ${data.error?.message || res.status}`)
  }
  return data.idToken
}

export const CREDENTIALS = {
  admin: { email: "admin@flightfly.com", password: "Admin@12345" },
  customer: { email: "asef@gmail.com", password: "asef123456" },
} as const

export async function signUpFirebaseUser(email: string, password: string, displayName: string) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, displayName, returnSecureToken: true }),
    }
  )
  const data = (await res.json()) as { idToken?: string; localId?: string; error?: { message?: string } }
  if (!res.ok || !data.idToken) throw new Error(`Firebase signup failed: ${data.error?.message || res.status}`)
  return { idToken: data.idToken, uid: data.localId! }
}

export async function deleteFirebaseUser(idToken: string) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  )
  const data = (await res.json()) as { error?: { message?: string } }
  if (!res.ok) throw new Error(`Firebase delete failed: ${data.error?.message || res.status}`)
}
