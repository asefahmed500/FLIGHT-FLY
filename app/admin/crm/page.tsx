"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useCatalog, createCatalogItem, updateCatalogItem, deleteCatalogItem } from "@/lib/firestore-data"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { NativeSelect } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { TabsContent } from "@/components/ui/tabs"
import { PageTabs } from "@/components/page-tabs"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Pencil, Sticker, Ticket, MapPin, Compass, Quote, Sparkles, Flame, Star } from "lucide-react"
import { FEATURE_ICON_NAMES } from "@/lib/feature-icons"
import type { CatalogItem, CatalogKind } from "@/lib/types"

type FieldKey =
  | "title" | "subtitle" | "price" | "badge" | "rating" | "image"
  | "deal" | "originalPrice" | "country" | "reviews" | "location" | "duration" | "groupSize"
  | "role" | "verified" | "text" | "icon"

interface KindConfig {
  label: string
  icon: React.ComponentType<{ className?: string }>
  fields: FieldKey[]
  priceBadge?: boolean
  deal?: boolean
  hint: string
}

type EditableKind = Exclude<CatalogKind, "promo">

const TABS: Record<EditableKind, KindConfig> = {
  visa: { label: "Visa Services", icon: Sticker, fields: ["title", "subtitle", "price", "badge", "rating", "image"], priceBadge: true, deal: true, hint: "Visa services shown in the landing Visa section." },
  ticket: { label: "Tickets & Events", icon: Ticket, fields: ["title", "subtitle", "price", "badge", "rating", "image"], priceBadge: true, deal: true, hint: "Event & experience tickets shown in the Tickets section." },
  destination: { label: "Destinations", icon: MapPin, fields: ["title", "country", "subtitle", "price", "badge", "rating", "reviews", "image"], priceBadge: true, deal: true, hint: "Featured destination packages shown in the Destinations carousel." },
  tour: { label: "Tours", icon: Compass, fields: ["title", "subtitle", "location", "duration", "groupSize", "price", "badge", "rating", "reviews", "image"], priceBadge: true, deal: true, hint: "Guided tours shown in the Trending Tours carousel." },
  testimonial: { label: "Testimonials", icon: Quote, fields: ["title", "role", "verified", "text", "rating", "image"], hint: "Client reviews shown in the Trusted section." },
  feature: { label: "Why Choose Us", icon: Sparkles, fields: ["title", "subtitle", "icon"], hint: "Feature cards in the Why World Travelers Trust FlightFly section." },
}

const emptyForm = {
  title: "", subtitle: "", price: "", badge: "", rating: "5.0", image: "",
  deal: false, originalPrice: "",
  country: "", reviews: "", location: "", duration: "", groupSize: "",
  role: "", verified: "", text: "", icon: "shield",
}

const FIELD_LABELS: Record<FieldKey, { label: string; placeholder: string; type?: "number" | "textarea" }> = {
  title: { label: "Title *", placeholder: "Schengen Area Tourist Visa" },
  subtitle: { label: "Subtitle", placeholder: "Short one-line description shown on the card" },
  price: { label: "Price *", placeholder: "$220" },
  badge: { label: "Badge", placeholder: "Approval 5-7 Days" },
  rating: { label: "Rating (1–5)", placeholder: "5.0", type: "number" },
  image: { label: "Image URL", placeholder: "https://…" },
  deal: { label: "Mark as Deal", placeholder: "" },
  originalPrice: { label: "Original price (strikethrough)", placeholder: "$280" },
  country: { label: "Country / Region", placeholder: "France" },
  reviews: { label: "Reviews label", placeholder: "1,240 reviews" },
  location: { label: "Location", placeholder: "Dubai, UAE" },
  duration: { label: "Duration", placeholder: "6 Hours" },
  groupSize: { label: "Group size", placeholder: "Max 8 People" },
  role: { label: "Role / Title", placeholder: "VP of Marketing, TechScale" },
  verified: { label: "Verified label", placeholder: "Verified Corporate Account" },
  text: { label: "Testimonial copy", placeholder: "Write the customer quote…", type: "textarea" },
  icon: { label: "Icon", placeholder: "" },
}

function CrmInner() {
  const { catalog, loading } = useCatalog()
  const router = useRouter()
  const searchParams = useSearchParams()
  // Active section tab lives in the URL (?tab=destinations).
  const tabParam = searchParams.get("tab")
  const [tab, setTab] = useState<EditableKind>(
    tabParam && tabParam in TABS ? (tabParam as EditableKind) : "visa"
  )
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Back/forward navigation: re-sync the tab from the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      const kind = tabParam && tabParam in TABS ? (tabParam as EditableKind) : "visa"
      setTab((cur) => (cur === kind ? cur : kind))
    }, 0)
    return () => clearTimeout(t)
  }, [tabParam])

  const config = TABS[tab]
  const items = useMemo(
    () => catalog.filter((c) => c.kind === tab).sort((a, b) => (a.badge || "").localeCompare(b.badge || "")),
    [catalog, tab]
  )
  const set = (key: FieldKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const switchTab = (next: string) => {
    const kind = next as EditableKind
    setTab(kind)
    setEditingId(null)
    setForm(emptyForm)
    setError("")
    // Keep the URL in sync so refresh / back / direct links restore the tab.
    router.replace(kind === "visa" ? "/admin/crm" : `/admin/crm?tab=${kind}`, { scroll: false })
  }

  const startEdit = (item: CatalogItem) => {
    setEditingId(item.id)
    setError("")
    setForm({
      title: item.title || "",
      subtitle: item.subtitle || "",
      price: item.price || "",
      badge: item.badge || "",
      rating: String(item.rating ?? 5),
      image: item.image || "",
      deal: !!item.deal,
      originalPrice: item.originalPrice || "",
      country: item.country || "",
      reviews: item.reviews || "",
      location: item.location || "",
      duration: item.duration || "",
      groupSize: item.groupSize || "",
      role: item.role || "",
      verified: item.verified || "",
      text: item.text || "",
      icon: item.icon || "shield",
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!form.title.trim() || (config.priceBadge && !form.price.trim())) {
      setError("Title and price are required.")
      return
    }
    const base = {
      kind: tab,
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      price: form.price.trim(),
      badge: form.badge.trim() || (tab === "visa" ? "Approval 5-7 Days" : tab === "ticket" ? "PREMIUM" : "Featured"),
      rating: Math.min(5, Math.max(1, Number(form.rating) || 5)),
      image: form.image.trim(),
      deal: form.deal || undefined,
      originalPrice: form.originalPrice.trim() || undefined,
      country: form.country.trim() || undefined,
      reviews: form.reviews.trim() || undefined,
      location: form.location.trim() || undefined,
      duration: form.duration.trim() || undefined,
      groupSize: form.groupSize.trim() || undefined,
      role: form.role.trim() || undefined,
      verified: form.verified.trim() || undefined,
      text: form.text.trim() || undefined,
      icon: form.icon || undefined,
    }
    setSubmitting(true)
    try {
      if (editingId) {
        await updateCatalogItem(editingId, base)
      } else {
        await createCatalogItem(base)
      }
      setForm(emptyForm)
      setEditingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save content.")
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async (item: CatalogItem) => {
    setError("")
    try {
      await deleteCatalogItem(item.id)
      if (editingId === item.id) {
        setEditingId(null)
        setForm(emptyForm)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete content.")
    }
  }

  const showFields = config.fields

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">Content CRM</h1>
        <p className="text-sm text-muted-foreground">
          Edit every piece of content on the website from here. Changes publish instantly to the landing page.
        </p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-600">{error}</div>}

      <PageTabs
        value={tab}
        onValueChange={switchTab}
        className="w-full"
        items={(Object.keys(TABS) as EditableKind[]).map((kind) => ({
          value: kind,
          label: TABS[kind].label,
          icon: TABS[kind].icon,
        }))}
      >

        {(Object.keys(TABS) as EditableKind[]).map((kind) => {
          const T = TABS[kind]
          return (
            <TabsContent key={kind} value={kind} className="flex flex-col gap-6">
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <T.icon className="size-4 text-[#EA580C]" /> {editingId && kind === tab ? "Edit Content" : `Create ${T.label.replace(/s$/, "")}`}
                  </CardTitle>
                  <CardDescription>{T.hint}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submit} className="flex flex-col gap-4">
                    <FieldGroup>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {showFields.includes("title") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-title`}>{FIELD_LABELS.title.label}</FieldLabel>
                            <Input id={`${kind}-title`} value={form.title} onChange={set("title")} placeholder={FIELD_LABELS.title.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("country") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-country`}>{FIELD_LABELS.country.label}</FieldLabel>
                            <Input id={`${kind}-country`} value={form.country} onChange={set("country")} placeholder={FIELD_LABELS.country.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("role") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-role`}>{FIELD_LABELS.role.label}</FieldLabel>
                            <Input id={`${kind}-role`} value={form.role} onChange={set("role")} placeholder={FIELD_LABELS.role.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("verified") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-verified`}>{FIELD_LABELS.verified.label}</FieldLabel>
                            <Input id={`${kind}-verified`} value={form.verified} onChange={set("verified")} placeholder={FIELD_LABELS.verified.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("icon") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-icon`}>{FIELD_LABELS.icon.label}</FieldLabel>
                            <NativeSelect id={`${kind}-icon`} value={form.icon} onChange={set("icon")}>
                              {FEATURE_ICON_NAMES.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                            </NativeSelect>
                          </Field>
                        )}
                        {showFields.includes("rating") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-rating`}>{FIELD_LABELS.rating.label}</FieldLabel>
                            <Input id={`${kind}-rating`} type="number" min={1} max={5} step={0.1} value={form.rating} onChange={set("rating")} />
                          </Field>
                        )}
                        {showFields.includes("price") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-price`}>{FIELD_LABELS.price.label}</FieldLabel>
                            <Input id={`${kind}-price`} value={form.price} onChange={set("price")} placeholder={FIELD_LABELS.price.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("badge") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-badge`}>{FIELD_LABELS.badge.label}</FieldLabel>
                            <Input id={`${kind}-badge`} value={form.badge} onChange={set("badge")} placeholder={FIELD_LABELS.badge.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("duration") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-duration`}>{FIELD_LABELS.duration.label}</FieldLabel>
                            <Input id={`${kind}-duration`} value={form.duration} onChange={set("duration")} placeholder={FIELD_LABELS.duration.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("groupSize") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-group`}>{FIELD_LABELS.groupSize.label}</FieldLabel>
                            <Input id={`${kind}-group`} value={form.groupSize} onChange={set("groupSize")} placeholder={FIELD_LABELS.groupSize.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("location") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-location`}>{FIELD_LABELS.location.label}</FieldLabel>
                            <Input id={`${kind}-location`} value={form.location} onChange={set("location")} placeholder={FIELD_LABELS.location.placeholder} />
                          </Field>
                        )}
                        {showFields.includes("reviews") && (
                          <Field>
                            <FieldLabel htmlFor={`${kind}-reviews`}>{FIELD_LABELS.reviews.label}</FieldLabel>
                            <Input id={`${kind}-reviews`} value={form.reviews} onChange={set("reviews")} placeholder={FIELD_LABELS.reviews.placeholder} />
                          </Field>
                        )}
                      </div>

                      {showFields.includes("subtitle") && (
                        <Field>
                          <FieldLabel htmlFor={`${kind}-subtitle`}>{FIELD_LABELS.subtitle.label}</FieldLabel>
                          <Input id={`${kind}-subtitle`} value={form.subtitle} onChange={set("subtitle")} placeholder={FIELD_LABELS.subtitle.placeholder} />
                        </Field>
                      )}

                      {showFields.includes("text") && (
                        <Field>
                          <FieldLabel htmlFor={`${kind}-text`}>{FIELD_LABELS.text.label}</FieldLabel>
                          <Textarea id={`${kind}-text`} rows={4} value={form.text} onChange={set("text")} placeholder={FIELD_LABELS.text.placeholder} />
                        </Field>
                      )}

                      {showFields.includes("image") && (
                        <Field>
                          <FieldLabel htmlFor={`${kind}-image`}>{FIELD_LABELS.image.label}</FieldLabel>
                          <Input id={`${kind}-image`} value={form.image} onChange={set("image")} placeholder={FIELD_LABELS.image.placeholder} />
                          <FieldDescription>Optional; leave blank to show a branded placeholder.</FieldDescription>
                        </Field>
                      )}

                      {T.deal && (
                        <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium">Mark as Deal</p>
                              <p className="text-xs text-muted-foreground">Shows an amber DEAL chip and strikethrough price.</p>
                            </div>
                            <Switch checked={form.deal} onCheckedChange={(c) => setForm((f) => ({ ...f, deal: c }))} />
                          </div>
                          {form.deal && (
                            <Field>
                              <FieldLabel htmlFor={`${kind}-orig`}>{FIELD_LABELS.originalPrice.label}</FieldLabel>
                              <Input id={`${kind}-orig`} value={form.originalPrice} onChange={set("originalPrice")} placeholder={FIELD_LABELS.originalPrice.placeholder} />
                            </Field>
                          )}
                        </div>
                      )}
                    </FieldGroup>
                    <div className="flex gap-2">
                      <Button type="submit" disabled={submitting}>
                        <Plus className="size-4" data-icon="inline-start" /> {submitting ? "Saving…" : editingId && kind === tab ? "Save Changes" : "Publish Item"}
                      </Button>
                      {editingId && kind === tab && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setEditingId(null)
                            setForm(emptyForm)
                          }}
                        >
                          Cancel edit
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <T.icon className="size-4 text-orange-500" /> Published {T.label}
                    </CardTitle>
                    <CardDescription>{loading ? "Syncing…" : `${items.length} live`}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <Skeleton className="h-12 w-full" />
                    ) : items.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">Nothing published yet.</p>
                    ) : (
                      <div className="overflow-x-auto">\n            <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Item</TableHead>
                            <TableHead>Badge</TableHead>
                            <TableHead>Price</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell>
                                <p className="flex items-center gap-2 font-medium">
                                  {item.title}
                                  {item.deal && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                                      <Flame className="size-3" /> DEAL
                                    </span>
                                  )}
                                </p>
                                {item.country && <p className="text-xs text-muted-foreground">{item.country}</p>}
                              </TableCell>
                              <TableCell>
                                {item.badge ? (
                                  <span className="text-xs font-medium text-orange-600">{item.badge}</span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {item.price ? (
                                  <span className="font-semibold text-emerald-600">
                                    {item.price}
                                    {item.originalPrice && <span className="ml-1.5 text-xs font-normal text-muted-foreground line-through">{item.originalPrice}</span>}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                                {item.rating > 0 && (
                                  <span className="ml-2 inline-flex items-center gap-0.5 text-xs font-medium text-orange-500">
                                    <Star className="size-3 fill-orange-400 stroke-orange-400" /> {item.rating}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-1">
                                  <Button size="icon-sm" variant="ghost" aria-label={`Edit ${item.title}`} onClick={() => startEdit(item)}>
                                    <Pencil />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger
                                      render={
                                        <Button
                                          size="icon-sm"
                                          variant="ghost"
                                          aria-label={`Delete ${item.title}`}
                                          className="text-muted-foreground hover:text-destructive"
                                        />
                                      }
                                    >
                                      <Trash2 />
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Delete &ldquo;{item.title}&rdquo;?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          It disappears from the live landing page immediately. This cannot be undone.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                                        <AlertDialogAction
                                          className="bg-rose-600 text-white hover:bg-rose-700"
                                          onClick={(e) => {
                                            e.preventDefault()
                                            remove(item)
                                          }}
                                        >
                                          Delete permanently
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>\n            </div>
                    )}
                  </CardContent>
                </Card>
            </TabsContent>
          )
        })}
      </PageTabs>
    </div>
  )
}

export default function AdminCrmPage() {
  return (
    <Suspense>
      <CrmInner />
    </Suspense>
  )
}
