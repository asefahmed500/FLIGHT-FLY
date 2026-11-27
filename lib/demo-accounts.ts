// Public demo credentials for this preview app. Intentionally shown on the
// sign-in page so reviewers can try both roles without creating accounts.
export interface DemoAccount {
  id: string
  label: string
  email: string
  password: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "admin",
    label: "Admin demo",
    email: "admin@flightfly.com",
    password: "Admin@12345",
  },
  {
    id: "customer",
    label: "Customer demo",
    email: "asef@gmail.com",
    password: "asef123456",
  },
]
